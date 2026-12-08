/**
 * bt-cube.js —— Web 蓝牙适配层（智能魔方计时器 / 智能魔方）
 *
 * 定位：只做「协议库 → 站点可用事件」的薄适配，不含任何业务/UI 逻辑。
 * 以 ESM 方式加载（<script type="module">），并把 API 挂到 window.BTCube，
 * 供站内经典脚本（timer.js / cfop-trainer.js 等）在用户点击时调用。
 *
 * 设计要点：
 * 1. 依赖库按需动态 import —— 未点「连接」就不会下载 vendor 包；
 * 2. 智能魔方（v2.6.5 起）走 btcube-web 多协议库：
 *    GAN legacy/V1/V2/V3、MoYu V4/V5、QiYi QYSC，自动识别设备与协议；
 *    蓝牙计时器垫仍走原 gan-web-bluetooth 库（该库的计时器状态机更稳）。
 * 3. 所有 vendor 依赖都已本地化，离线/PWA 可用，不依赖外网 CDN；
 * 4. 蓝牙能力探测 + 安全上下文探测，不支持时由页面侧自行降级。
 */

/* 计时器垫：原库；智能魔方：多协议库 */
const VENDOR_TIMER = "/assets/vendor/bt/gan-web-bluetooth.esm.js";
const VENDOR_CUBE = "/assets/vendor/bt/btcube-web.esm.js";

let _libs = {};       /* 懒加载的协议库：timer / cube */
let _conn = null;     /* 当前连接对象 */
let _subs = [];       /* 当前事件订阅（可多个） */
let _kind = "";       /* "timer" | "cube" */
let _protocol = "";   /* 新库识别到的协议，如 moyu-v5 / gan-v3 */

/* ---------- 依赖库懒加载 ---------- */
async function lib(which) {
  if (_libs[which]) return _libs[which];
  _libs[which] = await import(which === "timer" ? VENDOR_TIMER : VENDOR_CUBE);
  return _libs[which];
}

