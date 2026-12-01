// Host service for the Kanban extension. Planka stays the source of truth;
// this process only holds a short-lived snapshot cache and the session password
// in memory. The token is persisted by the config module (mode 600).
import http from 'node:http';
import { existsSync, writeFileSync } from 'node:fs';
import { AsyncLocalStorage } from 'node:async_hooks';
import { homedir } from 'node:os';
import { basename, join } from 'node:path';
import { createServiceHost, SESSION_EVENTS_PATH, readSessionEventRequest } from '@openchamber/sdk';
import { ROOT, clearConfig, isConnected, readConfig, saveConfig } from '../shared/config.js';
import { clearClosePending, getLink, linksForSession, listLinks, removeLink, removeLinksForSession, setLink } from '../shared/links.js';
import { getBoardProject, pinForDirectory, resolveProjectBoard, setBoardProject, setProjectBoard } from '../shared/board-projects.js';
import { readAppearance, setAppearance } from '../shared/appearance.js';
import { agentVersion, legacyAgentEntry, pluginFolder, readAgentHeartbeat } from '../shared/agent-config.js';
import { LOCAL_BOARD_ID, LocalClient, boardRecovery, exportBoard, importBoard, restoreBoard } from '../shared/local.js';
import { PlankaClient, PlankaError, attachmentView, flattenCards, searchCards } from '../shared/planka.js';
import { ensureDefaultLists, workListFor } from '../shared/defaults.js';
import {
  batchAllDone,
  batchCardPrompt,
  batchClosePrompt,
  batchStartPrompt,
  reusableBatchSession,
} from '../shared/batch.js';

const PORT = Number(process.env.OPENCHAMBER_SERVICE_PORT);
const TOKEN = process.env.OPENCHAMBER_SERVICE_TOKEN || '';
const SNAPSHOT_TTL_MS = 1500;
// Attachments arrive as base64 inside JSON; the panel stops an upload at 12 MB,
// which is about 16 MB encoded, so the route has room for the envelope.
const MAX_BODY_BYTES = 24 * 1024 * 1024;
const MAX_ATTACHMENT_BYTES = 12 * 1024 * 1024;

let sessionPassword = '';
let cache = { key: '', boardId: '', at: 0, data: null, inflight: null };

// The active OpenChamber project comes from the calling frame on every request
// (the guest service has no directory in its environment). Scoping it per
// request keeps two projects from sharing a board or a cache entry.
const projectScope = new AsyncLocalStorage();
const currentProject = () => projectScope.getStore() || '';
const pendingCloses = new Map();

let serviceHost = null;
try {
  serviceHost = createServiceHost({ env: process.env });
} catch {
  serviceHost = null;
}

// The agent loads as an OpenCode plugin from a folder OpenChamber owns, so the
// only honest question left is whether it loaded *this* build. The plugin writes
// a heartbeat when it activates and on every tool call; this reports it beside
// an old hand-written MCP entry, which no longer does anything and is the
// person's to delete or keep.
const agentStatus = () => {
  const version = agentVersion();
  const plugin = readAgentHeartbeat();
  // Compare the version of the code that answered with the one installed now.
  // Equal means the agent is on this build; anything else means it is still
  // running the module OpenCode loaded earlier.
  let state = 'missing';
  if (plugin) state = plugin.version && plugin.version === version ? 'connected' : 'outdated';
  return {
    version,
    state,
    plugin,
    legacy: legacyAgentEntry(),
    folder: pluginFolder(),
  };
};

// What agents read in every session of a project with Kanban. It keeps the
// manual mode honest: the card moves when the person asks for the work, not
// when they only ask about it.
const AGENT_INSTRUCTIONS = [
  'When the user asks you to work on a Kanban card, referenced by name or pasted with its cite button, and that card is still in IDEAS, move it to EN PROGRESO with kanban_move_card before you start. Do this only when they ask you to work on the card, not when they only ask about it or want to read it.',
  // The panel cannot always tell which chat session it is in, so the card would
  // stay without a session while you work it. Linking it here is the reliable
  // way: the session doing the work is you.
  'When you start working on a card that is in EN PROGRESO and has no session, link it to this session with kanban_link_session before you continue: it uses your session by default, and the Work Status then shows which session has the card.',
  // One session orchestrates: the chat you are in, not a new one per card.
  'Work the cards in this session. Give each card to its own subagent, review what comes back, and do not open another session for them. When several cards are ready at once, launch their subagents together so they work in parallel, each on its own files; keep two cards that need the same file in the same subagent, one after the other.',
].join(' ');
const instructionDirs = new Set();
const ensureInstructions = (directory) => {
  if (!serviceHost || !directory || instructionDirs.has(directory)) return;
  instructionDirs.add(directory);
  Promise.resolve(serviceHost.setInstructions(directory, AGENT_INSTRUCTIONS)).catch(() => {
    instructionDirs.delete(directory);
  });
};

// The extension never stops a session: the person archives it when they are
// done. Both the single link and the batch end with a summary in place.
const closePrompt = () =>
  'Las tarjetas en HECHO están terminadas. Revisa lo que quedó hecho y da un breve resumen. Deja el resumen en esta sesión y no la cierres.';

const sendClosePrompt = async (cardId, link) => {
  if (!serviceHost) return false;
  try {
    await serviceHost.sessions.send(link.sessionId, closePrompt());
    pendingCloses.set(link.sessionId, { cardId, phase: 'wait-close', title: link.title });
    clearClosePending(cardId);
    return true;
  } catch {
    pendingCloses.delete(link.sessionId);
    removeLink(cardId);
    return false;
  }
};

// A batch only closes once every card it holds is in HECHO; until then the
// session stays open so more cards can join it.
const maybeCloseBatch = async (sessionId) => {
  if (!serviceHost) return false;
  if (pendingCloses.has(sessionId)) return true;
  const entry = linksForSession(sessionId)[0];
  if (!entry) return false;
  const boardId = entry[1].boardId || readConfig().boardId;
  let snapshot;
  try {
    snapshot = await getSnapshot({ boardId, fresh: true });
  } catch {
    return false;
  }
  if (!batchAllDone(listLinks(), snapshot, sessionId)) return false;
  try {
    await serviceHost.sessions.send(sessionId, batchClosePrompt());
    pendingCloses.set(sessionId, {
      cardId: entry[0],
      phase: 'wait-close',
      title: entry[1].title,
    });
    return true;
  } catch {
    pendingCloses.delete(sessionId);
    return false;
  }
};

const triggerClose = async (cardId) => {
  const link = getLink(cardId);
  if (!link || !serviceHost) return false;
  if (link.batch === true) return maybeCloseBatch(link.sessionId);
  if (pendingCloses.has(link.sessionId)) return true;
  try {
    const status = await serviceHost.sessions.status(link.sessionId);
    if (status.status === 'idle') return sendClosePrompt(cardId, link);
    pendingCloses.set(link.sessionId, { cardId, phase: 'wait-idle', title: link.title });
    return true;
  } catch {
    removeLink(cardId);
    return false;
  }
};

