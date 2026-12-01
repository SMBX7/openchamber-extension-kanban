import { connectHost } from '@openchamber/sdk';
import { applyHostReady } from '@openchamber/sdk/ui';
import { pinState } from '../shared/board-pin.js';
import { composerFieldHeight } from '../shared/composer.js';
import { CITATION_TEXT_MAX, citationText } from '../shared/citation.js';
import { projectForDirectory, shouldFollowBoard } from '../shared/board-follow.js';

const host = connectHost();
const root = document.querySelector('#root');



const COLUMN_TOKENS = ['var(--oc-info)', 'var(--oc-warning)', 'var(--oc-success)'];
const POLL_MS = 2500;
const TITLE_REQUIRED = 'El título no puede quedar vacío.';

const ICONS = {
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="m5 12 4.5 4.5L19 7"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  external: '<path d="M14 4h6v6M20 4 10 14"/><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/>',
  pin: '<path d="M8 3h8"/><path d="M9 3v5.5L5.5 12h13L15 8.5V3"/><path d="M12 12v9"/>',
  calendar: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/>',
  edit: '<path d="M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17v3Z"/><path d="m13.5 6.5 3 3"/>',
  trash: '<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/><path d="M10 11v5M14 11v5"/>',
  compress: '<path d="m11 17-5-5 5-5"/><path d="m18 17-5-5 5-5"/>',
  expand: '<path d="m13 7 5 5-5 5"/><path d="m6 7 5 5-5 5"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  up: '<path d="M12 19V5"/><path d="m5 12 7-7 7 7"/>',
  quote: '<path d="M16 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h3a1 1 0 0 1 1 1v1a2 2 0 0 1-2 2h-1a1 1 0 0 0-1 1v2a1 1 0 0 0 1 1h1a6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z"/><path d="M5 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h3a1 1 0 0 1 1 1v1a2 2 0 0 1-2 2H6a1 1 0 0 0-1 1v2a1 1 0 0 0 1 1h1a6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z"/>',
  sort: '<path d="M7 4v16"/><path d="m4 17 3 3 3-3"/><path d="M13 6h7M13 11h5M13 16h3"/>',
  paperclip: '<path d="M20.5 11.5 12 20a5.5 5.5 0 0 1-7.8-7.8l9-9a3.7 3.7 0 0 1 5.2 5.2l-9 9a1.85 1.85 0 0 1-2.6-2.6l8.3-8.3"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="m21 15-4.5-4.5L7 20"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.5l6.1-.9Z"/>',
  file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/>',
  download: '<path d="M12 4v11"/><path d="m7 11 5 5 5-5"/><path d="M5 20h14"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 8 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 3.6 15a1.65 1.65 0 0 0-1.51-1H2a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 3.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 8 4.6h.09A1.65 1.65 0 0 0 9.1 3.09V3a2 2 0 1 1 4 0v.09A1.65 1.65 0 0 0 15 4.6a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9v.09A1.65 1.65 0 0 0 21 10.1H21a2 2 0 1 1 0 4h-.09A1.65 1.65 0 0 0 19.4 15Z"/>',
};

const state = {
  loginSource: '',
  features: {},
  popoverMounted: false,
  surface: 'panel',
  booted: false,
  view: 'boot',
  config: null,
  boards: [],
  projects: [],
  plankaProjects: [],
  session: null,
  directory: '',
  snapshot: null,
  pinnedBoard: '',
  sessions: {},
  search: '',
  labels: new Set(),
  sheetId: '',
  sheet: null,
  settings: null,
  settingsDirty: false,
  createBoard: null,
  appearance: { style: 'neumorphism', shortcut: 'shift', columns: ['', '', ''], card: '' },
  hiddenCards: new Set(),
  pendingDelete: null,
  stoppedOnly: false,
  dragId: '',
  dragging: false,
  composerListId: '',
  attachmentCache: new Map(),
  saving: 0,
  fetching: false,
  poll: null,
  refs: null,
  bannerText: '',
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const el = (tag, className = '', text = '') => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
};

const makeIcon = (name) => {
  const span = el('span', 'icon');
  span.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ''}</svg>`;
  return span;
};

const labelColor = (name) => {
  const palette = String(name || 'label');
  let hash = 0;
  for (let index = 0; index < palette.length; index += 1) {
    hash = (hash * 31 + palette.charCodeAt(index)) % 360;
  }
  return `hsl(${hash} 58% 62%)`;
};

const startOfDay = (date) => {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
};

const dueInfo = (iso) => {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const today = startOfDay(new Date());
  const due = startOfDay(date);
  const diff = Math.round((due.getTime() - today.getTime()) / 86400000);
  let label;
  if (diff < 0) label = 'Atrasada';
  else if (diff === 0) label = 'Hoy';
  else if (diff === 1) label = 'Mañana';
  else label = date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  return { label, late: diff < 0, due };
};

const formatSize = (bytes) => {
  const value = Number(bytes);
  if (!Number.isFinite(value) || value <= 0) return '';
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${Math.round(value / 1024)} KB`;
  return `${(value / (1024 * 1024)).toFixed(value < 10 * 1024 * 1024 ? 1 : 0)} MB`;
};

// The panel never receives a URL it can load: Planka needs the access token, so
// the service reads the file and hands it over as base64. Thumbnails are cached
// because the board repaints every couple of seconds; full files are not.
const attachmentDataUrl = async (attachment, size = '360') => {
  const key = `${attachment.id}:${size}`;
  const cacheable = size !== 'full';
  if (cacheable && state.attachmentCache.has(key)) return state.attachmentCache.get(key);
  const answer = await api(
    'GET',
    `/attachment?id=${encodeURIComponent(attachment.id)}&size=${encodeURIComponent(size)}`,
  );
  const url = `data:${answer.mime || attachment.mime || 'application/octet-stream'};base64,${answer.data}`;
  if (cacheable) {
    if (state.attachmentCache.size > 120) state.attachmentCache.clear();
    state.attachmentCache.set(key, url);
  }
  return url;
};

const forgetAttachmentCache = (id) => {
  for (const key of [...state.attachmentCache.keys()]) {
    if (key.startsWith(`${id}:`)) state.attachmentCache.delete(key);
  }
};

const MAX_UPLOAD_BYTES = 12 * 1024 * 1024;
const MAX_IMAGE_EDGE = 1600;

const blobToBase64 = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      resolve(text.slice(text.indexOf(',') + 1));
    };
    reader.onerror = () => reject(new Error('No se pudo leer el archivo.'));
    reader.readAsDataURL(blob);
  });

// A phone photo is several megabytes and Planka keeps the original. Shrinking
// it in the browser keeps the upload quick without losing what the card shows.
const shrinkImage = async (file) => {
  if (!file.type.startsWith('image/')) return file;
  if (file.type === 'image/svg+xml' || file.type === 'image/gif') return file;
  if (file.size <= 1.5 * 1024 * 1024) return file;
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return file;
  }
  const edge = Math.max(bitmap.width, bitmap.height) || 1;
  const scale = Math.min(1, MAX_IMAGE_EDGE / edge);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d');
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  const png = file.type === 'image/png';
  const blob = await new Promise((resolve) =>
    canvas.toBlob(resolve, png ? 'image/png' : 'image/jpeg', 0.85),
  );
  if (!blob || blob.size >= file.size) return file;
  const extension = png ? '.png' : '.jpg';
  const name = file.name.replace(/\.[^.]+$/, '') + extension;
  return new File([blob], name, { type: blob.type });
};

const uploadAttachment = async (cardId, file) => {
  const prepared = await shrinkImage(file);
  if (!prepared.size) throw new Error('El archivo está vacío.');
  if (prepared.size > MAX_UPLOAD_BYTES) throw new Error('El archivo supera los 12 MB.');
  const data = await blobToBase64(prepared);
  const answer = await api('POST', '/attachment', {
    cardId,
    name: prepared.name || file.name || 'Adjunto',
    mime: prepared.type || 'application/octet-stream',
    data,
  });
  return answer.attachment;
};

const parseBody = (text) => {
  try {
    return JSON.parse(text || '{}');
  } catch {
    return {};
  }
};

// The guest service cannot see the active project, so every request carries it.
const withDirectory = (path) => {
  if (!state.directory) return path;
  const separator = path.includes('?') ? '&' : '?';
  return `${path}${separator}directory=${encodeURIComponent(state.directory)}`;
};