/* ---------- 能力探测 ---------- */
function supported() {
  var ok = !!(navigator.bluetooth && navigator.bluetooth.requestDevice);
  var secure = window.isSecureContext === true || location.protocol === "https:" ||
               location.hostname === "localhost" || location.hostname === "127.0.0.1";
  return !!(ok && secure);
}
function isIOS() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
         (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

/* ---------- MAC 地址 ----------
   GAN / 魔域部分型号需要 MAC 作为解密口令。新库会先尝试广播/设备名自动获取，
   只有仍拿不到时才回调 requestMacAddress，这里再向用户索取一次并缓存。 */
function macKey(name) { return "bt_cube_mac_v1_" + String(name || "unknown"); }

function cachedMac(name) {
  try { return localStorage.getItem(macKey(name)) || ""; } catch (e) { return ""; }
}

async function promptMac(device) {
  var name = (device && device.name) || "智能魔方";
  var old = cachedMac(name);
  var msg = "无法自动读取「" + name + "」的蓝牙 MAC 地址。\n" +
            "请输入 MAC（形如 AB:CD:EF:12:34:56，每台魔方唯一，只需填一次）：";
  var mac = "";
  if (typeof window.BTCubeMacPrompt === "function") {
    mac = await window.BTCubeMacPrompt(msg, old);
  } else {
    mac = window.prompt(msg, old) || "";
  }
  mac = String(mac || "").trim();
  if (!mac) return null;
  try { localStorage.setItem(macKey(name), mac); } catch (e) {}
  return mac;
}

/* 旧库使用的 provider：第一次给库自动探测机会，失败后再问用户 */
async function defaultMacProvider(device, hardReset) {
  var name = (device && device.name) || "智能魔方";
  if (!hardReset) return cachedMac(name) || null;
  return promptMac(device);
}

/* ---------- 新库回调 / 错误文案 ---------- */
var PROGRESS_TEXT = [
  [/saved bluetooth address/i, "正在使用已保存的魔方地址…"],
  [/saved cube address did not respond/i, "已保存的地址无响应，正在重新搜索…"],
  [/alternate qiyi hardware address/i, "正在尝试奇艺魔方备用地址…"],
  [/rediscovering its advertisement/i, "正在重新读取魔方广播…"],
  [/hardware information/i, "正在读取魔方硬件信息…"],
  [/requesting .*state/i, "正在读取魔方当前状态…"],
  [/directory|scanning/i, "正在搜索魔方…"]
];

function progressText(msg) {
  var s = String(msg || "");
  for (var i = 0; i < PROGRESS_TEXT.length; i++) {
    if (PROGRESS_TEXT[i][0].test(s)) return PROGRESS_TEXT[i][1];
  }
  return s ? "连接中：" + s : "";
}

function friendlyError(err) {
  var s = (err && (err.message || err.name)) || String(err || "");
  if (/User cancelled|NotFoundError|用户取消|no device was selected/i.test(s)) {
    return new Error("已取消选择设备");
  }
  if (/MAC address is required|check its MAC address/i.test(s)) {
    return new Error("无法读取魔方 MAC 地址，请手动输入后再试");
  }
  if (/Connection cancelled/i.test(s)) return new Error("连接已取消");
  if (/timed out/i.test(s)) {
    return new Error("连接超时：请确认魔方已解锁、蓝牙已开启，且距离手机较近");
  }
  if (/Bluetooth|bluetooth/i.test(s) && /not available|not supported/i.test(s)) {
    return new Error("浏览器蓝牙不可用，请用 Chrome / Edge 并确认 HTTPS");
  }
  return err instanceof Error ? err : new Error(s || "蓝牙连接失败");
}

function reportError(h, err) {
  if (h && typeof h.onError === "function") h.onError(friendlyError(err));
}

/* ---------- 统一清理 ---------- */
function cleanup() {
  var subs = _subs;
  _subs = [];
  subs.forEach(function (s) {
    try { if (s && typeof s.unsubscribe === "function") s.unsubscribe(); } catch (e) {}
  });
  var conn = _conn;
  _conn = null;
  _kind = "";
  _protocol = "";
  if (!conn) return;
  try {
    if (conn.commands && typeof conn.commands.disconnect === "function") conn.commands.disconnect();
    else if (typeof conn.disconnect === "function") conn.disconnect();
  } catch (e) {}
}

/* ---------- 连接：蓝牙计时器垫（GAN Smart Timer / Halo） ---------- */
async function connectTimer(h) {
  h = h || {};
  if (!supported()) { var e0 = new Error("当前浏览器不支持 Web 蓝牙"); reportError(h, e0); throw e0; }
  var L = await lib("timer");
  var conn = await L.connectGanTimer();
  cleanup();
  _conn = conn; _kind = "timer";
  var names = {};
  Object.keys(L.GanTimerState).forEach(function (k) {
    if (isNaN(Number(k))) names[L.GanTimerState[k]] = k;   /* 反查：数值 → 名称 */
  });
  _subs.push(conn.events$.subscribe({
    next: function (ev) {
      var name = names[ev && ev.state] || "UNKNOWN";
      if (name === "DISCONNECT") { cleanup(); if (h.onDisconnect) h.onDisconnect(); return; }
      if (h.onState) h.onState(name, ev || {});
    },
    error: function (err) { cleanup(); reportError(h, err); }
  }));
  return conn;
}

/* ---------- 新库选项 ---------- */
function cubeOptions(h, macProvider) {
  var opts = {
    timeoutMs: h.timeoutMs || 20000,
    onProgress: function (msg) { if (h.onProgress) h.onProgress(progressText(msg)); },
    getSavedMacAddress: function (device) { return cachedMac(device && device.name); }
  };
  if (h.protocol) opts.protocol = h.protocol;     /* 高级用法：手动指定协议 */
  if (typeof macProvider === "function") {
    /* 调用方自带 provider 时完全交给它，不再追加一次弹窗 */
    opts.requestMacAddress = function (device) { return macProvider(device, true); };
  } else {
    opts.requestMacAddress = promptMac;
  }
  return opts;
}

/* ---------- 新库事件 → 站点统一回调 ---------- */
function normalizeMove(ev) {
  if (typeof ev === "string") return { type: "MOVE", move: ev };
  var out = {};
  var k;
  for (k in ev) if (Object.prototype.hasOwnProperty.call(ev, k)) out[k] = ev[k];
  out.type = ev.type || "MOVE";
  if (!out.move && ev.face) {
    out.move = ev.face + (ev.direction === -1 ? "'" : ev.direction === 2 ? "2" : "");
  }
  return out;
}

function subscribeNew(conn, h) {
  var subs = [];
  var E = conn.events || {};

  if (E.state && E.state.subscribe) {
    subs.push(E.state.subscribe(function (ev) {
      if (!ev || !ev.facelets) return;
      try {
        if (h.onFacelets) h.onFacelets(ev.facelets, ev);
        if (h.onState) h.onState(ev.type || "STATE", ev);
      } catch (e) { reportError(h, e); }
    }));
  }
  if (E.moves && E.moves.subscribe) {
    subs.push(E.moves.subscribe(function (ev) {
      try { if (h.onMove) h.onMove(normalizeMove(ev)); }
      catch (e) { reportError(h, e); }
    }));
  }
  if (E.info && E.info.subscribe) {
    subs.push(E.info.subscribe(function (ev) {
      if (!ev) return;
      try {
        if (ev.type === "battery" && h.onBattery) h.onBattery(ev.battery, ev);
        if (h.onEvent) h.onEvent(ev);
      } catch (e) { reportError(h, e); }
    }));
  }
  if (E.connection && E.connection.subscribe) {
    subs.push(E.connection.subscribe(function (ev) {
      if (!ev || ev.type !== "disconnected") return;
      cleanup();
      if (h.onDisconnect) h.onDisconnect();
    }));
  }
  return {
    unsubscribe: function () {
      subs.forEach(function (s) {
        try { if (s && typeof s.unsubscribe === "function") s.unsubscribe(); } catch (e) {}
      });
    }
  };
}

/* ---------- 连接：智能魔方（GAN / 魔域 / 奇艺） ---------- */
async function connectCube(h, macProvider) {
  h = h || {};
  if (!supported()) { var e0 = new Error("当前浏览器不支持 Web 蓝牙"); reportError(h, e0); throw e0; }

  var L = null;
  try { L = await lib("cube"); } catch (e) { L = null; }

  /* 多协议库不可用时（极端：vendor 文件缺失）退回旧 GAN 库 */
  if (!L || typeof L.connectSmartCube !== "function") {
    try {
      var Old = await lib("timer");
      var oldConn = await Old.connectGanCube(macProvider || defaultMacProvider);
      cleanup();
      _conn = oldConn; _kind = "cube"; _protocol = "gan-legacy-fallback";
      _subs.push(oldConn.events$.subscribe({
        next: function (ev) {
          if (!ev) return;
          var t = ev.type;
          if (t === "MOVE") { if (h.onMove) h.onMove(normalizeMove(ev)); }
          else if (t === "FACELETS") { if (h.onFacelets) h.onFacelets(ev.facelets, ev); }
          else if (t === "BATTERY") { if (h.onBattery) h.onBattery(ev.batteryLevel, ev); }
          else if (h.onEvent) h.onEvent(ev);
        },
        error: function (err) { cleanup(); reportError(h, err); }
      }));
      return oldConn;
    } catch (e2) { reportError(h, e2); throw friendlyError(e2); }
  }

  var conn;
  try {
    conn = await L.connectSmartCube(cubeOptions(h, macProvider));
  } catch (e) {
    reportError(h, e);
    throw friendlyError(e);
  }
  cleanup();
  _conn = conn;
  _kind = "cube";
  _protocol = conn.protocol || "";
  _subs.push(subscribeNew(conn, h));
  return conn;
}

/* 主动向魔方请求一次当前状态 / 电量（部分型号支持） */
async function requestFacelets() {
  if (!_conn || _kind !== "cube") return false;
  try {
    if (_conn.commands && typeof _conn.commands.freshState === "function") {
      await _conn.commands.freshState(); return true;
    }
    if (typeof _conn.sendCubeCommand === "function") {
      await _conn.sendCubeCommand({ type: "REQUEST_FACELETS" }); return true;
    }
  } catch (e) {}
  return false;
}
async function requestBattery() {
  if (!_conn || _kind !== "cube") return false;
  try {
    if (_conn.commands && typeof _conn.commands.requestBattery === "function") {
      await _conn.commands.requestBattery(); return true;
    }
    if (typeof _conn.sendCubeCommand === "function") {
      await _conn.sendCubeCommand({ type: "REQUEST_BATTERY" }); return true;
    }
  } catch (e) {}
  return false;
}

/* ---------- 工具：判断是否还原 ----------
   facelets 为 54 字符（三阶，面序 URFDLB，每面 9 贴）；与新旧库一致。 */
function isSolved(f) {
  if (!f || f.length < 6 || f.length % 6 !== 0) return false;
  var per = f.length / 6;
  for (var i = 0; i < 6; i++) {
    var c = f[i * per];
    for (var j = 1; j < per; j++) if (f[i * per + j] !== c) return false;
  }
  return true;
}

window.BTCube = {
  supported: supported,
  isIOS: isIOS,
  connectTimer: connectTimer,
  connectCube: connectCube,
  requestFacelets: requestFacelets,
  requestBattery: requestBattery,
  disconnect: cleanup,
  isSolved: isSolved,
  get connected() { return !!_conn; },
  get kind() { return _kind; },
  get protocol() { return _protocol; }
};
/* 通知页面：适配层已就绪（模块脚本晚于经典脚本执行，页面需监听此事件或轮询 window.BTCube） */
document.dispatchEvent(new CustomEvent("btcube:ready"));