// A card in HECHO is finished: it stops pointing at the session that worked it,
// so no green dot and no stale link survive the move. A batch keeps its links
// until every card is done, because the batch closure reads them.
const releaseDoneLink = (cardId) => {
  const link = getLink(cardId);
  if (!link || link.batch === true) return false;
  removeLink(cardId);
  return true;
};

// A card that leaves the work (back to IDEAS, or deleted) must not stop a batch
// that still holds other cards: it is released alone and the agent is told to
// drop it. A single-card session is still stopped as before.
const releaseCard = async (cardId, link, note) => {
  if (!link) return false;
  const shared = link.batch === true && linksForSession(link.sessionId).length > 1;
  if (shared) {
    if (serviceHost) {
      try {
        await serviceHost.sessions.send(link.sessionId, note);
      } catch {
        // The rest of the batch keeps going even if the note cannot be sent.
      }
    }
    removeLink(cardId);
    return false;
  }
  if (serviceHost) {
    try {
      await serviceHost.sessions.stop(link.sessionId);
    } catch {
      // The card is released even if its session is already gone.
    }
  }
  removeLink(cardId);
  return true;
};

const handleSessionEvent = async (event) => {
  const sessionId = event?.session?.id;
  if (!sessionId) return;
  const batch = linksForSession(sessionId).some(([, link]) => link?.batch === true);
  // A manual batch never wraps up on its own: the person reviews the cards and
  // asks for the summary from the DONE column.
  const manualBatch = linksForSession(sessionId).some(([, link]) => link?.manual === true);
  // A delegated task finishes when its own session goes idle: move only the
  // cards linked to that session to HECHO. A manual move never reaches here.
  // A batch session holds several cards, so only the agent knows which one is
  // finished: it moves each card itself and the batch closes when all are done.
  if (event.type === 'turn-finished' && !batch) {
    for (const [cardId, link] of linksForSession(sessionId)) {
      try {
        const boardId = link.boardId || readConfig().boardId;
        await client().completeCard(cardId, boardId);
        invalidate();
        releaseDoneLink(cardId);
      } catch {
        // A card deleted meanwhile must not stop the other linked cards.
      }
    }
  }
  const pending = pendingCloses.get(sessionId) || null;
  if (!pending) {
    if (batch && !manualBatch && event.type === 'turn-finished') await maybeCloseBatch(sessionId);
    return;
  }
  if (event.type === 'turn-finished') {
    if (pending.phase === 'wait-idle') {
      const entry = linksForSession(sessionId)[0];
      if (entry) await sendClosePrompt(entry[0], entry[1]);
      else pendingCloses.delete(sessionId);
      return;
    }
    if (pending.phase === 'wait-close') {
      // The summary lands in the session and it stays open for the person to
      // archive; the card links are released so the board stops showing them.
      pendingCloses.delete(sessionId);
      removeLinksForSession(sessionId);
    }
    return;
  }
  if (event.type === 'turn-failed' && pending.phase === 'wait-close') {
    pendingCloses.delete(sessionId);
    removeLinksForSession(sessionId);
  }
};

const client = () => {
  const config = readConfig();
  if (config.source === 'local') return new LocalClient({ ...config, projectKey: currentProject() });
  return new PlankaClient(config, {
    password: sessionPassword,
    onToken: (token) => {
      try {
        saveConfig({ token });
      } catch {
        // A read-only package still works for this session; the panel shows the
        // failure on the next request.
      }
    },
  });
};

const boardIdOf = async (config, requested) => {
  if (config.source === 'local') return LOCAL_BOARD_ID;
  if (requested) return String(requested);
  // The board follows the project of the session, exactly as the agent does, so
  // the panel, the Work Status and the agent never point at different boards.
  const directory = currentProject();
  if (directory) {
    const followed = resolveProjectBoard(directory);
    const known = Array.isArray(config.boards) ? config.boards : [];
    if (followed && (!known.length || known.some((board) => String(board.id) === followed))) {
      return String(followed);
    }
  }
  if (config.boardId) return String(config.boardId);
  return client().resolveBoardId();
};

const getSnapshot = async ({ boardId = '', fresh = false } = {}) => {
  const config = readConfig();
  if (!isConnected(config)) {
    throw new PlankaError('Conecta Kanban con Planka para ver el tablero.', { kind: 'not-configured', status: 401 });
  }
  const id = await boardIdOf(config, boardId);
  const key = `${id}:${currentProject()}`;
  const now = Date.now();
  if (!fresh && cache.data && cache.key === key && now - cache.at < SNAPSHOT_TTL_MS) {
    return cache.data;
  }
  if (cache.inflight && cache.inflight.key === key) return cache.inflight.promise;

  const promise = client()
    .readBoard(id)
    .then((data) => {
      cache = { key, boardId: id, at: Date.now(), data, inflight: null };
      return data;
    })
    .catch((error) => {
      if (cache.inflight?.key === key) cache.inflight = null;
      throw error;
    });
  cache.inflight = { key, promise };
  return promise;
};

const snapshotView = (snapshot) => ({
  ...snapshot,
  source: readConfig().source === 'local' ? 'local' : 'planka',
  project: getBoardProject(snapshot.board.id),
  workListId: workListFor(snapshot)?.id || '',
  // A local board that is not on disk while a previous copy is here is not a
  // new project: the panel says so and offers the copy back.
  ...(readConfig().source === 'local' ? { recovery: boardRecovery(currentProject()) } : {}),
});

const sessionPrompt = (card, board, project) => {
  const checklist = (card?.taskLists || [])
    .flatMap((taskList) => taskList.tasks.map((task) => `- ${task.name}`))
    .slice(0, 12);
  return [
    `Trabaja en la tarjeta del kanban «${card?.name || 'sin título'}» del tablero «${board?.name || ''}».`,
    card?.description ? `Descripción: ${card.description}` : '',
    checklist.length ? `Checklist:\n${checklist.join('\n')}` : '',
    `Proyecto: ${project.name}.`,
  ]
    .filter(Boolean)
    .join('\n');
};

