var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// src/service/main.js
var import_node_http = __toESM(require("node:http"));
var import_node_fs7 = require("node:fs");
var import_node_async_hooks = require("node:async_hooks");
var import_node_os3 = require("node:os");
var import_node_path7 = require("node:path");

// node_modules/@openchamber/sdk/dist/scrollbar-style.js
var GUEST_SCROLLING_ATTRIBUTE = "data-oc-scrolling";
var GUEST_SCROLLBAR_CSS = `
:root {
  /* Quiet at rest like the app's own thumbs; hover gives a clear grab target. */
  --oc-scrollbar-thumb: color-mix(in srgb, var(--oc-muted, currentColor) 18%, transparent);
  --oc-scrollbar-thumb-hover: color-mix(in srgb, var(--oc-muted, currentColor) 36%, transparent);
  scrollbar-gutter: stable;
}
* {
  scrollbar-width: thin;
  scrollbar-color: transparent transparent;
}
:hover, [${GUEST_SCROLLING_ATTRIBUTE}] {
  scrollbar-color: var(--oc-scrollbar-thumb) transparent;
}
/* Chromium's standard scrollbar properties otherwise override its pseudo-elements. */
@supports selector(::-webkit-scrollbar) {
  *, :hover, [${GUEST_SCROLLING_ATTRIBUTE}] { scrollbar-width: auto; scrollbar-color: auto; }
  ::-webkit-scrollbar { width: 6px; height: 6px; background: transparent; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb {
    background: transparent;
    border-radius: 999px;
    min-width: 24px;
    min-height: 24px;
  }
  :hover::-webkit-scrollbar-thumb, [${GUEST_SCROLLING_ATTRIBUTE}]::-webkit-scrollbar-thumb { background: var(--oc-scrollbar-thumb); }
  ::-webkit-scrollbar-thumb:hover { background: var(--oc-scrollbar-thumb-hover); }
  ::-webkit-scrollbar-corner { background: transparent; }
  ::-webkit-scrollbar-button { display: none; width: 0; height: 0; }
}
@media (forced-colors: active) {
  *, :hover, [${GUEST_SCROLLING_ATTRIBUTE}] { scrollbar-color: auto; }
  ::-webkit-scrollbar-thumb, ::-webkit-scrollbar-thumb:hover { background: CanvasText; }
}
`;
function installGuestScrollbarActivity(doc) {
  const root = doc.documentElement;
  if (root.hasAttribute("data-oc-scrollbar-activity"))
    return;
  root.setAttribute("data-oc-scrollbar-activity", "");
  const timers = /* @__PURE__ */ new WeakMap();
  doc.addEventListener("scroll", (event) => {
    const target = event.target === doc ? root : event.target;
    if (!(target instanceof Element))
      return;
    if (!target.hasAttribute("data-oc-scrolling"))
      target.setAttribute("data-oc-scrolling", "");
    const pending = timers.get(target);
    if (pending !== void 0)
      clearTimeout(pending);
    timers.set(target, setTimeout(() => {
      timers.delete(target);
      target.removeAttribute("data-oc-scrolling");
    }, 1e3));
  }, { capture: true, passive: true });
}
var GUEST_SCROLLBAR_SCRIPT = `(${installGuestScrollbarActivity.toString()})(document);`;

// node_modules/@openchamber/sdk/dist/manifest.js
var TRACKER_URL_TOKENS = ["{id}", "{segment}", "{segments+}"];
var TRACKER_URL_TOKEN_SET = new Set(TRACKER_URL_TOKENS);

// node_modules/@openchamber/sdk/dist/session-events.js
var GUEST_SESSION_EVENT_TYPES = [
  "turn-finished",
  "turn-failed",
  "permission-asked",
  "question-asked",
  "turn-started",
  "session-created",
  "session-archived",
  "session-deleted"
];
var SESSION_EVENTS_PATH = "/session-events";
var SESSION_EVENTS_WIRE_VERSION = 1;
var SESSION_EVENTS_IDLE_MS = 10 * 6e4;
var EVENT_TYPES = new Set(GUEST_SESSION_EVENT_TYPES);
var isGuestSessionEventType = (value) => EVENT_TYPES.has(value);
var readSessionEventRequest = (body) => {
  let wire;
  try {
    const parsed = JSON.parse(body);
    if (Object(parsed) !== parsed || parsed === null)
      return null;
    wire = parsed;
  } catch {
    return null;
  }
  const { v, requestId, event, content } = wire;
  if (v !== SESSION_EVENTS_WIRE_VERSION)
    return null;
  if (String(requestId) !== requestId || requestId.length === 0)
    return null;
  if (Object(event) !== event || event === void 0)
    return null;
  const { id, type, at, session, project, linked, permission, question } = event;
  if (String(id) !== id || id.length === 0)
    return null;
  if (String(type) !== type || !isGuestSessionEventType(type))
    return null;
  if (!Number.isFinite(at))
    return null;
  if (Object(session) !== session || session === void 0)
    return null;
  const sessionId = session.id;
  if (String(sessionId) !== sessionId || sessionId.length === 0)
    return null;
  const parentId = session.parentId;
  if (parentId !== null && (String(parentId) !== parentId || parentId.length === 0))
    return null;
  if (Object(project) !== project || project === void 0)
    return null;
  const directory = project.directory;
  if (directory !== null && (String(directory) !== directory || directory.length === 0))
    return null;
  if (!Array.isArray(linked))
    return null;
  const request = {
    v: SESSION_EVENTS_WIRE_VERSION,
    requestId,
    event: { id, type, at: Number(at), session: { id: sessionId, parentId }, project: { directory }, linked }
  };
  if (permission !== void 0) {
    if (Object(permission) !== permission)
      return null;
    const permissionRequestId = permission.requestId;
    if (String(permissionRequestId) !== permissionRequestId || permissionRequestId.length === 0)
      return null;
    request.event.permission = { requestId: permissionRequestId };
  }
  if (question !== void 0) {
    if (Object(question) !== question)
      return null;
    const { kind, id: questionId } = question;
    if (kind !== "form" && kind !== "page")
      return null;
    if (String(questionId) !== questionId || questionId.length === 0)
      return null;
    request.event.question = { kind, id: questionId };
  }
  if (content !== void 0) {
    if (Object(content) !== content || content.type !== type)
      return null;
    request.content = content;
  }
  return request;
};