const api = async (method, path, body) => {
  let result;
  try {
    result = await host.serviceRequest({
      method,
      path: withDirectory(path),
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    const wrapped = new Error(
      error?.code === 'NO_SERVICE'
        ? 'El servicio de Kanban no está disponible.'
        : 'No se puede hablar con el servicio de Kanban.',
    );
    wrapped.kind = 'service';
    throw wrapped;
  }
  const data = parseBody(result.body);
  if (result.status >= 200 && result.status < 300) return data;
  const error = new Error(data.message || `Kanban ha respondido ${result.status}.`);
  error.kind = data.kind || 'api';
  error.status = result.status;
  throw error;
};

const toast = (kind, message) => {
  host.toast({ kind, message }).catch(() => {});
};

const renderPopover = (context) => {
  if (state.popoverMounted) return;
  state.popoverMounted = true;
  state.view = 'popover';
  stopPolling();
  const data = context.popover?.data || {};
  document.documentElement.dataset.style = data.style || 'neumorphism';
  document.body.classList.add('popover-surface');

  const wrap = el('div', 'popover-card');
  const head = el('div', 'popover-head');
  head.append(el('span', 'popover-dot'), el('span', 'popover-title', 'Sesión del lote'));
  const text = el('div', 'popover-text', data.name || 'Esta tarjeta');
  const where = el('div', 'popover-meta', data.project || '');
  const note = el('div', 'popover-note', 'No se abre nada hasta que lo confirmes.');
  const actions = el('div', 'popover-actions');
  const open = el('button', 'btn-mint', 'Abrir sesión');
  open.type = 'button';
  const skip = el('button', 'ghost-btn', 'Ahora no');
  skip.type = 'button';

  open.addEventListener('click', async () => {
    open.disabled = true;
    skip.disabled = true;
    open.textContent = 'Abriendo…';
    try {
      const result = await api('POST', '/session/start', { cardId: data.cardId });
      await host.close();
      if (result?.sessionId) {
        try {
          await host.openSession(result.sessionId);
        } catch {
          // The session exists; the host simply could not focus it.
        }
      }
    } catch (error) {
      note.textContent = error.message;
      note.classList.add('error');
      open.disabled = false;
      skip.disabled = false;
      open.textContent = 'Abrir sesión';
    }
  });
  skip.addEventListener('click', () => host.close());

  actions.append(open, skip);
  wrap.append(head, text, where, note, actions);
  root.replaceChildren(wrap);
};

const closeAutoBars = () => {
  for (const node of document.querySelectorAll('.auto-bar')) node.remove();
};

const showAutoBar = (cardId, name, project) => {
  closeAutoBars();
  const bar = el('div', 'undo-bar auto-bar');
  const text = el('span', 'undo-text', `¿Lanzar «${name || 'la tarjeta'}» en la sesión del lote?`);
  const open = el('button', 'undo-action', 'Lanzar');
  open.type = 'button';
  const skip = el('button', 'undo-cancel', 'Ahora no');
  skip.type = 'button';
  const progress = el('span', 'undo-progress');
  let timer = null;
  const close = () => {
    clearTimeout(timer);
    bar.remove();
  };
  open.addEventListener('click', async () => {
    close();
    try {
      const result = await api('POST', '/session/start', { cardId });
      await refresh(true);
      if (result?.sessionId) {
        toast(
          'success',
          result.reused
            ? `Sumada a la sesión del lote de ${result.project || project || 'el proyecto'}.`
            : `Sesión del lote creada en ${result.project || project || 'el proyecto'}.`,
        );
        try {
          await host.openSession(result.sessionId);
        } catch {
          toast('error', 'La sesión se creó, pero no se pudo abrir.');
        }
      }
    } catch (error) {
      toast('error', error.message);
    }
  });
  skip.addEventListener('click', close);
  bar.append(text, open, skip, progress);
  document.body.append(bar);
  timer = setTimeout(close, 15000);
};

const offerSession = (cardId, name, project, node) => {
  const rect = node?.getBoundingClientRect?.();
  const canPopover = state.features?.popovers === true && typeof host.openPopover === 'function';
  if (!canPopover) {
    showAutoBar(cardId, name, project);
    return;
  }
  host
    .openPopover({
      id: `session-${Date.now().toString(36)}`,
      anchor: rect && rect.width
        ? { x: rect.x, y: rect.y, width: rect.width, height: rect.height }
        : { x: 40, y: 40, width: 40, height: 40 },
      width: 300,
      height: 150,
      side: 'top',
      focus: true,
      data: { cardId, name: name || '', project: project || '', style: state.appearance.style || 'neumorphism' },
    })
    .catch(() => showAutoBar(cardId, name, project));
};

const removeUndoBar = () => {
  state.pendingDelete?.bar?.remove();
};

const undoDelete = () => {
  const pending = state.pendingDelete;
  if (!pending) return;
  clearTimeout(pending.timer);
  void api('POST', '/card/pending', { id: pending.card.id, pending: false }).catch(() => {});
  removeUndoBar();
  state.pendingDelete = null;
  state.hiddenCards.delete(pending.card.id);
  renderBoard();
  toast('success', 'Tarjeta restaurada.');
};

const commitPendingDelete = async () => {
  const pending = state.pendingDelete;
  if (!pending) return;
  clearTimeout(pending.timer);
  removeUndoBar();
  state.pendingDelete = null;
  try {
    await api('DELETE', '/card', { id: pending.card.id });
    state.hiddenCards.delete(pending.card.id);
    toast('success', `«${pending.card.name}» eliminada.`);
  } catch (error) {
    state.hiddenCards.delete(pending.card.id);
    toast('error', error.message);
  }
  renderBoard();
};

const queueDelete = async (card, node) => {
  if (state.pendingDelete) await commitPendingDelete();
  for (const old of document.querySelectorAll('.undo-bar')) old.remove();
  const bar = el('div', 'undo-bar');
  const progress = el('span', 'undo-progress');
  const text = el('span', 'undo-text', `«${card.name}» eliminada`);
  const action = el('button', 'undo-action', 'Deshacer');
  action.type = 'button';
  action.addEventListener('click', () => undoDelete());
  bar.append(text, action, progress);
  void api('POST', '/card/pending', { id: card.id, pending: true }).catch(() => {});
  node.classList.add('leaving');
  await sleep(140);
  state.hiddenCards.add(card.id);
  document.body.append(bar);
  const timer = setTimeout(() => {
    void commitPendingDelete();
  }, 5000);
  state.pendingDelete = { card, bar, timer };
  renderBoard();
};

const findCard = (id) => {
  const snapshot = state.snapshot;
  if (!snapshot) return null;
  for (const list of snapshot.lists) {
    const card = list.cards.find((item) => item.id === id);
    if (card) return { card, list };
  }
  return null;
};

const findList = (id) => state.snapshot?.lists.find((list) => list.id === id) || null;

const mergeCard = (serverCard) => {
  for (const list of state.snapshot?.lists || []) {
    const index = list.cards.findIndex((item) => item.id === serverCard.id);
    if (index >= 0) {
      list.cards[index] = { ...list.cards[index], ...serverCard };
      return;
    }
  }
};

const sessionActive = (cardId) => {
  const info = state.sessions?.[cardId];
  return Boolean(info && (info.state === 'trabajando' || info.state === 'esperando'));
};

const isStoppedCard = (card) => !sessionActive(card.id);

const matchesFilters = (card) => {
  const query = state.search.trim().toLowerCase();
  if (query) {
    const haystack = `${card.name}\n${card.description}`.toLowerCase();
    if (!haystack.includes(query)) return false;
  }
  if (state.labels.size > 0 && !card.labels.some((label) => state.labels.has(label.id))) return false;
  if (state.stoppedOnly) {
    if (card.listId !== state.snapshot?.workListId) return false;
    if (!isStoppedCard(card)) return false;
  }
  return true;
};


const isPaused = () =>
  state.view !== 'board' ||
  Boolean(state.sheetId) ||
  state.dragging ||
  Boolean(state.composerListId) ||
  Boolean(state.createBoard) ||
  state.saving > 0;

/* ------------------------------------------------------------------ */
/* Boot                                                                */
/* ------------------------------------------------------------------ */

host.onReady((context) => {
  state.features = context.features || {};
  state.directory = context.directory || '';
  applyHostReady(context, document.documentElement);
  if (context.surface === 'popover') {
    renderPopover(context);
    return;
  }
  state.session = context.session || null;
  state.surface = context.surface === 'page' ? 'page' : 'panel';
  if (state.booted) return;
  state.booted = true;
  void boot();
});

// The panel is mounted once and lives in the rail, so the session it saw at
// mount can be null or belong to another chat. Keep it current: linking a card
// to "this session" needs the session the person is looking at now.
host.onSession((session) => {
  state.session = session || null;
});

host.onDirectory((directory) => {
  const next = directory || '';
  if (next === state.directory) return;
  state.directory = next;
  if (!state.booted) return;
  void closeSheet();
  void followProjectBoard().then(() => refresh(true));
});

const configWithRetry = async () => {
  let lastError;
  for (let attempt = 0; attempt < 10; attempt += 1) {
    try {
      return await api('GET', '/config');
    } catch (error) {
      lastError = error;
      if (error.kind !== 'service') break;
      await sleep(400);
    }
  }
  throw lastError;
};

const loadProjects = async () => {
  try {
    const snapshot = await host.listProjects();
    state.projects = Array.isArray(snapshot?.projects) ? snapshot.projects : [];
  } catch {
    state.projects = state.projects || [];
  }
  return state.projects;
};

// The board selector narrows to the active project, so the panel needs every
// board's link at once. A failed read keeps the last known links, and an empty
// map falls back to showing every board.
const applyAppearance = () => {
  const rootEl = document.documentElement;
  const appearance = state.appearance || {};
  rootEl.dataset.style = appearance.style || 'neumorphism';
  for (let index = 0; index < 3; index += 1) {
    const color = appearance.columns?.[index];
    if (color) rootEl.style.setProperty(`--col-tone-${index}`, color);
    else rootEl.style.removeProperty(`--col-tone-${index}`);
  }
  if (appearance.card) rootEl.style.setProperty('--kanban-card-bg', appearance.card);
  else rootEl.style.removeProperty('--kanban-card-bg');
};

const loadAppearance = async () => {
  try {
    const answer = await api('GET', '/appearance');
    if (answer?.appearance) state.appearance = answer.appearance;
  } catch {
    // Theme defaults are fine when the service has no appearance yet.
  }
  applyAppearance();
};

const saveAppearance = async (patch) => {
  const next = {
    style: state.appearance.style || 'neumorphism',
    columns: state.appearance.columns.slice(),
    card: state.appearance.card,
    ...patch,
  };
  state.appearance = next;
  applyAppearance();
  try {
    const answer = await api('POST', '/appearance', next);
    if (answer?.appearance) state.appearance = answer.appearance;
  } catch (error) {
    toast('error', error.message);
  }
  applyAppearance();
  renderBoardOnly();
};

const boot = async () => {
  stopPolling();
  try {
    const config = await configWithRetry();
    state.config = config;
    state.boards = Array.isArray(config.boards) ? config.boards : [];
    state.plankaProjects = Array.isArray(config.projects) ? config.projects : [];
    if (!config.connected) {
      showLogin();
      return;
    }
    await loadProjects();
    await loadAppearance();
    await followProjectBoard();
    await loadSnapshot();
    await loadSessionStates();
    showBoard();
    void refreshPinnedBoard();
    startPolling();
  } catch (error) {
    showFatal(error.message);
  }
};

const loadSessionStates = async () => {
  try {
    const answer = await api('GET', '/sessions');
    state.sessions = answer?.sessions || {};
  } catch {
    state.sessions = state.sessions || {};
  }
};

const loadSnapshot = async () => {
  try {
    state.snapshot = await api('GET', '/snapshot?fresh=1');
  } catch (error) {
    if (error.kind === 'not-configured' || error.kind === 'auth') {
      state.snapshot = null;
      showLogin(error.message);
      return;
    }
    throw error;
  }
};

/* ------------------------------------------------------------------ */
/* Login                                                               */
/* ------------------------------------------------------------------ */

const showLogin = (message = '') => {
  state.view = 'login';
  stopPolling();
  closeSheet();
  closeSortPopover();
  const config = state.config || {};
  const wrapper = el('div', 'center');
  const card = el('div', 'login-card');
  const title = el('h1');
  title.append(makeIcon('check'), el('span', '', 'Kanban'));
  const source = state.loginSource || ((state.config || {}).source === 'local' ? 'local' : 'planka');
  const subtitle = el('p', '', source === 'local'
    ? 'Un tablero guardado en este equipo. No necesita servidor, cuenta ni red.'
    : 'Planka es la única fuente de verdad. Entra con tu cuenta para leer y editar el tablero desde aquí.');

  const toggle = el('div', 'source-toggle');
  const sourceButton = (key, label) => {
    const button = el('button', 'source-btn', label);
    button.type = 'button';
    button.setAttribute('aria-pressed', source === key ? 'true' : 'false');
    button.addEventListener('click', () => {
      state.loginSource = key;
      showLogin(message);
    });
    return button;
  };
  toggle.append(sourceButton('planka', 'Planka'), sourceButton('local', 'Local'));

  const form = el('div');
  form.style.display = 'contents';
  const emailField = el('label', 'field');
  emailField.append(el('span', '', 'Correo o usuario'));
  const email = el('input');
  email.type = 'text';
  email.autocomplete = 'username';
  email.value = config.email || '';
  email.placeholder = 'tu@correo.com';
  email.required = true;
  emailField.append(email);

  const passwordField = el('label', 'field');
  passwordField.append(el('span', '', 'Contraseña'));
  const password = el('input');
  password.type = 'password';
  password.autocomplete = 'current-password';
  password.placeholder = 'Contraseña de Planka';
  password.required = true;
  passwordField.append(password);

  const urlField = el('label', 'field');
  urlField.append(el('span', '', 'Servidor de Planka'));
  const baseUrl = el('input');
  baseUrl.type = 'url';
  baseUrl.value = config.baseUrl || 'http://127.0.0.1:3040';
  baseUrl.placeholder = 'http://127.0.0.1:3040';
  urlField.append(baseUrl);

  const errorBox = el('div', 'login-error');
  errorBox.hidden = true;
  if (message) {
    errorBox.textContent = message;
    errorBox.hidden = false;
  }

  const note = el('div', 'login-note');
  note.hidden = true;
  const noteText = el('span', '', '');
  const noteButton = el('button', '', 'Abrir Planka');
  noteButton.type = 'button';
  note.append(noteText, noteButton);

  const actions = el('div', 'login-actions');
  const submit = el('button', 'btn-mint', 'Entrar');
  submit.type = 'button';
  actions.append(submit);

  const useLocal = el('button', 'btn-mint', 'Usar tablero local');
  useLocal.type = 'button';
  useLocal.addEventListener('click', async () => {
    useLocal.disabled = true;
    useLocal.textContent = 'Preparando…';
    try {
      await api('POST', '/config', { source: 'local' });
      await boot();
    } catch (error) {
      errorBox.textContent = error.message;
      errorBox.hidden = false;
      useLocal.disabled = false;
      useLocal.textContent = 'Usar tablero local';
    }
  });

  if (source === 'local') {
    const localNote = el('p', 'login-note-text', 'Las tarjetas se guardan en un archivo local por proyecto, junto a la extensión. Las sesiones del agente funcionan igual.');
    form.append(toggle, localNote, errorBox, useLocal);
  } else {
    form.append(toggle, emailField, passwordField, urlField, errorBox, note, actions);
  }
  card.append(title, subtitle, form);

  const submitLogin = () => {
    void doLogin({ email: email.value, password: password.value, baseUrl: baseUrl.value.trim() }, submit, errorBox, note);
  };
  submit.addEventListener('click', submitLogin);
  for (const input of [email, password, baseUrl]) {
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        submitLogin();
      }
    });
  }

  noteButton.addEventListener('click', () => {
    const target = baseUrl.value.trim() || 'http://127.0.0.1:3040';
    host.openUrl(target).catch(() => {});
  });

  wrapper.append(card);
  root.replaceChildren(wrapper);
  state.refs = null;
  setTimeout(() => (source === 'local' ? useLocal.focus() : email.focus()), 30);
};

const doLogin = async (values, submit, errorBox, note) => {
  submit.disabled = true;
  submit.textContent = 'Entrando…';
  errorBox.hidden = true;
  note.hidden = true;
  try {
    const result = await api('POST', '/login', values);
    state.boards = Array.isArray(result.boards) ? result.boards : [];
    state.plankaProjects = Array.isArray(result.projects) ? result.projects : state.plankaProjects;
    state.config = {
      ...(state.config || {}),
      connected: true,
      email: values.email,
      baseUrl: values.baseUrl,
      boardId: result.boardId,
      boards: state.boards,
    };
    if (result.snapshot) state.snapshot = result.snapshot;
    else await loadSnapshot();
    await loadProjects();
    await loadAppearance();
    await loadSessionStates();
    showBoard();
    startPolling();
  } catch (error) {
    if (error.kind === 'terms') {
      noteText.textContent = error.message;
      noteButton.onclick = () => host.openUrl(values.baseUrl || 'http://127.0.0.1:3040').catch(() => {});
      note.hidden = false;
    } else if (error.kind === 'service') {
      // The service may still be starting (or restarting after a write); the
      // fresh frame will boot connected, so look once more before reporting a
      // failure.
      await sleep(1000);
      try {
        const config = await api('GET', '/config');
        if (config.connected) {
          state.config = config;
          state.boards = config.boards || [];
          state.plankaProjects = config.projects || state.plankaProjects;
          await loadProjects();
          await loadSnapshot();
          await loadSessionStates();
          showBoard();
          startPolling();
          return;
        }
      } catch {
        // Fall through to the visible error.
      }
      errorBox.textContent = error.message;
      errorBox.hidden = false;
    } else {
      errorBox.textContent = error.message;
      errorBox.hidden = false;
    }
  } finally {
    submit.disabled = false;
    submit.textContent = 'Entrar';
  }
};

/* ------------------------------------------------------------------ */
/* Board shell                                                         */
/* ------------------------------------------------------------------ */

const syncBoardOptions = () => {
  const refs = state.refs;
  if (!refs) return;
  const boards = state.boards.length
    ? state.boards
    : state.snapshot
      ? [{ id: state.snapshot.board.id, name: state.snapshot.board.name }]
      : [];
  const selected = state.snapshot?.board?.id || state.config?.boardId || '';
  const control = refs.boardSelect;
  if (control) {
    const options = boards.map((board) => ({ value: board.id, label: board.name }));
    const value = boards.some((board) => board.id === selected)
      ? selected
      : control.value || boards[0]?.id || '';
    control.update(options, value, boards.length < 2);
    control.button.title = 'Todos los tableros';
  }
  if (refs.openButton) refs.openButton.disabled = !state.snapshot?.board?.url;
};

const syncProjectChip = () => {
  const refs = state.refs;
  if (!refs?.projectChip) return;
  const mapping = state.snapshot?.project || null;
  const auto = mapping?.autoSession === true;
  const mode = mapping ? (auto ? 'Automática' : 'Manual') : 'Sin proyecto';
  refs.projectChip.textContent = mapping ? `${mapping.name} · ${mode}` : 'Sin proyecto · Asignar';
  refs.projectChip.classList.toggle('missing', !mapping);
  refs.projectChip.classList.toggle('auto', Boolean(mapping) && auto);
  refs.projectChip.setAttribute('aria-pressed', auto ? 'true' : 'false');
  refs.projectChip.title = mapping
    ? `${mapping.name} · Delegación ${mode.toLowerCase()}. Pulsa para cambiar.`
    : 'Asigna este tablero a un proyecto de OpenChamber';
};

// With a session directory the project is known, so the project selector has
// nothing to ask: the board you pick binds to that project.
const syncProjectField = () => {
  const field = state.refs?.projectField;
  if (field) field.hidden = Boolean(state.directory);
};