// Delegation works in batches in both modes: one session for every card
// launched on the board. The first card opens it; the rest join it and the
// main agent hands each one to a subagent. The mode only decides who opens the
// session, never its shape.
const startBatchSession = async (card, snapshot, project, boardId) => {
  if (!serviceHost) throw new Error('El servicio no puede abrir sesiones en este host.');
  const manual = project.autoSession !== true;
  const reusable = reusableBatchSession(listLinks(), snapshot, { manual });
  if (reusable) {
    try {
      // A dead session must not swallow the card: check it before sending.
      const status = await serviceHost.sessions.status(reusable);
      if (status?.status) {
        setLink(card.id, reusable, {
          boardId,
          batch: true,
          ...(manual ? { manual: true } : {}),
          title: card.name,
          sessionTitle: 'Lote del tablero',
        });
        try {
          await serviceHost.sessions.send(
            reusable,
            batchCardPrompt(card, snapshot.board, project, { manual }),
          );
          return { sessionId: reusable, reused: true, sent: true, project: project.name };
        } catch {
          removeLink(card.id);
        }
      }
    } catch {
      // The batch session is gone: drop its stale links and open a fresh one.
      removeLinksForSession(reusable);
    }
  }
  const started = await serviceHost.sessions.start({
    prompt: batchStartPrompt(card, snapshot.board, project, { manual }),
    title: `Lote · ${project.name}`.slice(0, 120),
    directory: project.directory,
  });
  setLink(card.id, started.sessionId, {
    boardId,
    batch: true,
    ...(manual ? { manual: true } : {}),
    title: card.name,
    sessionTitle: 'Lote del tablero',
  });
  return { ...started, project: project.name };
};

const short = (value, max = 60) => {
  const text = String(value || '').replace(/\s+/g, ' ').trim();
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
};

const sessionStateFor = async (cardId) => {
  const link = getLink(cardId);
  if (!link) return { state: 'sin sesión', tone: 'warning', sessionId: '' };
  if (!serviceHost) return { state: 'sin control', tone: 'muted', sessionId: link.sessionId };
  try {
    const status = await serviceHost.sessions.status(link.sessionId);
    if (status.status === 'busy') return { state: 'trabajando', tone: 'success', sessionId: link.sessionId };
    if (status.status === 'waiting') return { state: 'esperando', tone: 'warning', sessionId: link.sessionId };
    return { state: 'parada', tone: 'muted', sessionId: link.sessionId };
  } catch {
    return { state: 'sesión cerrada', tone: 'muted', sessionId: link.sessionId };
  }
};

const startCardFromStatus = async (cardId, { forceSession = false } = {}) => {
  const config = readConfig();
  if (!isConnected(config)) throw new PlankaError('Conecta Kanban con Planka.', { kind: 'not-configured', status: 401 });
  const boardId = await boardIdOf(config);
  const project = getBoardProject(boardId);
  if (!project) throw new PlankaError('Asigna un proyecto al tablero en el panel de Kanban (barra lateral derecha).', { kind: 'validation' });
  const snapshot = await getSnapshot({ boardId, fresh: true });
  const card = flattenCards(snapshot).find((entry) => entry.id === String(cardId));
  if (!card) throw new PlankaError('Esa tarjeta ya no existe.', { kind: 'not-found', status: 404 });
  const workList = workListFor(snapshot);
  if (!workList) throw new PlankaError('Este tablero no tiene una columna de trabajo.', { kind: 'validation' });
  if (card.listId !== workList.id) {
    await client().moveCard(card.id, workList.id, undefined, boardId);
    invalidate();
  }
  const existing = getLink(cardId);
  if (existing) {
    if (!serviceHost) return { sessionId: existing.sessionId, project: project.name };
    const prompt =
      existing.batch === true
        ? batchCardPrompt(card, snapshot.board, project, { manual: existing.manual === true })
        : sessionPrompt(card, snapshot.board, project);
    try {
      await serviceHost.sessions.send(existing.sessionId, prompt);
      return { sessionId: existing.sessionId, sent: true, reused: true, project: project.name };
    } catch (error) {
      return {
        sessionId: existing.sessionId,
        sent: false,
        sessionError: error.message,
        project: project.name,
      };
    }
  }
  if (!forceSession) {
    return { moved: true, autoPending: project.autoSession === true, project: project.name };
  }
  // Both modes open a batch: the person pressing + in manual mode gets the
  // same shared session the automatic prompt offers, so the board never ends
  // up with one session per card by accident.
  const batch = await startBatchSession(card, snapshot, project, boardId);
  return { sessionId: batch.sessionId, sent: true, reused: batch.reused === true, project: project.name };
};

const moveCardToBacklog = async (cardId) => {
  const config = readConfig();
  if (!isConnected(config)) throw new PlankaError('Conecta Kanban con Planka.', { kind: 'not-configured', status: 401 });
  const boardId = await boardIdOf(config);
  const snapshot = await getSnapshot({ boardId, fresh: true });
  const card = flattenCards(snapshot).find((entry) => entry.id === String(cardId));
  if (!card) throw new PlankaError('Esa tarjeta ya no existe.', { kind: 'not-found', status: 404 });
  const workList = workListFor(snapshot);
  const backlog = snapshot.lists.find((list) => list.id !== workList?.id && list.id !== snapshot.doneListId);
  if (!backlog) throw new PlankaError('Este tablero no tiene una lista de ideas.', { kind: 'validation' });
  if (card.listId === backlog.id) return;
  await client().moveCard(card.id, backlog.id, 0, boardId);
  invalidate();
};

const handleStatusAction = async (body) => {
  const id = String(body.id || '');
  if (id.startsWith('back-')) {
    await moveCardToBacklog(id.slice('back-'.length));
    return;
  }
  if (id.startsWith('start-idea-')) {
    await startCardFromStatus(id.slice('start-idea-'.length));
    return;
  }
  if (id === 'start-task') {
    const cardId = String(body.value || '');
    if (cardId && cardId !== 'none') await startCardFromStatus(cardId);
    return;
  }
  if (id.startsWith('start-')) {
    await startCardFromStatus(id.slice('start-'.length));
    return;
  }
  if (id.startsWith('complete-')) {
    const cardId = id.slice('complete-'.length);
    const config = readConfig();
    const boardId = await boardIdOf(config);
    await client().completeCard(cardId, boardId);
    invalidate();
    return;
  }
  throw new PlankaError('Acción no reconocida.', { kind: 'validation' });
};

const invalidate = () => {
  cache = { key: '', boardId: cache.boardId, at: 0, data: null, inflight: null };
};

// One in-flight ensure per board: the panel and the Work Status section can ask
// at the same time, and nobody should end up with duplicate columns.
const listBuilds = new Map();
const ensureListsOnce = (boardId) => {
  const key = `${readConfig().source || 'planka'}:${boardId}:${currentProject()}`;
  const running = listBuilds.get(key);
  if (running) return running;
  const task = ensureDefaultLists(client(), boardId).finally(() => {
    listBuilds.delete(key);
  });
  listBuilds.set(key, task);
  return task;
};

// A card the panel is about to delete: the Work Status hides it at once while
// the undo bar is still open. The entry expires if the deletion never commits.
const PENDING_DELETE_MS = 20000;
const pendingDeletes = new Map();
const markPendingDelete = (cardId, pending) => {
  const id = String(cardId || '');
  if (!id) return;
  if (pending) pendingDeletes.set(id, Date.now() + PENDING_DELETE_MS);
  else pendingDeletes.delete(id);
};
const isPendingDelete = (cardId) => {
  const id = String(cardId || '');
  const until = pendingDeletes.get(id);
  if (!until) return false;
  if (until <= Date.now()) {
    pendingDeletes.delete(id);
    return false;
  }
  return true;
};
const withoutPendingCards = (list) =>
  (list?.cards || []).filter((card) => !isPendingDelete(card.id));