// node_modules/@openchamber/sdk/dist/service-host.js
var SERVICE_HOST_PATH = "/service/call";
var OPENCHAMBER_HOST_CALLBACK_URL_ENV = "OPENCHAMBER_HOST_CALLBACK_URL";
var SERVICE_HOST_TIMEOUT_MS = 3e4;
var SERVICE_SCHEDULE_IDLE_MS = 10 * 6e4;
var MENTIONS_IDLE_MS = 10 * 6e4;
var ServiceHostError = class extends Error {
  code;
  status;
  constructor(message, code, status) {
    super(message);
    this.name = "ServiceHostError";
    this.code = code;
    this.status = status;
  }
};
var createServiceHost = ({ env }) => {
  const call = async (method, input) => {
    const base = env[OPENCHAMBER_HOST_CALLBACK_URL_ENV];
    const token = env.OPENCHAMBER_SERVICE_TOKEN;
    if (!base || !token)
      throw new ServiceHostError("This service was not started by OpenChamber.", "HOST_UNAVAILABLE", 0);
    let response;
    try {
      response = await fetch(`${base.replace(/\/+$/, "")}${SERVICE_HOST_PATH}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ method, input }),
        signal: AbortSignal.timeout(SERVICE_HOST_TIMEOUT_MS)
      });
    } catch {
      throw new ServiceHostError("OpenChamber did not answer.", "HOST_UNAVAILABLE", 0);
    }
    const body = await response.json().catch(() => null);
    if (response.ok && body?.result !== void 0)
      return body.result;
    throw new ServiceHostError(body?.error?.message ?? `OpenChamber answered HTTP ${response.status}.`, body?.error?.code ?? "HOST_UNAVAILABLE", response.status);
  };
  return {
    sessions: {
      start: (input) => call("sessions.start", input),
      send: (sessionId, prompt) => call("sessions.send", { sessionId, prompt }),
      retry: (sessionId) => call("sessions.retry", { sessionId }),
      status: (sessionId) => call("sessions.status", { sessionId }),
      lastReply: (sessionId) => call("sessions.lastReply", { sessionId }),
      stop: (sessionId) => call("sessions.stop", { sessionId }),
      answerPermission: (sessionId, requestId, answer) => call("sessions.answerPermission", { sessionId, requestId, ...answer }),
      answerForm: (sessionId, formId, values, message) => call("sessions.answerForm", { sessionId, formId, values, ...message === void 0 ? {} : { message } })
    },
    setInstructions: (directory, text) => call("instructions.set", { directory, text }),
    emit: (topic, data) => call("panels.emit", { topic, data }),
    readSettings: () => call("settings.read", {}).then(({ settings }) => settings),
    needsConfiguration: (message) => call("status.set", { needsConfiguration: message })
  };
};

// node_modules/@openchamber/sdk/dist/contract.js
var GUEST_FILE_STAT_KINDS = ["file", "directory", "other", "missing"];
var GUEST_GENERATE_LATE_KEEP_MS = 60 * 6e4;
var HOST_REQUEST_ERROR_CODES = [
  "HOST_UNAVAILABLE",
  "HOST_TIMEOUT",
  "HOST_REJECTED",
  "DISCONNECTED",
  "DISABLED",
  "BAD_PATH",
  "NO_INTEGRATION",
  "NO_SERVICE",
  "SERVICE_FAILED",
  "REQUEST_FAILED",
  "RESPONSE_TOO_LARGE",
  "NO_SESSION",
  "SESSION_BUSY",
  "NOT_GRANTED",
  "NO_DIRECTORY",
  "NOT_FOUND",
  "FILE_TOO_LARGE",
  "DENIED",
  "NO_MODEL",
  "MODEL_FAILED",
  "UNSUPPORTED"
];
var SERVICE_STATUS_VALUES = ["stopped", "starting", "ready", "failed"];
var hostRequestErrorCodeSet = new Set(HOST_REQUEST_ERROR_CODES);
var serviceStatusSet = new Set(SERVICE_STATUS_VALUES);
var fileStatKindSet = new Set(GUEST_FILE_STAT_KINDS);

// node_modules/@openchamber/sdk/dist/service-providers.js
var BROWSER_CONTROL_ACTIONS = [
  "browser.open",
  "browser.snapshot",
  "browser.click",
  "browser.type",
  "browser.select",
  "browser.scroll",
  "browser.back",
  "browser.forward",
  "browser.inspect",
  "browser.capture",
  "browser.resize",
  "browser.close"
];
var BROWSER_PROVIDER_IDLE_MS = 10 * 6e4;
var CONTROL_ACTIONS = new Set(BROWSER_CONTROL_ACTIONS);
var SOURCE_CONTROL_PROVIDER_IDLE_MS = 10 * 6e4;
var NOTIFICATIONS_PROVIDER_IDLE_MS = 10 * 6e4;
var TRACKER_PROVIDER_IDLE_MS = 10 * 6e4;
var QUOTA_PROVIDER_IDLE_MS = 10 * 6e4;

// node_modules/@openchamber/sdk/dist/service-surface.js
var SURFACE_CONTROLLERS = ["none", "agent", "user"];
var CONTROLLERS = new Set(SURFACE_CONTROLLERS);

// src/shared/config.js
var import_node_fs = require("node:fs");
var import_node_os = require("node:os");
var import_node_path = require("node:path");
var ROOT = (0, import_node_path.resolve)(__dirname, "..");
var DATA_DIR = process.env.KANBAN_DATA_DIR || (0, import_node_path.join)((0, import_node_os.homedir)(), ".kanban");
var CONFIG_PATH = process.env.KANBAN_CONFIG_PATH || (0, import_node_path.join)(DATA_DIR, "config.json");
var LEGACY_CONFIG_PATH = (0, import_node_path.join)(ROOT, "config.json");
var DEFAULT_BASE_URL = "http://127.0.0.1:3040";
var EMPTY = {
  source: "planka",
  baseUrl: DEFAULT_BASE_URL,
  email: "",
  token: "",
  boardId: "",
  boardName: ""
};
var normalise = (value) => {
  const baseUrl = String(value?.baseUrl || DEFAULT_BASE_URL).trim().replace(/\/+$/, "") || DEFAULT_BASE_URL;
  return {
    source: value?.source === "local" ? "local" : "planka",
    baseUrl,
    email: typeof value?.email === "string" ? value.email : "",
    token: typeof value?.token === "string" ? value.token : "",
    boardId: typeof value?.boardId === "string" ? value.boardId : "",
    boardName: typeof value?.boardName === "string" ? value.boardName : ""
  };
};
var persist = (value) => {
  const dir = (0, import_node_path.dirname)(CONFIG_PATH);
  (0, import_node_fs.mkdirSync)(dir, { recursive: true, mode: 448 });
  const temp = (0, import_node_path.join)(dir, `.${process.pid}.config.json.tmp`);
  (0, import_node_fs.writeFileSync)(temp, `${JSON.stringify(value, null, 2)}
`, { mode: 384 });
  (0, import_node_fs.renameSync)(temp, CONFIG_PATH);
  try {
    (0, import_node_fs.chmodSync)(CONFIG_PATH, 384);
  } catch {
  }
};
var adopted = false;
var adoptLegacyConfig = () => {
  if (adopted) return;
  adopted = true;
  if ((0, import_node_fs.existsSync)(CONFIG_PATH) || !(0, import_node_fs.existsSync)(LEGACY_CONFIG_PATH)) return;
  try {
    persist(normalise(JSON.parse((0, import_node_fs.readFileSync)(LEGACY_CONFIG_PATH, "utf8"))));
  } catch {
  }
};
var readConfig = () => {
  adoptLegacyConfig();
  try {
    const parsed = JSON.parse((0, import_node_fs.readFileSync)(CONFIG_PATH, "utf8"));
    return normalise(parsed);
  } catch {
    return { ...EMPTY };
  }
};
var isConnected = (config = readConfig()) => config.source === "local" || Boolean(config.token);
var saveConfig = (patch) => {
  const previous = readConfig();
  const next = normalise({ ...previous, ...patch });
  if (JSON.stringify(previous) === JSON.stringify(next)) return next;
  persist(next);
  return next;
};
var clearConfig = () => {
  const next = { ...EMPTY, baseUrl: readConfig().baseUrl };
  persist(next);
  return next;
};

// src/shared/links.js
var import_node_fs2 = require("node:fs");
var import_node_path2 = require("node:path");
var DIR = DATA_DIR;
var FILE = (0, import_node_path2.join)(DIR, "links.json");
var empty = () => ({ version: 1, links: {} });
var readLinks = () => {
  try {
    const parsed = JSON.parse((0, import_node_fs2.readFileSync)(FILE, "utf8"));
    if (!parsed || typeof parsed !== "object" || typeof parsed.links !== "object" || !parsed.links) return empty();
    return parsed;
  } catch {
    return empty();
  }
};
var withLock = (work) => {
  (0, import_node_fs2.mkdirSync)(DIR, { recursive: true, mode: 448 });
  const lock = `${FILE}.lock`;
  const deadline = Date.now() + 2500;
  let handle = null;
  while (handle === null) {
    try {
      handle = (0, import_node_fs2.openSync)(lock, "wx");
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
      try {
        if (Date.now() - (0, import_node_fs2.statSync)(lock).mtimeMs > 5e3) {
          (0, import_node_fs2.unlinkSync)(lock);
          continue;
        }
      } catch {
      }
      if (Date.now() > deadline) throw new Error("No se pudo bloquear el archivo de enlaces.");
    }
  }
  try {
    return work();
  } finally {
    try {
      (0, import_node_fs2.closeSync)(handle);
    } catch {
    }
    try {
      (0, import_node_fs2.unlinkSync)(lock);
    } catch {
    }
  }
};
var writeLinks = (data) => {
  (0, import_node_fs2.mkdirSync)(DIR, { recursive: true, mode: 448 });
  const temp = (0, import_node_path2.join)(DIR, `.links-${process.pid}.tmp`);
  (0, import_node_fs2.writeFileSync)(temp, `${JSON.stringify(data, null, 2)}
`, { mode: 384 });
  (0, import_node_fs2.renameSync)(temp, FILE);
  try {
    (0, import_node_fs2.chmodSync)(FILE, 384);
  } catch {
  }
};
var getLink = (cardId) => readLinks().links[String(cardId)] || null;
var setLink = (cardId, sessionId, meta = {}) => {
  const id = String(cardId || "");
  const session = String(sessionId || "").trim();
  if (!id || !session) throw new Error("La tarjeta y la sesi\xF3n son obligatorias.");
  return withLock(() => {
    const data = readLinks();
    data.links[id] = {
      sessionId: session,
      boardId: String(meta.boardId || ""),
      title: String(meta.title || "").slice(0, 200),
      sessionTitle: String(meta.sessionTitle || meta.title || session).slice(0, 120),
      linkedAt: (/* @__PURE__ */ new Date()).toISOString(),
      ...meta.batch === true ? { batch: true } : {},
      ...meta.manual === true ? { manual: true } : {}
    };
    writeLinks(data);
    return data.links[id];
  });
};
var clearClosePending = (cardId) => {
  const id = String(cardId || "");
  return withLock(() => {
    const data = readLinks();
    if (!data.links[id]?.closePending) return false;
    delete data.links[id].closePending;
    delete data.links[id].closePendingAt;
    writeLinks(data);
    return true;
  });
};
var linksForSession = (sessionId) => {
  const session = String(sessionId || "");
  return Object.entries(readLinks().links).filter(([, link]) => link.sessionId === session);
};
var removeLinksForSession = (sessionId) => {
  const session = String(sessionId || "");
  if (!session) return 0;
  return withLock(() => {
    const data = readLinks();
    let removed = 0;
    for (const [cardId, link] of Object.entries(data.links)) {
      if (link.sessionId !== session) continue;
      delete data.links[cardId];
      removed += 1;
    }
    if (removed) writeLinks(data);
    return removed;
  });
};
var removeLink = (cardId) => {
  const id = String(cardId || "");
  return withLock(() => {
    const data = readLinks();
    if (!data.links[id]) return false;
    delete data.links[id];
    writeLinks(data);
    return true;
  });
};
var listLinks = () => readLinks().links;

// src/shared/board-projects.js
var import_node_child_process = require("node:child_process");
var import_node_fs3 = require("node:fs");
var import_node_path3 = require("node:path");
var DIR2 = DATA_DIR;
var FILE2 = process.env.KANBAN_BOARD_PROJECTS_PATH || (0, import_node_path3.join)(DIR2, "board-projects.json");
var empty2 = () => ({ version: 1, boards: {}, projects: {} });
var normalize = (value) => String(value || "").trim().replace(/\/+$/, "");
var ancestors = (directory) => {
  const dir = normalize(directory);
  const list = [];
  let current = dir;
  while (current) {
    list.push(current);
    const parent = (0, import_node_path3.dirname)(current);
    if (parent === current) break;
    current = normalize(parent);
  }
  return list;
};
var repoCache = /* @__PURE__ */ new Map();
var repoKey = (directory) => {
  const dir = normalize(directory);
  if (!dir) return "";
  if (repoCache.has(dir)) return repoCache.get(dir);
  let key = dir;
  try {
    const common = (0, import_node_child_process.execFileSync)(
      "git",
      ["-C", dir, "rev-parse", "--path-format=absolute", "--git-common-dir"],
      { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 2e3 }
    ).trim();
    if (common) key = normalize(common.replace(/[\\/]\.git$/, ""));
  } catch {
  }
  repoCache.set(dir, key);
  return key;
};
var readBoardProjects = () => {
  try {
    const parsed = JSON.parse((0, import_node_fs3.readFileSync)(FILE2, "utf8"));
    if (!parsed || typeof parsed !== "object" || typeof parsed.boards !== "object" || !parsed.boards) return empty2();
    if (!parsed.projects || typeof parsed.projects !== "object") parsed.projects = {};
    return parsed;
  } catch {
    return empty2();
  }
};
var write = (data) => {
  (0, import_node_fs3.mkdirSync)(DIR2, { recursive: true, mode: 448 });
  const temp = (0, import_node_path3.join)(DIR2, `.board-projects-${process.pid}.tmp`);
  (0, import_node_fs3.writeFileSync)(temp, `${JSON.stringify(data, null, 2)}
`, { mode: 384 });
  (0, import_node_fs3.renameSync)(temp, FILE2);
  try {
    (0, import_node_fs3.chmodSync)(FILE2, 384);
  } catch {
  }
};
var getBoardProject = (boardId) => {
  const id = String(boardId || "");
  if (!id) return null;
  const project = readBoardProjects().boards[id];
  return project && project.projectId && project.directory ? project : null;
};
var setBoardProject = (boardId, project) => {
  const id = String(boardId || "");
  if (!id) throw new Error("Falta el tablero.");
  const data = readBoardProjects();
  const projectId = String(project?.projectId || "").trim();
  const directory = String(project?.directory || "").trim();
  if (!projectId || !directory) {
    delete data.boards[id];
    write(data);
    return null;
  }
  const value = {
    projectId,
    directory,
    name: String(project?.name || projectId).slice(0, 120),
    autoSession: project?.autoSession === true,
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  data.boards[id] = value;
  write(data);
  return value;
};
var pinForDirectory = (directory) => {
  const dir = normalize(directory);
  if (!dir) return { key: "", boardId: "" };
  const pins = Object.entries(readBoardProjects().projects || {}).filter(
    ([, entry]) => entry?.boardId
  );
  const candidates = new Set(ancestors(dir));
  for (const [pinned, entry] of pins) {
    if (candidates.has(normalize(pinned))) {
      return { key: pinned, boardId: String(entry.boardId) };
    }
  }
  const key = repoKey(dir);
  for (const [pinned, entry] of pins) {
    if (repoKey(pinned) === key) return { key: pinned, boardId: String(entry.boardId) };
  }
  return { key: "", boardId: "" };
};
var setProjectBoard = (directory, boardId) => {
  const dir = normalize(directory);
  if (!dir) throw new Error("Falta el proyecto.");
  const data = readBoardProjects();
  const value = String(boardId || "");
  if (!value) {
    delete data.projects[dir];
    write(data);
    return null;
  }
  data.projects[dir] = { boardId: value, updatedAt: (/* @__PURE__ */ new Date()).toISOString() };
  write(data);
  return data.projects[dir];
};
var resolveProjectBoard = (directory) => {
  const dir = normalize(directory);
  if (!dir) return "";
  const pinned = pinForDirectory(dir);
  if (pinned.boardId) return pinned.boardId;
  const data = readBoardProjects();
  const key = repoKey(dir);
  const candidates = new Set(ancestors(dir));
  const mapped = Object.entries(data.boards).filter(([, project]) => {
    if (!project?.directory) return false;
    return candidates.has(normalize(project.directory)) || repoKey(project.directory) === key;
  });
  return mapped.length === 1 ? String(mapped[0][0]) : "";
};

// src/shared/appearance.js
var import_node_fs4 = require("node:fs");
var import_node_path4 = require("node:path");
var DIR3 = DATA_DIR;
var FILE3 = (0, import_node_path4.join)(DIR3, "appearance.json");
var HEX = /^#[0-9a-f]{6}$/i;
var clean = (value) => {
  const text = String(value || "").trim();
  return HEX.test(text) ? text.toLowerCase() : "";
};
var STYLES = ["neumorphism", "glass", "sketch"];
var cleanStyle = (value) => STYLES.includes(value) ? value : "neumorphism";
var empty3 = () => ({ version: 1, style: "neumorphism", columns: ["", "", ""], card: "" });
var readAppearance = () => {
  try {
    const parsed = JSON.parse((0, import_node_fs4.readFileSync)(FILE3, "utf8"));
    if (!parsed || typeof parsed !== "object") return empty3();
    const columns = Array.isArray(parsed.columns) ? parsed.columns.slice(0, 3).map(clean) : [];
    while (columns.length < 3) columns.push("");
    return { version: 1, style: cleanStyle(parsed.style), columns, card: clean(parsed.card) };
  } catch {
    return empty3();
  }
};
var writeAppearance = (data) => {
  (0, import_node_fs4.mkdirSync)(DIR3, { recursive: true, mode: 448 });
  const temp = (0, import_node_path4.join)(DIR3, `.appearance-${process.pid}.tmp`);
  (0, import_node_fs4.writeFileSync)(temp, `${JSON.stringify(data, null, 2)}
`, { mode: 384 });
  (0, import_node_fs4.renameSync)(temp, FILE3);
  try {
    (0, import_node_fs4.chmodSync)(FILE3, 384);
  } catch {
  }
};
var setAppearance = (input = {}) => {
  const current = readAppearance();
  const columns = Array.isArray(input.columns) ? input.columns.slice(0, 3).map(clean) : current.columns;
  while (columns.length < 3) columns.push("");
  const next = {
    version: 1,
    style: input.style === void 0 ? current.style : cleanStyle(input.style),
    columns,
    card: input.card === void 0 ? current.card : clean(input.card)
  };
  writeAppearance(next);
  return next;
};

// src/shared/agent-config.js
var import_node_fs5 = require("node:fs");
var import_node_os2 = require("node:os");
var import_node_path5 = require("node:path");
var AGENT_SERVER_NAME = "kanban";
var HEARTBEAT = (0, import_node_path5.join)(DATA_DIR, "agent.json");
var agentConfigFiles = (env = process.env, home = (0, import_node_os2.homedir)()) => {
  const configHome = env.XDG_CONFIG_HOME || (0, import_node_path5.join)(home, ".config");
  const files = [
    env.OPENCODE_CONFIG,
    (0, import_node_path5.join)(configHome, "opencode", "opencode.jsonc"),
    (0, import_node_path5.join)(configHome, "opencode", "opencode.json")
  ];
  const seen = /* @__PURE__ */ new Set();
  return files.filter((file) => {
    if (!file) return false;
    const key = (0, import_node_path5.resolve)(file);
    if (seen.has(key)) return false;
    seen.add(key);
    return (0, import_node_fs5.existsSync)(file);
  });
};
var parseJsonc = (text) => {
  let i = 0;
  const fail = () => {
    throw new Error("jsonc");
  };
  const skip = () => {
    for (; ; ) {
      const c = text[i];
      if (c === " " || c === "	" || c === "\n" || c === "\r") {
        i += 1;
        continue;
      }
      if (c === "/" && text[i + 1] === "/") {
        i += 2;
        while (i < text.length && text[i] !== "\n") i += 1;
        continue;
      }
      if (c === "/" && text[i + 1] === "*") {
        i += 2;
        while (i < text.length && !(text[i] === "*" && text[i + 1] === "/")) i += 1;
        i += 2;
        continue;
      }
      return;
    }
  };
  const readString = () => {
    const start = i;
    i += 1;
    while (i < text.length) {
      const c = text[i];
      if (c === "\\") {
        i += 2;
        continue;
      }
      if (c === '"') {
        i += 1;
        return JSON.parse(text.slice(start, i));
      }
      i += 1;
    }
    return fail();
  };
  const readValue = () => {
    skip();
    const c = text[i];
    if (c === "{") {
      i += 1;
      const out = {};
      for (; ; ) {
        skip();
        if (text[i] === "}") {
          i += 1;
          return out;
        }
        if (text[i] !== '"') return fail();
        const key = readString();
        skip();
        if (text[i] !== ":") return fail();
        i += 1;
        out[key] = readValue();
        skip();
        if (text[i] === ",") {
          i += 1;
          continue;
        }
        if (text[i] === "}") {
          i += 1;
          return out;
        }
        return fail();
      }
    }
    if (c === "[") {
      i += 1;
      const out = [];
      for (; ; ) {
        skip();
        if (text[i] === "]") {
          i += 1;
          return out;
        }
        out.push(readValue());
        skip();
        if (text[i] === ",") {
          i += 1;
          continue;
        }
        if (text[i] === "]") {
          i += 1;
          return out;
        }
        return fail();
      }
    }
    if (c === '"') return readString();
    const start = i;
    while (i < text.length && !",}] 	\n\r".includes(text[i])) i += 1;
    const raw = text.slice(start, i);
    if (!raw) return fail();
    if (raw === "true") return true;
    if (raw === "false") return false;
    if (raw === "null") return null;
    const number = Number(raw);
    if (!Number.isFinite(number)) return fail();
    return number;
  };
  const value = readValue();
  skip();
  if (i < text.length) fail();
  return value;
};
var kanbanServers = (doc) => {
  const out = [];
  for (const container of [doc?.mcp, doc?.mcp?.servers]) {
    if (!container || typeof container !== "object") continue;
    const server2 = container[AGENT_SERVER_NAME];
    if (server2 && typeof server2 === "object") out.push(server2);
  }
  return out;
};
var commandPath = (server2) => {
  const command = Array.isArray(server2?.command) ? server2.command : [server2?.command];
  return command.find((item) => typeof item === "string" && /[\\/]mcp[\\/]main\.js$/.test(item)) || "";
};
var legacyAgentEntry = ({ env = process.env, home = (0, import_node_os2.homedir)(), files } = {}) => {
  const paths = files || agentConfigFiles(env, home);
  for (const file of paths) {
    let doc;
    try {
      doc = parseJsonc((0, import_node_fs5.readFileSync)(file, "utf8").replace(/^\uFEFF/, ""));
    } catch {
      continue;
    }
    const servers = kanbanServers(doc);
    if (!servers.length) continue;
    return { found: true, file, path: commandPath(servers[0]) };
  }
  return null;
};
var agentVersion = () => {
  try {
    return String(JSON.parse((0, import_node_fs5.readFileSync)((0, import_node_path5.join)(ROOT, "package.json"), "utf8")).version || "");
  } catch {
    return "";
  }
};
var readAgentHeartbeat = () => {
  try {
    const value = JSON.parse((0, import_node_fs5.readFileSync)(HEARTBEAT, "utf8"));
    const at = typeof value?.at === "string" ? value.at : "";
    return {
      version: typeof value?.version === "string" ? value.version : "",
      at,
      location: typeof value?.location === "string" ? value.location : "",
      event: typeof value?.event === "string" ? value.event : "",
      savedAt: (0, import_node_fs5.existsSync)(HEARTBEAT) ? new Date((0, import_node_fs5.statSync)(HEARTBEAT).mtimeMs).toISOString() : at
    };
  } catch {
    return null;
  }
};
var pluginFolder = () => {
  try {
    return (0, import_node_fs5.realpathSync)((0, import_node_path5.join)(ROOT, "plugin"));
  } catch {
    return "";
  }
};

// src/shared/local.js
var import_node_fs6 = require("node:fs");
var import_node_path6 = require("node:path");
var import_node_crypto = require("node:crypto");

// src/shared/defaults.js
var DEFAULT_LIST_NAMES = ["IDEAS", "EN PROGRESO", "HECHO"];
var POSITION_STEP = 65536;
var ensureDefaultLists = async (client2, boardId) => {
  const board = await client2.readBoard(boardId);
  const present = new Set(
    (board.lists || []).map((list) => String(list.name || "").trim().toUpperCase())
  );
  const missing = DEFAULT_LIST_NAMES.filter((name) => !present.has(name));
  if (!missing.length) return { created: [], board };
  let position = (board.lists || []).reduce((max, list) => Math.max(max, Number(list.position) || 0), 0) + POSITION_STEP;
  const created = [];
  for (const name of missing) {
    created.push(await client2.createList(name, boardId, position));
    position += POSITION_STEP;
  }
  return { created, board: await client2.readBoard(boardId) };
};
var WORK_LIST_NAME = /(^|\b)(en progreso|en proceso|in progress|doing|en curso|wip)(\b|$)/i;
var workListFor = (snapshot) => {
  const named = snapshot?.lists?.find((list) => WORK_LIST_NAME.test(list.name));
  if (named) return named;
  const candidates = (snapshot?.lists || []).filter((list) => list.id !== snapshot.doneListId);
  return candidates[1] || null;
};

// src/shared/planka.js
var POSITION_STEP2 = 65536;
var DONE_NAME = /(^|\b)(hecho|done|completad[oa]?s?|finalizad[oa]?s?|listo)(\b|$)/i;
var PlankaError = class extends Error {
  constructor(message, options = {}) {
    super(message);
    this.name = "PlankaError";
    this.kind = options.kind || "api";
    this.status = options.status || 0;
    this.step = options.step || "";
    this.code = options.code || "";
  }
};
var byPosition = (a, b) => {
  const left = Number.isFinite(a?.position) ? a.position : Number.POSITIVE_INFINITY;
  const right = Number.isFinite(b?.position) ? b.position : Number.POSITIVE_INFINITY;
  if (left !== right) return left - right;
  return String(a?.id ?? "").localeCompare(String(b?.id ?? ""));
};
var textOf = (value) => typeof value === "string" ? value : "";
var messageFrom = (data, fallback) => {
  if (!data || typeof data !== "object") return fallback;
  if (typeof data.message === "string" && data.message) return data.message;
  if (Array.isArray(data.problems) && data.problems.length) return data.problems.join(" \xB7 ");
  return fallback;
};
var normaliseBaseUrl = (value) => {
  const raw = textOf(value).trim() || DEFAULT_BASE_URL;
  return raw.replace(/\/+$/, "");
};
var encode = (value) => encodeURIComponent(String(value));
var dueTimestamp = (value) => {
  if (!value) return null;
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const date2 = /* @__PURE__ */ new Date(`${value}T12:00:00`);
    return Number.isNaN(date2.getTime()) ? null : date2.toISOString();
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};
var pathOf = (value) => {
  const raw = textOf(value);
  if (!raw) return "";
  try {
    const url = new URL(raw);
    return `${url.pathname}${url.search}`;
  } catch {
    return raw.startsWith("/") ? raw : "";
  }
};
var attachmentView = (attachment) => {
  const data = attachment?.data && typeof attachment.data === "object" ? attachment.data : {};
  const thumbnails = data.thumbnailUrls && typeof data.thumbnailUrls === "object" ? data.thumbnailUrls : {};
  const image = data.image && typeof data.image === "object" ? data.image : null;
  const type = textOf(attachment?.type) || "file";
  const url = textOf(data.url);
  return {
    id: String(attachment?.id || ""),
    cardId: String(attachment?.cardId || ""),
    name: textOf(attachment?.name) || "Adjunto",
    type,
    externalUrl: type === "link" ? url : "",
    mime: textOf(data.mimeType),
    size: Number.isFinite(data.size) && data.size >= 0 ? data.size : 0,
    isImage: Boolean(image),
    width: Number.isFinite(image?.width) ? image.width : 0,
    height: Number.isFinite(image?.height) ? image.height : 0,
    url,
    path: pathOf(url),
    thumbnailUrl: textOf(thumbnails.outside360),
    thumbnailPath: pathOf(thumbnails.outside360),
    previewUrl: textOf(thumbnails.outside720),
    previewPath: pathOf(thumbnails.outside720),
    createdAt: textOf(attachment?.createdAt)
  };
};
var PlankaClient = class {
  constructor(config, options = {}) {
    this.baseUrl = normaliseBaseUrl(config?.baseUrl);
    this.token = textOf(config?.token);
    this.email = textOf(config?.email);
    this.password = textOf(options.password);
    this.onToken = typeof options.onToken === "function" ? options.onToken : null;
    this.reauthing = null;
  }
  async request(path, options = {}) {
    const method = options.method || "GET";
    const auth = options.auth !== false;
    const retry = options.retry !== false;
    const form = typeof FormData !== "undefined" && options.form instanceof FormData ? options.form : null;
    const headers = { Accept: "application/json" };
    if (!form && options.body !== void 0) headers["Content-Type"] = "application/json";
    if (options.basic) headers.Authorization = `Basic ${options.basic}`;
    else if (auth && this.token) headers.Authorization = `Bearer ${this.token}`;
    let response;
    try {
      response = await fetch(`${this.baseUrl}${path}`, {
        method,
        headers,
        body: form || (options.body === void 0 ? void 0 : JSON.stringify(options.body)),
        signal: AbortSignal.timeout(options.timeout || 15e3)
      });
    } catch (error) {
      throw new PlankaError(
        error?.name === "TimeoutError" || error?.name === "AbortError" ? "Planka no ha respondido a tiempo." : "No se puede conectar con Planka.",
        { kind: "network" }
      );
    }
    const raw = await response.text();
    let data = null;
    if (raw) {
      try {
        data = JSON.parse(raw);
      } catch {
        data = { message: raw.slice(0, 300) };
      }
    }
    if (response.status === 401 && auth && retry && this.password) {
      await this.relogin();
      return this.request(path, { ...options, retry: false });
    }
    if (!response.ok) {
      const step = textOf(data?.step);
      const message = messageFrom(data, `Planka ha respondido ${response.status}.`);
      if (response.status === 403 && (step === "accept-terms" || /terms|t[eé]rminos/i.test(message))) {
        throw new PlankaError(
          "Planka pide aceptar los t\xE9rminos: entra una vez en Planka y vuelve a intentarlo.",
          { kind: "terms", status: 403, step, code: textOf(data?.code) }
        );
      }
      if (response.status === 403 && (step === "verify-totp" || /totp/i.test(message))) {
        throw new PlankaError("Planka pide el c\xF3digo de doble factor. Entra en Planka y vuelve a intentarlo.", {
          kind: "totp",
          status: 403,
          step
        });
      }
      if (response.status === 401) {
        if (options.basic) {
          throw new PlankaError("Correo o contrase\xF1a incorrectos.", {
            kind: "credentials",
            status: 401,
            code: textOf(data?.code)
          });
        }
        throw new PlankaError("La sesi\xF3n de Planka ha caducado. Vuelve a entrar en Kanban.", {
          kind: "auth",
          status: 401,
          code: textOf(data?.code)
        });
      }
      throw new PlankaError(message, {
        kind: "api",
        status: response.status,
        code: textOf(data?.code)
      });
    }
    return data;
  }
  async login() {
    if (!this.email || !this.password) {
      throw new PlankaError("Hacen falta el correo y la contrase\xF1a de Planka.", { kind: "credentials" });
    }
    const basic = Buffer.from(`${this.email}:${this.password}`).toString("base64");
    let data;
    try {
      data = await this.request("/api/access-tokens", {
        method: "POST",
        auth: false,
        basic,
        body: { emailOrUsername: this.email, password: this.password },
        timeout: 15e3
      });
    } catch (error) {
      if (!(error instanceof PlankaError) || error.status !== 400) throw error;
      data = await this.request("/api/access-tokens", {
        method: "POST",
        auth: false,
        basic,
        body: {},
        timeout: 15e3
      });
    }
    const token = typeof data?.item === "string" ? data.item : "";
    if (!token) {
      throw new PlankaError("Planka no ha devuelto un token de acceso.", { kind: "credentials" });
    }
    this.token = token;
    if (this.onToken) this.onToken(token);
    return token;
  }
  async relogin() {
    if (!this.password) {
      throw new PlankaError("La sesi\xF3n de Planka ha caducado. Vuelve a entrar en Kanban.", { kind: "auth" });
    }
    if (!this.reauthing) {
      this.reauthing = this.login().finally(() => {
        this.reauthing = null;
      });
    }
    return this.reauthing;
  }
  // The board payload already carries every attachment with its download and
  // thumbnail URLs. The panel gets the bytes through the service, never from
  // Planka, so this only needs to read one file at a time.
  async readAttachmentFile(path) {
    const target = /^https?:\/\//i.test(path) ? path : `${this.baseUrl}${path}`;
    let response;
    try {
      response = await fetch(target, {
        headers: { Accept: "*/*", ...this.token ? { Cookie: `accessToken=${this.token}` } : {} },
        signal: AbortSignal.timeout(3e4)
      });
    } catch (error) {
      throw new PlankaError(
        error?.name === "TimeoutError" || error?.name === "AbortError" ? "Planka no ha respondido a tiempo." : "No se puede conectar con Planka.",
        { kind: "network" }
      );
    }
    if (response.status === 401 && this.password) {
      await this.relogin();
      return this.readAttachmentFile(path);
    }
    if (response.status === 401) {
      throw new PlankaError("La sesi\xF3n de Planka ha caducado. Vuelve a entrar en Kanban.", {
        kind: "auth",
        status: 401
      });
    }
    if (!response.ok) {
      throw new PlankaError("Ese adjunto ya no est\xE1 en Planka.", { kind: "not-found", status: response.status });
    }
    return {
      buffer: Buffer.from(await response.arrayBuffer()),
      mime: textOf(response.headers.get("content-type")) || "application/octet-stream"
    };
  }
  async uploadAttachment(cardId, { name, mime, buffer } = {}) {
    const title = textOf(name).trim().slice(0, 128) || "Adjunto";
    if (!buffer || !buffer.length) {
      throw new PlankaError("El archivo est\xE1 vac\xEDo.", { kind: "validation" });
    }
    const form = new FormData();
    form.append("type", "file");
    form.append("name", title);
    form.append("file", new Blob([buffer], { type: textOf(mime) || "application/octet-stream" }), title);
    const data = await this.request(`/api/cards/${encode(cardId)}/attachments`, {
      method: "POST",
      form,
      timeout: 6e4
    });
    return data?.item ?? null;
  }
  async deleteAttachment(attachmentId) {
    await this.request(`/api/attachments/${encode(attachmentId)}`, { method: "DELETE" });
    return true;
  }
  async setCardCover(cardId, attachmentId) {
    const data = await this.request(`/api/cards/${encode(cardId)}`, {
      method: "PATCH",
      body: { coverAttachmentId: attachmentId ? String(attachmentId) : null }
    });
    return data?.item ?? null;
  }
  async getBoards() {
    const data = await this.request("/api/projects");
    const boards = Array.isArray(data?.included?.boards) ? data.included.boards : [];
    const seen = /* @__PURE__ */ new Set();
    return boards.filter((board) => board && board.id && !seen.has(board.id) && seen.add(board.id)).map((board) => ({
      id: String(board.id),
      name: textOf(board.name) || "Tablero",
      projectId: String(board.projectId || ""),
      position: Number.isFinite(board.position) ? board.position : 0,
      url: `${this.baseUrl}/boards/${board.id}`
    })).sort((a, b) => a.name.localeCompare(b.name, "es"));
  }
  async getProjects() {
    const data = await this.request("/api/projects");
    const projects = Array.isArray(data?.items) ? data.items : [];
    return projects.filter((project) => project && project.id).map((project) => ({
      id: String(project.id),
      name: textOf(project.name) || "Proyecto"
    })).sort((a, b) => a.name.localeCompare(b.name, "es"));
  }
  async createProject(name) {
    const trimmed = textOf(name).trim().slice(0, 128);
    if (!trimmed) throw new PlankaError("El proyecto necesita un nombre.", { kind: "validation" });
    const data = await this.request("/api/projects", {
      method: "POST",
      body: { type: "private", name: trimmed }
    });
    const item = data?.item;
    if (!item?.id) throw new PlankaError("Planka no ha devuelto el proyecto creado.", { kind: "api" });
    return { id: String(item.id), name: textOf(item.name).trim() || trimmed };
  }
  async createBoard(name, projectId, position) {
    const trimmed = textOf(name).trim().slice(0, 128);
    if (!trimmed) throw new PlankaError("El tablero necesita un nombre.", { kind: "validation" });
    let at = Number.isFinite(position) && position >= 0 ? position : null;
    if (at === null) {
      const boards = await this.getBoards();
      const siblings = boards.filter((board) => board.projectId === String(projectId));
      at = siblings.reduce((max, board) => Math.max(max, Number(board.position) || 0), 0) + POSITION_STEP2;
    }
    const form = new FormData();
    form.append("name", trimmed);
    form.append("position", String(at));
    const data = await this.request(`/api/projects/${encode(projectId)}/boards`, {
      method: "POST",
      form
    });
    const item = data?.item;
    if (!item?.id) throw new PlankaError("Planka no ha devuelto el tablero creado.", { kind: "api" });
    return {
      id: String(item.id),
      name: textOf(item.name).trim() || trimmed,
      projectId: String(item.projectId || projectId),
      position: Number.isFinite(item.position) ? item.position : at,
      url: `${this.baseUrl}/boards/${item.id}`
    };
  }
  async resolveBoardId(boardId) {
    if (boardId) return String(boardId);
    const boards = await this.getBoards();
    if (!boards.length) {
      throw new PlankaError("Tu usuario de Planka no tiene tableros.", { kind: "empty" });
    }
    return boards[0].id;
  }
  async readBoard(boardId) {
    const data = await this.request(`/api/boards/${encode(boardId)}`);
    return normaliseBoard(data, this.baseUrl, boardId);
  }
  async findCard(cardId, boardId) {
    const board = await this.readBoard(boardId);
    const card = flattenCards(board).find((item) => item.id === String(cardId));
    if (!card) throw new PlankaError("Esa tarjeta ya no existe en Planka.", { kind: "not-found", status: 404 });
    return { board, card };
  }
  async createCard(listId, name, boardId, options = {}) {
    const title = String(name || "").trim().slice(0, 1024);
    if (!title) throw new PlankaError("El t\xEDtulo no puede quedar vac\xEDo.", { kind: "validation" });
    const board = await this.readBoard(boardId);
    const list = board.lists.find((item) => item.id === String(listId));
    if (!list) throw new PlankaError("Esa columna ya no existe en Planka.", { kind: "not-found", status: 404 });
    const position = topPosition(list.cards);
    const data = await this.request(`/api/lists/${encode(listId)}/cards`, {
      method: "POST",
      body: {
        type: "project",
        name: title,
        position,
        ...options.description ? { description: String(options.description) } : {},
        ...options.dueDate ? { dueDate: dueTimestamp(options.dueDate) } : {}
      }
    });
    return data?.item ?? null;
  }
  async updateCard(cardId, patch, boardId) {
    const body = {};
    if (typeof patch.name === "string") {
      const name = patch.name.trim();
      if (!name) throw new PlankaError("El t\xEDtulo no puede quedar vac\xEDo.", { kind: "validation" });
      body.name = name.slice(0, 1024);
    }
    if (patch.description !== void 0) {
      const description = typeof patch.description === "string" ? patch.description : "";
      body.description = description.trim() ? description : null;
    }
    if (patch.dueDate !== void 0) body.dueDate = dueTimestamp(patch.dueDate);
    if (patch.isDueCompleted !== void 0) body.isDueCompleted = Boolean(patch.isDueCompleted);
    if (patch.listId !== void 0) {
      const board = await this.readBoard(boardId);
      const list = board.lists.find((item) => item.id === String(patch.listId));
      if (!list) throw new PlankaError("Esa columna ya no existe en Planka.", { kind: "not-found", status: 404 });
      const index = Number.isInteger(patch.index) ? Math.max(0, Math.min(patch.index, list.cards.length)) : 0;
      body.listId = list.id;
      body.position = positionAtIndex(list.cards, index, cardId);
    }
    if (!Object.keys(body).length) return null;
    const data = await this.request(`/api/cards/${encode(cardId)}`, { method: "PATCH", body });
    return data?.item ?? null;
  }
  async renameList(listId, name) {
    const trimmed = String(name || "").trim().slice(0, 128);
    if (!trimmed) throw new PlankaError("El nombre de la columna no puede quedar vac\xEDo.", { kind: "validation" });
    const data = await this.request(`/api/lists/${encode(listId)}`, {
      method: "PATCH",
      body: { name: trimmed }
    });
    return data?.item ?? null;
  }
  async createList(name, boardId, position) {
    const trimmed = String(name || "").trim().slice(0, 128);
    if (!trimmed) throw new PlankaError("La columna necesita un nombre.", { kind: "validation" });
    let at = Number.isFinite(position) && position >= 0 ? position : null;
    if (at === null) {
      const board = await this.readBoard(boardId);
      at = board.lists.reduce((max, list) => Math.max(max, Number(list.position) || 0), 0) + POSITION_STEP2;
    }
    const data = await this.request(`/api/boards/${encode(boardId)}/lists`, {
      method: "POST",
      body: { type: "active", name: trimmed, position: at }
    });
    const item = data?.item;
    if (!item?.id) throw new PlankaError("Planka no ha devuelto la columna creada.", { kind: "api" });
    return {
      id: String(item.id),
      name: textOf(item.name).trim() || trimmed,
      color: textOf(item.color),
      position: Number.isFinite(item.position) ? item.position : at,
      cards: []
    };
  }
  async moveCard(cardId, listId, index, boardId) {
    const board = await this.readBoard(boardId);
    const card = flattenCards(board).find((item) => item.id === String(cardId));
    if (!card) throw new PlankaError("Esa tarjeta ya no existe en Planka.", { kind: "not-found", status: 404 });
    const list = board.lists.find((item) => item.id === String(listId));
    if (!list) throw new PlankaError("Esa columna ya no existe en Planka.", { kind: "not-found", status: 404 });
    const targetIndex = Number.isInteger(index) ? Math.max(0, Math.min(index, list.cards.filter((item) => item.id !== card.id).length)) : 0;
    const position = positionAtIndex(list.cards, targetIndex, card.id);
    const data = await this.request(`/api/cards/${encode(cardId)}`, {
      method: "PATCH",
      body: { listId: list.id, position }
    });
    return data?.item ?? null;
  }
  async completeCard(cardId, boardId) {
    const board = await this.readBoard(boardId);
    const card = flattenCards(board).find((item) => item.id === String(cardId));
    if (!card) throw new PlankaError("Esa tarjeta ya no existe en Planka.", { kind: "not-found", status: 404 });
    if (!board.doneListId) {
      throw new PlankaError("Este tablero no tiene una columna HECHO donde completar la tarjeta.", {
        kind: "validation"
      });
    }
    if (card.listId === board.doneListId) return { item: null, already: true };
    const done = board.lists.find((item) => item.id === board.doneListId);
    const position = topPosition(done?.cards ?? []);
    const data = await this.request(`/api/cards/${encode(cardId)}`, {
      method: "PATCH",
      body: { listId: board.doneListId, position }
    });
    return { item: data?.item ?? null, already: false };
  }
  async deleteCard(cardId) {
    await this.request(`/api/cards/${encode(cardId)}`, { method: "DELETE" });
    return true;
  }
  async addChecklist(cardId, name, boardId, tasks = []) {
    const board = await this.readBoard(boardId);
    const card = flattenCards(board).find((item) => item.id === String(cardId));
    if (!card) throw new PlankaError("Esa tarjeta ya no existe en Planka.", { kind: "not-found", status: 404 });
    const position = card.taskLists.length ? Math.max(...card.taskLists.map((item) => item.position || 0)) + POSITION_STEP2 : POSITION_STEP2;
    const created = await this.request(`/api/cards/${encode(cardId)}/task-lists`, {
      method: "POST",
      body: { name: String(name || "Checklist").trim().slice(0, 128) || "Checklist", position }
    });
    const taskListId = created?.item?.id;
    const added = [];
    if (taskListId) {
      let next = POSITION_STEP2;
      for (const taskName of tasks) {
        const trimmed = String(taskName || "").trim();
        if (!trimmed) continue;
        const data = await this.request(`/api/task-lists/${encode(taskListId)}/tasks`, {
          method: "POST",
          body: { name: trimmed.slice(0, 1024), position: next }
        });
        next += POSITION_STEP2;
        if (data?.item) added.push(data.item);
      }
    }
    return { taskList: created?.item ?? null, tasks: added };
  }
  async addTask(taskListId, name, boardId) {
    const board = await this.readBoard(await this.resolveBoardId(boardId));
    const taskList = board.lists.flatMap((list) => list.cards).flatMap((card) => card.taskLists).find((item) => item.id === String(taskListId));
    const position = taskList && taskList.tasks.length ? Math.max(...taskList.tasks.map((task) => task.position || 0)) + POSITION_STEP2 : POSITION_STEP2;
    const data = await this.request(`/api/task-lists/${encode(taskListId)}/tasks`, {
      method: "POST",
      body: { name: String(name || "").trim().slice(0, 1024), position }
    });
    return data?.item ?? null;
  }
  async checkTask(taskId, isCompleted) {
    const data = await this.request(`/api/tasks/${encode(taskId)}`, {
      method: "PATCH",
      body: { isCompleted: Boolean(isCompleted) }
    });
    return data?.item ?? null;
  }
  async addLabel(cardId, labelId) {
    const data = await this.request(`/api/cards/${encode(cardId)}/card-labels`, {
      method: "POST",
      body: { labelId: String(labelId) }
    });
    return data?.item ?? null;
  }
  // Planka 2.x moved label removal to
  // /cards/:cardId/card-labels/labelId:<id>; 1.x only has
  // /card-labels/:cardLabelId. Try the current route, fall back on 404.
  async deleteCardLabel(cardId, labelId, cardLabelId) {
    try {
      await this.request(`/api/cards/${encode(cardId)}/card-labels/labelId:${encode(labelId)}`, {
        method: "DELETE"
      });
      return true;
    } catch (error) {
      if (error?.status !== 404 || !cardLabelId) throw error;
      await this.request(`/api/card-labels/${encode(cardLabelId)}`, { method: "DELETE" });
      return true;
    }
  }
  async removeLabel(cardId, labelId, boardId) {
    const { board } = await this.findCard(cardId, boardId);
    const card = flattenCards(board).find((item) => item.id === String(cardId));
    const match = card?.labels.find((label) => label.id === String(labelId));
    if (!match?.cardLabelId) return false;
    await this.deleteCardLabel(cardId, labelId, match.cardLabelId);
    return true;
  }
  async toggleLabel(cardId, labelId, boardId) {
    const { board } = await this.findCard(cardId, boardId);
    const card = flattenCards(board).find((item) => item.id === String(cardId));
    const match = card?.labels.find((label) => label.id === String(labelId));
    if (match) {
      await this.deleteCardLabel(cardId, labelId, match.cardLabelId);
      return false;
    }
    await this.addLabel(cardId, labelId);
    return true;
  }
};
var flattenCards = (board) => board.lists.flatMap((list) => list.cards);
var topPosition = (cards) => {
  const positions = cards.map((card) => Number(card.position)).filter((value) => Number.isFinite(value) && value > 0);
  if (!positions.length) return POSITION_STEP2;
  const first = Math.min(...positions);
  return first > 0 ? first / 2 : 0.5;
};
var positionAtIndex = (cards, index, movingId) => {
  const rest = cards.filter((card) => card.id !== String(movingId)).slice().sort(byPosition);
  const target = Math.max(0, Math.min(index, rest.length));
  const previous = rest[target - 1];
  const next = rest[target];
  const previousPosition = Number(previous?.position);
  const nextPositionValue = Number(next?.position);
  let position;
  if (Number.isFinite(previousPosition) && Number.isFinite(nextPositionValue)) {
    position = (previousPosition + nextPositionValue) / 2;
  } else if (Number.isFinite(nextPositionValue)) {
    position = nextPositionValue / 2;
  } else if (Number.isFinite(previousPosition)) {
    position = previousPosition + POSITION_STEP2;
  } else {
    position = POSITION_STEP2;
  }
  return position > 0 ? position : POSITION_STEP2;
};
var normaliseBoard = (payload, baseUrl, requestedBoardId) => {
  const item = payload?.item || {};
  const included = payload?.included || {};
  const labels = Array.isArray(included.labels) ? included.labels : [];
  const labelsById = new Map(labels.map((label) => [String(label.id), label]));
  const cardLabels = Array.isArray(included.cardLabels) ? included.cardLabels : [];
  const taskLists = Array.isArray(included.taskLists) ? included.taskLists : [];
  const tasks = Array.isArray(included.tasks) ? included.tasks : [];
  const attachments = Array.isArray(included.attachments) ? included.attachments : [];
  const attachmentsByCard = /* @__PURE__ */ new Map();
  for (const attachment of attachments) {
    const view2 = attachmentView(attachment);
    if (!view2.id || !view2.cardId) continue;
    const list = attachmentsByCard.get(view2.cardId) || [];
    list.push(view2);
    attachmentsByCard.set(view2.cardId, list);
  }
  for (const list of attachmentsByCard.values()) {
    list.sort((a, b) => {
      if (a.createdAt !== b.createdAt) return a.createdAt.localeCompare(b.createdAt);
      return a.id.localeCompare(b.id);
    });
  }
  const lists = (Array.isArray(included.lists) ? included.lists : []).filter((list) => list && list.type === "active").sort(byPosition).map((list) => ({
    id: String(list.id),
    name: textOf(list.name).trim() || "Sin nombre",
    color: textOf(list.color),
    position: Number.isFinite(list.position) ? list.position : 0,
    cards: []
  }));
  const listsById = new Map(lists.map((list) => [list.id, list]));
  const doneList = lists.find((list) => DONE_NAME.test(list.name)) || lists[lists.length - 1] || null;
  const cards = (Array.isArray(included.cards) ? included.cards : []).filter((card) => card && !card.isClosed && listsById.has(String(card.listId))).sort(byPosition);
  for (const card of cards) {
    const list = listsById.get(String(card.listId));
    if (!list) continue;
    const cardTaskLists = taskLists.filter((taskList) => String(taskList.cardId) === String(card.id)).sort(byPosition).map((taskList) => {
      const cardTasks = tasks.filter((task) => String(task.taskListId) === String(taskList.id)).sort(byPosition).map((task) => ({
        id: String(task.id),
        name: textOf(task.name),
        isCompleted: Boolean(task.isCompleted),
        position: Number.isFinite(task.position) ? task.position : 0
      }));
      return {
        id: String(taskList.id),
        name: textOf(taskList.name) || "Checklist",
        position: Number.isFinite(taskList.position) ? taskList.position : 0,
        tasks: cardTasks
      };
    });
    const total = cardTaskLists.reduce((sum, taskList) => sum + taskList.tasks.length, 0);
    const done = cardTaskLists.reduce(
      (sum, taskList) => sum + taskList.tasks.filter((task) => task.isCompleted).length,
      0
    );
    const cardLabelRows = cardLabels.filter((cardLabel) => String(cardLabel.cardId) === String(card.id)).map((cardLabel) => {
      const label = labelsById.get(String(cardLabel.labelId));
      return label ? {
        id: String(label.id),
        name: textOf(label.name) || "Etiqueta",
        color: textOf(label.color),
        cardLabelId: String(cardLabel.id)
      } : null;
    }).filter(Boolean);
    const cardAttachments = attachmentsByCard.get(String(card.id)) || [];
    const coverAttachmentId = String(card.coverAttachmentId || "");
    const cover = cardAttachments.find((attachment) => attachment.id === coverAttachmentId) || null;
    list.cards.push({
      id: String(card.id),
      name: textOf(card.name),
      description: textOf(card.description),
      dueDate: card.dueDate ? String(card.dueDate) : "",
      isDueCompleted: Boolean(card.isDueCompleted),
      listId: list.id,
      position: Number.isFinite(card.position) ? card.position : 0,
      labels: cardLabelRows,
      taskLists: cardTaskLists,
      checklist: { total, done },
      attachments: cardAttachments,
      coverAttachmentId,
      cover
    });
  }
  for (const list of lists) list.cards.sort(byPosition);
  const allCards = lists.flatMap((list) => list.cards);
  const boardId = String(item.id || requestedBoardId || "");
  return {
    board: {
      id: boardId,
      name: textOf(item.name) || "Tablero",
      url: `${baseUrl}/boards/${boardId}`,
      baseUrl
    },
    lists,
    labels: labels.map((label) => ({
      id: String(label.id),
      name: textOf(label.name) || "Etiqueta",
      color: textOf(label.color)
    })).sort((a, b) => a.name.localeCompare(b.name, "es")),
    doneListId: doneList?.id || "",
    counts: {
      total: allCards.length,
      incomplete: doneList ? allCards.filter((card) => card.listId !== doneList.id).length : allCards.length
    },
    updatedAt: Date.now()
  };
};
var searchCards = (board, query) => {
  const needle = textOf(query).trim().toLowerCase();
  const cards = flattenCards(board);
  if (!needle) return cards;
  return cards.filter(
    (card) => card.name.toLowerCase().includes(needle) || card.description.toLowerCase().includes(needle)
  );
};

// src/shared/local.js
var POSITION_STEP3 = 65536;
var DONE_NAME2 = /(^|\b)(hecho|done|completad[oa]?s?|finalizad[oa]?s?|listo)(\b|$)/i;
var BOARD_ID = "local";
var DEFAULT_LABELS = [
  { name: "Urgente", color: "hsl(0 62% 58%)" },
  { name: "Importante", color: "hsl(38 78% 58%)" },
  { name: "Idea", color: "hsl(210 70% 62%)" }
];
var basePath = () => process.env.KANBAN_LOCAL_PATH || (0, import_node_path6.join)(DATA_DIR, "board.local.json");
var legacyBoardFile = /^board\.local(\..+)?\.json$/;
var adoptedBoards = false;
var adoptLegacyBoards = () => {
  if (adoptedBoards || process.env.KANBAN_LOCAL_PATH) return;
  adoptedBoards = true;
  if (ROOT === DATA_DIR) return;
  let names;
  try {
    names = (0, import_node_fs6.readdirSync)(ROOT);
  } catch {
    return;
  }
  for (const name of names) {
    if (!legacyBoardFile.test(name)) continue;
    const target = (0, import_node_path6.join)(DATA_DIR, name);
    if ((0, import_node_fs6.existsSync)(target)) continue;
    try {
      (0, import_node_fs6.mkdirSync)(DATA_DIR, { recursive: true, mode: 448 });
      (0, import_node_fs6.copyFileSync)((0, import_node_path6.join)(ROOT, name), target);
      (0, import_node_fs6.chmodSync)(target, 384);
    } catch {
    }
  }
};
var projectSlug = (projectKey) => {
  const text = String(projectKey || "").trim().replace(/[\\/]+$/, "");
  if (!text) return "";
  const tail = text.split(/[\\/]+/).filter(Boolean).pop() || "proyecto";
  const readable = tail.toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^[-.]+|-+$/g, "").slice(0, 40);
  const hash = (0, import_node_crypto.createHash)("sha1").update(text).digest("hex").slice(0, 8);
  return `${readable || "proyecto"}-${hash}`;
};
var localBoardPath = (projectKey = "") => {
  const slug = projectSlug(projectKey);
  if (!slug) return basePath();
  const base = basePath();
  const stem = (0, import_node_path6.basename)(base).toLowerCase().endsWith(".json") ? base.slice(0, -".json".length) : base;
  return (0, import_node_path6.join)((0, import_node_path6.dirname)(base), `${(0, import_node_path6.basename)(stem)}.${slug}.json`);
};
var lockPath = (projectKey) => `${localBoardPath(projectKey)}.lock`;
var sleep = (ms) => new Promise((resolve3) => setTimeout(resolve3, ms));
var byPosition2 = (a, b) => {
  const left = Number.isFinite(a?.position) ? a.position : Number.POSITIVE_INFINITY;
  const right = Number.isFinite(b?.position) ? b.position : Number.POSITIVE_INFINITY;
  if (left !== right) return left - right;
  return String(a?.id ?? "").localeCompare(String(b?.id ?? ""));
};
var uid = (prefix) => `${prefix}-${(0, import_node_crypto.randomUUID)()}`;
var toIso = (value) => {
  if (!value) return "";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const date2 = /* @__PURE__ */ new Date(`${value}T12:00:00`);
    return Number.isNaN(date2.getTime()) ? "" : date2.toISOString();
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
};
var emptyStore = () => ({
  version: 1,
  board: { id: BOARD_ID, name: "Kanban local" },
  lists: DEFAULT_LIST_NAMES.map((name, index) => ({
    id: `list-${index + 1}`,
    name,
    position: (index + 1) * POSITION_STEP3
  })),
  cards: [],
  labels: DEFAULT_LABELS.map((label, index) => ({
    id: `label-${index + 1}`,
    name: label.name,
    color: label.color
  })),
  cardLabels: [],
  taskLists: [],
  tasks: []
});
var normaliseStore = (value) => {
  const base = emptyStore();
  const store = value && typeof value === "object" ? value : {};
  const lists = Array.isArray(store.lists) && store.lists.length ? store.lists : base.lists;
  return {
    version: 1,
    board: {
      id: BOARD_ID,
      name: typeof store.board?.name === "string" && store.board.name.trim() ? store.board.name.trim().slice(0, 120) : base.board.name
    },
    lists: lists.filter((list) => list && list.id).map((list, index) => ({
      id: String(list.id),
      name: String(list.name || `Columna ${index + 1}`).slice(0, 120),
      position: Number.isFinite(list.position) ? list.position : (index + 1) * POSITION_STEP3
    })),
    cards: (Array.isArray(store.cards) ? store.cards : []).filter((card) => card && card.id && card.listId).map((card) => ({
      id: String(card.id),
      listId: String(card.listId),
      name: String(card.name || "Sin t\xEDtulo").slice(0, 1024),
      description: typeof card.description === "string" ? card.description : "",
      position: Number.isFinite(card.position) ? card.position : 0,
      dueDate: typeof card.dueDate === "string" ? card.dueDate : "",
      isDueCompleted: Boolean(card.isDueCompleted),
      createdAt: Number.isFinite(card.createdAt) ? card.createdAt : Date.now()
    })),
    labels: (Array.isArray(store.labels) ? store.labels : base.labels).filter((label) => label && label.id).map((label) => ({
      id: String(label.id),
      name: String(label.name || "Etiqueta").slice(0, 120),
      color: String(label.color || "hsl(210 20% 60%)")
    })),
    cardLabels: (Array.isArray(store.cardLabels) ? store.cardLabels : []).filter((link) => link && link.id && link.cardId && link.labelId).map((link) => ({ id: String(link.id), cardId: String(link.cardId), labelId: String(link.labelId) })),
    taskLists: (Array.isArray(store.taskLists) ? store.taskLists : []).filter((taskList) => taskList && taskList.id && taskList.cardId).map((taskList) => ({
      id: String(taskList.id),
      cardId: String(taskList.cardId),
      name: String(taskList.name || "Checklist").slice(0, 120),
      position: Number.isFinite(taskList.position) ? taskList.position : POSITION_STEP3
    })),
    tasks: (Array.isArray(store.tasks) ? store.tasks : []).filter((task) => task && task.id && task.taskListId).map((task) => ({
      id: String(task.id),
      taskListId: String(task.taskListId),
      name: String(task.name || "").slice(0, 1024),
      isCompleted: Boolean(task.isCompleted),
      position: Number.isFinite(task.position) ? task.position : POSITION_STEP3
    }))
  };
};
var parses = (file) => {
  try {
    JSON.parse((0, import_node_fs6.readFileSync)(file, "utf8"));
    return true;
  } catch {
    return false;
  }
};
var savedAtOf = (file) => {
  try {
    return new Date((0, import_node_fs6.statSync)(file).mtimeMs).toISOString();
  } catch {
    return "";
  }
};
var writeStore = (store, target) => {
  (0, import_node_fs6.mkdirSync)((0, import_node_path6.dirname)(target), { recursive: true, mode: 448 });
  const keepPrevious = !(0, import_node_fs6.existsSync)(target) || parses(target);
  const temp = `${target}.${process.pid}.tmp`;
  (0, import_node_fs6.writeFileSync)(temp, `${JSON.stringify(store, null, 2)}
`, { mode: 384 });
  (0, import_node_fs6.renameSync)(temp, target);
  try {
    (0, import_node_fs6.chmodSync)(target, 384);
  } catch {
  }
  if (!keepPrevious) return;
  try {
    (0, import_node_fs6.copyFileSync)(target, `${target}.prev`);
  } catch {
  }
};
var migrateLegacyBoard = (projectKey) => {
  if (!projectSlug(projectKey)) return;
  const legacy = basePath();
  const target = localBoardPath(projectKey);
  if ((0, import_node_fs6.existsSync)(target) || !(0, import_node_fs6.existsSync)(legacy)) return;
  let parsed;
  try {
    parsed = JSON.parse((0, import_node_fs6.readFileSync)(legacy, "utf8"));
  } catch {
    return;
  }
  writeStore(normaliseStore(parsed), target);
  try {
    (0, import_node_fs6.renameSync)(legacy, `${legacy}.migrated`);
  } catch {
  }
};
var readStore = (projectKey = "") => {
  adoptLegacyBoards();
  migrateLegacyBoard(projectKey);
  try {
    return normaliseStore(JSON.parse((0, import_node_fs6.readFileSync)(localBoardPath(projectKey), "utf8")));
  } catch {
    return emptyStore();
  }
};
var boardRecovery = (projectKey = "") => {
  const file = localBoardPath(projectKey);
  const previous = `${file}.prev`;
  const copy = (0, import_node_fs6.existsSync)(previous);
  const copyReadable = copy && parses(previous);
  if ((0, import_node_fs6.existsSync)(file)) {
    if (parses(file)) return { state: "ok", savedAt: "", canRestore: false };
    return { state: "corrupt", savedAt: copyReadable ? savedAtOf(previous) : "", canRestore: copyReadable };
  }
  if (!copy) return { state: "new", savedAt: "", canRestore: false };
  return { state: "missing", savedAt: copyReadable ? savedAtOf(previous) : "", canRestore: copyReadable };
};
var restoreBoard = (projectKey = "") => {
  const file = localBoardPath(projectKey);
  const previous = `${file}.prev`;
  const current = boardRecovery(projectKey);
  if (current.state === "ok" || !current.canRestore) return current;
  try {
    (0, import_node_fs6.copyFileSync)(previous, file);
    (0, import_node_fs6.chmodSync)(file, 384);
  } catch {
  }
  return boardRecovery(projectKey);
};
var withLock2 = async (projectKey, work) => {
  const lock = lockPath(projectKey);
  (0, import_node_fs6.mkdirSync)((0, import_node_path6.dirname)(lock), { recursive: true, mode: 448 });
  const deadline = Date.now() + 2500;
  let handle = null;
  while (handle === null) {
    try {
      handle = (0, import_node_fs6.openSync)(lock, "wx");
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
      try {
        if (Date.now() - (0, import_node_fs6.statSync)(lock).mtimeMs > 5e3) {
          (0, import_node_fs6.unlinkSync)(lock);
          continue;
        }
      } catch {
        continue;
      }
      if (Date.now() > deadline) {
        throw new PlankaError("El tablero local est\xE1 ocupado, int\xE9ntalo otra vez.", { kind: "busy" });
      }
      await sleep(25);
    }
  }
  try {
    return await work();
  } finally {
    try {
      (0, import_node_fs6.closeSync)(handle);
    } catch {
    }
    try {
      (0, import_node_fs6.unlinkSync)(lock);
    } catch {
    }
  }
};
var mutate = (projectKey, work) => withLock2(projectKey, () => {
  const store = readStore(projectKey);
  const result = work(store);
  writeStore(store, localBoardPath(projectKey));
  return result;
});
var topPosition2 = (cards) => {
  const positions = cards.map((card) => Number(card.position)).filter((value) => Number.isFinite(value) && value > 0);
  if (!positions.length) return POSITION_STEP3;
  const first = Math.min(...positions);
  return first > 0 ? first / 2 : 0.5;
};
var nextPosition = (rows) => {
  const positions = rows.map((row) => Number(row.position)).filter((value) => Number.isFinite(value) && value >= 0);
  return positions.length ? Math.max(...positions) + POSITION_STEP3 : POSITION_STEP3;
};
var positionAtIndex2 = (cards, index, movingId) => {
  const rest = cards.filter((card) => card.id !== String(movingId)).slice().sort(byPosition2);
  const target = Math.max(0, Math.min(index, rest.length));
  const previous = rest[target - 1];
  const next = rest[target];
  const previousPosition = Number(previous?.position);
  const nextPositionValue = Number(next?.position);
  if (Number.isFinite(previousPosition) && Number.isFinite(nextPositionValue)) {
    return (previousPosition + nextPositionValue) / 2;
  }
  if (Number.isFinite(nextPositionValue)) return nextPositionValue / 2;
  if (Number.isFinite(previousPosition)) return previousPosition + POSITION_STEP3;
  return POSITION_STEP3;
};
var findCardRow = (store, cardId) => {
  const card = store.cards.find((item) => item.id === String(cardId));
  if (!card) throw new PlankaError("Esa tarjeta ya no existe en el tablero local.", { kind: "not-found", status: 404 });
  return card;
};
var findListRow = (store, listId) => {
  const list = store.lists.find((item) => item.id === String(listId));
  if (!list) throw new PlankaError("Esa columna ya no existe en el tablero local.", { kind: "not-found", status: 404 });
  return list;
};
var view = (store) => {
  const lists = store.lists.slice().sort(byPosition2).map((list) => ({ id: list.id, name: list.name, color: "", position: list.position, cards: [] }));
  const listsById = new Map(lists.map((list) => [list.id, list]));
  const doneList = lists.find((list) => DONE_NAME2.test(list.name)) || lists[lists.length - 1] || null;
  for (const card of store.cards.slice().sort(byPosition2)) {
    const list = listsById.get(card.listId);
    if (!list) continue;
    const cardTaskLists = store.taskLists.filter((taskList) => taskList.cardId === card.id).sort(byPosition2).map((taskList) => {
      const cardTasks = store.tasks.filter((task) => task.taskListId === taskList.id).sort(byPosition2).map((task) => ({
        id: task.id,
        name: task.name,
        isCompleted: Boolean(task.isCompleted),
        position: task.position
      }));
      return { id: taskList.id, name: taskList.name, position: taskList.position, tasks: cardTasks };
    });
    const total = cardTaskLists.reduce((sum, taskList) => sum + taskList.tasks.length, 0);
    const done = cardTaskLists.reduce(
      (sum, taskList) => sum + taskList.tasks.filter((task) => task.isCompleted).length,
      0
    );
    const cardLabelRows = store.cardLabels.filter((link) => link.cardId === card.id).map((link) => {
      const label = store.labels.find((item) => item.id === link.labelId);
      return label ? { id: label.id, name: label.name, color: label.color, cardLabelId: link.id } : null;
    }).filter(Boolean);
    list.cards.push({
      id: card.id,
      name: card.name,
      description: card.description,
      dueDate: card.dueDate || "",
      isDueCompleted: Boolean(card.isDueCompleted),
      listId: list.id,
      position: card.position,
      labels: cardLabelRows,
      taskLists: cardTaskLists,
      checklist: { total, done }
    });
  }
  for (const list of lists) list.cards.sort(byPosition2);
  const allCards = lists.flatMap((list) => list.cards);
  return {
    board: { id: store.board.id, name: store.board.name, url: "", baseUrl: "" },
    lists,
    labels: store.labels.slice().map((label) => ({ id: label.id, name: label.name, color: label.color })).sort((a, b) => a.name.localeCompare(b.name, "es")),
    doneListId: doneList?.id || "",
    counts: {
      total: allCards.length,
      incomplete: doneList ? allCards.filter((card) => card.listId !== doneList.id).length : allCards.length
    },
    updatedAt: Date.now()
  };
};
var LocalClient = class {
  constructor(config = {}) {
    this.boardId = BOARD_ID;
    this.boardName = typeof config?.boardName === "string" ? config.boardName : "";
    this.projectKey = typeof config?.projectKey === "string" ? config.projectKey.trim() : "";
  }
  async login() {
    return { token: "local" };
  }
  async getBoards() {
    const store = readStore(this.projectKey);
    return [
      {
        id: BOARD_ID,
        name: store.board.name || "Kanban local",
        projectId: "local",
        position: 0,
        url: ""
      }
    ];
  }
  async resolveBoardId() {
    return BOARD_ID;
  }
  async readBoard() {
    return view(readStore(this.projectKey));
  }
  async findCard(cardId, boardId) {
    const board = await this.readBoard(boardId);
    const card = board.lists.flatMap((list) => list.cards).find((item) => item.id === String(cardId));
    if (!card) throw new PlankaError("Esa tarjeta ya no existe en el tablero local.", { kind: "not-found", status: 404 });
    return { board, card };
  }
  async createCard(listId, name, boardId, options = {}) {
    return mutate(this.projectKey, (store) => {
      const list = findListRow(store, listId);
      const title = String(name || "").trim().slice(0, 1024);
      if (!title) throw new PlankaError("El t\xEDtulo no puede quedar vac\xEDo.", { kind: "validation" });
      const card = {
        id: uid("card"),
        listId: list.id,
        name: title,
        description: typeof options.description === "string" ? options.description : "",
        position: topPosition2(store.cards.filter((item) => item.listId === list.id)),
        dueDate: toIso(options.dueDate),
        isDueCompleted: false,
        createdAt: Date.now()
      };
      store.cards.push(card);
      return card;
    });
  }
  async updateCard(cardId, patch = {}, boardId) {
    return mutate(this.projectKey, (store) => {
      const card = findCardRow(store, cardId);
      if (typeof patch.name === "string") {
        const name = patch.name.trim();
        if (!name) throw new PlankaError("El t\xEDtulo no puede quedar vac\xEDo.", { kind: "validation" });
        card.name = name.slice(0, 1024);
      }
      if (patch.description !== void 0) {
        const description = typeof patch.description === "string" ? patch.description : "";
        card.description = description.trim() ? description : "";
      }
      if (patch.dueDate !== void 0) card.dueDate = toIso(patch.dueDate);
      if (patch.isDueCompleted !== void 0) card.isDueCompleted = Boolean(patch.isDueCompleted);
      if (patch.listId !== void 0) {
        const list = findListRow(store, patch.listId);
        const index = Number.isInteger(patch.index) ? patch.index : 0;
        card.listId = list.id;
        card.position = positionAtIndex2(
          store.cards.filter((item) => item.listId === list.id),
          index,
          card.id
        );
      }
      return card;
    });
  }
  async moveCard(cardId, listId, index, boardId) {
    return mutate(this.projectKey, (store) => {
      const card = findCardRow(store, cardId);
      const list = findListRow(store, listId);
      const target = Number.isInteger(index) ? index : 0;
      card.listId = list.id;
      card.position = positionAtIndex2(
        store.cards.filter((item) => item.listId === list.id),
        target,
        card.id
      );
      return card;
    });
  }
  async completeCard(cardId, boardId) {
    return mutate(this.projectKey, (store) => {
      const card = findCardRow(store, cardId);
      const lists = store.lists.slice().sort(byPosition2);
      const done = lists.find((list) => DONE_NAME2.test(list.name)) || lists[lists.length - 1];
      if (!done) throw new PlankaError("Este tablero no tiene una columna HECHO.", { kind: "validation" });
      if (card.listId === done.id) return { item: null, already: true };
      card.position = topPosition2(
        store.cards.filter((item) => item.listId === done.id && item.id !== card.id)
      );
      card.listId = done.id;
      return { item: card, already: false };
    });
  }
  async deleteCard(cardId) {
    return mutate(this.projectKey, (store) => {
      const id = String(cardId);
      store.cards = store.cards.filter((card) => card.id !== id);
      const taskLists = new Set(store.taskLists.filter((taskList) => taskList.cardId === id).map((item) => item.id));
      store.taskLists = store.taskLists.filter((taskList) => taskList.cardId !== id);
      store.tasks = store.tasks.filter((task) => !taskLists.has(task.taskListId));
      store.cardLabels = store.cardLabels.filter((link) => link.cardId !== id);
      return true;
    });
  }
  async renameList(listId, name) {
    return mutate(this.projectKey, (store) => {
      const list = findListRow(store, listId);
      const trimmed = String(name || "").trim().slice(0, 120);
      if (!trimmed) throw new PlankaError("El nombre de la columna no puede quedar vac\xEDo.", { kind: "validation" });
      list.name = trimmed;
      return list;
    });
  }
  // Same surface as PlankaClient.createList. The position is computed inside
  // the store lock so two callers cannot append to the same slot.
  async createList(name) {
    const trimmed = String(name || "").trim().slice(0, 120);
    if (!trimmed) throw new PlankaError("La columna necesita un nombre.", { kind: "validation" });
    return mutate(this.projectKey, (store) => {
      const list = {
        id: uid("list"),
        name: trimmed,
        position: nextPosition(store.lists)
      };
      store.lists.push(list);
      return { id: list.id, name: list.name, color: "", position: list.position, cards: [] };
    });
  }
  async addChecklist(cardId, name, boardId, tasks = []) {
    return mutate(this.projectKey, (store) => {
      const card = findCardRow(store, cardId);
      const taskList = {
        id: uid("checklist"),
        cardId: card.id,
        name: String(name || "Checklist").trim().slice(0, 120) || "Checklist",
        position: nextPosition(store.taskLists.filter((item) => item.cardId === card.id))
      };
      store.taskLists.push(taskList);
      const added = [];
      let position = POSITION_STEP3;
      for (const taskName of tasks) {
        const trimmed = String(taskName || "").trim();
        if (!trimmed) continue;
        const task = {
          id: uid("task"),
          taskListId: taskList.id,
          name: trimmed.slice(0, 1024),
          isCompleted: false,
          position
        };
        position += POSITION_STEP3;
        store.tasks.push(task);
        added.push(task);
      }
      return { taskList, tasks: added };
    });
  }
  // Same surface as PlankaClient.addTask: the board is the store this client
  // already holds, so the third argument is accepted and unused.
  async addTask(taskListId, name, boardId) {
    return mutate(this.projectKey, (store) => {
      const taskList = store.taskLists.find((item) => item.id === String(taskListId));
      if (!taskList) throw new PlankaError("Esa checklist ya no existe.", { kind: "not-found", status: 404 });
      const task = {
        id: uid("task"),
        taskListId: taskList.id,
        name: String(name || "").trim().slice(0, 1024),
        isCompleted: false,
        position: nextPosition(store.tasks.filter((item) => item.taskListId === taskList.id))
      };
      store.tasks.push(task);
      return task;
    });
  }
  async checkTask(taskId, isCompleted) {
    return mutate(this.projectKey, (store) => {
      const task = store.tasks.find((item) => item.id === String(taskId));
      if (!task) throw new PlankaError("Esa tarea ya no existe.", { kind: "not-found", status: 404 });
      task.isCompleted = Boolean(isCompleted);
      return task;
    });
  }
  async addLabel(cardId, labelId) {
    return mutate(this.projectKey, (store) => {
      const card = findCardRow(store, cardId);
      const label = store.labels.find((item) => item.id === String(labelId));
      if (!label) throw new PlankaError("Esa etiqueta ya no existe.", { kind: "not-found", status: 404 });
      const existing = store.cardLabels.find((link2) => link2.cardId === card.id && link2.labelId === label.id);
      if (existing) return existing;
      const link = { id: uid("cardlabel"), cardId: card.id, labelId: label.id };
      store.cardLabels.push(link);
      return link;
    });
  }
  async removeLabel(cardId, labelId, boardId) {
    return mutate(this.projectKey, (store) => {
      const before = store.cardLabels.length;
      store.cardLabels = store.cardLabels.filter(
        (link) => !(link.cardId === String(cardId) && link.labelId === String(labelId))
      );
      return store.cardLabels.length !== before;
    });
  }
  async toggleLabel(cardId, labelId, boardId) {
    const store = readStore(this.projectKey);
    const has = store.cardLabels.some(
      (link) => link.cardId === String(cardId) && link.labelId === String(labelId)
    );
    if (has) {
      await this.removeLabel(cardId, labelId, boardId);
      return false;
    }
    await this.addLabel(cardId, labelId);
    return true;
  }
};
var csvCell = (value) => {
  const text = String(value ?? "").replace(/"/g, '""');
  return /[",\n]/.test(text) ? `"${text}"` : text;
};
var storeRows = (store) => {
  const lists = store.lists.slice().sort(byPosition2);
  const doneId = (lists.find((list) => DONE_NAME2.test(list.name)) || lists[lists.length - 1])?.id;
  return lists.map((list) => ({
    list,
    cards: store.cards.filter((card) => card.listId === list.id).sort(byPosition2).map((card) => {
      const taskLists = store.taskLists.filter((taskList) => taskList.cardId === card.id);
      const tasks = store.tasks.filter((task) => taskLists.some((taskList) => taskList.id === task.taskListId));
      return {
        card,
        done: list.id === doneId,
        labels: store.cardLabels.filter((link) => link.cardId === card.id).map((link) => store.labels.find((label) => label.id === link.labelId)?.name).filter(Boolean),
        total: tasks.length,
        checked: tasks.filter((task) => task.isCompleted).length
      };
    })
  }));
};
var toMarkdown = (store) => {
  const lines = [`# ${store.board.name}`, ""];
  for (const { list, cards } of storeRows(store)) {
    lines.push(`## ${list.name} (${cards.length})`, "");
    if (!cards.length) lines.push("_Sin tarjetas._", "");
    for (const { card, done, labels, total, checked } of cards) {
      lines.push(`- [${done ? "x" : " "}] ${card.name}`);
      if (card.description.trim()) lines.push(`  - ${card.description.replace(/\n/g, " ").trim()}`);
      if (labels.length) lines.push(`  - Etiquetas: ${labels.join(", ")}`);
      if (total) lines.push(`  - Checklist: ${checked}/${total}`);
      if (card.dueDate) lines.push(`  - Fecha: ${card.dueDate.slice(0, 10)}`);
      lines.push("");
    }
  }
  return `${lines.join("\n")}
`;
};
var toCsv = (store) => {
  const rows = [["lista", "estado", "tarjeta", "descripcion", "etiquetas", "checklist_hechas", "checklist_total", "fecha"]];
  for (const { list, cards } of storeRows(store)) {
    for (const { card, done, labels, total, checked } of cards) {
      rows.push([
        list.name,
        done ? "hecha" : "pendiente",
        card.name,
        card.description,
        labels.join("; "),
        checked,
        total,
        card.dueDate ? card.dueDate.slice(0, 10) : ""
      ]);
    }
  }
  return `${rows.map((row) => row.map(csvCell).join(",")).join("\n")}
`;
};
var exportBoard = (format = "json", projectKey = "") => {
  const store = readStore(projectKey);
  if (format === "md") return toMarkdown(store);
  if (format === "csv") return toCsv(store);
  return `${JSON.stringify(store, null, 2)}
`;
};
var importBoard = async (raw, projectKey = "") => {
  let parsed;
  try {
    parsed = JSON.parse(String(raw || ""));
  } catch {
    throw new PlankaError("Ese texto no es un tablero v\xE1lido.", { kind: "validation" });
  }
  if (!parsed || !Array.isArray(parsed.lists) || !parsed.lists.length) {
    throw new PlankaError("Ese tablero no tiene columnas.", { kind: "validation" });
  }
  const store = normaliseStore(parsed);
  await withLock2(projectKey, () => writeStore(store, localBoardPath(projectKey)));
  return view(store);
};
var LOCAL_BOARD_ID = BOARD_ID;

// src/shared/batch.js
var cardBlock = (card) => {
  const checklist = (card?.taskLists || []).flatMap((taskList) => taskList.tasks.map((task) => `- ${task.name}`)).slice(0, 12);
  return [
    `Tarjeta: \xAB${card?.name || "sin t\xEDtulo"}\xBB (id ${card?.id || ""})`,
    card?.description ? `Descripci\xF3n: ${card.description}` : "",
    checklist.length ? `Checklist:
${checklist.join("\n")}` : ""
  ].filter(Boolean).join("\n");
};
var batchRules = (manual) => [
  "Reglas del lote: cada tarjeta la trabaja un subagente, no t\xFA.",
  "Revisa el resultado del subagente antes de dar la tarjeta por buena; si no convence, p\xEDdele otra pasada.",
  manual ? "Cuando la tarjeta est\xE9 verificada, d\xE9jala en EN PROGRESO y avisa de que est\xE1 lista para revisar. No la muevas a HECHO: lo har\xE1 la persona." : "Solo cuando est\xE9 bien implementada y verificada, mueve la tarjeta a HECHO con kanban_complete_card.",
  "No toques las tarjetas que ya est\xE1n en HECHO.",
  manual ? "No des el resumen del lote ni cierres la sesi\xF3n por tu cuenta: la persona te lo pedir\xE1 cuando haya revisado las tarjetas." : "Al final del lote, cuando todas las tarjetas est\xE9n en HECHO, revisa el conjunto y da un resumen de lo que hizo cada subagente."
].join("\n");
var batchStartPrompt = (card, board, project, { manual = false } = {}) => [
  `Trabaja las tarjetas del kanban \xAB${board?.name || ""}\xBB desde esta misma sesi\xF3n, una por una.`,
  `Proyecto: ${project.name}.`,
  cardBlock(card),
  batchRules(manual),
  "Las tarjetas que se lancen despu\xE9s se a\xF1aden a esta misma sesi\xF3n."
].filter(Boolean).join("\n\n");
var batchCardPrompt = (card, board, project, { manual = false } = {}) => [
  `Trabaja esta tarjeta del lote de \xAB${board?.name || ""}\xBB.`,
  `Proyecto: ${project.name}.`,
  cardBlock(card),
  batchRules(manual)
].filter(Boolean).join("\n\n");
var batchClosePrompt = () => "Todas las tarjetas del lote est\xE1n en HECHO. Revisa el conjunto, confirma que todo qued\xF3 bien implementado y da un resumen de lo que hizo cada subagente. Deja el resumen en esta sesi\xF3n y no la cierres.";
var batchCards = (links, snapshot, sessionId) => {
  const doneId = String(snapshot?.doneListId || "");
  const byId = /* @__PURE__ */ new Map();
  for (const list of snapshot?.lists || []) {
    for (const card of list.cards || []) {
      byId.set(String(card.id), { id: String(card.id), done: doneId !== "" && String(list.id) === doneId });
    }
  }
  const entries = Object.entries(links || {}).filter(
    ([, link]) => link?.batch === true && link.sessionId === String(sessionId || "")
  );
  const cards = entries.map(([cardId]) => byId.get(String(cardId)) || null).filter(Boolean);
  return { total: entries.length, cards, open: cards.filter((card) => !card.done) };
};
var batchAllDone = (links, snapshot, sessionId) => {
  const { total, cards, open } = batchCards(links, snapshot, sessionId);
  return total > 0 && cards.length > 0 && open.length === 0;
};
var reusableBatchSession = (links, snapshot, { manual = false } = {}) => {
  const boardId = String(snapshot?.board?.id || "");
  const candidates = /* @__PURE__ */ new Map();
  for (const [, link] of Object.entries(links || {})) {
    if (link?.batch !== true) continue;
    if (link.manual === true !== manual) continue;
    if (String(link.boardId || "") !== boardId) continue;
    const previous = candidates.get(link.sessionId);
    const at = String(link.linkedAt || "");
    if (!previous || at > previous.at) candidates.set(link.sessionId, { at, sessionId: link.sessionId });
  }
  for (const { sessionId } of [...candidates.values()].sort((a, b) => a.at < b.at ? 1 : -1)) {
    const { total, open } = batchCards(links, snapshot, sessionId);
    if (total > 0 && open.length > 0) return sessionId;
  }
  return "";
};

// src/service/main.js
var PORT = Number(process.env.OPENCHAMBER_SERVICE_PORT);
var TOKEN = process.env.OPENCHAMBER_SERVICE_TOKEN || "";
var SNAPSHOT_TTL_MS = 1500;
var MAX_BODY_BYTES = 24 * 1024 * 1024;
var MAX_ATTACHMENT_BYTES = 12 * 1024 * 1024;
var sessionPassword = "";
var cache = { key: "", boardId: "", at: 0, data: null, inflight: null };
var projectScope = new import_node_async_hooks.AsyncLocalStorage();
var currentProject = () => projectScope.getStore() || "";
var pendingCloses = /* @__PURE__ */ new Map();
var serviceHost = null;
try {
  serviceHost = createServiceHost({ env: process.env });
} catch {
  serviceHost = null;
}
var agentStatus = () => {
  const version = agentVersion();
  const plugin = readAgentHeartbeat();
  let state = "missing";
  if (plugin) state = plugin.version && plugin.version === version ? "connected" : "outdated";
  return {
    version,
    state,
    plugin,
    legacy: legacyAgentEntry(),
    folder: pluginFolder()
  };
};
var AGENT_INSTRUCTIONS = [
  "When the user asks you to work on a Kanban card, referenced by name or pasted with its cite button, and that card is still in IDEAS, move it to EN PROGRESO with kanban_move_card before you start. Do this only when they ask you to work on the card, not when they only ask about it or want to read it.",
  // The panel cannot always tell which chat session it is in, so the card would
  // stay without a session while you work it. Linking it here is the reliable
  // way: the session doing the work is you.
  "When you start working on a card that is in EN PROGRESO and has no session, link it to this session with kanban_link_session before you continue: it uses your session by default, and the Work Status then shows which session has the card.",
  // One session orchestrates: the chat you are in, not a new one per card.
  "Work the cards in this session. Give each card to its own subagent, review what comes back, and do not open another session for them. When several cards are ready at once, launch their subagents together so they work in parallel, each on its own files; keep two cards that need the same file in the same subagent, one after the other."
].join(" ");
var instructionDirs = /* @__PURE__ */ new Set();
var ensureInstructions = (directory) => {
  if (!serviceHost || !directory || instructionDirs.has(directory)) return;
  instructionDirs.add(directory);
  Promise.resolve(serviceHost.setInstructions(directory, AGENT_INSTRUCTIONS)).catch(() => {
    instructionDirs.delete(directory);
  });
};
var closePrompt = () => "Las tarjetas en HECHO est\xE1n terminadas. Revisa lo que qued\xF3 hecho y da un breve resumen. Deja el resumen en esta sesi\xF3n y no la cierres.";
var sendClosePrompt = async (cardId, link) => {
  if (!serviceHost) return false;
  try {
    await serviceHost.sessions.send(link.sessionId, closePrompt());
    pendingCloses.set(link.sessionId, { cardId, phase: "wait-close", title: link.title });
    clearClosePending(cardId);
    return true;
  } catch {
    pendingCloses.delete(link.sessionId);
    removeLink(cardId);
    return false;
  }
};
var maybeCloseBatch = async (sessionId) => {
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
      phase: "wait-close",
      title: entry[1].title
    });
    return true;
  } catch {
    pendingCloses.delete(sessionId);
    return false;
  }
};
var triggerClose = async (cardId) => {
  const link = getLink(cardId);
  if (!link || !serviceHost) return false;
  if (link.batch === true) return maybeCloseBatch(link.sessionId);
  if (pendingCloses.has(link.sessionId)) return true;
  try {
    const status = await serviceHost.sessions.status(link.sessionId);
    if (status.status === "idle") return sendClosePrompt(cardId, link);
    pendingCloses.set(link.sessionId, { cardId, phase: "wait-idle", title: link.title });
    return true;
  } catch {
    removeLink(cardId);
    return false;
  }
};
var releaseDoneLink = (cardId) => {
  const link = getLink(cardId);
  if (!link || link.batch === true) return false;
  removeLink(cardId);
  return true;
};
var releaseCard = async (cardId, link, note) => {
  if (!link) return false;
  const shared = link.batch === true && linksForSession(link.sessionId).length > 1;
  if (shared) {
    if (serviceHost) {
      try {
        await serviceHost.sessions.send(link.sessionId, note);
      } catch {
      }
    }
    removeLink(cardId);
    return false;
  }
  if (serviceHost) {
    try {
      await serviceHost.sessions.stop(link.sessionId);
    } catch {
    }
  }
  removeLink(cardId);
  return true;
};
var handleSessionEvent = async (event) => {
  const sessionId = event?.session?.id;
  if (!sessionId) return;
  const batch = linksForSession(sessionId).some(([, link]) => link?.batch === true);
  const manualBatch = linksForSession(sessionId).some(([, link]) => link?.manual === true);
  if (event.type === "turn-finished" && !batch) {
    for (const [cardId, link] of linksForSession(sessionId)) {
      try {
        const boardId = link.boardId || readConfig().boardId;
        await client().completeCard(cardId, boardId);
        invalidate();
        releaseDoneLink(cardId);
      } catch {
      }
    }
  }
  const pending = pendingCloses.get(sessionId) || null;
  if (!pending) {
    if (batch && !manualBatch && event.type === "turn-finished") await maybeCloseBatch(sessionId);
    return;
  }
  if (event.type === "turn-finished") {
    if (pending.phase === "wait-idle") {
      const entry = linksForSession(sessionId)[0];
      if (entry) await sendClosePrompt(entry[0], entry[1]);
      else pendingCloses.delete(sessionId);
      return;
    }
    if (pending.phase === "wait-close") {
      pendingCloses.delete(sessionId);
      removeLinksForSession(sessionId);
    }
    return;
  }
  if (event.type === "turn-failed" && pending.phase === "wait-close") {
    pendingCloses.delete(sessionId);
    removeLinksForSession(sessionId);
  }
};
var client = () => {
  const config = readConfig();
  if (config.source === "local") return new LocalClient({ ...config, projectKey: currentProject() });
  return new PlankaClient(config, {
    password: sessionPassword,
    onToken: (token) => {
      try {
        saveConfig({ token });
      } catch {
      }
    }
  });
};
var boardIdOf = async (config, requested) => {
  if (config.source === "local") return LOCAL_BOARD_ID;
  if (requested) return String(requested);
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
var getSnapshot = async ({ boardId = "", fresh = false } = {}) => {
  const config = readConfig();
  if (!isConnected(config)) {
    throw new PlankaError("Conecta Kanban con Planka para ver el tablero.", { kind: "not-configured", status: 401 });
  }
  const id = await boardIdOf(config, boardId);
  const key = `${id}:${currentProject()}`;
  const now = Date.now();
  if (!fresh && cache.data && cache.key === key && now - cache.at < SNAPSHOT_TTL_MS) {
    return cache.data;
  }
  if (cache.inflight && cache.inflight.key === key) return cache.inflight.promise;
  const promise = client().readBoard(id).then((data) => {
    cache = { key, boardId: id, at: Date.now(), data, inflight: null };
    return data;
  }).catch((error) => {
    if (cache.inflight?.key === key) cache.inflight = null;
    throw error;
  });
  cache.inflight = { key, promise };
  return promise;
};
var snapshotView = (snapshot) => ({
  ...snapshot,
  source: readConfig().source === "local" ? "local" : "planka",
  project: getBoardProject(snapshot.board.id),
  workListId: workListFor(snapshot)?.id || "",
  // A local board that is not on disk while a previous copy is here is not a
  // new project: the panel says so and offers the copy back.
  ...readConfig().source === "local" ? { recovery: boardRecovery(currentProject()) } : {}
});
var sessionPrompt = (card, board, project) => {
  const checklist = (card?.taskLists || []).flatMap((taskList) => taskList.tasks.map((task) => `- ${task.name}`)).slice(0, 12);
  return [
    `Trabaja en la tarjeta del kanban \xAB${card?.name || "sin t\xEDtulo"}\xBB del tablero \xAB${board?.name || ""}\xBB.`,
    card?.description ? `Descripci\xF3n: ${card.description}` : "",
    checklist.length ? `Checklist:
${checklist.join("\n")}` : "",
    `Proyecto: ${project.name}.`
  ].filter(Boolean).join("\n");
};
var startBatchSession = async (card, snapshot, project, boardId) => {
  if (!serviceHost) throw new Error("El servicio no puede abrir sesiones en este host.");
  const manual = project.autoSession !== true;
  const reusable = reusableBatchSession(listLinks(), snapshot, { manual });
  if (reusable) {
    try {
      const status = await serviceHost.sessions.status(reusable);
      if (status?.status) {
        setLink(card.id, reusable, {
          boardId,
          batch: true,
          ...manual ? { manual: true } : {},
          title: card.name,
          sessionTitle: "Lote del tablero"
        });
        try {
          await serviceHost.sessions.send(
            reusable,
            batchCardPrompt(card, snapshot.board, project, { manual })
          );
          return { sessionId: reusable, reused: true, sent: true, project: project.name };
        } catch {
          removeLink(card.id);
        }
      }
    } catch {
      removeLinksForSession(reusable);
    }
  }
  const started = await serviceHost.sessions.start({
    prompt: batchStartPrompt(card, snapshot.board, project, { manual }),
    title: `Lote \xB7 ${project.name}`.slice(0, 120),
    directory: project.directory
  });
  setLink(card.id, started.sessionId, {
    boardId,
    batch: true,
    ...manual ? { manual: true } : {},
    title: card.name,
    sessionTitle: "Lote del tablero"
  });
  return { ...started, project: project.name };
};
var short = (value, max = 60) => {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max - 1)}\u2026` : text;
};
var sessionStateFor = async (cardId) => {
  const link = getLink(cardId);
  if (!link) return { state: "sin sesi\xF3n", tone: "warning", sessionId: "" };
  if (!serviceHost) return { state: "sin control", tone: "muted", sessionId: link.sessionId };
  try {
    const status = await serviceHost.sessions.status(link.sessionId);
    if (status.status === "busy") return { state: "trabajando", tone: "success", sessionId: link.sessionId };
    if (status.status === "waiting") return { state: "esperando", tone: "warning", sessionId: link.sessionId };
    return { state: "parada", tone: "muted", sessionId: link.sessionId };
  } catch {
    return { state: "sesi\xF3n cerrada", tone: "muted", sessionId: link.sessionId };
  }
};
var startCardFromStatus = async (cardId, { forceSession = false } = {}) => {
  const config = readConfig();
  if (!isConnected(config)) throw new PlankaError("Conecta Kanban con Planka.", { kind: "not-configured", status: 401 });
  const boardId = await boardIdOf(config);
  const project = getBoardProject(boardId);
  if (!project) throw new PlankaError("Asigna un proyecto al tablero en el panel de Kanban (barra lateral derecha).", { kind: "validation" });
  const snapshot = await getSnapshot({ boardId, fresh: true });
  const card = flattenCards(snapshot).find((entry) => entry.id === String(cardId));
  if (!card) throw new PlankaError("Esa tarjeta ya no existe.", { kind: "not-found", status: 404 });
  const workList = workListFor(snapshot);
  if (!workList) throw new PlankaError("Este tablero no tiene una columna de trabajo.", { kind: "validation" });
  if (card.listId !== workList.id) {
    await client().moveCard(card.id, workList.id, void 0, boardId);
    invalidate();
  }
  const existing = getLink(cardId);
  if (existing) {
    if (!serviceHost) return { sessionId: existing.sessionId, project: project.name };
    const prompt = existing.batch === true ? batchCardPrompt(card, snapshot.board, project, { manual: existing.manual === true }) : sessionPrompt(card, snapshot.board, project);
    try {
      await serviceHost.sessions.send(existing.sessionId, prompt);
      return { sessionId: existing.sessionId, sent: true, reused: true, project: project.name };
    } catch (error) {
      return {
        sessionId: existing.sessionId,
        sent: false,
        sessionError: error.message,
        project: project.name
      };
    }
  }
  if (!forceSession) {
    return { moved: true, autoPending: project.autoSession === true, project: project.name };
  }
  const batch = await startBatchSession(card, snapshot, project, boardId);
  return { sessionId: batch.sessionId, sent: true, reused: batch.reused === true, project: project.name };
};
var moveCardToBacklog = async (cardId) => {
  const config = readConfig();
  if (!isConnected(config)) throw new PlankaError("Conecta Kanban con Planka.", { kind: "not-configured", status: 401 });
  const boardId = await boardIdOf(config);
  const snapshot = await getSnapshot({ boardId, fresh: true });
  const card = flattenCards(snapshot).find((entry) => entry.id === String(cardId));
  if (!card) throw new PlankaError("Esa tarjeta ya no existe.", { kind: "not-found", status: 404 });
  const workList = workListFor(snapshot);
  const backlog = snapshot.lists.find((list) => list.id !== workList?.id && list.id !== snapshot.doneListId);
  if (!backlog) throw new PlankaError("Este tablero no tiene una lista de ideas.", { kind: "validation" });
  if (card.listId === backlog.id) return;
  await client().moveCard(card.id, backlog.id, 0, boardId);
  invalidate();
};
var handleStatusAction = async (body) => {
  const id = String(body.id || "");
  if (id.startsWith("back-")) {
    await moveCardToBacklog(id.slice("back-".length));
    return;
  }
  if (id.startsWith("start-idea-")) {
    await startCardFromStatus(id.slice("start-idea-".length));
    return;
  }
  if (id === "start-task") {
    const cardId = String(body.value || "");
    if (cardId && cardId !== "none") await startCardFromStatus(cardId);
    return;
  }
  if (id.startsWith("start-")) {
    await startCardFromStatus(id.slice("start-".length));
    return;
  }
  if (id.startsWith("complete-")) {
    const cardId = id.slice("complete-".length);
    const config = readConfig();
    const boardId = await boardIdOf(config);
    await client().completeCard(cardId, boardId);
    invalidate();
    return;
  }
  throw new PlankaError("Acci\xF3n no reconocida.", { kind: "validation" });
};
var invalidate = () => {
  cache = { key: "", boardId: cache.boardId, at: 0, data: null, inflight: null };
};
var listBuilds = /* @__PURE__ */ new Map();
var ensureListsOnce = (boardId) => {
  const key = `${readConfig().source || "planka"}:${boardId}:${currentProject()}`;
  const running = listBuilds.get(key);
  if (running) return running;
  const task = ensureDefaultLists(client(), boardId).finally(() => {
    listBuilds.delete(key);
  });
  listBuilds.set(key, task);
  return task;
};
var PENDING_DELETE_MS = 2e4;
var pendingDeletes = /* @__PURE__ */ new Map();
var markPendingDelete = (cardId, pending) => {
  const id = String(cardId || "");
  if (!id) return;
  if (pending) pendingDeletes.set(id, Date.now() + PENDING_DELETE_MS);
  else pendingDeletes.delete(id);
};
var isPendingDelete = (cardId) => {
  const id = String(cardId || "");
  const until = pendingDeletes.get(id);
  if (!until) return false;
  if (until <= Date.now()) {
    pendingDeletes.delete(id);
    return false;
  }
  return true;
};
var withoutPendingCards = (list) => (list?.cards || []).filter((card) => !isPendingDelete(card.id));
var statusView = async () => {
  const config = readConfig();
  if (!isConnected(config)) {
    return {
      rows: [
        {
          kind: "note",
          id: "kanban-connect",
          text: "Kanban: abre la extensi\xF3n y conecta con Planka.",
          tone: "info"
        }
      ]
    };
  }
  try {
    const snapshot = await getSnapshot();
    const project = getBoardProject(snapshot.board.id);
    const workList = workListFor(snapshot);
    const doneList = snapshot.lists.find((list) => list.id === snapshot.doneListId) || null;
    const total = snapshot.counts.total;
    const completed = doneList?.cards.length || 0;
    const percent = total ? Math.round(completed / total * 100) : 0;
    const backlog = snapshot.lists.find((list) => list.id !== workList?.id && list.id !== snapshot.doneListId) || null;
    const current = workList?.cards[0] || null;
    const session = current ? await sessionStateFor(current.id) : null;
    const rows = [
      {
        kind: "line",
        id: "kanban-summary",
        label: snapshot.board.name,
        dot: snapshot.counts.incomplete > 0 ? "accent" : "success",
        content: { kind: "bar", value: percent, tone: "success" },
        value: `${completed}/${total}`,
        tooltip: project ? `Sesiones en ${project.name}` : "Sin proyecto asignado; as\xEDgnalo en el panel de Kanban (barra lateral derecha)."
      }
    ];
    if (current) {
      const actions = [
        {
          kind: "button",
          id: `complete-${current.id}`,
          label: "Completar",
          variant: "outline",
          confirm: `\xBFCompletar \xAB${short(current.name, 40)}\xBB?`
        }
      ];
      rows.push({
        kind: "line",
        id: "kanban-current",
        label: "En curso",
        dot: session.tone,
        value: short(current.name, 18),
        tooltip: `${current.name} \xB7 ${session.state}`,
        actions
      });
    } else {
      rows.push({
        kind: "note",
        id: "kanban-current",
        text: "Sin tarea en curso.",
        tone: "muted"
      });
    }
    const ideas = backlog?.cards || [];
    const ideaCards = ideas.slice(0, 3);
    ideaCards.forEach((card, index) => {
      rows.push({
        kind: "note",
        id: `kanban-idea-${card.id}`,
        text: `${index + 1}. ${String(card.name || "Idea").slice(0, 195)}`
      });
    });
    const controls = ideaCards.length ? ideaCards.map((card, index) => ({
      kind: "button",
      id: `start-idea-${card.id}`,
      label: String(index + 1)
    })) : void 0;
    if (ideas.length > 3) {
      rows.push({
        kind: "note",
        id: "kanban-more-ideas",
        text: `y ${ideas.length - 3} ideas m\xE1s en ${backlog?.name || "la lista"}.`,
        tone: "muted"
      });
    } else if (!ideas.length) {
      rows.push({
        kind: "note",
        id: "kanban-no-ideas",
        text: "No hay ideas en la lista de entrada.",
        tone: "muted"
      });
    }
    if (!project) {
      rows.push({
        kind: "note",
        id: "kanban-project",
        text: "Asigna un proyecto a este tablero en el panel de Kanban (barra lateral derecha) para crear sesiones.",
        tone: "warning"
      });
    }
    return controls ? { rows, controls } : { rows };
  } catch (error) {
    return {
      rows: [
        {
          kind: "note",
          id: "kanban-error",
          text: error instanceof PlankaError ? error.message : "No se puede leer Planka.",
          tone: "warning"
        }
      ]
    };
  }
};
var readBody = (req) => new Promise((resolve3, reject) => {
  let raw = "";
  let size = 0;
  req.on("data", (chunk) => {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) {
      reject(new PlankaError("La petici\xF3n es demasiado grande.", { kind: "validation", status: 413 }));
      req.destroy();
      return;
    }
    raw += chunk;
  });
  req.on("end", () => {
    if (!raw) {
      resolve3({});
      return;
    }
    try {
      resolve3(JSON.parse(raw));
    } catch {
      reject(new PlankaError("El cuerpo de la petici\xF3n no es JSON v\xE1lido.", { kind: "validation", status: 400 }));
    }
  });
  req.on("error", reject);
});
var requireConnected = () => {
  const config = readConfig();
  if (!isConnected(config)) {
    throw new PlankaError("Conecta Kanban con Planka para continuar.", { kind: "not-configured", status: 401 });
  }
  return config;
};
var statusOf = (error) => {
  if (!(error instanceof PlankaError)) return 500;
  if (error.status) return error.status;
  if (error.kind === "network") return 502;
  if (error.kind === "auth" || error.kind === "credentials" || error.kind === "not-configured") return 401;
  if (error.kind === "terms" || error.kind === "totp") return 403;
  if (error.kind === "not-found") return 404;
  return 400;
};
var routes = {
  "POST /login": async (body) => {
    const email = String(body.email || "").trim();
    const password = String(body.password || "");
    const baseUrl = String(body.baseUrl || readConfig().baseUrl || "").trim();
    if (!email || !password) {
      throw new PlankaError("Escribe tu correo y tu contrase\xF1a de Planka.", { kind: "validation" });
    }
    const next = new PlankaClient({ ...readConfig(), baseUrl, email }, {
      password,
      onToken: () => {
      }
    });
    const token = await next.login();
    sessionPassword = password;
    const boards = await next.getBoards().catch(() => []);
    const projects = await next.getProjects().catch(() => []);
    const chosen = body.boardId && String(body.boardId) || (boards.find((board) => board.id === readConfig().boardId)?.id ?? "") || boards[0]?.id || "";
    const boardName = boards.find((board) => board.id === chosen)?.name || "";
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
  "POST /logout": async () => {
    sessionPassword = "";
    clearConfig();
    invalidate();
    return { ok: true };
  },
  "GET /config": async () => {
    const config = readConfig();
    if (config.source === "local") {
      let boards2 = [];
      try {
        boards2 = await client().getBoards();
      } catch {
        boards2 = [];
      }
      const board2 = boards2[0] || null;
      return {
        connected: true,
        source: "local",
        baseUrl: "",
        email: "",
        boardId: LOCAL_BOARD_ID,
        boardName: board2?.name || "Kanban local",
        boards: boards2,
        projects: [],
        boardUrl: ""
      };
    }
    if (!isConnected(config)) {
      return {
        connected: false,
        source: "planka",
        baseUrl: config.baseUrl,
        email: config.email,
        boardId: config.boardId,
        boardName: config.boardName,
        boards: [],
        projects: []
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
      boardUrl: board?.url || "",
      source: "planka"
    };
  },
  "POST /config": async (body) => {
    const source = body?.source === "local" ? "local" : "planka";
    saveConfig({ source });
    invalidate();
    return { source };
  },
  "POST /local/restore": async () => {
    if (readConfig().source !== "local") {
      throw new PlankaError("La copia solo existe en el tablero local.", { kind: "validation" });
    }
    const recovery = restoreBoard(currentProject());
    invalidate();
    return { recovery };
  },
  "POST /local/export": async (body) => {
    if (readConfig().source !== "local") {
      throw new PlankaError("La copia solo existe en el tablero local.", { kind: "validation" });
    }
    const format = body?.format === "md" || body?.format === "csv" ? body.format : "json";
    const downloads = (0, import_node_path7.join)((0, import_node_os3.homedir)(), "Downloads");
    const dir = (0, import_node_fs7.existsSync)(downloads) ? downloads : ROOT;
    const file = (0, import_node_path7.join)(dir, `kanban-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.${format}`);
    (0, import_node_fs7.writeFileSync)(file, exportBoard(format, currentProject()), { mode: 384 });
    return { path: file.replace((0, import_node_os3.homedir)(), "~"), name: (0, import_node_path7.basename)(file), format };
  },
  "POST /local/import": async (body) => {
    if (readConfig().source !== "local") {
      throw new PlankaError("Restaurar solo vale en el tablero local.", { kind: "validation" });
    }
    await importBoard(body?.data, currentProject());
    invalidate();
    return { ok: true };
  },
  "GET /appearance": async () => ({ appearance: readAppearance() }),
  "GET /agent": async () => ({ agent: agentStatus() }),
  "POST /appearance": async (body) => ({ appearance: setAppearance(body || {}) }),
  "GET /work": async () => {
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
    const working = [];
    for (const card of workCards) {
      const state = await sessionStateFor(card.id);
      const link = getLink(card.id);
      working.push({
        id: card.id,
        name: card.name,
        state: state.state,
        tone: state.tone,
        sessionId: link?.sessionId || ""
      });
    }
    const current = working[0] || null;
    return {
      connected: true,
      board: { id: snapshot.board.id, name: snapshot.board.name },
      style: readAppearance().style,
      counts: { total, completed, incomplete: total - completed },
      needsLists: snapshot.lists.length === 0,
      project: project ? {
        id: project.projectId,
        name: project.name,
        directory: project.directory,
        autoSession: project.autoSession === true
      } : null,
      current,
      working,
      workName: workList?.name || "",
      ideas: backlogCards.slice(0, 50).map((card) => ({ id: card.id, name: card.name })),
      backlogId: backlog?.id || "",
      backlogName: backlog?.name || ""
    };
  },
  "GET /boards": async () => {
    requireConnected();
    return { boards: await client().getBoards() };
  },
  "GET /sessions": async () => {
    const links = listLinks();
    const entries = await Promise.all(
      Object.keys(links).map(async (cardId) => [cardId, await sessionStateFor(cardId)])
    );
    return { sessions: Object.fromEntries(entries) };
  },
  "GET /link": async (_body, url) => ({
    link: getLink(url.searchParams.get("cardId") || "")
  }),
  "POST /link": async (body) => {
    requireConnected();
    const cardId = String(body.cardId || "");
    const sessionId = String(body.sessionId || "");
    if (!cardId || !sessionId) throw new PlankaError("Faltan la tarjeta o la sesi\xF3n.", { kind: "validation" });
    if (body.keepExisting === true) {
      const existing = getLink(cardId);
      if (existing) return { link: existing, kept: true };
    }
    const config = readConfig();
    const boardId = await boardIdOf(config);
    const snapshot = await getSnapshot({ boardId });
    const card = flattenCards(snapshot).find((entry) => entry.id === cardId);
    if (!card) throw new PlankaError("Esa tarjeta ya no existe en Planka.", { kind: "not-found", status: 404 });
    const link = setLink(cardId, sessionId, {
      boardId,
      title: card.name,
      sessionTitle: String(body.sessionTitle || "").trim() || sessionId
    });
    const workList = workListFor(snapshot);
    if (workList && card.listId !== workList.id && card.listId !== snapshot.doneListId) {
      await client().moveCard(card.id, workList.id, void 0, boardId);
      invalidate();
    }
    return { link };
  },
  "DELETE /link": async (body) => {
    const cardId = String(body.cardId || "");
    if (!cardId) throw new PlankaError("Falta la tarjeta.", { kind: "validation" });
    removeLink(cardId);
    return { ok: true };
  },
  // The panel/status frames report the lifecycle of their session. The cards
  "GET /snapshot": async (_body, url) => {
    const boardId = url.searchParams.get("boardId") || "";
    const fresh = url.searchParams.get("fresh") === "1";
    const snapshot = await getSnapshot({ boardId, fresh });
    return snapshotView(snapshot);
  },
  "GET /mapping": async (_body, url) => ({
    project: getBoardProject(url.searchParams.get("boardId") || "")
  }),
  "POST /mapping": async (body) => {
    requireConnected();
    const boardId = String(body.boardId || readConfig().boardId || "");
    if (!boardId) throw new PlankaError("Falta el tablero.", { kind: "validation" });
    const project = setBoardProject(boardId, body);
    return { project };
  },
  // The board the agent uses for the project of this session. Pinning is
  // manual on purpose: a project with several boards is never guessed.
  "GET /project-board": async () => {
    const directory = currentProject();
    const pin = pinForDirectory(directory);
    return {
      directory,
      // The pin that applies here, not only the one stored for this exact
      // directory: a worktree or a subfolder must read the project's pin.
      pinned: pin.boardId,
      pinnedAt: pin.key,
      resolved: resolveProjectBoard(directory)
    };
  },
  "POST /project-board": async (body) => {
    requireConnected();
    const directory = currentProject();
    if (!directory) {
      throw new PlankaError("Abre Kanban desde una sesi\xF3n con proyecto para fijar su tablero.", {
        kind: "validation"
      });
    }
    const boardId = String(body.boardId || "");
    if (!boardId) throw new PlankaError("Falta el tablero.", { kind: "validation" });
    const boards = await client().getBoards();
    const board = boards.find((item) => item.id === boardId);
    if (!board) throw new PlankaError("Ese tablero no est\xE1 disponible.", { kind: "not-found", status: 404 });
    setProjectBoard(directory, boardId);
    return { directory, pinned: boardId, boardName: board.name };
  },
  "DELETE /project-board": async () => {
    const directory = currentProject();
    const pin = pinForDirectory(directory);
    if (pin.key) setProjectBoard(pin.key, "");
    else if (directory) setProjectBoard(directory, "");
    return { directory, pinned: "", pinnedAt: "" };
  },
  "GET /card": async (_body, url) => {
    requireConnected();
    const id = url.searchParams.get("id");
    if (!id) throw new PlankaError("Falta el id de la tarjeta.", { kind: "validation" });
    const config = readConfig();
    const boardId = await boardIdOf(config);
    const board = await getSnapshot({ boardId, fresh: true });
    const card = flattenCards(board).find((item) => item.id === String(id));
    if (!card) throw new PlankaError("Esa tarjeta ya no existe en Planka.", { kind: "not-found", status: 404 });
    return { card, askedAt: Date.now() };
  },
  "GET /search": async (_body, url) => {
    requireConnected();
    const snapshot = await getSnapshot();
    const query = url.searchParams.get("q") || "";
    return {
      query,
      cards: searchCards(snapshot, query).map((card) => ({
        id: card.id,
        name: card.name,
        description: card.description,
        listId: card.listId,
        labels: card.labels
      }))
    };
  },
  "POST /card": async (body) => {
    requireConnected();
    const listId = String(body.listId || "");
    const name = String(body.name || "").trim();
    if (!listId || !name) throw new PlankaError("La tarjeta necesita columna y t\xEDtulo.", { kind: "validation" });
    const config = readConfig();
    const boardId = await boardIdOf(config);
    const item = await client().createCard(listId, name, boardId, {
      description: body.description,
      dueDate: body.dueDate
    });
    invalidate();
    return { card: item };
  },
  "PATCH /card": async (body) => {
    requireConnected();
    const id = String(body.id || "");
    if (!id) throw new PlankaError("Falta el id de la tarjeta.", { kind: "validation" });
    const config = readConfig();
    const boardId = await boardIdOf(config);
    const item = await client().updateCard(id, body, boardId);
    invalidate();
    return { card: item };
  },
  "PATCH /list": async (body) => {
    requireConnected();
    const id = String(body.id || "");
    const name = String(body.name || "").trim();
    if (!id || !name) throw new PlankaError("La columna necesita id y nombre.", { kind: "validation" });
    const item = await client().renameList(id, name);
    invalidate();
    return { list: item };
  },
  // Creates the default columns that are missing (IDEAS, EN PROGRESO, HECHO).
  // Safe to repeat: existing columns are left alone.
  "POST /lists/default": async (body) => {
    const config = requireConnected();
    const boardId = String(body.boardId || "") || await boardIdOf(config);
    const result = await ensureListsOnce(boardId);
    invalidate();
    const snapshot = await getSnapshot({ boardId, fresh: true });
    return {
      created: result.created.length,
      names: result.created.map((list) => list.name),
      snapshot: snapshotView(snapshot)
    };
  },
  "POST /card/move": async (body) => {
    requireConnected();
    const id = String(body.id || "");
    const listId = String(body.listId || "");
    if (!id || !listId) throw new PlankaError("Faltan la tarjeta o la columna.", { kind: "validation" });
    const config = readConfig();
    const boardId = await boardIdOf(config);
    const before = await getSnapshot({ boardId, fresh: true }).catch(() => null);
    const beforeCard = before ? flattenCards(before).find((card) => card.id === id) : null;
    const workList = before ? workListFor(before) : null;
    const item = await client().moveCard(id, listId, Number.isInteger(body.index) ? body.index : void 0, boardId);
    invalidate();
    const snapshot = await getSnapshot({ boardId }).catch(() => null);
    if (snapshot?.doneListId === listId) releaseDoneLink(id);
    else clearClosePending(id);
    let sessionId = "";
    let needsMapping = false;
    let manual = false;
    let linked = false;
    let autoPending = false;
    let sent = false;
    let reused = false;
    let sessionError = "";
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
          const current = String(body.sessionId || "").trim();
          if (current) {
            setLink(id, current, {
              boardId,
              title: beforeCard?.name || item?.name || "",
              sessionTitle: String(body.sessionTitle || "").trim() || current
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
      project: getBoardProject(boardId)?.name || ""
    };
  },
  "POST /card/back": async (body) => {
    requireConnected();
    const cardId = String(body.cardId || "");
    if (!cardId) throw new PlankaError("Falta la tarjeta.", { kind: "validation" });
    const config = readConfig();
    const boardId = await boardIdOf(config);
    const snapshot = await getSnapshot({ boardId, fresh: true });
    const workList = workListFor(snapshot);
    const backlog = snapshot.lists.find(
      (list) => list.id !== workList?.id && list.id !== snapshot.doneListId
    );
    if (!backlog) throw new PlankaError("Este tablero no tiene una lista de ideas.", { kind: "validation" });
    const card = flattenCards(snapshot).find((entry) => entry.id === cardId);
    if (!card) throw new PlankaError("Esa tarjeta ya no existe.", { kind: "not-found", status: 404 });
    const link = getLink(cardId);
    const stopped = await releaseCard(
      cardId,
      link,
      `La tarjeta \xAB${card.name}\xBB vuelve a IDEAS. No la trabajes m\xE1s; deja las dem\xE1s del lote como est\xE1n.`
    );
    await client().moveCard(card.id, backlog.id, 0, boardId);
    invalidate();
    return { ok: true, list: backlog.name, stopped };
  },
  "POST /session/start": async (body) => {
    requireConnected();
    const cardId = String(body.cardId || "");
    if (!cardId) throw new PlankaError("Falta la tarjeta.", { kind: "validation" });
    return startCardFromStatus(cardId, { forceSession: true });
  },
  "POST /session/stop": async (body) => {
    requireConnected();
    const sessionId = String(body.sessionId || "");
    if (!sessionId) throw new PlankaError("Falta la sesi\xF3n.", { kind: "validation" });
    if (!serviceHost) throw new PlankaError("El servicio no puede controlar sesiones en este host.", { kind: "api" });
    const result = await serviceHost.sessions.stop(sessionId);
    pendingCloses.delete(sessionId);
    return result;
  },
  // Closes the sessions of the cards already in HECHO, only when the person
  // asks for it. Moving a card to HECHO no longer closes anything.
  "POST /sessions/close-done": async () => {
    requireConnected();
    const config = readConfig();
    const boardId = await boardIdOf(config);
    const snapshot = await getSnapshot({ boardId, fresh: true });
    const doneList = snapshot.lists.find((list) => list.id === snapshot.doneListId);
    if (!doneList) return { count: 0 };
    let count = 0;
    let pending = 0;
    const seen = /* @__PURE__ */ new Set();
    for (const card of doneList.cards) {
      const link = getLink(card.id);
      if (!link || seen.has(link.sessionId)) continue;
      seen.add(link.sessionId);
      if (await triggerClose(card.id)) count += 1;
      else pending += 1;
    }
    return { count, pending };
  },
  "POST /card/complete": async (body) => {
    requireConnected();
    const id = String(body.id || "");
    if (!id) throw new PlankaError("Falta el id de la tarjeta.", { kind: "validation" });
    const config = readConfig();
    const boardId = await boardIdOf(config);
    const result = await client().completeCard(id, boardId);
    invalidate();
    releaseDoneLink(id);
    return result;
  },
  "POST /card/pending": async (body) => {
    requireConnected();
    const id = String(body.id || "");
    if (!id) throw new PlankaError("Falta el id de la tarjeta.", { kind: "validation" });
    const pending = body.pending !== false;
    markPendingDelete(id, pending);
    return { ok: true, pending };
  },
  "DELETE /card": async (body) => {
    requireConnected();
    const id = String(body.id || "");
    if (!id) throw new PlankaError("Falta el id de la tarjeta.", { kind: "validation" });
    markPendingDelete(id, false);
    const link = getLink(id);
    await releaseCard(
      id,
      link,
      `La tarjeta \xAB${link?.title || ""}\xBB se ha eliminado. No la trabajes m\xE1s; sigue con las dem\xE1s del lote.`
    );
    await client().deleteCard(id);
    invalidate();
    return { ok: true };
  },
  "POST /board": async (body) => {
    requireConnected();
    const boardId = String(body.boardId || "");
    if (!boardId) throw new PlankaError("Elige un tablero.", { kind: "validation" });
    const boards = await client().getBoards();
    const board = boards.find((item) => item.id === boardId);
    if (!board) throw new PlankaError("Ese tablero no est\xE1 disponible.", { kind: "not-found", status: 404 });
    saveConfig({ boardId: board.id, boardName: board.name });
    invalidate();
    return snapshotView(await getSnapshot({ boardId, fresh: true }));
  },
  // Creates a Planka board (and its project, when the person does not have one)
  // together with the three default columns, then selects it.
  "POST /board/create": async (body) => {
    const config = requireConnected();
    if (config.source === "local") {
      throw new PlankaError("El tablero local ya existe y es \xFAnico.", { kind: "validation" });
    }
    const name = String(body.name || "").trim();
    if (!name) throw new PlankaError("Escribe un nombre para el tablero.", { kind: "validation" });
    let projectId = String(body.projectId || "");
    let project = null;
    if (!projectId) {
      const projectName = String(body.projectName || "").trim();
      if (!projectName) {
        throw new PlankaError("Elige un proyecto de Planka o escribe uno nuevo.", { kind: "validation" });
      }
      project = await client().createProject(projectName);
      projectId = project.id;
    }
    const siblings = (await client().getBoards()).filter((board2) => board2.projectId === projectId);
    const position = siblings.reduce((max, board2) => Math.max(max, Number(board2.position) || 0), 0) + 65536;
    const board = await client().createBoard(name, projectId, position);
    let columns = 0;
    let columnsError = "";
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
      snapshot: snapshotView(snapshot)
    };
  },
  "POST /checklist": async (body) => {
    requireConnected();
    const cardId = String(body.cardId || "");
    const name = String(body.name || "Checklist").trim();
    if (!cardId) throw new PlankaError("Falta la tarjeta.", { kind: "validation" });
    const config = readConfig();
    const boardId = await boardIdOf(config);
    const tasks = Array.isArray(body.tasks) ? body.tasks : [];
    const result = await client().addChecklist(cardId, name, boardId, tasks);
    invalidate();
    return result;
  },
  "POST /task": async (body) => {
    const config = requireConnected();
    const taskListId = String(body.taskListId || "");
    const name = String(body.name || "").trim();
    if (!taskListId || !name) throw new PlankaError("La tarea necesita checklist y nombre.", { kind: "validation" });
    const boardId = await boardIdOf(config);
    const item = await client().addTask(taskListId, name, boardId);
    invalidate();
    return { task: item };
  },
  "PATCH /task": async (body) => {
    requireConnected();
    const id = String(body.id || "");
    if (!id) throw new PlankaError("Falta el id de la tarea.", { kind: "validation" });
    const item = await client().checkTask(id, body.isCompleted);
    invalidate();
    return { task: item };
  },
  "POST /label": async (body) => {
    requireConnected();
    const cardId = String(body.cardId || "");
    const labelId = String(body.labelId || "");
    if (!cardId || !labelId) throw new PlankaError("Faltan la tarjeta o la etiqueta.", { kind: "validation" });
    const config = readConfig();
    const boardId = await boardIdOf(config);
    const added = await client().toggleLabel(cardId, labelId, boardId);
    invalidate();
    return { added };
  },
  "DELETE /label": async (body) => {
    requireConnected();
    const cardId = String(body.cardId || "");
    const labelId = String(body.labelId || "");
    if (!cardId || !labelId) throw new PlankaError("Faltan la tarjeta o la etiqueta.", { kind: "validation" });
    const config = readConfig();
    const boardId = await boardIdOf(config);
    await client().removeLabel(cardId, labelId, boardId);
    invalidate();
    return { ok: true };
  },
  // Attachments live in Planka. The local board is one JSON file and does not
  // hold binaries, so it says so instead of pretending to save a photo.
  "GET /attachment": async (_body, url) => {
    const config = requireConnected();
    if (config.source === "local") {
      throw new PlankaError("Los adjuntos necesitan una conexi\xF3n con Planka.", { kind: "unsupported" });
    }
    const id = String(url.searchParams.get("id") || "");
    if (!id) throw new PlankaError("Falta el adjunto.", { kind: "validation" });
    const boardId = await boardIdOf(config);
    const snapshot = await getSnapshot({ boardId });
    const attachment = snapshot.lists.flatMap((list) => list.cards).flatMap((card) => card.attachments || []).find((item) => item.id === id);
    if (!attachment) {
      throw new PlankaError("Ese adjunto ya no existe.", { kind: "not-found", status: 404 });
    }
    if (attachment.type !== "file") {
      throw new PlankaError("Ese adjunto es un enlace.", { kind: "unsupported" });
    }
    const size = url.searchParams.get("size") || "full";
    const path = size === "360" ? attachment.thumbnailPath || attachment.path : size === "720" ? attachment.previewPath || attachment.path : attachment.path;
    if (!path) throw new PlankaError("Ese adjunto no tiene archivo.", { kind: "not-found", status: 404 });
    const file = await client().readAttachmentFile(path);
    return {
      mime: file.mime || attachment.mime || "application/octet-stream",
      size: file.buffer.length,
      data: file.buffer.toString("base64")
    };
  },
  "POST /attachment": async (body) => {
    const config = requireConnected();
    if (config.source === "local") {
      throw new PlankaError("Los adjuntos necesitan una conexi\xF3n con Planka.", { kind: "unsupported" });
    }
    const cardId = String(body.cardId || "");
    if (!cardId) throw new PlankaError("Falta la tarjeta del adjunto.", { kind: "validation" });
    const encoded = typeof body.data === "string" ? body.data : "";
    if (!encoded) throw new PlankaError("El archivo est\xE1 vac\xEDo.", { kind: "validation" });
    const buffer = Buffer.from(encoded, "base64");
    if (!buffer.length) throw new PlankaError("El archivo est\xE1 vac\xEDo.", { kind: "validation" });
    if (buffer.length > MAX_ATTACHMENT_BYTES) {
      throw new PlankaError("El archivo supera los 12 MB.", { kind: "validation", status: 413 });
    }
    const boardId = await boardIdOf(config);
    const snapshot = await getSnapshot({ boardId });
    if (!flattenCards(snapshot).some((card) => card.id === cardId)) {
      throw new PlankaError("Esa tarjeta ya no existe en Planka.", { kind: "not-found", status: 404 });
    }
    const item = await client().uploadAttachment(cardId, {
      name: body.name,
      mime: body.mime,
      buffer
    });
    invalidate();
    return { attachment: item ? attachmentView(item) : null };
  },
  "DELETE /attachment": async (body) => {
    const config = requireConnected();
    if (config.source === "local") {
      throw new PlankaError("Los adjuntos necesitan una conexi\xF3n con Planka.", { kind: "unsupported" });
    }
    const id = String(body.id || "");
    if (!id) throw new PlankaError("Falta el adjunto.", { kind: "validation" });
    await client().deleteAttachment(id);
    invalidate();
    return { ok: true };
  },
  "POST /attachment/cover": async (body) => {
    const config = requireConnected();
    if (config.source === "local") {
      throw new PlankaError("Los adjuntos necesitan una conexi\xF3n con Planka.", { kind: "unsupported" });
    }
    const cardId = String(body.cardId || "");
    if (!cardId) throw new PlankaError("Falta la tarjeta.", { kind: "validation" });
    const item = await client().setCardCover(cardId, String(body.attachmentId || ""));
    invalidate();
    return { card: item };
  }
};
var server = import_node_http.default.createServer((req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  if (TOKEN && req.headers.authorization !== `Bearer ${TOKEN}`) {
    res.writeHead(401).end(JSON.stringify({ message: "No autorizado." }));
    return;
  }
  const url = new URL(req.url || "/", "http://127.0.0.1");
  const path = url.pathname;
  const method = (req.method || "GET").toUpperCase();
  const directory = url.searchParams.get("directory") || "";
  if (path === "/health") {
    res.writeHead(200).end("{}");
    return;
  }
  const run = async () => {
    ensureInstructions(directory);
    if (path === "/status") {
      if (method === "POST") {
        const body2 = await readBody(req);
        await handleStatusAction(body2);
      }
      const view2 = await statusView();
      res.writeHead(200).end(JSON.stringify(view2));
      return;
    }
    if (path === SESSION_EVENTS_PATH && method === "POST") {
      const body2 = await readBody(req);
      res.writeHead(200).end(JSON.stringify({ ok: true }));
      const request = readSessionEventRequest(JSON.stringify(body2));
      if (request) {
        const directory2 = request.event?.project?.directory || "";
        void projectScope.run(directory2, () => handleSessionEvent(request.event));
      }
      return;
    }
    const handler = routes[`${method} ${path}`];
    if (!handler) {
      res.writeHead(404).end(JSON.stringify({ message: "Ruta no encontrada." }));
      return;
    }
    let body = {};
    if (method !== "GET" && method !== "DELETE") body = await readBody(req);
    else if (method === "DELETE") body = await readBody(req);
    const answer = await handler(body, url);
    res.writeHead(200).end(JSON.stringify(answer));
  };
  projectScope.run(directory, run).catch((error) => {
    const status = statusOf(error);
    res.writeHead(status).end(
      JSON.stringify({
        message: error instanceof Error ? error.message : "Ha fallado la petici\xF3n.",
        kind: error instanceof PlankaError ? error.kind : "unknown"
      })
    );
  });
});
server.listen(PORT, "127.0.0.1");
var shutdown = () => {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 1500).unref();
};
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