const syncProjectSelect = () => {
  const control = state.refs?.projectSelect;
  if (!control) return;
  const mapping = state.snapshot?.project || null;
  const options = [{ value: '', label: 'Sin proyecto' }];
  for (const project of state.projects) options.push({ value: project.id, label: project.name });
  if (mapping && !state.projects.some((project) => project.id === mapping.projectId)) {
    options.push({ value: mapping.projectId, label: mapping.name });
  }
  control.update(options, mapping?.projectId || '', state.projects.length === 0);
  control.button.title = mapping
    ? `Proyecto de las sesiones: ${mapping.name}`
    : 'Asigna un proyecto a este tablero';
};

const labeledField = (text, control) => {
  const wrap = el('label', 'labeled-field');
  wrap.append(el('span', 'labeled-field-label', text), control);
  return wrap;
};

const changeBoardProject = async (projectId) => {
  const snapshot = state.snapshot;
  if (!snapshot) return;
  const project = state.projects.find((item) => item.id === projectId) || null;
  try {
    const answer = await api('POST', '/mapping', {
      boardId: snapshot.board.id,
      projectId: project?.id || '',
      directory: project?.directory || '',
      name: project?.name || '',
      autoSession: snapshot.project?.autoSession === true,
    });
    state.snapshot.project = answer.project || null;
    toast('success', project ? `Tablero asignado a ${project.name}.` : 'Proyecto quitado del tablero.');
  } catch (error) {
    toast('error', error.message);
  }
  renderAll();
  reopenSettings();
};

const showBoard = () => {
  state.view = 'board';
  state.bannerText = '';
  closeSheet();
  if (state.surface === 'page') buildPage();
  else buildPanel();
  renderAll();
};

const setBanner = (message) => {
  state.bannerText = message;
  const banner = state.refs?.banner;
  if (!banner) return;
  if (!message) {
    banner.hidden = true;
    banner.replaceChildren();
    return;
  }
  banner.hidden = false;
  banner.replaceChildren();
  banner.append(el('span', '', message));
  const retry = el('button', '', 'Reintentar');
  retry.type = 'button';
  retry.addEventListener('click', () => void refresh(false));
  banner.append(retry);
};

const MENU_SELECTS = new Set();

const closeMenuSelects = () => {
  for (const item of MENU_SELECTS) item.close();
};

const menuSelect = ({ ariaLabel = '', options = [], value = '', onChange = () => {} }) => {
  const wrap = el('div', 'menu-select');
  const button = el('button', 'menu-select-button');
  button.type = 'button';
  button.setAttribute('aria-haspopup', 'listbox');
  button.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-label', ariaLabel);
  const label = el('span', 'menu-select-label');
  const chevron = makeIcon('chevron');
  chevron.classList.add('menu-select-chevron');
  button.append(label, chevron);
  const menu = el('div', 'menu-select-menu');
  menu.hidden = true;
  menu.setAttribute('role', 'listbox');
  wrap.append(button, menu);

  let currentOptions = options;
  let currentValue = value;
  let disabled = false;
  let signature = '';

  const render = () => {
    const found = currentOptions.find((option) => option.value === currentValue);
    label.textContent = found?.label || currentOptions[0]?.label || 'Selecciona…';
    button.disabled = disabled;
    menu.replaceChildren();
    for (const option of currentOptions) {
      const item = el('button', 'menu-select-option', option.label);
      item.type = 'button';
      item.dataset.value = option.value;
      item.setAttribute('role', 'option');
      item.setAttribute('aria-selected', option.value === currentValue ? 'true' : 'false');
      item.addEventListener('click', (event) => {
        event.stopPropagation();
        currentValue = option.value;
        render();
        close();
        onChange(option.value);
      });
      menu.append(item);
    }
  };

  const close = () => {
    if (menu.hidden) return;
    menu.hidden = true;
    button.setAttribute('aria-expanded', 'false');
  };

  const open = () => {
    if (disabled) return;
    closeMenuSelects();
    menu.hidden = false;
    button.setAttribute('aria-expanded', 'true');
  };

  button.addEventListener('click', (event) => {
    event.stopPropagation();
    if (menu.hidden) open();
    else close();
  });
  menu.addEventListener('click', (event) => event.stopPropagation());

  const item = {
    wrap,
    button,
    menu,
    close,
    get value() {
      return currentValue;
    },
    update(nextOptions, nextValue, nextDisabled = false) {
      const nextSignature = `${JSON.stringify(nextOptions)}|${nextValue}|${nextDisabled}`;
      if (nextSignature === signature) return;
      signature = nextSignature;
      currentOptions = nextOptions || [];
      currentValue = nextValue || '';
      disabled = Boolean(nextDisabled);
      render();
    },
  };
  MENU_SELECTS.add(item);
  render();
  return item;
};

document.addEventListener('click', () => closeMenuSelects());
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeMenuSelects();
});

/* ------------------------------------------------------------------ */
/* New board                                                           */
/* ------------------------------------------------------------------ */

const closeCreateBoard = (force = false) => {
  const dialog = state.createBoard;
  if (!dialog) return;
  if (!force && state.saving > 0) return;
  dialog.backdrop.remove();
  dialog.sheet.remove();
  state.createBoard = null;
};

const openCreateBoard = () => {
  if (state.createBoard) closeCreateBoard(true);
  const backdrop = el('div', 'sheet-backdrop open');
  const sheet = el('aside', 'sheet create-sheet open');
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-modal', 'true');
  sheet.setAttribute('aria-label', 'Crear tablero');

  const head = el('div', 'sheet-head');
  const title = el('div', 'settings-title', 'Nuevo tablero');
  const close = el('button', 'icon-btn');
  close.type = 'button';
  close.title = 'Cerrar';
  close.setAttribute('aria-label', 'Cerrar');
  close.append(makeIcon('close'));
  head.append(title, close);

  const scroll = el('div', 'sheet-scroll');
  const section = el('section', 'settings-section');
  section.append(el('div', 'settings-heading', 'Tablero de Planka'));

  const nameField = el('label', 'field');
  nameField.append(el('span', '', 'Nombre'));
  const nameInput = el('input');
  nameInput.type = 'text';
  nameInput.placeholder = 'Mi tablero';
  nameInput.maxLength = 128;
  nameField.append(nameInput);

  const projectField = el('label', 'field');
  projectField.append(el('span', '', 'Proyecto de Planka'));
  const projectSelect = el('select');
  projectSelect.append(new Option('Proyecto nuevo…', ''));
  for (const project of state.plankaProjects) {
    projectSelect.append(new Option(project.name, project.id));
  }
  projectField.append(projectSelect);

  const newProjectField = el('label', 'field');
  newProjectField.append(el('span', '', 'Nombre del proyecto nuevo'));
  const projectInput = el('input');
  projectInput.type = 'text';
  projectInput.placeholder = 'Mi proyecto';
  projectInput.maxLength = 128;
  newProjectField.append(projectInput);

  const note = el(
    'p',
    'settings-note',
    'Se crearán las columnas IDEAS, EN PROGRESO y HECHO, y quedarás en el tablero nuevo.',
  );
  const error = el('p', 'settings-note warning');
  error.hidden = true;

  const syncProjectField = () => {
    newProjectField.hidden = Boolean(projectSelect.value);
  };
  projectSelect.addEventListener('change', syncProjectField);

  const actions = el('div', 'settings-actions');
  const cancel = el('button', 'ghost-btn', 'Cancelar');
  cancel.type = 'button';
  const submit = el('button', 'btn-mint', 'Crear tablero');
  submit.type = 'button';
  actions.append(cancel, submit);

  section.append(nameField, projectField, newProjectField, note, error, actions);
  scroll.append(section);
  sheet.append(head, scroll);
  root.append(backdrop, sheet);
  state.createBoard = { backdrop, sheet };
  syncProjectField();

  let creating = false;
  const create = async () => {
    if (creating) return;
    const name = nameInput.value.trim();
    const projectId = projectSelect.value;
    const projectName = projectId ? '' : projectInput.value.trim();
    error.hidden = true;
    if (!name) {
      error.textContent = 'Escribe un nombre para el tablero.';
      error.hidden = false;
      nameInput.focus();
      return;
    }
    if (!projectId && !projectName) {
      error.textContent = 'Elige un proyecto de Planka o escribe uno nuevo.';
      error.hidden = false;
      projectInput.focus();
      return;
    }
    state.saving += 1;
    creating = true;
    submit.disabled = true;
    cancel.disabled = true;
    submit.textContent = 'Creando…';
    try {
      const answer = await api('POST', '/board/create', { name, projectId, projectName });
      state.boards = Array.isArray(answer?.boards) && answer.boards.length ? answer.boards : state.boards;
      state.config = {
        ...state.config,
        boardId: answer?.board?.id || state.config?.boardId,
        boardName: answer?.board?.name || state.config?.boardName,
      };
      if (answer?.snapshot) state.snapshot = answer.snapshot;
      if (answer?.project && !state.plankaProjects.some((project) => project.id === answer.project.id)) {
        state.plankaProjects = [...state.plankaProjects, answer.project];
      }
      state.saving -= 1;
      creating = false;
      closeCreateBoard(true);
      if (answer?.columnsError) {
        toast('error', `Tablero creado, pero no se pudieron crear las columnas: ${answer.columnsError}`);
      } else {
        toast('success', `Tablero «${answer?.board?.name || name}» creado con ${answer?.columns || 0} columnas.`);
      }
      renderAll();
    } catch (nextError) {
      state.saving -= 1;
      creating = false;
      submit.disabled = false;
      cancel.disabled = false;
      submit.textContent = 'Crear tablero';
      error.textContent = nextError.message;
      error.hidden = false;
    }
  };

  submit.addEventListener('click', () => void create());
  cancel.addEventListener('click', () => closeCreateBoard());
  close.addEventListener('click', () => closeCreateBoard());
  backdrop.addEventListener('click', () => closeCreateBoard());
  for (const input of [nameInput, projectInput]) {
    input.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      void create();
    });
  }
  requestAnimationFrame(() => nameInput.focus());
};

// The board the agent uses for this session's project lives in the header, not
// in settings: pinning is a per-project decision you make while looking at the
// board. `paintPin` is replaced on every build so the state follows the board.
let paintPin = () => {};

const refreshPinnedBoard = async () => {
  try {
    const answer = await api('GET', '/project-board');
    state.pinnedBoard = answer?.pinned || '';
  } catch {
    // Without the answer the pin still works: it reads the state on click.
    state.pinnedBoard = state.pinnedBoard || '';
  }
  paintPin();
};

// The board follows the project of the session: the panel shows the board that
// project pinned (or its only board) and never guesses between several.
const followProjectBoard = async () => {
  if (!state.directory) return false;
  let answer;
  try {
    answer = await api('GET', '/project-board');
  } catch {
    return false;
  }
  state.pinnedBoard = answer?.pinned || '';
  const follow = shouldFollowBoard({
    resolved: answer?.resolved,
    current: state.snapshot?.board?.id || state.config?.boardId || '',
    boards: state.boards,
  });
  if (!follow) {
    paintPin();
    return false;
  }
  await switchBoard(answer.resolved);
  return true;
};

const boardControl = (boardSelect) => {
  const wrap = el('div', 'board-control');
  wrap.append(boardSelect.wrap);

  const projectOf = () => projectForDirectory(state.projects, state.directory);
  const pin = el('button', 'board-pin');
  pin.type = 'button';
  const pinIcon = el('span', 'board-pin-icon');
  const pinText = el('span', 'board-pin-text');
  pin.append(pinIcon, pinText);
  const paintIcon = (name) => {
    if (pinIcon.dataset.icon === name) return;
    pinIcon.dataset.icon = name;
    pinIcon.innerHTML = `<span class="icon"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ''}</svg></span>`;
  };
  const paint = () => {
    const next = pinState({
      pinned: state.pinnedBoard,
      boardId: state.snapshot?.board?.id || '',
      project: projectOf()?.name || '',
    });
    pin.hidden = next.hidden;
    pin.classList.toggle('is-pinned', next.pinned);
    pin.setAttribute('aria-pressed', next.pinned ? 'true' : 'false');
    pin.disabled = next.disabled;
    pin.title = next.label;
    pin.setAttribute('aria-label', next.label);
    paintIcon(next.pinned ? 'check' : 'pin');
    if (pinText.textContent !== next.text) pinText.textContent = next.text;
  };
  pin.addEventListener('click', async () => {
    const boardId = state.snapshot?.board?.id || '';
    const project = projectOf();
    if (!boardId || !project) return;
    const pinned = state.pinnedBoard === boardId;
    pin.disabled = true;
    try {
      if (pinned) {
        await api('DELETE', '/project-board', {});
        state.pinnedBoard = '';
        toast('success', 'Tablero desvinculado del proyecto.');
      } else {
        await api('POST', '/mapping', {
          boardId,
          projectId: project.id,
          directory: project.directory,
          name: project.name,
          autoSession: state.snapshot?.project?.autoSession === true,
        });
        const answer = await api('POST', '/project-board', { boardId });
        state.pinnedBoard = answer?.pinned || boardId;
        toast('success', `Tablero vinculado a ${project.name}.`);
      }
      await refresh(true);
    } catch (error) {
      toast('error', error.message);
    }
    paint();
  });
  paintPin = paint;

  if ((state.config?.source || 'planka') !== 'local') {
    const create = el('button', 'icon-btn board-add');
    create.type = 'button';
    create.title = 'Crear tablero en Planka';
    create.setAttribute('aria-label', 'Crear tablero en Planka');
    create.append(makeIcon('plus'));
    create.addEventListener('click', () => openCreateBoard());
    wrap.append(create);
  }
  wrap.append(pin);
  return wrap;
};