const statusView = async () => {
  const config = readConfig();
  if (!isConnected(config)) {
    return {
      rows: [
        {
          kind: 'note',
          id: 'kanban-connect',
          text: 'Kanban: abre la extensión y conecta con Planka.',
          tone: 'info',
        },
      ],
    };
  }
  try {
    const snapshot = await getSnapshot();
    const project = getBoardProject(snapshot.board.id);
    const workList = workListFor(snapshot);
    const doneList = snapshot.lists.find((list) => list.id === snapshot.doneListId) || null;
    const total = snapshot.counts.total;
    const completed = doneList?.cards.length || 0;
    const percent = total ? Math.round((completed / total) * 100) : 0;
    const backlog = snapshot.lists.find((list) => list.id !== workList?.id && list.id !== snapshot.doneListId) || null;
    const current = workList?.cards[0] || null;
    const session = current ? await sessionStateFor(current.id) : null;

    const rows = [
      {
        kind: 'line',
        id: 'kanban-summary',
        label: snapshot.board.name,
        dot: snapshot.counts.incomplete > 0 ? 'accent' : 'success',
        content: { kind: 'bar', value: percent, tone: 'success' },
        value: `${completed}/${total}`,
        tooltip: project ? `Sesiones en ${project.name}` : 'Sin proyecto asignado; asígnalo en el panel de Kanban (barra lateral derecha).',
      },
    ];

    if (current) {
      const actions = [
        {
          kind: 'button',
          id: `complete-${current.id}`,
          label: 'Completar',
          variant: 'outline',
          confirm: `¿Completar «${short(current.name, 40)}»?`,
        },
      ];
      rows.push({
        kind: 'line',
        id: 'kanban-current',
        label: 'En curso',
        dot: session.tone,
        value: short(current.name, 18),
        tooltip: `${current.name} · ${session.state}`,
        actions,
      });
    } else {
      rows.push({
        kind: 'note',
        id: 'kanban-current',
        text: 'Sin tarea en curso.',
        tone: 'muted',
      });
    }

    const ideas = backlog?.cards || [];
    const ideaCards = ideas.slice(0, 3);
    ideaCards.forEach((card, index) => {
      rows.push({
        kind: 'note',
        id: `kanban-idea-${card.id}`,
        text: `${index + 1}. ${String(card.name || 'Idea').slice(0, 195)}`,
      });
    });
    const controls = ideaCards.length
      ? ideaCards.map((card, index) => ({
          kind: 'button',
          id: `start-idea-${card.id}`,
          label: String(index + 1),
        }))
      : undefined;
    if (ideas.length > 3) {
      rows.push({
        kind: 'note',
        id: 'kanban-more-ideas',
        text: `y ${ideas.length - 3} ideas más en ${backlog?.name || 'la lista'}.`,
        tone: 'muted',
      });
    } else if (!ideas.length) {
      rows.push({
        kind: 'note',
        id: 'kanban-no-ideas',
        text: 'No hay ideas en la lista de entrada.',
        tone: 'muted',
      });
    }

    if (!project) {
      rows.push({
        kind: 'note',
        id: 'kanban-project',
        text: 'Asigna un proyecto a este tablero en el panel de Kanban (barra lateral derecha) para crear sesiones.',
        tone: 'warning',
      });
    }

    return controls ? { rows, controls } : { rows };
  } catch (error) {
    return {
      rows: [
        {
          kind: 'note',
          id: 'kanban-error',
          text: error instanceof PlankaError ? error.message : 'No se puede leer Planka.',
          tone: 'warning',
        },
      ],
    };
  }
};

const readBody = (req) =>
  new Promise((resolve, reject) => {
    let raw = '';
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new PlankaError('La petición es demasiado grande.', { kind: 'validation', status: 413 }));
        req.destroy();
        return;
      }
      raw += chunk;
    });
    req.on('end', () => {
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new PlankaError('El cuerpo de la petición no es JSON válido.', { kind: 'validation', status: 400 }));
      }
    });
    req.on('error', reject);
  });

const requireConnected = () => {
  const config = readConfig();
  if (!isConnected(config)) {
    throw new PlankaError('Conecta Kanban con Planka para continuar.', { kind: 'not-configured', status: 401 });
  }
  return config;
};

const statusOf = (error) => {
  if (!(error instanceof PlankaError)) return 500;
  if (error.status) return error.status;
  if (error.kind === 'network') return 502;
  if (error.kind === 'auth' || error.kind === 'credentials' || error.kind === 'not-configured') return 401;
  if (error.kind === 'terms' || error.kind === 'totp') return 403;
  if (error.kind === 'not-found') return 404;
  return 400;
};

const routes = {
  'POST /login': async (body) => {
    const email = String(body.email || '').trim();
    const password = String(body.password || '');
    const baseUrl = String(body.baseUrl || readConfig().baseUrl || '').trim();
    if (!email || !password) {
      throw new PlankaError('Escribe tu correo y tu contraseña de Planka.', { kind: 'validation' });
    }
    const next = new PlankaClient({ ...readConfig(), baseUrl, email }, {
      password,
      onToken: () => {},
    });
    const token = await next.login();
    sessionPassword = password;

    const boards = await next.getBoards().catch(() => []);
    const projects = await next.getProjects().catch(() => []);
    const chosen =
      (body.boardId && String(body.boardId)) ||
      (boards.find((board) => board.id === readConfig().boardId)?.id ?? '') ||
      boards[0]?.id ||
      '';
    const boardName = boards.find((board) => board.id === chosen)?.name || '';
    saveConfig({ baseUrl, email, token, boardId: chosen, boardName });
    invalidate();
    let snapshot = null;
    try {
      snapshot = await getSnapshot({ fresh: true });
    } catch {
      snapshot = null;
    }
    return { ok: true, boards, projects, boardId: chosen, snapshot };
  },

  'POST /logout': async () => {
    sessionPassword = '';
    clearConfig();
    invalidate();
    return { ok: true };
  },

  'GET /config': async () => {
    const config = readConfig();
    if (config.source === 'local') {
      let boards = [];
      try {
        boards = await client().getBoards();
      } catch {
        boards = [];
      }
      const board = boards[0] || null;
      return {
        connected: true,
        source: 'local',
        baseUrl: '',
        email: '',
        boardId: LOCAL_BOARD_ID,
        boardName: board?.name || 'Kanban local',
        boards,
        projects: [],
        boardUrl: '',
      };
    }
    if (!isConnected(config)) {
      return {
        connected: false,
        source: 'planka',
        baseUrl: config.baseUrl,
        email: config.email,
        boardId: config.boardId,
        boardName: config.boardName,
        boards: [],
        projects: [],
      };
    }
    let boards = [];
    try {
      boards = await client().getBoards();
    } catch {
      boards = [];
    }
    let projects = [];
    try {
      projects = await client().getProjects();
    } catch {
      projects = [];
    }
    const board = boards.find((item) => item.id === config.boardId) || boards[0] || null;
    return {
      connected: true,
      baseUrl: config.baseUrl,
      email: config.email,
      boardId: board?.id || config.boardId,
      boardName: board?.name || config.boardName,
      boards,
      projects,
      boardUrl: board?.url || '',
      source: 'planka',
    };
  },

  'POST /config': async (body) => {
    const source = body?.source === 'local' ? 'local' : 'planka';
    saveConfig({ source });
    invalidate();
    return { source };
  },

  'POST /local/restore': async () => {
    if (readConfig().source !== 'local') {
      throw new PlankaError('La copia solo existe en el tablero local.', { kind: 'validation' });
    }
    const recovery = restoreBoard(currentProject());
    invalidate();
    return { recovery };
  },

  'POST /local/export': async (body) => {
    if (readConfig().source !== 'local') {
      throw new PlankaError('La copia solo existe en el tablero local.', { kind: 'validation' });
    }
    const format = body?.format === 'md' || body?.format === 'csv' ? body.format : 'json';
    const downloads = join(homedir(), 'Downloads');
    const dir = existsSync(downloads) ? downloads : ROOT;
    const file = join(dir, `kanban-${new Date().toISOString().slice(0, 10)}.${format}`);
    // The board file is per project (S8): the copy must be the board of the
    // project asking for it, not the legacy file no project writes any more.
    writeFileSync(file, exportBoard(format, currentProject()), { mode: 0o600 });
    return { path: file.replace(homedir(), '~'), name: basename(file), format };
  },

  'POST /local/import': async (body) => {
    if (readConfig().source !== 'local') {
      throw new PlankaError('Restaurar solo vale en el tablero local.', { kind: 'validation' });
    }
    await importBoard(body?.data, currentProject());
    invalidate();
    return { ok: true };
  },

  'GET /appearance': async () => ({ appearance: readAppearance() }),
  'GET /agent': async () => ({ agent: agentStatus() }),

  'POST /appearance': async (body) => ({ appearance: setAppearance(body || {}) }),

  'GET /work': async () => {
    const config = readConfig();
    if (!isConnected(config)) return { connected: false };
    const boardId = await boardIdOf(config);
    const snapshot = await getSnapshot({ boardId });
    const project = getBoardProject(boardId);
    const workList = workListFor(snapshot);
    const doneList = snapshot.lists.find((list) => list.id === snapshot.doneListId) || null;
    const backlog = snapshot.lists.find((list) => list.id !== workList?.id && list.id !== snapshot.doneListId) || null;
    const workCards = withoutPendingCards(workList);
    const doneCards = withoutPendingCards(doneList);
    const backlogCards = withoutPendingCards(backlog);
    const total = snapshot.lists.reduce((sum, list) => sum + withoutPendingCards(list).length, 0);
    const completed = doneCards.length;
    // Every card in the work column, not just the first: the Work Status must
    // match the board column.
    const working = [];
    for (const card of workCards) {
      const state = await sessionStateFor(card.id);
      const link = getLink(card.id);
      working.push({
        id: card.id,
        name: card.name,
        state: state.state,
        tone: state.tone,
        sessionId: link?.sessionId || '',
      });
    }
    const current = working[0] || null;
    return {
      connected: true,
      board: { id: snapshot.board.id, name: snapshot.board.name },
      style: readAppearance().style,
      counts: { total, completed, incomplete: total - completed },
      needsLists: snapshot.lists.length === 0,
      project: project
        ? {
            id: project.projectId,
            name: project.name,
            directory: project.directory,
            autoSession: project.autoSession === true,
          }
        : null,
      current,
      working,
      workName: workList?.name || '',
      ideas: backlogCards.slice(0, 50).map((card) => ({ id: card.id, name: card.name })),
      backlogId: backlog?.id || '',
      backlogName: backlog?.name || '',
    };
  },

  'GET /boards': async () => {
    requireConnected();
    return { boards: await client().getBoards() };
  },

  'GET /sessions': async () => {
    const links = listLinks();
    const entries = await Promise.all(
      Object.keys(links).map(async (cardId) => [cardId, await sessionStateFor(cardId)]),
    );
    return { sessions: Object.fromEntries(entries) };
  },

  'GET /link': async (_body, url) => ({
    link: getLink(url.searchParams.get('cardId') || ''),
  }),

  'POST /link': async (body) => {
    requireConnected();
    const cardId = String(body.cardId || '');
    const sessionId = String(body.sessionId || '');
    if (!cardId || !sessionId) throw new PlankaError('Faltan la tarjeta o la sesión.', { kind: 'validation' });
    // Citing a card claims it for the chat it was cited from, but it never
    // steals a card another session already has: the cite keeps that link and
    // the card stays where it is.
    if (body.keepExisting === true) {
      const existing = getLink(cardId);
      if (existing) return { link: existing, kept: true };
    }
    const config = readConfig();
    const boardId = await boardIdOf(config);
    const snapshot = await getSnapshot({ boardId });
    const card = flattenCards(snapshot).find((entry) => entry.id === cardId);
    if (!card) throw new PlankaError('Esa tarjeta ya no existe en Planka.', { kind: 'not-found', status: 404 });
    const link = setLink(cardId, sessionId, {
      boardId,
      title: card.name,
      sessionTitle: String(body.sessionTitle || '').trim() || sessionId,
    });
    // Linking is delegating: the card belongs to the working column unless it
    // is already done. This is independent of the manual/auto setting.
    const workList = workListFor(snapshot);
    if (workList && card.listId !== workList.id && card.listId !== snapshot.doneListId) {
      await client().moveCard(card.id, workList.id, undefined, boardId);
      invalidate();
    }
    return { link };
  },

  'DELETE /link': async (body) => {
    const cardId = String(body.cardId || '');
    if (!cardId) throw new PlankaError('Falta la tarjeta.', { kind: 'validation' });
    removeLink(cardId);
    return { ok: true };
  },

  // The panel/status frames report the lifecycle of their session. The cards
  'GET /snapshot': async (_body, url) => {
    const boardId = url.searchParams.get('boardId') || '';
    const fresh = url.searchParams.get('fresh') === '1';
    const snapshot = await getSnapshot({ boardId, fresh });
    return snapshotView(snapshot);
  },

  'GET /mapping': async (_body, url) => ({
    project: getBoardProject(url.searchParams.get('boardId') || ''),
  }),

  'POST /mapping': async (body) => {
    requireConnected();
    const boardId = String(body.boardId || readConfig().boardId || '');
    if (!boardId) throw new PlankaError('Falta el tablero.', { kind: 'validation' });
    const project = setBoardProject(boardId, body);
    return { project };
  },

  // The board the agent uses for the project of this session. Pinning is
  // manual on purpose: a project with several boards is never guessed.
  'GET /project-board': async () => {
    const directory = currentProject();
    const pin = pinForDirectory(directory);
    return {
      directory,
      // The pin that applies here, not only the one stored for this exact
      // directory: a worktree or a subfolder must read the project's pin.
      pinned: pin.boardId,
      pinnedAt: pin.key,
      resolved: resolveProjectBoard(directory),
    };
  },

  'POST /project-board': async (body) => {
    requireConnected();
    const directory = currentProject();
    if (!directory) {
      throw new PlankaError('Abre Kanban desde una sesión con proyecto para fijar su tablero.', {
        kind: 'validation',
      });
    }
    const boardId = String(body.boardId || '');
    if (!boardId) throw new PlankaError('Falta el tablero.', { kind: 'validation' });
    const boards = await client().getBoards();
    const board = boards.find((item) => item.id === boardId);
    if (!board) throw new PlankaError('Ese tablero no está disponible.', { kind: 'not-found', status: 404 });
    setProjectBoard(directory, boardId);
    return { directory, pinned: boardId, boardName: board.name };
  },

  'DELETE /project-board': async () => {
    const directory = currentProject();
    const pin = pinForDirectory(directory);
    if (pin.key) setProjectBoard(pin.key, '');
    else if (directory) setProjectBoard(directory, '');
    return { directory, pinned: '', pinnedAt: '' };
  },

  'GET /card': async (_body, url) => {
    requireConnected();
    const id = url.searchParams.get('id');
    if (!id) throw new PlankaError('Falta el id de la tarjeta.', { kind: 'validation' });
    const config = readConfig();
    const boardId = await boardIdOf(config);
    const board = await getSnapshot({ boardId, fresh: true });
    const card = flattenCards(board).find((item) => item.id === String(id));
    if (!card) throw new PlankaError('Esa tarjeta ya no existe en Planka.', { kind: 'not-found', status: 404 });
    return { card, askedAt: Date.now() };
  },

  'GET /search': async (_body, url) => {
    requireConnected();
    const snapshot = await getSnapshot();
    const query = url.searchParams.get('q') || '';
    return {
      query,
      cards: searchCards(snapshot, query).map((card) => ({
        id: card.id,
        name: card.name,
        description: card.description,
        listId: card.listId,
        labels: card.labels,
      })),
    };
  },

  'POST /card': async (body) => {
    requireConnected();
    const listId = String(body.listId || '');
    const name = String(body.name || '').trim();
    if (!listId || !name) throw new PlankaError('La tarjeta necesita columna y título.', { kind: 'validation' });
    const config = readConfig();
    const boardId = await boardIdOf(config);
    const item = await client().createCard(listId, name, boardId, {
      description: body.description,
      dueDate: body.dueDate,
    });
    invalidate();
    return { card: item };
  },

  'PATCH /card': async (body) => {
    requireConnected();
    const id = String(body.id || '');
    if (!id) throw new PlankaError('Falta el id de la tarjeta.', { kind: 'validation' });
    const config = readConfig();
    const boardId = await boardIdOf(config);
    const item = await client().updateCard(id, body, boardId);
    invalidate();
    return { card: item };
  },

  'PATCH /list': async (body) => {
    requireConnected();
    const id = String(body.id || '');
    const name = String(body.name || '').trim();
    if (!id || !name) throw new PlankaError('La columna necesita id y nombre.', { kind: 'validation' });
    const item = await client().renameList(id, name);
    invalidate();
    return { list: item };
  },

  // Creates the default columns that are missing (IDEAS, EN PROGRESO, HECHO).
  // Safe to repeat: existing columns are left alone.
  'POST /lists/default': async (body) => {
    const config = requireConnected();
    const boardId = String(body.boardId || '') || (await boardIdOf(config));
    const result = await ensureListsOnce(boardId);
    invalidate();
    const snapshot = await getSnapshot({ boardId, fresh: true });
    return {
      created: result.created.length,
      names: result.created.map((list) => list.name),
      snapshot: snapshotView(snapshot),
    };
  },

  'POST /card/move': async (body) => {
    requireConnected();
    const id = String(body.id || '');
    const listId = String(body.listId || '');
    if (!id || !listId) throw new PlankaError('Faltan la tarjeta o la columna.', { kind: 'validation' });
    const config = readConfig();
    const boardId = await boardIdOf(config);
    const before = await getSnapshot({ boardId, fresh: true }).catch(() => null);
    const beforeCard = before ? flattenCards(before).find((card) => card.id === id) : null;
    const workList = before ? workListFor(before) : null;
    const item = await client().moveCard(id, listId, Number.isInteger(body.index) ? body.index : undefined, boardId);
    invalidate();
    const snapshot = await getSnapshot({ boardId }).catch(() => null);
    if (snapshot?.doneListId === listId) releaseDoneLink(id);
    else clearClosePending(id);

    let sessionId = '';
    let needsMapping = false;
    let manual = false;
    let linked = false;
    let autoPending = false;
    let sent = false;
    let reused = false;
    let sessionError = '';

    if (workList && listId === workList.id && beforeCard?.listId !== workList.id) {
      const existing = getLink(id);
      if (existing) {
        reused = true;
        sessionId = existing.sessionId;
        const project = getBoardProject(boardId);
        if (project?.autoSession === true) {
          try {
            const result = await startCardFromStatus(id);
            sent = result.sent === true;
            if (result.sessionError) sessionError = result.sessionError;
          } catch (error) {
            sessionError = error.message;
          }
        }
      } else {
        const project = getBoardProject(boardId);
        if (!project) {
          needsMapping = true;
        } else if (project.autoSession !== true) {
          // Manual mode opens no session by itself. The person moved the card
          // from the session they are working in, so that is the one the card
          // points at; without it the Work Status would say "sin sesión".
          const current = String(body.sessionId || '').trim();
          if (current) {
            setLink(id, current, {
              boardId,
              title: beforeCard?.name || item?.name || '',
              sessionTitle: String(body.sessionTitle || '').trim() || current,
            });
            linked = true;
          } else {
            manual = true;
          }
        } else {
          autoPending = true;
        }
      }
    }

    return {
      card: item,
      sessionId,
      linked,
      needsMapping,
      manual,
      autoPending,
      sent,
      reused,
      sessionError,
      project: getBoardProject(boardId)?.name || '',
    };
  },

  'POST /card/back': async (body) => {
    requireConnected();
    const cardId = String(body.cardId || '');
    if (!cardId) throw new PlankaError('Falta la tarjeta.', { kind: 'validation' });
    const config = readConfig();
    const boardId = await boardIdOf(config);
    const snapshot = await getSnapshot({ boardId, fresh: true });
    const workList = workListFor(snapshot);
    const backlog = snapshot.lists.find(
      (list) => list.id !== workList?.id && list.id !== snapshot.doneListId,
    );
    if (!backlog) throw new PlankaError('Este tablero no tiene una lista de ideas.', { kind: 'validation' });
    const card = flattenCards(snapshot).find((entry) => entry.id === cardId);
    if (!card) throw new PlankaError('Esa tarjeta ya no existe.', { kind: 'not-found', status: 404 });
    const link = getLink(cardId);
    const stopped = await releaseCard(
      cardId,
      link,
      `La tarjeta «${card.name}» vuelve a IDEAS. No la trabajes más; deja las demás del lote como están.`,
    );
    await client().moveCard(card.id, backlog.id, 0, boardId);
    invalidate();
    return { ok: true, list: backlog.name, stopped };
  },

  'POST /session/start': async (body) => {
    requireConnected();
    const cardId = String(body.cardId || '');
    if (!cardId) throw new PlankaError('Falta la tarjeta.', { kind: 'validation' });
    return startCardFromStatus(cardId, { forceSession: true });
  },

  'POST /session/stop': async (body) => {
    requireConnected();
    const sessionId = String(body.sessionId || '');
    if (!sessionId) throw new PlankaError('Falta la sesión.', { kind: 'validation' });
    if (!serviceHost) throw new PlankaError('El servicio no puede controlar sesiones en este host.', { kind: 'api' });
    const result = await serviceHost.sessions.stop(sessionId);
    pendingCloses.delete(sessionId);
    return result;
  },

  // Closes the sessions of the cards already in HECHO, only when the person
  // asks for it. Moving a card to HECHO no longer closes anything.
  'POST /sessions/close-done': async () => {
    requireConnected();
    const config = readConfig();
    const boardId = await boardIdOf(config);
    const snapshot = await getSnapshot({ boardId, fresh: true });
    const doneList = snapshot.lists.find((list) => list.id === snapshot.doneListId);
    if (!doneList) return { count: 0 };
    let count = 0;
    let pending = 0;
    // Several cards can point at the same OpenChamber session; ask it once.
    const seen = new Set();
    for (const card of doneList.cards) {
      const link = getLink(card.id);
      if (!link || seen.has(link.sessionId)) continue;
      seen.add(link.sessionId);
      if (await triggerClose(card.id)) count += 1;
      else pending += 1;
    }
    return { count, pending };
  },

  'POST /card/complete': async (body) => {
    requireConnected();
    const id = String(body.id || '');
    if (!id) throw new PlankaError('Falta el id de la tarjeta.', { kind: 'validation' });
    const config = readConfig();
    const boardId = await boardIdOf(config);
    const result = await client().completeCard(id, boardId);
    invalidate();
    releaseDoneLink(id);
    return result;
  },

  'POST /card/pending': async (body) => {
    requireConnected();
    const id = String(body.id || '');
    if (!id) throw new PlankaError('Falta el id de la tarjeta.', { kind: 'validation' });
    const pending = body.pending !== false;
    markPendingDelete(id, pending);
    return { ok: true, pending };
  },

  'DELETE /card': async (body) => {
    requireConnected();
    const id = String(body.id || '');
    if (!id) throw new PlankaError('Falta el id de la tarjeta.', { kind: 'validation' });
    markPendingDelete(id, false);
    const link = getLink(id);
    await releaseCard(
      id,
      link,
      `La tarjeta «${link?.title || ''}» se ha eliminado. No la trabajes más; sigue con las demás del lote.`,
    );
    await client().deleteCard(id);
    invalidate();
    return { ok: true };
  },

  'POST /board': async (body) => {
    requireConnected();
    const boardId = String(body.boardId || '');
    if (!boardId) throw new PlankaError('Elige un tablero.', { kind: 'validation' });
    const boards = await client().getBoards();
    const board = boards.find((item) => item.id === boardId);
    if (!board) throw new PlankaError('Ese tablero no está disponible.', { kind: 'not-found', status: 404 });
    saveConfig({ boardId: board.id, boardName: board.name });
    invalidate();
    return snapshotView(await getSnapshot({ boardId, fresh: true }));
  },

  // Creates a Planka board (and its project, when the person does not have one)
  // together with the three default columns, then selects it.
  'POST /board/create': async (body) => {
    const config = requireConnected();
    if (config.source === 'local') {
      throw new PlankaError('El tablero local ya existe y es único.', { kind: 'validation' });
    }
    const name = String(body.name || '').trim();
    if (!name) throw new PlankaError('Escribe un nombre para el tablero.', { kind: 'validation' });
    let projectId = String(body.projectId || '');
    let project = null;
    if (!projectId) {
      const projectName = String(body.projectName || '').trim();
      if (!projectName) {
        throw new PlankaError('Elige un proyecto de Planka o escribe uno nuevo.', { kind: 'validation' });
      }
      project = await client().createProject(projectName);
      projectId = project.id;
    }
    const siblings = (await client().getBoards()).filter((board) => board.projectId === projectId);
    const position =
      siblings.reduce((max, board) => Math.max(max, Number(board.position) || 0), 0) + 65536;
    const board = await client().createBoard(name, projectId, position);
    let columns = 0;
    let columnsError = '';
    try {
      columns = (await ensureListsOnce(board.id)).created.length;
    } catch (error) {
      columnsError = error.message;
    }
    saveConfig({ boardId: board.id, boardName: board.name });
    invalidate();
    const snapshot = await getSnapshot({ boardId: board.id, fresh: true });
    const boards = await client().getBoards().catch(() => []);
    return {
      board,
      project,
      columns,
      columnsError,
      boards,
      snapshot: snapshotView(snapshot),
    };
  },

  'POST /checklist': async (body) => {
    requireConnected();
    const cardId = String(body.cardId || '');
    const name = String(body.name || 'Checklist').trim();
    if (!cardId) throw new PlankaError('Falta la tarjeta.', { kind: 'validation' });
    const config = readConfig();
    const boardId = await boardIdOf(config);
    const tasks = Array.isArray(body.tasks) ? body.tasks : [];
    const result = await client().addChecklist(cardId, name, boardId, tasks);
    invalidate();
    return result;
  },

  'POST /task': async (body) => {
    const config = requireConnected();
    const taskListId = String(body.taskListId || '');
    const name = String(body.name || '').trim();
    if (!taskListId || !name) throw new PlankaError('La tarea necesita checklist y nombre.', { kind: 'validation' });
    const boardId = await boardIdOf(config);
    const item = await client().addTask(taskListId, name, boardId);
    invalidate();
    return { task: item };
  },

  'PATCH /task': async (body) => {
    requireConnected();
    const id = String(body.id || '');
    if (!id) throw new PlankaError('Falta el id de la tarea.', { kind: 'validation' });
    const item = await client().checkTask(id, body.isCompleted);
    invalidate();
    return { task: item };
  },

  'POST /label': async (body) => {
    requireConnected();
    const cardId = String(body.cardId || '');
    const labelId = String(body.labelId || '');
    if (!cardId || !labelId) throw new PlankaError('Faltan la tarjeta o la etiqueta.', { kind: 'validation' });
    const config = readConfig();
    const boardId = await boardIdOf(config);
    const added = await client().toggleLabel(cardId, labelId, boardId);
    invalidate();
    return { added };
  },

  'DELETE /label': async (body) => {
    requireConnected();
    const cardId = String(body.cardId || '');
    const labelId = String(body.labelId || '');
    if (!cardId || !labelId) throw new PlankaError('Faltan la tarjeta o la etiqueta.', { kind: 'validation' });
    const config = readConfig();
    const boardId = await boardIdOf(config);
    await client().removeLabel(cardId, labelId, boardId);
    invalidate();
    return { ok: true };
  },

  // Attachments live in Planka. The local board is one JSON file and does not
  // hold binaries, so it says so instead of pretending to save a photo.
  'GET /attachment': async (_body, url) => {
    const config = requireConnected();
    if (config.source === 'local') {
      throw new PlankaError('Los adjuntos necesitan una conexión con Planka.', { kind: 'unsupported' });
    }
    const id = String(url.searchParams.get('id') || '');
    if (!id) throw new PlankaError('Falta el adjunto.', { kind: 'validation' });
    const boardId = await boardIdOf(config);
    const snapshot = await getSnapshot({ boardId });
    const attachment = snapshot.lists
      .flatMap((list) => list.cards)
      .flatMap((card) => card.attachments || [])
      .find((item) => item.id === id);
    if (!attachment) {
      throw new PlankaError('Ese adjunto ya no existe.', { kind: 'not-found', status: 404 });
    }
    if (attachment.type !== 'file') {
      throw new PlankaError('Ese adjunto es un enlace.', { kind: 'unsupported' });
    }
    const size = url.searchParams.get('size') || 'full';
    const path =
      size === '360'
        ? attachment.thumbnailPath || attachment.path
        : size === '720'
          ? attachment.previewPath || attachment.path
          : attachment.path;
    if (!path) throw new PlankaError('Ese adjunto no tiene archivo.', { kind: 'not-found', status: 404 });
    const file = await client().readAttachmentFile(path);
    return {
      mime: file.mime || attachment.mime || 'application/octet-stream',
      size: file.buffer.length,
      data: file.buffer.toString('base64'),
    };
  },

  'POST /attachment': async (body) => {
    const config = requireConnected();
    if (config.source === 'local') {
      throw new PlankaError('Los adjuntos necesitan una conexión con Planka.', { kind: 'unsupported' });
    }
    const cardId = String(body.cardId || '');
    if (!cardId) throw new PlankaError('Falta la tarjeta del adjunto.', { kind: 'validation' });
    const encoded = typeof body.data === 'string' ? body.data : '';
    if (!encoded) throw new PlankaError('El archivo está vacío.', { kind: 'validation' });
    const buffer = Buffer.from(encoded, 'base64');
    if (!buffer.length) throw new PlankaError('El archivo está vacío.', { kind: 'validation' });
    if (buffer.length > MAX_ATTACHMENT_BYTES) {
      throw new PlankaError('El archivo supera los 12 MB.', { kind: 'validation', status: 413 });
    }
    const boardId = await boardIdOf(config);
    const snapshot = await getSnapshot({ boardId });
    if (!flattenCards(snapshot).some((card) => card.id === cardId)) {
      throw new PlankaError('Esa tarjeta ya no existe en Planka.', { kind: 'not-found', status: 404 });
    }
    const item = await client().uploadAttachment(cardId, {
      name: body.name,
      mime: body.mime,
      buffer,
    });
    invalidate();
    return { attachment: item ? attachmentView(item) : null };
  },

  'DELETE /attachment': async (body) => {
    const config = requireConnected();
    if (config.source === 'local') {
      throw new PlankaError('Los adjuntos necesitan una conexión con Planka.', { kind: 'unsupported' });
    }
    const id = String(body.id || '');
    if (!id) throw new PlankaError('Falta el adjunto.', { kind: 'validation' });
    await client().deleteAttachment(id);
    invalidate();
    return { ok: true };
  },

  'POST /attachment/cover': async (body) => {
    const config = requireConnected();
    if (config.source === 'local') {
      throw new PlankaError('Los adjuntos necesitan una conexión con Planka.', { kind: 'unsupported' });
    }
    const cardId = String(body.cardId || '');
    if (!cardId) throw new PlankaError('Falta la tarjeta.', { kind: 'validation' });
    const item = await client().setCardCover(cardId, String(body.attachmentId || ''));
    invalidate();
    return { card: item };
  },

};