const buildPage = () => {
  const app = el('div', 'app');
  const topbar = el('div', 'topbar');
  const brand = el('div', 'brand');
  brand.append(el('span', 'brand-dot'), el('span', '', 'Kanban'), el('span', 'brand-sub', 'Planka'));

  const boardSelect = menuSelect({
    ariaLabel: 'Tablero',
    onChange: (value) => void chooseBoard(value),
  });

  const projectSelect = menuSelect({
    ariaLabel: 'Proyecto del tablero',
    onChange: (value) => void changeBoardProject(value),
  });

  const projectChip = el('button', 'project-chip');
  projectChip.type = 'button';
  projectChip.title = 'Cambiar delegación manual o automática';
  projectChip.addEventListener('click', () => {
    const mapping = state.snapshot?.project;
    if (!mapping) {
      openSettings();
      return;
    }
    void changeAutoMode(mapping.autoSession !== true);
  });

  const stoppedChip = el('button', 'quick-filter');
  stoppedChip.type = 'button';
  stoppedChip.title = 'Ver solo tarjetas en progreso sin sesión o con la sesión parada';
  stoppedChip.addEventListener('click', () => toggleStopped());

  const settingsButton = el('button', 'icon-btn');
  settingsButton.type = 'button';
  settingsButton.title = 'Ajustes de Kanban';
  settingsButton.setAttribute('aria-label', 'Ajustes de Kanban');
  settingsButton.append(makeIcon('settings'));
  settingsButton.addEventListener('click', () => openSettings());

  const searchWrap = el('div', 'field-wrap');
  const searchInput = el('input', 'search-input');
  searchInput.type = 'search';
  searchInput.placeholder = 'Buscar por título o descripción';
  searchInput.setAttribute('aria-label', 'Buscar tarjetas');
  searchInput.addEventListener('input', () => {
    state.search = searchInput.value;
    renderBoard();
  });
  searchWrap.append(makeIcon('search'), searchInput);

  const labelFilters = el('div', 'label-filters');
  labelFilters.setAttribute('aria-label', 'Filtrar por etiqueta');

  const spacer = el('div', 'toolbar-spacer');

  const openButton = el('button', 'ghost-btn');
  openButton.type = 'button';
  openButton.append(makeIcon('external'), el('span', '', 'Abrir en Planka'));
  openButton.addEventListener('click', () => {
    const url = state.snapshot?.board?.url;
    if (url) host.openUrl(url).catch(() => {});
  });

  const projectField = labeledField('Proyecto', projectSelect.wrap);
  topbar.append(
    brand,
    projectField,
    labeledField('Tablero', boardControl(boardSelect)),
    projectChip,
    stoppedChip,
    settingsButton,
    searchWrap,
    labelFilters,
    spacer,
    openButton,
  );

  const banner = el('div', 'banner');
  banner.hidden = true;
  banner.setAttribute('role', 'status');

  const notice = el('div', 'recovery-notice');
  notice.hidden = true;

  const board = el('div', 'board');
  app.append(topbar, banner, notice, board);
  root.replaceChildren(app);
  state.refs = { board, banner, notice, boardSelect, projectSelect, projectField, projectChip, stoppedChip, settingsButton, searchInput, labelFilters, openButton };
  setBanner(state.bannerText);
};

const buildPanel = () => {
  const app = el('div', 'app panel-app');
  const topbar = el('div', 'topbar panel-topbar');
  const brand = el('div', 'brand');
  brand.append(el('span', 'brand-dot'), el('span', '', 'Kanban'));

  const boardSelect = menuSelect({
    ariaLabel: 'Tablero',
    onChange: (value) => void chooseBoard(value),
  });

  const projectSelect = menuSelect({
    ariaLabel: 'Proyecto del tablero',
    onChange: (value) => void changeBoardProject(value),
  });

  const projectChip = el('button', 'project-chip');
  projectChip.type = 'button';
  projectChip.title = 'Cambiar delegación manual o automática';
  projectChip.addEventListener('click', () => {
    const mapping = state.snapshot?.project;
    if (!mapping) {
      openSettings();
      return;
    }
    void changeAutoMode(mapping.autoSession !== true);
  });

  const stoppedChip = el('button', 'quick-filter');
  stoppedChip.type = 'button';
  stoppedChip.title = 'Ver solo tarjetas en progreso sin sesión o con la sesión parada';
  stoppedChip.addEventListener('click', () => toggleStopped());

  const settingsButton = el('button', 'icon-btn');
  settingsButton.type = 'button';
  settingsButton.title = 'Ajustes de Kanban';
  settingsButton.setAttribute('aria-label', 'Ajustes de Kanban');
  settingsButton.append(makeIcon('settings'));
  settingsButton.addEventListener('click', () => openSettings());

  const spacer = el('div', 'toolbar-spacer');

  const openButton = el('button', 'icon-btn');
  openButton.type = 'button';
  openButton.title = 'Abrir en Planka';
  openButton.setAttribute('aria-label', 'Abrir en Planka');
  openButton.append(makeIcon('external'));
  openButton.addEventListener('click', () => {
    const url = state.snapshot?.board?.url;
    if (url) host.openUrl(url).catch(() => {});
  });

  topbar.append(brand, spacer, openButton, settingsButton);

  const selectorRow = el('div', 'selector-row');
  const projectField = labeledField('Proyecto', projectSelect.wrap);
  selectorRow.append(projectField, labeledField('Tablero', boardControl(boardSelect)));

  const delegationRow = el('div', 'delegation-row');
  delegationRow.append(projectChip, stoppedChip);

  const banner = el('div', 'banner');
  banner.hidden = true;
  banner.setAttribute('role', 'status');

  const notice = el('div', 'recovery-notice');
  notice.hidden = true;

  const board = el('div', 'board panel-board');
  app.append(topbar, selectorRow, delegationRow, banner, notice, board);
  root.replaceChildren(app);
  state.refs = { board, banner, notice, boardSelect, projectSelect, projectField, projectChip, stoppedChip, settingsButton, openButton };
  setBanner(state.bannerText);
};

const syncStoppedChip = () => {
  const chip = state.refs?.stoppedChip;
  if (!chip) return;
  const workList = state.snapshot?.lists?.find((list) => list.id === state.snapshot?.workListId);
  const count = workList ? workList.cards.filter(isStoppedCard).length : 0;
  chip.replaceChildren(el('span', '', 'Paradas'), el('span', 'quick-filter-count', String(count)));
  chip.setAttribute('aria-pressed', state.stoppedOnly ? 'true' : 'false');
  chip.title = count
    ? `${count} tarjeta${count === 1 ? '' : 's'} en progreso sin sesión o parada${count === 1 ? '' : 's'}`
    : 'No hay tarjetas paradas en progreso';
};

const toggleStopped = () => {
  state.stoppedOnly = !state.stoppedOnly;
  if (state.surface === 'page') renderFilters();
  syncStoppedChip();
  renderBoard();
};

const changeAutoMode = async (enabled) => {
  const snapshot = state.snapshot;
  const mapping = snapshot?.project;
  if (!snapshot || !mapping) {
    renderAll();
    return;
  }
  try {
    const answer = await api('POST', '/mapping', {
      boardId: snapshot.board.id,
      projectId: mapping.projectId,
      directory: mapping.directory,
      name: mapping.name,
      autoSession: Boolean(enabled),
    });
    state.snapshot.project = answer.project || mapping;
    toast('success', enabled ? 'Delegación automática: pregunta antes de sumar cada tarjeta al lote y resume al terminar.' : 'Delegación manual: abres tú y pides el resumen cuando revisas; el agente deja las tarjetas para revisar.');
  } catch (error) {
    toast('error', error.message);
  }
  renderAll();
  reopenSettings();
};

const reopenSettings = () => {
  if (!state.settings) return;
  closeSettings(true);
  openSettings();
};

const closeSettings = (force = false) => {
  const settings = state.settings;
  if (!settings) return;
  if (!force && state.settingsDirty) state.settingsDirty = false;
  settings.backdrop.remove();
  settings.sheet.remove();
  state.settings = null;
};

const openSettings = () => {
  if (state.settings) closeSettings(true);
  const snapshot = state.snapshot;
  if (!snapshot) return;
  const config = state.config || {};
  const mapping = snapshot.project || null;

  const backdrop = el('div', 'sheet-backdrop open');
  const sheet = el('aside', 'sheet settings-sheet open');
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-modal', 'true');
  sheet.setAttribute('aria-label', 'Ajustes de Kanban');

  const head = el('div', 'sheet-head');
  const title = el('div', 'settings-title', 'Ajustes de Kanban');
  const close = el('button', 'icon-btn');
  close.type = 'button';
  close.title = 'Cerrar';
  close.setAttribute('aria-label', 'Cerrar ajustes');
  close.append(makeIcon('close'));
  head.append(title, close);

  const scroll = el('div', 'sheet-scroll settings-scroll');

  /* Conexión */
  const conexion = el('section', 'settings-section');
  conexion.append(el('div', 'settings-heading', 'Conexión'));
  const isLocal = (config.source || 'planka') === 'local';

  const sourceRow = el('div', 'source-toggle');
  const switchSource = async (target) => {
    try {
      await api('POST', '/config', { source: target });
      closeSettings(true);
      await boot();
      toast('success', target === 'local' ? 'Tablero local activado.' : 'Has vuelto a Planka.');
    } catch (error) {
      toast('error', error.message);
    }
  };
  const sourcePick = (key, label) => {
    const button = el('button', 'source-btn', label);
    button.type = 'button';
    button.setAttribute('aria-pressed', (isLocal ? 'local' : 'planka') === key ? 'true' : 'false');
    button.addEventListener('click', () => void switchSource(key));
    return button;
  };
  sourceRow.append(sourcePick('planka', 'Planka'), sourcePick('local', 'Local'));
  conexion.append(sourceRow);

  const sourceBox = el('div', 'settings-box');
  const connRow = el('div', 'settings-line');
  const connDot = el('span', 'col-dot');
  connDot.style.setProperty('--dot', config.connected ? 'var(--oc-success)' : 'var(--oc-error)');
  connRow.append(connDot, el('span', 'settings-line-text', isLocal
    ? 'Tablero local en este equipo'
    : (config.connected ? `${config.email || 'Planka'} en ${config.baseUrl || 'Planka'}` : 'Sin conexión con Planka')));
  sourceBox.append(connRow);

  if (isLocal) {
    sourceBox.append(el('p', 'settings-note', 'Guardado en un archivo local por proyecto, junto a la extensión. Solo se ve en este equipo.'));
    const backup = el('div', 'settings-actions');
    const downloadButton = (format, label) => {
      const button = el('button', 'ghost-btn', label);
      button.type = 'button';
      button.addEventListener('click', async () => {
        try {
          const answer = await api('POST', '/local/export', { format });
          toast('success', `Guardado en ${answer.path}`);
        } catch (error) {
          toast('error', error.message);
        }
      });
      return button;
    };
    const importInput = document.createElement('input');
    importInput.type = 'file';
    importInput.accept = '.json,application/json';
    importInput.hidden = true;
    importInput.addEventListener('change', async () => {
      const file = importInput.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        await api('POST', '/local/import', { data: text });
        toast('success', 'Tablero restaurado.');
        closeSettings(true);
        await boot();
      } catch (error) {
        toast('error', error.message);
      } finally {
        importInput.value = '';
      }
    });
    const importButton = el('button', 'ghost-btn', 'Importar copia…');
    importButton.type = 'button';
    importButton.addEventListener('click', () => importInput.click());
    backup.append(
      downloadButton('md', 'Descargar MD'),
      downloadButton('csv', 'Descargar CSV'),
      downloadButton('json', 'Copia JSON'),
      importButton,
      importInput,
    );
    sourceBox.append(backup);
    sourceBox.append(el('p', 'settings-note', 'Se guardan en tu carpeta de Descargas. MD y CSV son para leer y compartir; la copia JSON es la que se puede volver a importar.'));
  } else {
    const connActions = el('div', 'settings-actions');
    const openPlanka = el('button', 'ghost-btn', 'Abrir Planka');
    openPlanka.type = 'button';
    openPlanka.addEventListener('click', () => {
      const url = snapshot.board?.url || config.baseUrl || 'http://127.0.0.1:3040';
      host.openUrl(url).catch(() => {});
    });
    const logout = el('button', 'ghost-btn danger', 'Desconectar Planka');
    logout.type = 'button';
    logout.addEventListener('click', async () => {
      try {
        await api('POST', '/logout');
        state.config = { ...config, connected: false };
        toast('success', 'Kanban desconectado de Planka.');
        closeSettings(true);
        await boot();
      } catch (error) {
        toast('error', error.message);
      }
    });
    connActions.append(openPlanka, logout);
    sourceBox.append(connActions);
  }
  conexion.append(sourceBox);

  /* Delegación */
  const delegacion = el('section', 'settings-section');
  delegacion.append(el('div', 'settings-heading', 'Delegación'));
  delegacion.append(el('p', 'settings-note', 'Las dos usan una sesión por lote con subagentes, y la sesión no se cierra sola: queda para que la archives. En manual tú abres y pides el resumen; en automático te pregunta antes de sumar cada tarjeta y resume al terminar.'));
  const modes = el('div', 'settings-modes');
  const modeCard = (label, description, active, enabled) => {
    const button = el('button', 'mode-card');
    button.type = 'button';
    button.disabled = !enabled;
    button.setAttribute('aria-pressed', active ? 'true' : 'false');
    button.append(el('span', 'mode-card-title', label), el('span', 'mode-card-text', description));
    return button;
  };
  const manualCard = modeCard('Manual', 'Tú abres la sesión del lote con el + del Work Status; el agente trabaja y te avisa, pero no mueve la tarjeta a HECHO. Tú revisas y pides el resumen.', mapping?.autoSession !== true, Boolean(mapping));
  const autoCard = modeCard('Automática', 'El aviso pregunta antes de sumar cada tarjeta al lote. El agente revisa, mueve a HECHO y resume al terminar, sin cerrar la sesión.', mapping?.autoSession === true, Boolean(mapping));
  manualCard.addEventListener('click', () => { if (mapping?.autoSession === true) void changeAutoMode(false); });
  autoCard.addEventListener('click', () => { if (mapping?.autoSession !== true) void changeAutoMode(true); });
  modes.append(manualCard, autoCard);
  delegacion.append(modes);
  if (!mapping) delegacion.append(el('p', 'settings-note warning', 'Asigna primero un proyecto al tablero.'));

  /* Tablero del agente */
  delegacion.append(
    el(
      'p',
      'settings-note',
      'El tablero se vincula al proyecto con la pastilla de la cabecera, junto al selector de tablero. Si no vinculas ninguno y el proyecto tiene varios, el agente no toca tarjetas.',
    ),
  );

  /* Estilo */
  const estilo = el('section', 'settings-section');
  estilo.append(el('div', 'settings-heading', 'Apariencia'));
  estilo.append(el('p', 'settings-note', 'Acabado de las tarjetas, los botones y los paneles. Los colores se mantienen como están.'));
  const styleGrid = el('div', 'style-grid');
  const styleOptions = [
    ['neumorphism', 'Neumorfismo', 'Relieve suave y sombras difusas.'],
    ['glass', 'Cristal', 'Fondo translúcido con desenfoque.'],
    ['sketch', 'Sketch', 'Esquinas torcidas y trazo discontinuo, como un post-it.'],
  ];
  for (const [key, label, text] of styleOptions) {
    const option = el('button', 'style-card');
    option.type = 'button';
    option.setAttribute('aria-pressed', (state.appearance.style || 'neumorphism') === key ? 'true' : 'false');
    const preview = el('span', 'style-preview');
    preview.dataset.preview = key;
    option.append(preview, el('span', 'style-name', label), el('span', 'style-text', text));
    option.addEventListener('click', () => {
      void saveAppearance({ style: key });
      reopenSettings();
    });
    styleGrid.append(option);
  }
  estilo.append(styleGrid);


  /* Sesiones */
  const sesiones = el('section', 'settings-section');
  sesiones.append(el('div', 'settings-heading', 'Cómo funciona'));
  const sesionesBox = el('div', 'settings-box');
  const fact = (label, text) => {
    const row = el('div', 'settings-fact');
    row.append(el('b', '', label), el('span', '', text));
    return row;
  };
  sesionesBox.append(
    fact('IDEAS', 'el + de la columna crea una tarjeta. El lápiz abre la tarjeta para editar título, detalles, checklist y sesión, y para borrarla. El tic la pasa a EN PROGRESO.'),
    fact('EN PROGRESO', 'es la tarjeta actual. Al moverla queda vinculada a la sesión en la que estás. En manual abres la sesión del lote con el + del Work Status y el agente deja la tarjeta para que la revises; en automático te pregunta antes de sumar cada tarjeta y el agente la mueve a HECHO al terminar.'),
    fact('HECHO', 'la tarjeta queda terminada. El botón de la columna HECHO cierra el lote: pide el resumen de cada sesión y suelta las tarjetas; la sesión sigue abierta para que la archives.'),
    fact('Citar', 'el botón de comillas, en el panel y en el Work Status, pega en el mensaje su tablero, título, id, columna y detalles. Desde el panel deja además la tarjeta vinculada a la sesión del chat: si está en IDEAS pasa a EN PROGRESO y aparece en el Work Status. No toca una tarjeta que ya tiene sesión ni una de HECHO.'),
  );
  sesionesBox.append(el('p', 'settings-note', 'Al cerrar el lote se sueltan sus tarjetas: si vuelves a mover una, se suma al lote que siga abierto o abre uno nuevo. La sesión sigue abierta para que la archives cuando quieras.'));
  sesiones.append(sesionesBox);

  /* Avanzado */
  const avanzado = el('section', 'settings-section');
  avanzado.append(el('div', 'settings-heading', 'Avanzado'));
  const avanzadoBox = el('div', 'settings-box');
  avanzadoBox.append(el('p', 'settings-note', 'La extensión lee y escribe en la fuente que elijas: tu Planka o un tablero local guardado en este equipo. El agente usa el MCP de Kanban para:'));
  const toolChips = el('div', 'tool-chips');
  for (const name of ['crear tarjetas', 'moverlas', 'completarlas', 'editarlas', 'checklist', 'buscar', 'enlazar sesión']) {
    toolChips.append(el('span', 'tool-chip', name));
  }
  avanzadoBox.append(toolChips);
  const agentLine = el('p', 'settings-note', 'Comprobando el agente…');
  avanzadoBox.append(agentLine);
  avanzadoBox.append(el('p', 'settings-note', 'Las herramientas solo actúan cuando el agente las llama. En Planka lo ves desde cualquier dispositivo; el tablero local vive solo en este equipo.'));
  avanzado.append(avanzadoBox);

  // The agent is a plugin OpenCode loads from the installed folder, so the only
  // honest question is whether it loaded *this* build. The plugin leaves a
  // heartbeat; an old hand-written MCP entry, if there is one, is named but
  // never touched.
  void (async () => {
    try {
      const { agent } = await api('GET', '/agent');
      const state = agent?.state || 'missing';
      agentLine.classList.toggle('warning', state !== 'connected');
      if (state === 'connected') {
        agentLine.textContent = `Agente conectado (plugin ${agent.plugin?.version || agent.version}). Se recarga solo al actualizar la extensión.`;
      } else if (state === 'outdated') {
        agentLine.textContent = `El agente sigue en la versión ${agent.plugin?.version || 'anterior'} y esta extensión es la ${agent.version}. Reinicia OpenCode para que cargue la nueva.`;
      } else {
        agentLine.textContent = 'El agente todavía no ha cargado el plugin de Kanban. Reinicia OpenCode una vez; a partir de ahí cada actualización se aplica sola.';
      }
      if (agent?.legacy?.found) {
        const legacy = el(
          'p',
          'settings-note',
          `Tienes una entrada kanban de MCP que ya no se usa, en ${agent.legacy.file}. Puedes borrarla cuando quieras: no hace nada.`,
        );
        avanzadoBox.append(legacy);
      }
    } catch (error) {
      agentLine.classList.add('warning');
      agentLine.textContent = error?.message || 'No se pudo comprobar el agente.';
    }
  })();

  scroll.append(conexion, estilo, delegacion, sesiones, avanzado);

  const foot = el('div', 'sheet-foot settings-foot');
  const done = el('button', 'btn-mint', 'Listo');
  done.type = 'button';
  done.addEventListener('click', () => closeSettings(true));
  foot.append(el('span', 'settings-foot-text', 'Los cambios se guardan al elegirlos.'), done);

  sheet.append(head, scroll, foot);
  close.addEventListener('click', () => closeSettings(true));
  backdrop.addEventListener('click', () => closeSettings(true));
  root.append(backdrop, sheet);
  state.settings = { backdrop, sheet };
};

const switchBoard = async (boardId) => {
  if (!boardId) return;
  const previous = state.snapshot?.board?.id;
  if (boardId === previous) return;
  try {
    const snapshot = await api('POST', '/board', { boardId });
    state.snapshot = snapshot;
    state.config = { ...state.config, boardId, boardName: snapshot.board.name };
    renderAll();
  } catch (error) {
    if (error.kind === 'service') {
      await sleep(900);
      try {
        const config = await api('GET', '/config');
        state.config = config;
        state.boards = config.boards || [];
        state.plankaProjects = config.projects || state.plankaProjects;
        state.snapshot = await api('GET', '/snapshot?fresh=1');
        renderAll();
        return;
      } catch {
        // Fall through.
      }
    }
    toast('error', error.message);
    renderAll();
  }
};

// Picking a board while the session names its project binds the two: the board
// belongs to that project and the project pins it, so the next session shows it
// without asking. With no project the pick is only a pick.
const chooseBoard = async (boardId) => {
  if (!boardId) return;
  const project = projectForDirectory(state.projects, state.directory);
  // Bind before switching: the service resolves the board from the project, so
  // a poll landing between the two would undo the switch.
  if (project) {
    try {
      await api('POST', '/mapping', {
        boardId,
        projectId: project.id,
        directory: project.directory,
        name: project.name,
        autoSession: state.snapshot?.project?.autoSession === true,
      });
      await api('POST', '/project-board', { boardId });
      state.pinnedBoard = boardId;
      toast('success', `Tablero vinculado a ${project.name}.`);
    } catch (error) {
      toast('error', error.message);
    }
  }
  await switchBoard(boardId);
  paintPin();
  await refresh(true);
};

/* ------------------------------------------------------------------ */
/* Board rendering                                                     */
/* ------------------------------------------------------------------ */

const renderAll = () => {
  if (state.view !== 'board') return;
  syncBoardOptions();
  syncProjectSelect();
  syncProjectField();
  syncProjectChip();
  syncStoppedChip();
  paintPin();
  if (state.surface === 'page') renderFilters();
  renderRecovery();
  renderBoard();
};

const renderFilters = () => {
  const holder = state.refs?.labelFilters;
  if (!holder) return;
  holder.replaceChildren();
  const labels = state.snapshot?.labels || [];
  holder.hidden = labels.length === 0;
  for (const label of labels) {
    const chip = el('button', 'label-chip');
    chip.type = 'button';
    chip.style.setProperty('--label', labelColor(label.color || label.name));
    chip.setAttribute('aria-pressed', state.labels.has(label.id) ? 'true' : 'false');
    const dot = el('span', 'label-dot');
    chip.append(dot, el('span', '', label.name));
    chip.addEventListener('click', () => {
      if (state.labels.has(label.id)) state.labels.delete(label.id);
      else state.labels.add(label.id);
      renderFilters();
      renderBoard();
    });
    holder.append(chip);
  }
};

const cardDraggable = () => !state.search.trim() && state.labels.size === 0;

// The pencil opens the sheet; a double click on the card does the same. A title
// edit still happens only in the sheet, so it cannot move the card.
const buildCard = (card, listIndex, inProgress = false, listName = '') => {
  const node = el('article', 'card');
  node.tabIndex = 0;
  node.draggable = cardDraggable();
  node.dataset.cardId = card.id;
  node.setAttribute('role', 'button');
  node.setAttribute('aria-label', `${card.name}. Abrir tarjeta`);

  // The cover is the photo Planka picked (or the one chosen in the sheet); it
  // sits above the title, the way the board reads at a glance.
  if (card.cover?.isImage) {
    const cover = el('div', 'card-cover');
    const image = el('img');
    image.alt = '';
    image.draggable = false;
    image.loading = 'lazy';
    cover.append(image);
    node.append(cover);
    void attachmentDataUrl(card.cover, '360')
      .then((url) => {
        image.src = url;
      })
      .catch(() => cover.remove());
  }

  const actions = el('div', 'card-actions');
  node.append(actions);

  // The session dot lives in the top row, left of the pencil, and only while
  // the card is being worked: a card in DONE is finished, not in progress.
  const sessionState = inProgress ? state.sessions?.[card.id] : null;
  if (sessionState) {
    const dot = el('span', 'session-dot');
    const tone = sessionState.tone === 'success'
      ? 'var(--oc-success)'
      : sessionState.tone === 'warning'
        ? 'var(--oc-warning)'
        : 'var(--oc-muted)';
    dot.style.setProperty('--session-tone', tone);
    if (sessionState.tone === 'success') dot.classList.add('working');
    dot.title = `Sesión: ${sessionState.state}`;
    dot.setAttribute('aria-label', `Sesión: ${sessionState.state}`);
    actions.append(dot);
  }

  const title = el('div', 'card-title', card.name || 'Sin título');
  node.append(title);

  if (card.description.trim()) node.append(el('div', 'card-desc', card.description));

  const meta = el('div', 'card-meta');
  if (card.labels.length) {
    const dots = el('div', 'card-labels');
    for (const label of card.labels) {
      if (sizeTagKey(label.name)) continue;
      const dot = el('span', 'label-dot');
      dot.style.setProperty('--label', labelColor(label.color || label.name));
      dot.title = label.name;
      dots.append(dot);
    }
    if (dots.childNodes.length) meta.append(dots);
  }
  const due = dueInfo(card.dueDate);
  if (due) {
    const dueNode = el('span', `due${due.late ? ' late' : ''}`);
    dueNode.append(makeIcon('calendar'), el('span', '', due.label));
    meta.append(dueNode);
  }
  if (card.checklist.total > 0) {
    const check = el('span', 'check-mini');
    const bar = el('span', 'bar');
    const fill = el('i');
    fill.style.width = `${Math.round((card.checklist.done / card.checklist.total) * 100)}%`;
    bar.append(fill);
    check.append(bar, el('span', '', `${card.checklist.done}/${card.checklist.total}`));
    meta.append(check);
  }
  const attachmentCount = Array.isArray(card.attachments) ? card.attachments.length : 0;
  if (attachmentCount > 0) {
    const count = el('span', 'attach-mini');
    count.title = attachmentCount === 1 ? '1 adjunto' : `${attachmentCount} adjuntos`;
    count.append(makeIcon('paperclip'), el('span', '', String(attachmentCount)));
    meta.append(count);
  }
  if (meta.childNodes.length) node.append(meta);

  // The quote pastes the card's citation into the open chat and claims the card
  // for the chat's session, so it also shows up in the Work Status: a card still
  // in IDEAS moves to EN PROGRESO, as the service does on every link. It never
  // opens the sheet, and it never takes a card another session already has (a
  // cited card that is done keeps its column and its link).
  const cite = el('button', 'card-cite');
  cite.type = 'button';
  cite.title = `Citar la tarjeta ${card.name} en el chat`;
  cite.setAttribute('aria-label', `Citar la tarjeta ${card.name} en el chat`);
  cite.append(makeIcon('quote'));
  cite.addEventListener('click', async (event) => {
    event.stopPropagation();
    const boardName = state.snapshot?.board?.name || state.snapshot?.name || '';
    try {
      await host.compose({
        text: citationText(card, listName, boardName).slice(0, CITATION_TEXT_MAX),
        mode: 'append',
      });
    } catch (error) {
      toast('error', error?.message || 'No se pudo citar la tarjeta.');
      return;
    }
    const session = state.session;
    const done = Boolean(state.snapshot?.doneListId) && card.listId === state.snapshot.doneListId;
    if (!session?.id || done) {
      toast('success', 'Cita añadida al chat.');
      return;
    }
    try {
      const answer = await api('POST', '/link', {
        cardId: card.id,
        sessionId: session.id,
        sessionTitle: session.title || '',
        keepExisting: true,
      });
      if (answer?.kept) {
        toast('success', 'Cita añadida; la tarjeta ya tenía sesión.');
        return;
      }
      toast('success', 'Cita añadida; la tarjeta entra en el Work Status.');
      void refresh(true);
    } catch (error) {
      toast('error', `Cita añadida, pero no se pudo enlazar la tarjeta: ${error?.message || ''}`);
    }
  });
  const edit = el('button', 'card-edit');
  edit.type = 'button';
  edit.title = 'Editar tarjeta';
  edit.setAttribute('aria-label', `Editar la tarjeta ${card.name}`);
  edit.append(makeIcon('edit'));
  edit.addEventListener('click', (event) => {
    event.stopPropagation();
    openSheet(card.id);
  });
  actions.append(edit);
  // La cita va DEBAJO del lápiz: la columna se lee «editar / citar».
  actions.append(cite);

  const open = () => openSheet(card.id);
  node.title = 'Doble clic o el lápiz para editar la tarjeta';
  node.setAttribute('aria-label', `${card.name}. Doble clic o el lápiz para editar la tarjeta.`);
  // Editing goes through the card sheet only: no inline editor. The pencil and
  // a double click open it.
  node.addEventListener('dblclick', (event) => {
    if (event.target.closest('button')) return;
    event.preventDefault();
    open();
  });
  node.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      open();
    }
    if (event.key === 'F2') {
      event.preventDefault();
      open();
    }
  });
  node.addEventListener('dragstart', (event) => {
    state.dragging = true;
    state.dragId = card.id;
    node.classList.add('dragging');
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', card.id);
    }
  });
  node.addEventListener('dragend', () => {
    state.dragging = false;
    state.dragId = '';
    node.classList.remove('dragging');
    clearDropDecorations();
  });

  return node;
};