const server = http.createServer((req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (TOKEN && req.headers.authorization !== `Bearer ${TOKEN}`) {
    res.writeHead(401).end(JSON.stringify({ message: 'No autorizado.' }));
    return;
  }

  const url = new URL(req.url || '/', 'http://127.0.0.1');
  const path = url.pathname;
  const method = (req.method || 'GET').toUpperCase();
  const directory = url.searchParams.get('directory') || '';

  if (path === '/health') {
    res.writeHead(200).end('{}');
    return;
  }

  const run = async () => {
    ensureInstructions(directory);
    if (path === '/status') {
      if (method === 'POST') {
        const body = await readBody(req);
        await handleStatusAction(body);
      }
      const view = await statusView();
      res.writeHead(200).end(JSON.stringify(view));
      return;
    }
    if (path === SESSION_EVENTS_PATH && method === 'POST') {
      const body = await readBody(req);
      res.writeHead(200).end(JSON.stringify({ ok: true }));
      const request = readSessionEventRequest(JSON.stringify(body));
      if (request) {
        const directory = request.event?.project?.directory || '';
        void projectScope.run(directory, () => handleSessionEvent(request.event));
      }
      return;
    }
    const handler = routes[`${method} ${path}`];
    if (!handler) {
      res.writeHead(404).end(JSON.stringify({ message: 'Ruta no encontrada.' }));
      return;
    }
    let body = {};
    if (method !== 'GET' && method !== 'DELETE') body = await readBody(req);
    else if (method === 'DELETE') body = await readBody(req);
    const answer = await handler(body, url);
    res.writeHead(200).end(JSON.stringify(answer));
  };

  projectScope.run(directory, run).catch((error) => {
    const status = statusOf(error);
    res.writeHead(status).end(
      JSON.stringify({
        message: error instanceof Error ? error.message : 'Ha fallado la petición.',
        kind: error instanceof PlankaError ? error.kind : 'unknown',
      }),
    );
  });
});

server.listen(PORT, '127.0.0.1');


const shutdown = () => {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 1500).unref();
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