const clearDropDecorations = () => {
  const board = state.refs?.board;
  if (!board) return;
  for (const line of board.querySelectorAll('.drop-line')) line.remove();
  for (const column of board.querySelectorAll('.column.drop-target')) column.classList.remove('drop-target');
};

const attachDropTarget = (column, cardsEl, listId) => {
  const otherCards = () =>
    [...cardsEl.querySelectorAll('.card')].filter((node) => node.dataset.cardId !== state.dragId);

  const lineIndexAt = (event) => {
    const cards = otherCards();
    const y = event.clientY;
    let index = cards.length;
    for (let i = 0; i < cards.length; i += 1) {
      const rect = cards[i].getBoundingClientRect();
      if (y < rect.top + rect.height / 2) {
        index = i;
        break;
      }
    }
    return { cards, index };
  };

  const fullIndex = (cards, index) => {
    const list = state.snapshot?.lists.find((entry) => entry.id === listId);
    const all = list?.cards || [];
    const nextId = cards[index]?.dataset.cardId || '';
    let at = nextId ? all.findIndex((card) => card.id === nextId) : all.length;
    if (at < 0) at = all.length;
    const from = all.findIndex((card) => card.id === state.dragId);
    if (from >= 0 && from < at) at -= 1;
    return Math.max(0, at);
  };

  const showLine = (cards, index) => {
    for (const line of cardsEl.querySelectorAll('.drop-line')) line.remove();
    const line = el('div', 'drop-line');
    const before = cards[index];
    if (before) cardsEl.insertBefore(line, before);
    else if (cards.length) cards[cards.length - 1].after(line);
    else cardsEl.append(line);
  };

  const onDragOver = (event) => {
    if (!state.dragId) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
    column.classList.add('drop-target');
    const { cards, index } = lineIndexAt(event);
    showLine(cards, index);
  };

  const onDrop = (event) => {
    if (!state.dragId) return;
    event.preventDefault();
    const cardId = state.dragId;
    const { cards, index } = lineIndexAt(event);
    const target = fullIndex(cards, index);
    clearDropDecorations();
    state.dragging = false;
    state.dragId = '';
    void moveCard(cardId, listId, target);
  };

  cardsEl.addEventListener('dragover', onDragOver);
  cardsEl.addEventListener('drop', onDrop);
  cardsEl.addEventListener('dragleave', (event) => {
    if (!cardsEl.contains(event.relatedTarget)) {
      for (const line of cardsEl.querySelectorAll('.drop-line')) line.remove();
    }
  });
  column.addEventListener('dragover', (event) => {
    if (event.target.closest('.cards')) return;
    onDragOver(event);
  });
  column.addEventListener('drop', (event) => {
    if (event.target.closest('.cards')) return;
    onDrop(event);
  });
  column.addEventListener('dragleave', (event) => {
    if (!column.contains(event.relatedTarget)) {
      column.classList.remove('drop-target');
      for (const line of column.querySelectorAll('.drop-line')) line.remove();
    }
  });
};

const createDefaultColumns = async (button) => {
  const boardId = state.snapshot?.board?.id || '';
  if (!boardId) return;
  if (button) button.disabled = true;
  try {
    const answer = await api('POST', '/lists/default', { boardId });
    if (answer?.snapshot) state.snapshot = answer.snapshot;
    const names = Array.isArray(answer?.names) ? answer.names.join(', ') : '';
    if (answer?.created && names) toast('success', `Columnas creadas: ${names}.`);
    else toast('success', 'Las columnas ya existían.');
  } catch (error) {
    toast('error', error.message);
    if (button) button.disabled = false;
    return;
  }
  renderAll();
};

const closeDoneSessions = async (button) => {
  if (button) button.disabled = true;
  try {
    const answer = await api('POST', '/sessions/close-done');
    const count = Number(answer?.count) || 0;
    const pending = Number(answer?.pending) || 0;
    if (count && pending) {
      toast(
        'success',
        `Cerrando ${count} lote${count === 1 ? '' : 's'}; ${pending} sigue${pending === 1 ? '' : 'n'} con tarjetas fuera de HECHO.`,
      );
    } else if (count) {
      toast('success', `Cerrando ${count} lote${count === 1 ? '' : 's'}; la sesión se queda abierta.`);
    } else if (pending) {
      toast('info', 'Los lotes con tarjetas fuera de HECHO se cierran cuando estén todas.');
    } else {
      toast('info', 'No hay lotes que cerrar en HECHO.');
    }
  } catch (error) {
    toast('error', error.message);
  }
  if (button) button.disabled = false;
  await refresh(true);
};


// A composer field grows with its text up to the lines it declares and then
// scrolls. A single-line input hid everything after the first line, so you
// could not read what you had typed.
const growComposerField = (field) => {
  field.style.height = 'auto';
  const style = getComputedStyle(field);
  const next = composerFieldHeight({
    scrollHeight: field.scrollHeight,
    lineHeight: parseFloat(style.lineHeight) || 16,
    padding: (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0),
    border: (parseFloat(style.borderTopWidth) || 0) + (parseFloat(style.borderBottomWidth) || 0),
    lines: Number(field.dataset.lines) || 1,
  });
  field.style.height = `${next.height}px`;
  field.style.overflowY = next.scroll ? 'auto' : 'hidden';
};

const formatSavedAt = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
};

// An empty board and a board an update took away look the same on screen. When
// the file is gone and a copy is beside it, say so and offer the copy back:
// a project must never read as "never had cards" when it did.
const renderRecovery = () => {
  const notice = state.refs?.notice;
  if (!notice) return;
  const recovery = state.snapshot?.recovery;
  if (!recovery || (recovery.state !== 'missing' && recovery.state !== 'corrupt')) {
    notice.hidden = true;
    notice.replaceChildren();
    return;
  }
  const restore = el('button', 'btn-mint recovery-action');
  restore.type = 'button';
  restore.textContent = 'Restaurar la copia';
  restore.addEventListener('click', async () => {
    restore.disabled = true;
    try {
      const answer = await api('POST', '/local/restore', {});
      state.snapshot.recovery = answer.recovery;
      await refresh(false);
      toast('success', 'Tablero restaurado.');
    } catch (error) {
      toast('error', error.message);
      restore.disabled = false;
    }
  });
  const when = formatSavedAt(recovery.savedAt);
  const damaged = recovery.state === 'corrupt';
  let text;
  if (damaged) {
    text = when
      ? `El tablero de este proyecto está dañado y no se puede leer. Hay una copia del ${when}.`
      : 'El tablero de este proyecto está dañado y no se puede leer, y no hay ninguna copia que restaurar.';
  } else if (when) {
    text = `El tablero de este proyecto no está en disco. Hay una copia del ${when}: la actualización pudo moverla y no se ha borrado nada.`;
  } else {
    text = 'El tablero de este proyecto no está en disco, pero hay una copia que no se puede leer.';
  }
  notice.hidden = false;
  notice.replaceChildren(el('div', 'recovery-text', text), ...(recovery.canRestore ? [restore] : []));
};

// The arrow closes the column header: it is always in sight at the top of its
// column, never floats over a card, and it still reads as "this column" while
// the list scrolls underneath. It is shown whenever the list has something to
// scroll up to, and disabled (dimmed, out of the tab order) at the top.
const SCROLL_TOP_AT = 24;

const syncScrollTopButton = (cards, button) => {
  const overflowing = cards.scrollHeight > cards.clientHeight + 2;
  button.hidden = !overflowing;
  button.disabled = !overflowing || cards.scrollTop <= SCROLL_TOP_AT;
};

const scrollColumnToTop = (cards) => {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches === true;
  cards.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
};

const renderBoard = () => {  const board = state.refs?.board;
  if (!board) return;
  const snapshot = state.snapshot;
  const scrollState = new Map();
  for (const existing of board.querySelectorAll('.column')) {
    const cards = existing.querySelector('.cards');
    if (!cards) continue;
    const overflowing = cards.scrollHeight > cards.clientHeight + 2;
    scrollState.set(existing.dataset.listId, {
      top: cards.scrollTop,
      atBottom: overflowing && cards.scrollHeight - cards.scrollTop - cards.clientHeight <= 2,
    });
  }
  const boardScrollLeft = board.scrollLeft;
  // The poll rebuilds every column. With the 120ms transitions live, a fresh
  // button would paint its enabled mint style and then fade to grey on every
  // render, so an idle column would blink every 2.5s. The class holds the new
  // buttons in their final state until the restore loop has synced each one;
  // real state changes (scroll, hover, active) keep their transitions.
  board.classList.add('no-motion');
  board.replaceChildren();
  if (!snapshot) {
    board.classList.remove('no-motion');
    return;
  }
  if (!snapshot.lists.length) {
    const isLocal = (state.config?.source || 'planka') === 'local';
    const empty = el('div', 'board-empty');
    const create = el('button', 'btn-mint board-empty-action');
    create.type = 'button';
    create.append(makeIcon('plus'), el('span', '', 'Crear columnas'));
    create.addEventListener('click', () => void createDefaultColumns(create));
    empty.append(
      el('div', 'board-empty-title', 'Este tablero no tiene columnas'),
      el(
        'p',
        'board-empty-text',
        isLocal
          ? 'Crea IDEAS, EN PROGRESO y HECHO para empezar.'
          : 'Crea IDEAS, EN PROGRESO y HECHO desde aquí. Se crearán en Planka.',
      ),
      create,
    );
    board.append(empty);
    board.classList.remove('no-motion');
    return;
  }

  snapshot.lists.forEach((list, listIndex) => {
    const column = el('section', 'column');
    column.dataset.listId = list.id;
    // The card border says where the card is: dashed in the backlog, solid
    // while it is being worked on, and gone once it is done. The panel knows
    // the work and done lists by id; anything else reads as backlog.
    column.dataset.state =
      list.id === state.snapshot?.doneListId
        ? 'done'
        : list.id === state.snapshot?.workListId
          ? 'progress'
          : 'ideas';
    if (state.composerListId === list.id) column.classList.add('composing');

    const head = el('div', 'col-head');
    const dot = el('span', 'col-dot');
    const tone = state.appearance?.columns?.[listIndex] || COLUMN_TOKENS[listIndex % COLUMN_TOKENS.length];
    dot.style.setProperty('--dot', tone);
    column.style.setProperty('--column-tone', tone);
    const name = el('button', 'col-name', list.name);
    name.type = 'button';
    name.title = 'Editar nombre de la columna';
    name.setAttribute('aria-label', `Editar nombre de la columna ${list.name}`);
    name.addEventListener('click', (event) => {
      event.stopPropagation();
      startListRename(column, list, name);
    });
    const visible = list.cards.filter((card) => !state.hiddenCards.has(card.id) && matchesFilters(card));
    const count = el('span', 'col-count', String(visible.length));
    head.append(dot, name);

    const cardsEl = el('div', 'cards');
    if (!visible.length) {
      const hint = el('div', 'column-hint', state.search || state.labels.size ? 'Sin coincidencias' : 'Arrastra una tarjeta aquí');
      cardsEl.append(hint);
    }
    for (const card of visible) cardsEl.append(buildCard(card, listIndex, list.id === state.snapshot?.workListId, list.name));

    const toTop = el('button', 'scroll-top');
    toTop.type = 'button';
    toTop.hidden = true;
    toTop.disabled = true;
    toTop.setAttribute('aria-label', `Subir al principio de ${list.name}`);
    toTop.append(makeIcon('up'));
    toTop.addEventListener('click', () => scrollColumnToTop(cardsEl));
    cardsEl.addEventListener('scroll', () => syncScrollTopButton(cardsEl, toTop), { passive: true });

    const composer = el('div', 'composer');
    const composerField = (className, placeholder, label, lines) => {
      const box = el('textarea', `composer-field ${className}`);
      box.rows = 1;
      box.placeholder = placeholder;
      box.dataset.lines = String(lines);
      box.setAttribute('aria-label', label);
      box.addEventListener('input', () => growComposerField(box));
      return box;
    };
    // The title keeps one line and grows to two; the description grows to four.
    const input = composerField(
      'composer-title',
      'Título',
      `Título de la nueva tarjeta en ${list.name}`,
      2,
    );
    const details = composerField(
      'composer-description',
      'Descripción (opcional)',
      `Descripción de la nueva tarjeta en ${list.name}`,
      4,
    );
    const row = el('div', 'composer-row');
    const hint = el('span', 'composer-hint', 'Enter guarda · Mayús+Enter salta línea · Esc cierra');
    const cancel = el('button', 'ghost-btn', 'Cancelar');
    cancel.type = 'button';
    const create = el('button', 'btn-mint', 'Crear');
    create.type = 'button';
    row.append(hint, cancel, create);
    composer.append(input, details, row);

    const submitComposer = () => {
      const value = input.value.trim();
      if (!value) return;
      void createCard(list.id, value, details.value, composer);
    };
    const onComposerKey = (event) => {
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        submitComposer();
      } else if (event.key === 'Escape') {
        event.preventDefault();
        closeComposer();
      }
    };
    input.addEventListener('keydown', onComposerKey);
    details.addEventListener('keydown', onComposerKey);
    for (const field of [input, details]) {
      field.addEventListener('input', () => {
        state.composerListId = list.id;
      });
      field.addEventListener('blur', () => {
        setTimeout(() => {
          if (state.composerListId !== list.id) return;
          const focused = document.activeElement;
          if (focused && composer.contains(focused)) return;
          if (!input.value.trim() && !details.value.trim()) closeComposer();
        }, 120);
      });
    }
    cancel.addEventListener('click', () => closeComposer());
    create.addEventListener('click', submitComposer);

    const addCard = el('button', 'add-card');
    addCard.type = 'button';
    addCard.title = `Crear tarjeta en ${list.name}`;
    addCard.setAttribute('aria-label', `Crear tarjeta en ${list.name}`);
    addCard.append(makeIcon('plus'));
    addCard.addEventListener('click', () => openComposer(list.id));
    // The + sits next to the column title; the count keeps the far right.
    head.append(addCard);
    head.append(count, toTop);

    let closeDone = null;
    if (list.id === snapshot.doneListId) {
      // Count distinct sessions, not cards: three cards can share one session.
      const sessions = new Set();
      for (const card of list.cards) {
        const session = state.sessions?.[card.id];
        if (!session) continue;
        sessions.add(session.sessionId || `card:${card.id}`);
      }
      const linked = sessions.size;
      if (linked) {
        closeDone = el('button', 'ghost-btn done-close');
        closeDone.type = 'button';
        closeDone.title = 'Cerrar los lotes de HECHO: pide el resumen, suelta las tarjetas y la sesión sigue abierta';
        closeDone.setAttribute('aria-label', closeDone.title);
        closeDone.append(
          makeIcon('check'),
          el('span', '', linked === 1 ? 'Cerrar lote' : `Cerrar ${linked} lotes`),
        );
        closeDone.addEventListener('click', () => void closeDoneSessions(closeDone));
      }
    }

    // The composer opens right under the header, above the cards, so it reads
    // as part of the column instead of a box stuck at the bottom.
    column.append(head, ...(closeDone ? [closeDone] : []), composer, cardsEl);
    attachDropTarget(column, cardsEl, list.id);
    board.append(column);

    if (state.composerListId === list.id) {
      setTimeout(() => input.focus(), 0);
    }
  });

  for (const column of board.querySelectorAll('.column')) {
    const cards = column.querySelector('.cards');
    if (!cards) continue;
    const saved = scrollState.get(column.dataset.listId);
    if (saved) cards.scrollTop = saved.atBottom ? cards.scrollHeight : saved.top;
    const toTop = column.querySelector('.scroll-top');
    if (toTop) syncScrollTopButton(cards, toTop);
  }
  board.scrollLeft = boardScrollLeft;
  board.classList.remove('no-motion');
};


const startListRename = (column, list, nameButton) => {
  if (column.querySelector('.col-name-input')) return;
  const input = el('input', 'col-name-input');
  input.value = list.name;
  input.setAttribute('aria-label', 'Nombre de la columna');
  let finished = false;
  const finish = async (save) => {
    if (finished) return;
    finished = true;
    const value = input.value.trim();
    if (!save || !value || value === list.name) {
      renderBoard();
      return;
    }
    try {
      await api('PATCH', '/list', { id: list.id, name: value });
      await refresh(true);
    } catch (error) {
      toast('error', error.message);
      renderBoard();
    }
  };
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      void finish(true);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      void finish(false);
    }
  });
  input.addEventListener('blur', () => void finish(true));
  nameButton.replaceWith(input);
  input.focus();
  input.select();
};

const openComposer = (listId) => {
  state.composerListId = listId;
  renderBoard();
};

const closeComposer = () => {
  state.composerListId = '';
  renderBoard();
};

const createCard = async (listId, name, description, composer) => {
  try {
    const body = { listId, name };
    const details = String(description || '').trim();
    if (details) body.description = details;
    await api('POST', '/card', body);
    if (composer) {
      for (const field of composer.querySelectorAll('input, textarea')) {
        field.value = '';
        if (field.tagName === 'TEXTAREA') growComposerField(field);
      }
    }
    await refresh(true);
  } catch (error) {
    toast('error', error.message);
  }
};

const moveCard = async (cardId, listId, index) => {
  const found = findCard(cardId);
  if (!found) return;
  const target = findList(listId);
  if (!target) return;
  const currentIndex = found.list.cards.findIndex((card) => card.id === cardId);
  if (found.list.id === listId) {
    const destination = Math.max(0, Math.min(index, found.list.cards.length - 1));
    if (destination === currentIndex) return;
  }

  const [card] = found.list.cards.splice(currentIndex, 1);
  const bounded = Math.max(0, Math.min(index, target.cards.length));
  target.cards.splice(bounded, 0, { ...card, listId });
  renderBoard();

  const mine = state.session?.id
    ? { sessionId: state.session.id, sessionTitle: state.session.title || '' }
    : {};
  try {
    const answer = await api('POST', '/card/move', { id: cardId, listId, index: bounded, ...mine });
    await refresh(true);
    if (answer?.sent) {
      toast(
        'success',
        answer.reused
          ? `Sumada a la sesión del lote de ${answer.project || 'el proyecto del tablero'}.`
          : `Mensaje enviado a la sesión de ${answer.project || 'el proyecto del tablero'}.`,
      );
      try {
        await host.openSession(answer.sessionId);
      } catch {
        toast('error', 'El mensaje se envió, pero no se pudo abrir la sesión.');
      }
    } else if (answer?.sessionError) {
      toast('error', `No se pudo enviar el mensaje a la sesión: ${answer.sessionError}`);
    } else if (answer?.sessionId) {
      toast(
        'success',
        answer.reused
          ? 'Sesión abierta.'
          : `Sesión del lote creada en ${answer.project || 'el proyecto del tablero'}.`,
      );
      try {
        await host.openSession(answer.sessionId);
      } catch {
        toast('error', 'La sesión se creó, pero no se pudo abrir.');
      }
    } else if (answer?.linked) {
      toast('success', 'Tarjeta vinculada a esta sesión. Pídeme que la trabaje cuando quieras.');
    } else if (answer?.autoPending) {
      offerSession(cardId, card?.name, answer.project, document.querySelector(`[data-card-id="${CSS.escape(cardId)}"]`));
    } else if (answer?.manual) {
      // Reaching this means the panel did not know which session you are in, so
      // it could not link the card. Say it, instead of looking like it worked.
      toast('info', 'Movida a EN PROGRESO sin sesión: este panel no sabe en qué sesión estás. Abre Kanban desde el chat para vincularla, o abre el lote con el + del Work Status.');
    } else if (answer?.needsMapping) {
      toast('error', 'Asigna un proyecto a este tablero para crear la sesión.');
    }
  } catch (error) {
    toast('error', error.message);
    await refresh(true);
  }
};

const renderBoardOnly = () => {
  if (state.view === 'board') renderBoard();
};

/* ------------------------------------------------------------------ */
/* Sheet                                                               */
/* ------------------------------------------------------------------ */

const buildSheet = (card) => {
  const backdrop = el('div', 'sheet-backdrop');
  const sheet = el('aside', 'sheet');
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-modal', 'true');
  sheet.setAttribute('aria-label', `Tarjeta ${card.name}`);

  const head = el('div', 'sheet-head');
  const titleWrap = el('div', 'sheet-title-wrap');
  titleWrap.append(el('span', 'section-label', 'Título'));
  const title = el('textarea', 'sheet-title');
  title.rows = 1;
  title.value = card.name;
  title.placeholder = 'Título de la tarjeta';
  title.setAttribute('aria-label', 'Título de la tarjeta');
  titleWrap.append(title);
  // The title keeps its real size: a long title wraps and grows instead of
  // scrolling inside one line.
  const growTitle = () => {
    title.style.height = 'auto';
    title.style.height = `${title.scrollHeight}px`;
  };
  const close = el('button', 'icon-btn');
  close.type = 'button';
  close.title = 'Cerrar';
  close.setAttribute('aria-label', 'Cerrar');
  close.append(makeIcon('close'));
  head.append(titleWrap, close);

  const scroll = el('div', 'sheet-scroll');

  const sessionSection = el('div', 'sheet-session-section');
  sessionSection.append(el('span', 'section-label', 'Sesión'));
  const sessionRow = el('div', 'sheet-session');
  const sessionSelect = el('select', 'session-select');
  sessionSelect.setAttribute('aria-label', 'Sesión asignada a la tarjeta');
  const sessionRemove = el('button', 'ghost-btn', 'Quitar');
  sessionRemove.type = 'button';
  sessionRemove.style.display = 'none';
  const sessionNote = el('div', 'session-note', 'Cargando sesiones…');
  sessionRow.append(sessionSelect, sessionRemove);
  sessionSection.append(sessionRow, sessionNote);

  const descriptionSection = el('div');
  descriptionSection.append(el('span', 'section-label', 'Detalles'));
  const description = el('textarea', 'description');
  description.value = card.description;
  description.placeholder = 'Añade detalles…';
  descriptionSection.append(description);

  // Attachments are saved the moment you add or remove them: a photo is bytes,
  // and Confirmar only closes the sheet, so it cannot hold them back.
  const attachmentsSection = el('div', 'sheet-attachments');
  attachmentsSection.append(el('span', 'section-label', 'Adjuntos'));
  const attachmentsNote = el('div', 'attachments-note');
  const attachmentsList = el('div', 'attachment-list');
  const addAttachment = el('button', 'ghost-btn attachment-add');
  addAttachment.type = 'button';
  const addAttachmentLabel = el('span', '', 'Añadir foto o archivo');
  addAttachment.append(makeIcon('paperclip'), addAttachmentLabel);
  const fileInput = el('input', 'attachment-input');
  fileInput.type = 'file';
  fileInput.multiple = true;
  fileInput.hidden = true;
  attachmentsSection.append(attachmentsNote, attachmentsList, addAttachment, fileInput);

  const deleteSection = el('div', 'sheet-delete-section');
  const remove = el('button', 'ghost-btn sheet-delete');
  remove.type = 'button';
  remove.append(makeIcon('trash'), el('span', '', 'Eliminar tarjeta'));
  let confirmingDelete = false;
  let deleteTimer = null;
  const resetDelete = () => {
    confirmingDelete = false;
    remove.classList.remove('confirming');
    remove.replaceChildren(makeIcon('trash'), el('span', '', 'Eliminar tarjeta'));
  };
  remove.addEventListener('click', () => {
    if (!confirmingDelete) {
      confirmingDelete = true;
      remove.classList.add('confirming');
      remove.replaceChildren(makeIcon('trash'), el('span', '', 'Pulsa otra vez para eliminar'));
      deleteTimer = setTimeout(resetDelete, 2500);
      return;
    }
    clearTimeout(deleteTimer);
    remove.disabled = true;
    const node = document.querySelector(`[data-card-id="${CSS.escape(card.id)}"]`);
    void closeSheet();
    void queueDelete(card, node || document.createElement('div'));
  });
  deleteSection.append(remove);

  scroll.append(sessionSection, descriptionSection, attachmentsSection, deleteSection);

  const foot = el('div', 'sheet-foot');
  const saveState = el('span', 'save-state', '');
  const cancel = el('button', 'ghost-btn sheet-cancel', 'Cancelar');
  cancel.type = 'button';
  const confirm = el('button', 'btn-mint sheet-confirm', 'Confirmar');
  confirm.type = 'button';
  foot.append(saveState, cancel, confirm);

  sheet.append(head, scroll, foot);

  const session = {
    card,
    backdrop,
    sheet,
    title,
    growTitle,
    sessionSelect,
    sessionRemove,
    sessionNote,
    description,
    attachmentsList,
    attachmentsNote,
    addAttachment,
    addAttachmentLabel,
    fileInput,
    uploading: false,
    saveState,
    pending: new Set(),
  };
  state.sheet = session;

  // The sheet is a draft until Confirmar: nothing is written while typing, so
  // Cancelar can discard every change and close.
  title.addEventListener('input', () => {
    session.pending.add('name');
    setSaveState('Sin guardar');
    growTitle();
  });
  title.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      void confirmSheet();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      void closeSheet();
    }
  });

  description.addEventListener('input', () => {
    session.pending.add('description');
    setSaveState('Sin guardar');
  });

  addAttachment.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', async () => {
    const files = [...(fileInput.files || [])];
    fileInput.value = '';
    if (!files.length || session.uploading) return;
    session.uploading = true;
    addAttachment.disabled = true;
    addAttachmentLabel.textContent = 'Subiendo…';
    let uploaded = 0;
    try {
      for (const file of files) {
        try {
          await uploadAttachment(session.card.id, file);
          uploaded += 1;
        } catch (error) {
          toast('error', `${file.name}: ${error.message}`);
        }
      }
      if (uploaded) {
        toast('success', uploaded === 1 ? 'Adjunto guardado.' : 'Adjuntos guardados.');
        await reloadSheetCard(session);
      }
    } catch (error) {
      toast('error', error.message);
    } finally {
      session.uploading = false;
      addAttachment.disabled = false;
      addAttachmentLabel.textContent = 'Añadir foto o archivo';
    }
  });

  close.addEventListener('click', () => void closeSheet());
  backdrop.addEventListener('click', () => void closeSheet());
  cancel.addEventListener('click', () => void closeSheet());
  confirm.addEventListener('click', () => void confirmSheet());

  root.append(backdrop, sheet);
  renderAttachments(session);
  void loadSessionSheet(session);
  requestAnimationFrame(() => {
    backdrop.classList.add('open');
    sheet.classList.add('open');
    growTitle();
    title.focus({ preventScroll: true });
    title.setSelectionRange(title.value.length, title.value.length);
  });

  return session;
};

const attachmentsEnabled = () => state.snapshot?.source !== 'local';

const openAttachmentPreview = async (attachment) => {
  const backdrop = el('div', 'attachment-preview-backdrop');
  const figure = el('figure', 'attachment-preview');
  const image = el('img', 'attachment-preview-image');
  image.alt = attachment.name;
  figure.append(image, el('figcaption', 'attachment-preview-caption', attachment.name));
  const close = el('button', 'attachment-preview-close');
  close.type = 'button';
  close.title = 'Cerrar';
  close.setAttribute('aria-label', 'Cerrar la vista previa');
  close.append(makeIcon('close'));
  const dismiss = () => {
    backdrop.remove();
    document.removeEventListener('keydown', onKey);
  };
  const onKey = (event) => {
    if (event.key === 'Escape') dismiss();
  };
  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) dismiss();
  });
  close.addEventListener('click', dismiss);
  document.addEventListener('keydown', onKey);
  backdrop.append(close, figure);
  root.append(backdrop);
  try {
    image.src = await attachmentDataUrl(attachment, 'full');
  } catch (error) {
    dismiss();
    toast('error', error.message);
  }
};

const downloadAttachment = async (attachment) => {
  const url = await attachmentDataUrl(attachment, 'full');
  const link = document.createElement('a');
  link.href = url;
  link.download = attachment.name || 'adjunto';
  document.body.append(link);
  link.click();
  link.remove();
};

const reloadSheetCard = async (session) => {
  const answer = await api('GET', `/card?id=${encodeURIComponent(session.card.id)}`);
  session.card = answer.card;
  mergeCard(answer.card);
  renderAttachments(session);
  await refreshBoardOnly();
};

const attachmentRow = (session, attachment) => {
  const row = el('div', 'attachment-row');
  const active = session.card.coverAttachmentId === attachment.id;
  const isLink = attachment.type === 'link' && attachment.externalUrl;
  const open = () => {
    if (isLink) {
      host.openUrl(attachment.externalUrl).catch(() => toast('error', 'No se pudo abrir el enlace.'));
      return;
    }
    if (attachment.isImage) void openAttachmentPreview(attachment);
    else downloadAttachment(attachment).catch((error) => toast('error', error.message));
  };

  const thumb = el('button', 'attachment-thumb');
  thumb.type = 'button';
  thumb.title = isLink ? 'Abrir el enlace' : attachment.isImage ? 'Ver la foto' : 'Descargar el archivo';
  thumb.setAttribute(
    'aria-label',
    isLink ? `Abrir ${attachment.name}` : attachment.isImage ? `Ver ${attachment.name}` : `Descargar ${attachment.name}`,
  );
  if (isLink) {
    thumb.append(makeIcon('external'));
  } else if (attachment.isImage) {
    const image = el('img');
    image.alt = '';
    image.draggable = false;
    thumb.append(image);
    void attachmentDataUrl(attachment, '360')
      .then((url) => {
        image.src = url;
      })
      .catch(() => thumb.replaceChildren(makeIcon('image')));
  } else {
    thumb.append(makeIcon('file'));
  }
  thumb.addEventListener('click', open);

  const info = el('div', 'attachment-info');
  const name = el('button', 'attachment-name', attachment.name);
  name.type = 'button';
  name.title = attachment.name;
  name.addEventListener('click', open);
  const kind = isLink ? 'Enlace' : attachment.isImage ? 'Foto' : 'Archivo';
  const metaBits = [kind, formatSize(attachment.size)].filter(Boolean);
  info.append(name, el('span', 'attachment-meta', metaBits.join(' · ')));
  if (active && attachment.isImage) info.append(el('span', 'attachment-cover-tag', 'Portada'));

  const actions = el('div', 'attachment-actions');
  if (attachment.isImage) {
    const cover = el('button', 'attachment-action');
    cover.type = 'button';
    cover.classList.toggle('active', active);
    cover.title = active ? 'Quitar de portada' : 'Usar como portada';
    cover.setAttribute('aria-label', cover.title);
    cover.setAttribute('aria-pressed', active ? 'true' : 'false');
    cover.append(makeIcon('star'));
    cover.addEventListener('click', async () => {
      cover.disabled = true;
      try {
        await api('POST', '/attachment/cover', {
          cardId: session.card.id,
          attachmentId: active ? '' : attachment.id,
        });
        await reloadSheetCard(session);
      } catch (error) {
        cover.disabled = false;
        toast('error', error.message);
      }
    });
    actions.append(cover);
  }

  const remove = el('button', 'attachment-action attachment-delete');
  remove.type = 'button';
  remove.title = 'Eliminar adjunto';
  remove.setAttribute('aria-label', `Eliminar ${attachment.name}`);
  remove.append(makeIcon('trash'));
  let confirming = false;
  let timer = null;
  const reset = () => {
    confirming = false;
    remove.classList.remove('confirming');
    remove.title = 'Eliminar adjunto';
  };
  remove.addEventListener('click', async () => {
    if (!confirming) {
      confirming = true;
      remove.classList.add('confirming');
      remove.title = 'Pulsa otra vez para eliminar';
      timer = setTimeout(reset, 2500);
      return;
    }
    clearTimeout(timer);
    remove.disabled = true;
    try {
      await api('DELETE', '/attachment', { id: attachment.id });
      forgetAttachmentCache(attachment.id);
      toast('success', 'Adjunto eliminado.');
      await reloadSheetCard(session);
    } catch (error) {
      remove.disabled = false;
      reset();
      toast('error', error.message);
    }
  });
  actions.append(remove);

  row.append(thumb, info, actions);
  return row;
};

const renderAttachments = (session) => {
  if (!session || state.sheet !== session) return;
  const enabled = attachmentsEnabled();
  const attachments = Array.isArray(session.card.attachments) ? session.card.attachments : [];
  // `.ghost-btn` sets display:inline-flex, which would beat the hidden
  // attribute; hide it the other way so the local board never offers an upload
  // that cannot be saved.
  session.addAttachment.style.display = enabled ? '' : 'none';
  session.fileInput.disabled = !enabled;
  session.attachmentsNote.hidden = false;
  session.attachmentsNote.textContent = enabled
    ? 'Se guardan al momento. La estrella marca la foto de portada.'
    : 'Los adjuntos necesitan una conexión con Planka: el tablero local no guarda archivos.';
  session.attachmentsList.replaceChildren();
  if (!attachments.length) {
    if (enabled) session.attachmentsList.append(el('div', 'attachments-empty', 'Sin fotos ni archivos.'));
    return;
  }
  for (const attachment of attachments) {
    session.attachmentsList.append(attachmentRow(session, attachment));
  }
};

const loadSessionSheet = async (sheet) => {
  if (!sheet) return;
  let link = null;
  try {
    const answer = await api('GET', `/link?cardId=${encodeURIComponent(sheet.card.id)}`);
    link = answer.link || null;
  } catch {
    link = null;
  }
  if (state.sheet !== sheet) return;

  const options = [{ id: '', title: 'Sin sesión' }];
  const add = (id, title) => {
    if (!id || options.some((option) => option.id === id)) return;
    options.push({ id, title: title || id });
  };
  const mapping = state.snapshot?.project || null;
  if (mapping?.projectId) {
    try {
      const snapshot = await host.listSessions(mapping.projectId);
      const list = Array.isArray(snapshot?.sessions) ? snapshot.sessions : [];
      for (const entry of list
        .filter((item) => !item.archivedAt)
        .sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0))
        .slice(0, 40)) {
        add(entry.id, entry.title || entry.id);
      }
    } catch {
      // The current session is still offered.
    }
  }
  if (state.session?.id) add(state.session.id, state.session.title || 'Esta sesión');
  if (link?.sessionId) add(link.sessionId, link.sessionTitle || link.sessionId);
  if (state.sheet !== sheet) return;

  sheet.sessionSelect.replaceChildren();
  for (const option of options) sheet.sessionSelect.append(new Option(option.title, option.id));
  sheet.sessionSelect.value = link?.sessionId || '';
  sheet.sessionRemove.style.display = link ? '' : 'none';
  sheet.sessionNote.textContent = link
    ? 'Sesión asignada. La tarjeta va a EN PROGRESO; en manual la dejas tú en HECHO, en automático la mueve el agente al terminar.'
    : 'Sin sesión asignada. Elige una para vincularla a esta tarjeta.';

  sheet.sessionSelect.onchange = async () => {
    const value = sheet.sessionSelect.value;
    try {
      if (!value) await api('DELETE', '/link', { cardId: sheet.card.id });
      else {
        const chosen = options.find((option) => option.id === value);
        await api('POST', '/link', {
          cardId: sheet.card.id,
          sessionId: value,
          sessionTitle: chosen?.title || '',
        });
      }
      await loadSessionStates();
      await refreshBoardOnly();
      await loadSessionSheet(sheet);
    } catch (error) {
      toast('error', error.message);
    }
  };

  sheet.sessionRemove.onclick = async () => {
    try {
      await api('DELETE', '/link', { cardId: sheet.card.id });
      await loadSessionStates();
      await refreshBoardOnly();
      await loadSessionSheet(sheet);
    } catch (error) {
      toast('error', error.message);
    }
  };
};

const openSheet = (cardId) => {
  const found = findCard(cardId);
  if (!found) return;
  if (state.sheet) {
    removeSheetNodes();
    state.sheet = null;
  }
  state.sheetId = cardId;
  buildSheet(found.card);
};

const removeSheetNodes = () => {
  const session = state.sheet;
  if (!session) return;
  session.backdrop.remove();
  session.sheet.remove();
};

const closeSheet = async () => {
  const session = state.sheet;
  if (!session) {
    state.sheetId = '';
    return;
  }
  removeSheetNodes();
  state.sheet = null;
  state.sheetId = '';
  renderBoardOnly();
};

const setSaveState = (text, kind = '') => {
  const node = state.sheet?.saveState;
  if (!node) return;
  node.textContent = text;
  node.className = `save-state${kind ? ` ${kind}` : ''}`;
};

const saveSheet = async () => {
  const session = state.sheet;
  if (!session) return false;
  const fields = session.pending;
  const name = session.title.value.trim();
  // A title or description edit never carries a column: the sheet cannot move
  // the card, so an edit always keeps it in its list and position.
  if (fields.has('name') && !name) {
    setSaveState(TITLE_REQUIRED, 'error');
    toast('error', TITLE_REQUIRED);
    return false;
  }
  const payload = { id: session.card.id };
  if (fields.has('name')) payload.name = name;
  if (fields.has('description')) payload.description = session.description.value;
  if (Object.keys(payload).length === 1) return true;

  state.saving += 1;
  setSaveState('Guardando…');
  try {
    await api('PATCH', '/card', payload);
    session.pending.clear();
    try {
      const answer = await api('GET', `/card?id=${encodeURIComponent(session.card.id)}`);
      applyServerCard(answer.card);
    } catch {
      // The PATCH already saved: a failed reread must not block Confirmar.
    }
    setSaveState('Guardado');
    await refreshBoardOnly();
    return true;
  } catch (error) {
    setSaveState(error.message, 'error');
    toast('error', error.message);
    return false;
  } finally {
    state.saving -= 1;
  }
};

const confirmSheet = async () => {
  if (!state.sheet) return;
  const saved = await saveSheet();
  if (!saved) return;
  await closeSheet();
};

const rereadSheet = async (silent = false) => {
  const session = state.sheet;
  if (!session) return;
  try {
    const answer = await api('GET', `/card?id=${encodeURIComponent(session.card.id)}`);
    applyServerCard(answer.card);
    if (!silent) setSaveState('Guardado');
    await refreshBoardOnly();
  } catch (error) {
    if (!silent) {
      setSaveState(error.message, 'error');
      toast('error', error.message);
    }
    if (error.kind === 'not-found') await closeSheet();
  }
};

const applyServerCard = (server) => {
  const session = state.sheet;
  if (!session || server.id !== session.card.id) return;
  session.card = server;
  mergeCard(server);

  const pending = session.pending;
  if (!pending.has('name') && document.activeElement !== session.title) {
    session.title.value = server.name;
    session.growTitle?.();
  }
  if (!pending.has('description') && document.activeElement !== session.description) {
    session.description.value = server.description;
  }
  renderAttachments(session);
};

/* ------------------------------------------------------------------ */
/* Refresh loop                                                        */
/* ------------------------------------------------------------------ */

const refresh = async (silent = false) => {
  if (state.fetching || state.view !== 'board') return;
  state.fetching = true;
  try {
    const [snapshot] = await Promise.all([api('GET', '/snapshot'), loadSessionStates()]);
    state.snapshot = snapshot;
    setBanner('');
    renderAll();
    // The pin follows the directory, which can arrive after the first paint:
    // refresh it with every turn so the pill never shows a stale binding.
    void refreshPinnedBoard();
  } catch (error) {
    if (error.kind === 'not-configured' || error.kind === 'auth') {
      showLogin(error.message);
      return;
    }
    if (!silent) toast('error', error.message);
    setBanner(error.message);
  } finally {
    state.fetching = false;
  }
};

const refreshBoardOnly = async () => {
  if (state.view !== 'board') return;
  try {
    const [snapshot] = await Promise.all([api('GET', '/snapshot'), loadSessionStates()]);
    state.snapshot = snapshot;
    setBanner('');
    renderAll();
  } catch {
    // The sheet keeps working from the last read.
  }
};

const startPolling = () => {
  stopPolling();
  state.poll = setInterval(() => {
    if (document.visibilityState !== 'visible') return;
    if (isPaused()) return;
    void refresh(true);
  }, POLL_MS);
};

const stopPolling = () => {
  if (state.poll) clearInterval(state.poll);
  state.poll = null;
};

window.addEventListener('pagehide', () => {
  const pending = state.pendingDelete;
  if (!pending) return;
  api('DELETE', '/card', { id: pending.card.id }).catch(() => {});
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && !isPaused()) void refresh(true);
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (state.sheet) {
    event.preventDefault();
    void closeSheet();
  } else if (state.settings) {
    event.preventDefault();
    closeSettings(true);
  } else if (state.createBoard) {
    event.preventDefault();
    closeCreateBoard();
  } else if (state.composerListId) {
    event.preventDefault();
    closeComposer();
  }
});

const showFatal = (message) => {
  state.view = 'error';
  stopPolling();
  const wrapper = el('div', 'center');
  const box = el('div', 'empty-state');
  box.append(
    el('h2', '', 'No se puede abrir Kanban'),
    el('p', '', message || 'Inténtalo de nuevo en unos segundos.'),
  );
  const retry = el('button', 'btn-mint', 'Reintentar');
  retry.type = 'button';
  retry.addEventListener('click', () => void boot());
  box.append(retry);
  wrapper.append(box);
  root.replaceChildren(wrapper);
  state.refs = null;
};
