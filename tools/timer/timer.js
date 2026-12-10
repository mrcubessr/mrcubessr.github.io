/* =========================================================
   tools/timer/timer.js — 计时器主逻辑（csTimer 风格 · 分组版）
   依赖：scramble.js（打乱）、stats.js（统计与图表）、cfop-ui.js（主题切换）

   状态机：idle → inspect → ready → running → confirm → idle
     idle    按空格：有观察→进入观察；无观察→进入预备（长按）
     inspect 15 秒倒计时（8s 黄 / 12s 红 / 超 15s +2 / 超 17s DNF）
             长按空格 ≥300ms → ready（变绿）
     ready   松开空格 → running
     running 按空格 → 停表进入 confirm（等待确认）
              三盲 + 开「记忆/执行分段」时：第一下空格 = 标记记忆结束（进入执行段），
              第二下空格才停表 —— 全程只用空格，不用 M 键
     confirm 空格/回车 = 记录并下一把；Esc = 作废

   分组 = csTimer 的「会话 / Session」：
     data[项目] = { groups: [{ id, name, solves }], cur: 分组 id }
     统计（次数 / 最好 / ao5 / ao12 / ao100）与成绩列表都只针对「当前分组」。
     csTimer 导出文件里的每个会话 → 导入时各成一个分组，分组名取会话名。

   csTimer 数据格式（读其源码 src/js/stats/stats.js 确认）：
     顶层  { "session1": [条目…], "session2": …, "properties": {…} }
     条目  [ [penalty, timeMs], 打乱, 备注, 时间戳(秒) ]
           penalty：0 = OK，2000 = +2，-1 = DNF
     会话打乱类型**不在** properties.scrType 里，而在
           properties.sessionData（JSON 字符串）的 [i].opt.scrType，默认 '333' 时被省略。
           即：某一会话没有 scrType ⇒ 它就是三阶（csTimer 默认值被省略）。
     sessionData[i] = { name, opt: { scrType, … }, rank, stat: [总数, DNF数, 均值], date: [首, 末] }
   ========================================================= */
(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };
  var S = window.TimerStats;
  if (!S) { return; }

  var HOLD_MS = 300;
  var MAX_ROWS = 500;                 /* 列表最多渲染行数（性能保护） */
  var EVENTS = [
    { key: "3x3", label: "三阶", len: 20 },
    { key: "2x2", label: "二阶", len: 11 },
    { key: "bld", label: "三盲", len: 20 },
    { key: "4x4", label: "四阶", len: 40 },
    { key: "5x5", label: "五阶", len: 60 }
  ];
  /* 项目键清单：导入/导出/统计等「遍历所有项目」的地方一律用它派生，
     不要再写死 ["3x3","2x2"]——漏掉 bld 会让三盲成绩静默丢失（导入 JSON 时尤其致命）。 */
  var EVENT_KEYS = EVENTS.map(function (e) { return e.key; });
  /* 各项目在 csTimer 中的打乱类型标识（TXT 导入导出映射用）；三盲无对应类型，不进 csTimer TXT */
  var SCR_TYPE = { "3x3": "333", "2x2": "222", "4x4": "444", "5x5": "555" };
  var LS_DATA = "timer_data_v2";      /* 分组模型 */
  var LS_DATA_V1 = "timer_data_v1";   /* 旧版扁平模型（只读，用于迁移） */
  var LS_OPT = "timer_options_v1";

  var els = {};
  var state = "idle";
  var holding = false, holdTimer = 0, raf = 0;
  var ARM_MS = 350;               /* 长按启动阈值：低于此时间的点按/误触不触发计时 */
  var pressX = 0, pressY = 0;     /* 记录按下坐标，滑动（滚动）则取消，避免误触 */
  var viewingSolve = false, viewingSolveNum = 0;  /* 正在查看某把历史解法 */
  /* 题型参数面板（组合 / 预设）是否就地展开：纯 UI 态，不写 localStorage。
     点「组合 / 预设」= 展开，应用出题或选完预设后自动收起 —— 主界面保持干净。 */
  var scrPanelOpen = false;
  var scrCfgInSettings = false;       /* 题型条+参数面板当前是否寄放在设置弹窗的「参数设置」里 */
  var answerPeek = false;             /* 「看答案」临时显隐，换题后自动复位，不写 opt */
  var genIssue = "";                  /* 定向出题未命中/参数不合法的原因，回落到常规打乱时给用户可见提示 */
  var viewingScramble = "";           /* 回放中：该把成绩的打乱公式 */
  var liveScramble = "";              /* 当前（非回放）这一把的打乱，退出回放时还原用 */
  var inspectStart = 0, runStart = 0;
  var pendingPenalty = "";
  var memoMs = 0, memoMarked = false;     /* 三盲分段计时：记忆用时 / 是否已标记 */
  var uiTouch = false;                    /* 是否手机端布局：提示文案说「空格」还是「计时区」（由 bindInput 初始化并随 resize 更新） */
  var pendingDnfReason = "";              /* DNF 归因：memo 记忆错 / exec 执行错 / other 其他 */
  var rawMs = 0;                      /* 未加罚时的原始用时 */
  var curScramble = "";
  var curScrType = "normal";        /* 当前这把的打乱题型（SCR_MODES / 预设键），随成绩存档 */
  var curBld = null;                  /* 当前打乱对应的三盲解法（readCodes 结果） */
  var lastBldView = null;             /* 最近一次渲染进解法面板的数据（当前或历史回放）；
                                         resize/缩放后重绘展开图要用（canvas 宽是画死的） */

  /* personal（v2.0.60）：个性化设置（配色 / 字体 / 密度 / 动效），由 tools/timer/personal.js
     读写；整存整取，具体字段的解释与默认值都在 personal.js 里。 */
  var opt = { event: "3x3", manual: false, inspect: 15, manualText: "", bld: null, bldCollapsed: true, scrambleScale: 1, timeScale: 1, personal: null, netZoom: 1, netSkin: "glass", netMode: "flat", scrColor: "" };
  /* 速拧的「观察」偏好：三盲会临时把 opt.inspect 压成 0，切回速拧时用它还原 */
  var speedInspect = 15;

  /* ---------- 三盲默认参数（与 bld-engine 默认值一致） ---------- */
  function defaultBld() {
    var d = (window.BLDEngine && window.BLDEngine.DEFAULTS) || {
      orientation: 0, edgeBuffer: "A", edgeOrder: "GECIKMOQSWY",
      edgeOrientFlag: false, edgeSkip: false,
      cornerBuffer: "J", cornerOrder: "GADXWRO",
      cornerOrientFlag: false, cornerSkip: false
    };
    var o = {};
    for (var k in d) if (Object.prototype.hasOwnProperty.call(d, k)) o[k] = d[k];
    o.len = 20;
    o.split = true;                    /* 记忆 / 执行 分段计时（可关） */
    o.steps = normSteps(null);         /* 各类公式平均步数（TPS 估算用） */
    o.showAfter = true;                /* 三盲解法默认“计时后才显示”，便于复盘（可改为立即显示） */
    return o;
  }

  /* 步数配置归一化：缺失或非法的项回落到引擎默认值 */
  function normSteps(s) {
    var d = (window.BLDEngine && window.BLDEngine.STEP_DEFAULTS) ||
            { edge: 9, corner: 10, flip: 8, twist: 11, parity: 15 };
    var out = {}, k;
    for (k in d) if (Object.prototype.hasOwnProperty.call(d, k)) out[k] = d[k];
    if (s && typeof s === "object") {
      for (k in out) if (Object.prototype.hasOwnProperty.call(out, k)) {
        var v = Number(s[k]);
        if (isFinite(v) && v > 0) out[k] = v;
      }
    }
    return out;
  }

  /* ---------- 打乱题型（v2.2.0） ----------
     三盲下可选定向打乱题型：常规随机 / 棱块专项（角全零）/ 角块专项（棱全零）/
     自定义组合（手输棱/角长度与翻色区间 + 奇偶）/ 预设三套。
     定向生成走 bld-scramble-core.js 的 createTargeted（与 tools/bldscramble 同一引擎）。 */
  var SCR_MODES = ["normal", "edge", "corner", "custom", "preset"];
  var SCRTYPE_LABELS = {
    normal: "常规", edge: "棱块专项", corner: "角块专项", custom: "自定义组合",
    "parity-flip": "奇偶带翻", "float-multi": "浮动缓冲·多环", "corner-twist": "角块翻色专项"
  };
  /* 内置预设不可删；自定义预设存在 opt.bld.scr.presets 里随 opt 一起云同步。 */
  var BUILTIN_PRESETS = [
    { id: "parity-flip", name: "奇偶带翻训练", cfg: { eParity: "odd", eFlip: "1-2" } },
    { id: "float-multi", name: "浮动缓冲 · 多环训练", cfg: { eSmall: "1-2", eLen: "10-16" } },
    { id: "corner-twist", name: "角块翻色专项（≥3 角）", cfg: { cFlip: "3-5" } }
  ];
  function findUserPreset(id) {
    var ps = (opt && opt.bld && opt.bld.scr && opt.bld.scr.presets) || [];
    for (var i = 0; i < ps.length; i++) if (ps[i].id === id) return ps[i];
    return null;
  }
  function presetById(id) {
    for (var i = 0; i < BUILTIN_PRESETS.length; i++) if (BUILTIN_PRESETS[i].id === id) return BUILTIN_PRESETS[i];
    return findUserPreset(id);
  }
  /* 成绩里存的是题型 id，自定义预设要显示成用户取的名字 */
  function scrTypeLabel(type) {
    if (SCRTYPE_LABELS[type]) return SCRTYPE_LABELS[type];
    var p = findUserPreset(type);
    return p ? p.name : "常规";
  }
  function defaultScr() {
    return {
      mode: "normal", preset: "parity-flip", presets: [],
      /* v2.6.7：翻色数量判定口径，默认「卷面块数」= 设几就卷面翻几块（对齐三盲助手/题纸），
         'merge' = 彳亍传统「并入编码、按低色字母数」。棱角统一一个口径。 */
      flipMode: "separate",
      custom: { eLen: "", eFlip: "", cLen: "", cFlip: "", ePar: false, cPar: false }
    };
  }
  /* 题型配置归一化：未知模式回落常规；custom 逐字段类型校验 */
  function normScr(s) {
    var d = defaultScr();
    if (!s || typeof s !== "object") return d;
    if (SCR_MODES.indexOf(s.mode) >= 0) d.mode = s.mode;
    if (typeof s.preset === "string" && presetById(s.preset)) d.preset = s.preset;
    /* v2.6.7：旧存档无 flipMode → 迁移为 separate（卷面块数口径）。非法值同样回落。 */
    if (s.flipMode === "merge" || s.flipMode === "separate") d.flipMode = s.flipMode;
    if (Array.isArray(s.presets)) {
      d.presets = s.presets.filter(function (p) {
        return p && typeof p.id === "string" && typeof p.name === "string" && p.cfg && typeof p.cfg === "object";
      }).slice(0, 30).map(function (p) {
        var cfg = {};
        ["eLen", "eFlip", "eBig", "eSmall", "cLen", "cFlip", "cBig", "cSmall"].forEach(function (k) {
          if (typeof p.cfg[k] === "string") cfg[k] = p.cfg[k].slice(0, 24);
        });
        if (p.cfg.eParity === "odd") cfg.eParity = "odd";
        if (p.cfg.cParity === "odd") cfg.cParity = "odd";
        return { id: p.id.slice(0, 40), name: p.name.slice(0, 24), cfg: cfg };
      });
    }
    if (s.custom && typeof s.custom === "object") {
      ["eLen", "eFlip", "cLen", "cFlip"].forEach(function (k) {
        if (typeof s.custom[k] === "string") d.custom[k] = s.custom[k].slice(0, 24);
      });
      d.custom.ePar = !!s.custom.ePar;
      d.custom.cPar = !!s.custom.cPar;
    }
    return d;
  }

  /* ---------- 数据模型 ---------- */
  /* 由 EVENT_KEYS 派生（不要再写死 ["3x3","2x2","bld"]）——
     新增项目时只改 EVENTS，数据容器 / 导入导出 / 统计全部自动跟上。 */
  var data = {};
  EVENT_KEYS.forEach(function (k) { data[k] = null; });

  function uid(p) {
    return (p || "g") + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }
  function mkGroup(name, id) {
    return {
      id: (typeof id === "string" && id) ? id : uid("g"),
      name: (name != null && String(name)) || "分组",
      solves: []
    };
  }
  function emptyBox() { var g = mkGroup("默认分组"); return { groups: [g], cur: g.id }; }
  /* 各项目的空「分组数组」容器：{ "3x3": [], "2x2": [], "bld": [] } */
  function emptyEventsObj() {
    var o = {};
    EVENT_KEYS.forEach(function (k) { o[k] = []; });
    return o;
  }
  function newestFirst(a, b) { return b.date - a.date; }

  function eventBox(k) { var b = data[k]; if (!b) { b = data[k] = emptyBox(); } return b; }
  function groupsOf(k) { return eventBox(k).groups; }
  function curGroup(k) {
    var box = eventBox(k || opt.event);
    for (var i = 0; i < box.groups.length; i++) if (box.groups[i].id === box.cur) return box.groups[i];
    box.cur = box.groups[0].id;
    return box.groups[0];
  }
  function solves() { return curGroup(opt.event).solves; }
  function allSolves(k) {
    var out = [];
    groupsOf(k).forEach(function (g) { out = out.concat(g.solves); });
    return out;
  }
  function findGroup(k, name) {
    var t = String(name || "").trim().toLowerCase();
    if (!t) return null;
    var gs = groupsOf(k);
    for (var i = 0; i < gs.length; i++) if (gs[i].name.trim().toLowerCase() === t) return gs[i];
    return null;
  }

  /* ---------- 工具 ---------- */
  function eventDef(key) {
    for (var i = 0; i < EVENTS.length; i++) if (EVENTS[i].key === key) return EVENTS[i];
    return EVENTS[0];
  }
  function clamp(n, a, b) { return n < a ? a : n > b ? b : n; }

  /* 统一成绩记录结构：{ ms, pen, date, src? }。
     src = 「无时间戳来源」的稳定标识（文件指纹 + 行号），让同一文件重复导入保持幂等。 */
  function normSolve(s) {
    if (!s || typeof s.ms !== "number" || !isFinite(s.ms)) return null;
    var o = {
      ms: Math.max(0, Math.round(s.ms)),
      pen: (s.pen === "+2" || s.pen === "DNF") ? s.pen : "",
      date: (typeof s.date === "number" && isFinite(s.date) && s.date > 0) ? s.date : Date.now()
    };
    if (typeof s.src === "string" && s.src) o.src = s.src;
    /* 练习备注（可与成绩一并导出/导入，旧数据无此字段则留空） */
    if (typeof s.note === "string" && s.note.trim()) o.note = s.note.trim();
    /* 打乱公式（v2.0.55 起所有项目都记录）：复盘时要把这把的打乱显示出来，
       并且 csTimer TXT 导出的「打乱」槽位一直声明了却从来是空串——存下来才真能用。
       旧成绩没有该字段，导入/迁移后保持缺失，UI 按「未记录打乱」降级。 */
    if (typeof s.scramble === "string" && s.scramble.trim()) o.scramble = s.scramble.trim();
    /* 三盲成绩携带解法（解法由 BLDEngine 计算，结构固定，原样保留） */
    if (s.bld && typeof s.bld === "object") {
      o.bld = {
        scramble: typeof s.bld.scramble === "string" ? s.bld.scramble : "",
        orientation: typeof s.bld.orientation === "number" ? s.bld.orientation : 0,
        orientationLabel: typeof s.bld.orientationLabel === "string" ? s.bld.orientationLabel : "",
        edgeBuffer: s.bld.edgeBuffer, edgeOrder: s.bld.edgeOrder,
        edgeOrientFlag: !!s.bld.edgeOrientFlag, edgeSkip: !!s.bld.edgeSkip,
        floatBuffer: !!s.bld.floatBuffer,
        cornerBuffer: s.bld.cornerBuffer, cornerOrder: s.bld.cornerOrder,
        cornerOrientFlag: !!s.bld.cornerOrientFlag, cornerSkip: !!s.bld.cornerSkip,
        edge: s.bld.edge, flip: s.bld.flip, corner: s.bld.corner, twist: s.bld.twist,
        edgeRoles: s.bld.edgeRoles || null, cornerRoles: s.bld.cornerRoles || null,
        parity: typeof s.bld.parity === "number" ? s.bld.parity : 0,
        complexity: typeof s.bld.complexity === "number" ? s.bld.complexity : 0,
        difficulty: normDiff(s.bld.difficulty),
        /* 打乱题型标记（v2.2.0 定向打乱起记录；旧成绩缺失按「常规」降级显示） */
        scrType: typeof s.bld.scrType === "string" ? s.bld.scrType : "",
        /* 指标与 DNF 归因也要留存，否则刷新后回看历史会丢 TPS / DNF 标记 */
        metrics: (s.bld.metrics && typeof s.bld.metrics === "object") ? s.bld.metrics : undefined,
        dnfReason: typeof s.bld.dnfReason === "string" ? s.bld.dnfReason : ""
      };
    }
    return o;
  }
  /* 合并去重指纹：有 src 用 src；否则用「成绩 + 罚时 + 时间」 */
  function solveSig(s) {
    return s.src ? "src|" + s.src : s.ms + "|" + s.pen + "|" + s.date;
  }

  /* ---------- 持久化 ---------- */
  function normBox(raw) {
    var groups = [];
    if (raw && Array.isArray(raw.groups)) {
      raw.groups.forEach(function (g) {
        if (!g || typeof g !== "object") return;
        var o = mkGroup(g.name, g.id);
        o.solves = (Array.isArray(g.solves) ? g.solves : []).map(normSolve).filter(Boolean).sort(newestFirst);
        groups.push(o);
      });
    }
    if (!groups.length) groups = [mkGroup("默认分组")];
    var cur = (raw && groups.some(function (g) { return g.id === raw.cur; })) ? raw.cur : groups[0].id;
    return { groups: groups, cur: cur };
  }
  function migrateV1(old) {
    var out = {};
    EVENT_KEYS.forEach(function (k) {
      if (!Array.isArray(old[k]) || !old[k].length) return;   /* v1 无此项目就留空，不造空盒 */
      var box = emptyBox();
      box.groups[0].solves = old[k].map(normSolve).filter(Boolean).sort(newestFirst);
      if (box.groups[0].solves.length) out[k] = box;
    });
    return out;
  }
  function loadData() {
    var done = false;
    try {
      var raw = JSON.parse(localStorage.getItem(LS_DATA) || "null");
      if (raw && typeof raw === "object" && !Array.isArray(raw)) {
        data = {};
        EVENT_KEYS.forEach(function (k) { data[k] = normBox(raw[k]); });
        done = true;
      }
    } catch (e) { /* 忽略损坏数据 */ }
    if (done) return;
    var old = null;
    try { old = JSON.parse(localStorage.getItem(LS_DATA_V1) || "null"); } catch (e) {}
    if (old && typeof old === "object" && !Array.isArray(old)) {
      data = migrateV1(old);
      EVENT_KEYS.forEach(function (k) { if (!data[k]) data[k] = emptyBox(); });
      saveData();                     /* 迁移结果写入 v2；v1 原样保留作兜底 */
    } else {
      data = {};
      EVENT_KEYS.forEach(function (k) { data[k] = emptyBox(); });
    }
  }
  function saveData() {
    try { localStorage.setItem(LS_DATA, JSON.stringify(data)); } catch (e) {}
  }
  function loadOpt() {
    try {
      var o = JSON.parse(localStorage.getItem(LS_OPT) || "{}");
      if (eventDef(o.event).key === o.event) opt.event = o.event;
      if (o.inspect === 0 || o.inspect === 15) { opt.inspect = o.inspect; speedInspect = o.inspect; }
      if (typeof o.manualText === "string") opt.manualText = o.manualText;
      if (o.bld && typeof o.bld === "object") {
        var merged = defaultBld();
        for (var k in o.bld) if (Object.prototype.hasOwnProperty.call(o.bld, k)) merged[k] = o.bld[k];
        merged.orientation = parseInt(merged.orientation, 10) || 0;
        merged.len = clamp(parseInt(merged.len, 10) || 20, 12, 30);
        merged.split = o.bld.split !== false;
        merged.steps = normSteps(o.bld.steps);
        merged.showAfter = o.bld.showAfter !== false;
        merged.scr = normScr(o.bld.scr);
        opt.bld = merged;
      } else {
        opt.bld = defaultBld();
      }
      /* 参数面板默认收起（设定一次即可，不必一直显示） */
      opt.bldCollapsed = (typeof o.bldCollapsed === "boolean") ? o.bldCollapsed : true;
      /* 字体缩放：打乱公式 / 计时数字，取值范围 0.8~2.5（默认 1） */
      if (typeof o.scrambleScale === "number" && isFinite(o.scrambleScale)) opt.scrambleScale = clamp(o.scrambleScale, 0.8, 2.5);
      if (typeof o.timeScale === "number" && isFinite(o.timeScale)) opt.timeScale = clamp(o.timeScale, 0.8, 2.5);
      /* 展开图皮肤 / 大小 / 打乱颜色（v2.2.0-D） */
      if (typeof o.netZoom === "number" && isFinite(o.netZoom)) opt.netZoom = clamp(o.netZoom, 0.7, 2);
      if (["glass", "default", "rounded", "outline"].indexOf(o.netSkin) >= 0) opt.netSkin = o.netSkin;
      if (o.netMode === "3d" || o.netMode === "flat") opt.netMode = o.netMode;
      if (typeof o.scrColor === "string") opt.scrColor = o.scrColor;
      /* 个性化：整存整取。**必须在这里回读** —— saveOpt() 是整对象覆盖，
         不回读的话定时器任意一次 saveOpt 都会把已存的个性化配置抹成 null。 */
      if (o.personal && typeof o.personal === "object") opt.personal = o.personal;
    } catch (e) {
      opt.bld = defaultBld();
    }
    if (!opt.bld) opt.bld = defaultBld();
    if (!opt.bld.scr) opt.bld.scr = normScr(null);
  }
  function saveOpt() {
    try { localStorage.setItem(LS_OPT, JSON.stringify(opt)); } catch (e) {}
  }

  /* 题型 → createTargeted 配置。返回 null = 走常规随机；type 供成绩存档标记。
     预设口径：
     - 奇偶带翻：棱编码长为奇（= 有奇偶）且带 1-2 条棱翻色，专练奇偶带翻写法；
     - 浮动缓冲·多环：棱多小循环（读码会分段），配「浮动缓冲」参数正好练浮点收尾；
     - 角块翻色专项：3-5 个角需要扭色（≥3 角才能组成一组扭色公式）。 */
  function scrCfgOf() {
    var scr = (opt.bld && opt.bld.scr) || defaultScr();
    var b = opt.bld || {};
    /* 出题与解法必须共用同一套缓冲 / 编码口径。此前生成器永远按 UF/UFR +
       色相借位出题，而解法按用户自己的 edgeBuffer/cornerBuffer 读码，
       两边对不上时翻色与借位都会错位。字母缓冲由 SPOON.normEdgeBuf 识别。 */
    var common = {
      edgeBuf: b.edgeBuffer || "A",
      cornerBuf: b.cornerBuffer || "J",
      eOrientFlag: b.edgeOrientFlag ? 1 : 0,
      cOrientFlag: b.cornerOrientFlag ? 1 : 0,
      eSkipCycleNum: b.edgeSkip ? 1 : 0,
      cSkipCycleNum: b.cornerSkip ? 1 : 0
    };
    /* v2.6.7：翻色数量判定口径。默认 separate = 按卷面实际翻色块数出题
       （对齐三盲助手与自家题纸：棱≤11/角≤7、不含缓冲、含缓冲的三轮换也算）；
       merge = 彳亍传统「并入编码、按低色字母数」。棱角统一一个口径。 */
    var flipMode = scr.flipMode === "merge" ? "merge" : "separate";
    function withFlipMode(cfg) {
      cfg.eFlipMode = flipMode;
      cfg.cFlipMode = flipMode;
      return cfg;
    }
    function withCommon(cfg) {
      for (var k in common) if (Object.prototype.hasOwnProperty.call(common, k)) cfg[k] = common[k];
      return cfg;
    }
    if (scr.mode === "edge") return withCommon({ cLen: "0", type: "edge" });
    if (scr.mode === "corner") return withCommon({ eLen: "0", type: "corner" });
    if (scr.mode === "custom") {
      var c = scr.custom || {}, cfg = {};
      if (c.eLen) cfg.eLen = c.eLen;
      if (c.eFlip) cfg.eFlip = c.eFlip;
      if (c.cLen) cfg.cLen = c.cLen;
      if (c.cFlip) cfg.cFlip = c.cFlip;
      if (c.ePar) cfg.eParity = "odd";
      if (c.cPar) cfg.cParity = "odd";
      withFlipMode(cfg);
      cfg.type = "custom";
      return withCommon(cfg);
    }
    if (scr.mode === "preset") {
      var p = presetById(scr.preset);
      if (!p) return null;
      var cfg = {};
      for (var k in p.cfg) if (Object.prototype.hasOwnProperty.call(p.cfg, k)) cfg[k] = p.cfg[k];
      withFlipMode(cfg);
      cfg.type = p.id;
      return withCommon(cfg);
    }
    return null;
  }
  /* 定向生成一条；引擎缺失 / 参数不合法 / 试尽未命中都返回 null（调用方回落常规随机）。
     回落原因写进 genIssue，避免"设了翻色却没翻色"这种静默失败。 */
  function genTargetedScramble() {
    genIssue = "";
    if (!window.BldCore || !window.BldCore.createTargeted) return null;
    var spec = scrCfgOf();
    if (!spec) return null;
    var type = spec.type; delete spec.type;
    try {
      var it = window.BldCore.createTargeted(spec).next();
      if (it && it.text && !it.dup) return { text: it.text, type: type };
      genIssue = "这组参数在尝试次数内没有命中，已改用常规打乱";
    } catch (e) {
      genIssue = "参数写法不合法：" + (e && e.message ? e.message : "请检查区间与上限");
    }
    return null;
  }

  /* ---------- 打乱 ---------- */
  function newScramble() {
    if (review) return;   /* 复盘模式：打乱已锁定（换打乱按钮 / N 键 / 题型切换都不换题） */
    answerPeek = false;   /* 换题后收起临时答案，避免下一把直接被看到 */
    if (opt.manual && opt.event !== "bld") { liveScramble = curScramble; renderScramble(); return; }
    if (opt.event === "bld") {
      if (!opt.bld) opt.bld = defaultBld();
      /* 定向题型：命中即用；未命中（引擎缺失 / 参数过窄）回落常规随机 */
      var tgt = (opt.bld.scr && opt.bld.scr.mode !== "normal") ? genTargetedScramble() : null;
      if (tgt) {
        curScramble = tgt.text;
        curScrType = tgt.type;
      } else {
        /* 定向失败不能静默：把原因留在参数面板的提示行，并打控制台日志，
           用户点「组合 / 预设」重新展开时就能看到为什么没按自己的参数出题。 */
        if (genIssue) {
          if (els.scrCfgHint) {
            els.scrCfgHint.textContent = genIssue;
            els.scrCfgHint.classList.add("is-warn");
          }
          try { console.warn("[3BLD] " + genIssue); } catch (e) {}
        }
        var len = clamp(parseInt(opt.bld.len, 10) || 20, 12, 30);
        /* 三盲用三阶 WCA 风格打乱；解法按用户坐标系算出（不进 csTimer TXT 导出） */
        curScramble = window.TimerScramble
          ? window.TimerScramble.gen("3x3", len).join(" ")
          : ["R", "U", "R'", "U'", "F2", "L", "D'"].join(" ");
        curScrType = "normal";
      }
      liveScramble = curScramble;   /* 记下“当前这一把”，回放退出时用它还原 */
      computeBld();
      renderScramble();
      renderBldSummary();
      return;
    }
    var def = eventDef(opt.event);
    var moves = window.TimerScramble ? window.TimerScramble.gen(opt.event, def.len)
                                     : ["R", "U", "R'", "U'"];
    curScramble = moves.join(" ");
    liveScramble = curScramble;
    renderScramble();
  }
  function renderScramble() {
    if (!els.scramble) return;
    /* 每个转法作为独立 token，配合 CSS flex-wrap 实现整齐换行 */
    var moves = (curScramble || "").split(/\s+/).filter(Boolean);
    els.scramble.innerHTML = moves.length
      ? moves.map(function (m) { return '<span class="tm-mv">' + m + "</span>"; }).join("")
      : "—";
    els.scramble.classList.remove("is-pop");
    void els.scramble.offsetWidth;
    els.scramble.classList.add("is-pop");
    /* 速拧：打乱一变就重画展开图（三盲由 renderBld() 驱动，它画的是预摆后的打乱） */
    if (opt.event !== "bld") renderSpeedNet();
  }

  /* ---------- 三盲：解法计算与展示 ---------- */
  function computeBld() {
    /* 回放历史中：curScramble 是那一把的历史打乱，不能拿来重算/覆盖当前解法 */
    if (viewingSolve) return;
    curBld = null;
    if (opt.event !== "bld" || !window.BLDEngine || !curScramble) { renderBld(); return; }
    try { curBld = window.BLDEngine.readCodes(curScramble, opt.bld); }
    catch (e) { curBld = null; }
    renderBld();
  }

  /* 难度字段归一化（导入旧数据/外部数据时容错）
     重要：难度分与等级一律**按当前引擎口径重算**——历史成绩里存的是旧权重、
     旧七档（入门/初级/中级/中高级/高级/专家/大师），若不重算，同一份数据里会
     新旧等级名混排，统计分组也会多出几个永远为空的档。
     重算只依赖 edgeF/flipF/cornerF/twistF/parityF/borrow 这些分量，旧数据全都带着。 */
  function normDiff(d) {
    if (!d || typeof d !== "object") return null;
    var o = {
      edgeLetters: +d.edgeLetters || 0, flipLetters: +d.flipLetters || 0,
      cornerLetters: +d.cornerLetters || 0, twistLetters: +d.twistLetters || 0,
      edgeF: +d.edgeF || 0, flipF: +d.flipF || 0,
      cornerF: +d.cornerF || 0, twistF: +d.twistF || 0,
      parityF: +d.parityF || 0, borrow: +d.borrow || 0,
      borrowEdge: +d.borrowEdge || 0, borrowCorner: +d.borrowCorner || 0,
      edgeCycles: +d.edgeCycles || 0, cornerCycles: +d.cornerCycles || 0,
      total: +d.total || 0, score: +d.score || 0,
      level: typeof d.level === "string" ? d.level : "",
      notation: typeof d.notation === "string" ? d.notation : ""
    };
    var E = window.BLDEngine;
    if (E && typeof E.recalcDifficulty === "function") {
      try {
        var r = E.recalcDifficulty(o);
        if (r && isFinite(r.score)) {
          o.raw = r.raw;
          o.score = r.score;
          o.level = r.level;
          o.levelCode = (typeof E.levelCodeOf === "function") ? E.levelCodeOf(r.level) : "";
          /* 2026-10-21：翻色/扭角改按块数计后，recalc 会把 flipF/twistF/total
             一并修正（历史记录存的是旧口径分量）。分量必须跟着换回来，
             否则历史成绩的 chip / 主记法 / 分享海报会是「旧条数配新分数」。
             旧引擎返回的分量与原值相同，拷贝为无操作，安全。 */
          if (isFinite(+r.flipF)) o.flipF = +r.flipF;
          if (isFinite(+r.twistF)) o.twistF = +r.twistF;
          if (isFinite(+r.total)) o.total = +r.total;
        }
      } catch (e) { /* 降级：保留原值 */ }
    }
    return o;
  }

  /* 难度分说明页（分级标准集中在这一处，各入口统一跳转） */
  var LEVEL_DOC_URL = "/tools/3bld/level.html";
  function levelDocLink(txt) {
    return '<a class="tm-bld__doc" href="' + LEVEL_DOC_URL + '" target="_blank" rel="noopener" ' +
           'title="查看难度分级标准（评分公式 / 五档划分）">' + (txt || "难度说明") + "</a>";
  }

  /* 展开图：用 cube-net.js 绘制。坐标朝向只影响展开图，不影响编码（编码已与朝向解耦） */
  function renderBldNet() {
    if (!els.bldNet) return;
    var cap = els.bldNetCap;
    if (opt.event !== "bld" || !curBld) { if (cap) cap.textContent = "展开图"; return; }
    if (typeof window.drawScrambleNet !== "function") {
      if (cap) cap.textContent = "展开图（渲染库未加载）";
      return;
    }
    try {
      window.drawScrambleNet(curBld.orientedScramble, els.bldNet, "white-green", 3, netOpts());
      if (cap) cap.textContent = curBld.orientationLabel + (opt.netMode === "3d" ? " 3D 图" : " 展开图");
      render3DNet(curBld.orientedScramble);
    } catch (e) {
      if (cap) cap.textContent = "展开图渲染失败";
    }
  }

  /* 速拧（三阶 / 二阶 / 四阶 / 五阶）的展开图：直接画当前打乱本身，不涉及坐标朝向换算。
     二阶用 Cube(2)：WCA 二阶打乱只用 R/U/F，没有中层和宽层，2 阶展开图即可正确表达。
     四阶 / 五阶用 Cube(4) / Cube(5)：打乱含 Rw 宽层记法，cube-net.js 的词法已支持
     （Rw → 内部小写宽层 r = 外 2 层），宽层在 4/5 阶上取的正是外 2 层。
     ⚠️ 三盲不在这里画 —— 它要画的是「按用户坐标系预摆后的打乱」orientedScramble，
        直接画 curScramble 会与读码口径对不上（见 renderBldNet / renderBldNetFrom）。 */
  function netSizeOf(evKey) {
    if (evKey === "2x2") return 2;
    if (evKey === "4x4") return 4;
    if (evKey === "5x5") return 5;
    return 3;
  }
  function renderSpeedNet() {
    if (!els.bldNet) return;
    var cap = els.bldNetCap;
    var def = eventDef(opt.event);
    if (typeof window.drawScrambleNet !== "function") {
      if (cap) cap.textContent = "展开图（渲染库未加载）";
      return;
    }
    if (!curScramble) { if (cap) cap.textContent = "展开图"; return; }
    try {
      window.drawScrambleNet(curScramble, els.bldNet, "white-green", netSizeOf(opt.event), netOpts());
      if (cap) cap.textContent = def.label + (opt.netMode === "3d" ? "打乱 3D 图" : "打乱展开图");
      render3DNet(curScramble);
    } catch (e) {
      if (cap) cap.textContent = "展开图渲染失败";
    }
  }

  /* v2.6.5 静态 2D 伪 3D 图：与展开图并排同一位置，按模式二选一显示。
     只在 3D 模式下绘制，避免每次换题都多算一遍投影。 */
  function render3DNet(alg) {
    if (opt.netMode !== "3d" || !els.bldNet3d || !alg) return;
    if (typeof window.drawScramble3D !== "function") return;
    try { window.drawScramble3D(alg, els.bldNet3d, netSizeOf(opt.event)); } catch (e) {}
  }
  function applyNetMode() {
    var is3d = opt.netMode === "3d";
    if (els.bldNet) els.bldNet.hidden = is3d;
    if (els.bldNet3d) els.bldNet3d.hidden = !is3d;
    if (els.netSwitch) {
      els.netSwitch.querySelectorAll("[data-net-mode]").forEach(function (b) {
        b.classList.toggle("is-active", b.dataset.netMode === opt.netMode);
      });
    }
  }
  /* 统一入口：按当前项目把展开图画到同一块 canvas 上。
     所有项目（三阶 / 二阶 / 三盲）都要有展开图 —— 之前只有三盲有。 */
  function renderNet() {
    if (opt.event === "bld") renderBldNet();
    else renderSpeedNet();
  }

  /* 难度指标：主记法（棱X+角Y[+1]）+ 总公式数 + 等级 + 明细 chip
     d = difficulty 对象；complexity 由调用方传入（当前打乱或历史成绩各自的编码数） */
  function renderBldDiff(d, complexity) {
    if (!els.bldDiff) return;
    if (!d) { els.bldDiff.innerHTML = ""; return; }
    var chips = [];
    chips.push('<span class="tm-chip tm-chip--brand">棱 ' + d.edgeF + " 条</span>");
    chips.push('<span class="tm-chip">角 ' + d.cornerF + " 条</span>");
    if (d.flipF) chips.push('<span class="tm-chip">翻色 ' + d.flipF + " 条</span>");
    if (d.twistF) chips.push('<span class="tm-chip">角翻 ' + d.twistF + " 条</span>");
    if (d.parityF) chips.push('<span class="tm-chip tm-chip--warn">奇偶 +1</span>');
    /* 借位次数拆分为「棱借位 / 角借位」，便于看清记忆负担来自哪一类 */
    if (d.borrowEdge) chips.push('<span class="tm-chip tm-chip--warn">棱借位 ' + d.borrowEdge + " 次</span>");
    if (d.borrowCorner) chips.push('<span class="tm-chip tm-chip--warn">角借位 ' + d.borrowCorner + " 次</span>");
    if (!d.borrowEdge && !d.borrowCorner) chips.push('<span class="tm-chip">无借位</span>');
    var lvText = (d.levelCode ? d.levelCode + " " : "") + (d.level || "");
    var lvTip = "难度分 " + d.score + (d.levelCode ? " · " + lvText : "") + "（点击查看分级标准）";
    els.bldDiff.innerHTML =
      '<div class="tm-bld__diff-top">' +
        '<span class="tm-bld__diff-notation">' + ((window.BLDEngine && window.BLDEngine.notationOf) ? window.BLDEngine.notationOf(d) : (d.notation || "")) + "</span>" +
        '<span class="tm-bld__diff-lv" data-lv="' + (d.level || "") + '" title="' + lvTip + '">' + lvText + "</span>" +
        '<a class="tm-bld__doc" href="' + LEVEL_DOC_URL + '" target="_blank" rel="noopener" ' +
          'title="查看难度分级标准（评分公式 / 五档划分）">难度说明</a>' +
      "</div>" +
      '<div class="tm-bld__diff-sub">共 <b>' + d.total + "</b> 条公式 · 难度分 <b>" + d.score +
        "</b> / 100" + (complexity != null ? " · 编码 " + complexity + " 码" : "") + "</div>" +
      '<div class="tm-bld__chips">' + chips.join("") + "</div>";
  }

  function renderBld() {
    if (viewingSolve) return;   /* 回放中：解法面板由回放数据驱动，别被当前打乱覆盖 */
    if (opt.event !== "bld" || !els.bldRows) return;
    if (!curBld) {
      els.bldRows.innerHTML = '<div class="tm-bld__empty">无法计算解法（请检查参数或刷新页面）</div>';
      if (els.bldMeta) els.bldMeta.textContent = "";
      if (els.bldDiff) els.bldDiff.innerHTML = "";
      renderNet();
      updateBldReveal();
      return;
    }
    renderBldFrom(curBld);
    updateBldReveal();
  }

  /* 单个解法行：标签 + 等宽编码值 */
  function bldRow(k, v) {
    return '<div class="tm-bld__row"><span class="tm-bld__k">' + k + "</span>" +
           '<span class="tm-bld__v tm-bld__v--mono">' + v + "</span></div>";
  }
  /* 编码串上色：借位字母标蓝、归还字母标红下划线（与题纸答案区同口径）。
     roles 缺省或长度对不上时按纯文本渲染，绝不因此丢字。 */
  function codeHtml(str, roles) {
    var s = String(str == null ? "" : str), out = "", i, ch, r, ri = 0;
    for (i = 0; i < s.length; i++) {
      /* 读码串每 2 字母夹一个空格供阅读，roles 只按编码字母依次排 → 跳过空格再取 */
      if (s[i] === " " || s[i] === "　" || s[i] === "\t") { out += s[i]; continue; }
      r = roles ? roles[ri++] : "";
      ch = S.escapeHtml ? S.escapeHtml(s[i]) : s[i];
      out += r === "borrow" ? '<span class="tm-bld__borrow">' + ch + "</span>"
           : r === "return" ? '<span class="tm-bld__return">' + ch + "</span>"
           : ch;
    }
    return out || "—";
  }

  /* 渲染任意一份解法数据（当前打乱的 curBld，或历史成绩里存下来的 rec.bld）。
     历史查看时只改这里的数据源，不影响当前打乱与计时。 */
  function renderBldFrom(b) {
    if (!els.bldRows) return;
    lastBldView = b || null;   /* 记住最近渲染的数据，resize 重绘展开图时复用 */
    var _pf = (opt.bld && opt.bld.parityFlip) || "none";
    var _parityTxt = "偶";
    if (b.parity === 1) {
      _parityTxt = _pf === "edge" ? "奇偶带翻棱" : _pf === "corner" ? "奇偶带翻角" : "奇";
    }
    /* 解法左右分列：棱一组在左、角一组在右，读码里的借位/归还上色（口径同题纸生成器）。 */
    /* 四行固定显示（翻色为空时留「—」，与题纸一致：空也是「无翻色」的明确信号），
       左右两列严格对称：棱一组在左、角一组在右。 */
    var left = bldRow("棱读码", codeHtml(b.edge, b.edgeRoles)) +
               bldRow("棱翻色", codeHtml(b.flip, null));
    var right = bldRow("角读码", codeHtml(b.corner, b.cornerRoles)) +
                bldRow("角翻色", codeHtml(b.twist, null));
    /* v2.6.5：左右两列各自成卡并加小标题，避免「一整块里挤四行」的观感。 */
    var html = (left || right)
      ? '<div class="tm-bld__side"><span class="tm-bld__side-title">棱块 · EDGE</span>' + left +
        '</div><div class="tm-bld__side"><span class="tm-bld__side-title">角块 · CORNER</span>' + right + "</div>"
      : "";
    html += bldRow("奇偶", typeof _parityTxt === "string" ? S.escapeHtml(_parityTxt) : String(_parityTxt));
    els.bldRows.innerHTML = html;
    if (els.bldMeta) {
      var dm = b.difficulty;
      els.bldMeta.textContent = (b.orientationLabel || "") + " · " +
        (dm ? dm.total + " 条 / " + ((dm.levelCode ? dm.levelCode + " " : "") + dm.level) +
              " / 难度 " + dm.score : "");
    }
    renderBldNetFrom(b);
    renderBldDiff(b.difficulty, b.complexity);
  }

  /* 历史成绩的展开图：用存下来的 orientation + scramble 还原朝向后的打乱再绘制 */
  function renderBldNetFrom(b) {
    if (!els.bldNet) return;
    var cap = els.bldNetCap;
    if (!b || !b.orientedScramble) { if (cap) cap.textContent = "展开图"; return; }
    if (typeof window.drawScrambleNet !== "function") {
      if (cap) cap.textContent = "展开图（渲染库未加载）";
      return;
    }
    try {
      window.drawScrambleNet(b.orientedScramble, els.bldNet, "white-green", 3, netOpts());
      if (cap) cap.textContent = (b.orientationLabel || "") + (opt.netMode === "3d" ? " 3D 图" : " 展开图");
      render3DNet(b.orientedScramble);
    } catch (e) {
      if (cap) cap.textContent = "展开图渲染失败";
    }
  }

  /* 三盲解法面板的显隐：默认“计时后才显示”（复盘用），也可在参数里设为“立即显示”。
     showAfter=true 时：仅在计时完成（state=confirm）后显示；立即显示时随时可见。 */
  function updateBldReveal() {
    applyBldReveal();
    /* 显隐一变，桌面抽屉的「上展开图 / 下读码块」分高模式也要跟着切（见 syncDrawerBldClass） */
    syncDrawerBldClass();
  }
  /* 桌面抽屉：只有三盲（或复盘）才有下方读码块，速拧时展开图应整列到底。
     用 body 类而不是 CSS :has()，老内核也能兼容。 */
  function syncDrawerBldClass() {
    document.body.classList.toggle("tm-drawer-bld", !!(els.bld && !els.bld.hidden));
    /* v2.6.7：读码块显隐会改变「上展开图 / 下读码块」的分栏高度（见 timer.css 的
       tm-drawer-bld 规则），而 3D 图的画布尺寸是 drawScramble3D 按容器可用高度
       一次算好写进内联 style 的 —— 只切 class 不重绘，3D 图仍按切换前的整列高度
       留着（实测 678px，占视口 75%），读码块一出现就把上方布局顶变形。
       这里在 class 切换后强制重算一次；2D 展开图由 CSS 的 height:auto 跟随，无需处理。 */
    if (opt.netMode === "3d" && els.bldNet3d && !els.bldNet3d.hidden) {
      var alg = (opt.event === "bld" && curBld) ? curBld.orientedScramble : curScramble;
      if (alg) { try { els.bldNet3d._sig3d = null; } catch (e) {} render3DNet(alg); }
    }
  }
  function applyBldReveal() {
    if (opt.event !== "bld" || !els.bld) { if (els.bld) els.bld.hidden = true; return; }
    var showAfter = !opt.bld || opt.bld.showAfter !== false;
    /* v2.2.7：复盘是「无条件显示解法」的最高优先级场景。
       v2.2.6 只做了 `show = ... || !!review`，但仍被末尾的 `if (!viewingSolve)` 挡住：
       只要用户之前点开过历史成绩回放（尤其速拧回放会把 bld 隐藏）而没点「返回当前」，
       viewingSolve 残留为 true → 整个显隐赋值被跳过 → 复盘里依旧看不到整把解法（线上二次反馈）。
       这里把 review 提到守卫之前直接处理，任何残留状态都强制露出。 */
    if (review) { els.bld.hidden = false; return; }
    var show = !showAfter || state === "confirm" || answerPeek;
    if (!viewingSolve) els.bld.hidden = !show;   /* 查看历史时强制显示，不受显示时机限制 */
    if (els.bldPeek) els.bldPeek.textContent = answerPeek ? "收起答案" : "看答案";
  }

  /* 点击历史成绩 → 整块打乱区（公式 + 展开图）切换为该把的打乱，解法面板同步显示那一把的解法。
     顶部出现「正在回放 #N · 返回当前」条；退出后打乱区还原为当前打乱。
     v2.0.55：三盲沿用原逻辑（解法 + 预摆展开图）；速拧也能回放了 ——
     打乱公式 + 按当前项目阶数绘制的展开图，解法面板不涉及。 */
  function viewSolve(rec, num) {
    /* v2.2.7：复盘模式下不再静默吞掉「在主舞台回放这把打乱」——之前直接 return，
       用户点了没任何反应，以为“复盘里看不到解法”。现在给明确提示：先退出复盘。 */
    if (review) {
      var tip = document.querySelector("#tm-review .tm-review__txt");
      if (tip) flashBtn(tip, "请先点「退出复盘」，再回看历史解法");
      return;
    }
    if (!rec) return;
    var scr = (rec.bld && rec.bld.scramble) || rec.scramble || "";
    viewingSolve = true; viewingSolveNum = num;
    viewingScramble = scr;
    /* ① 顶部打乱公式整块换成那一把（走同一套 render，换行/配色一致）；
         非三盲时 renderScramble 内部会按当前项目阶数重画展开图 */
    curScramble = scr;
    renderScramble();
    if (rec.bld) {
      /* ② 解法面板显示那一把的解法（内部会一并重绘展开图），并强制展开 */
      var b = rec.bld;
      var oriented = "";
      if (window.BLDEngine && window.BLDEngine.CUBE_ORIENTATIONS) {
        var idx = b.orientation | 0;
        var pre = (window.BLDEngine.CUBE_ORIENTATIONS[idx] || {}).prefix || "";
        oriented = (pre + " " + (b.scramble || "")).trim().replace(/\s+/g, " ");
      }
      var viewObj = {
        edge: b.edge, flip: b.flip, corner: b.corner, twist: b.twist, parity: b.parity,
        orientationLabel: b.orientationLabel, complexity: b.complexity,
        difficulty: b.difficulty, orientedScramble: oriented
      };
      renderBldFrom(viewObj);
      if (els.bld) els.bld.hidden = false;
      /* ③ 打乱区置为回放态：出返回条、把「换打乱」换成「换这一把」 */
      setReplayUI(true, num, b.dnfReason, true);
    } else {
      /* 速拧：只回放打乱与展开图，解法面板收起 */
      if (els.bld) els.bld.hidden = true;
      setReplayUI(true, num, "", false);
    }
  }
  /* 旧调用名兼容（内部/历史代码里可能还写着 viewSolveBld） */
  var viewSolveBld = viewSolve;
  /* 打乱区的回放态 / 当前态切换；withSolution = 是否连解法一起回放（三盲） */
  function setReplayUI(on, num, dnfReason, withSolution) {
    var blk = els.scrambleBlock || els.scramble;
    /* 回放会直接改 els.bld.hidden（三盲显示、速拧隐藏），桌面抽屉的分高模式同步 */
    if (typeof syncDrawerBldClass === "function") syncDrawerBldClass();
    if (els.replayBar) els.replayBar.hidden = !on;
    if (on && els.replayTxt) {
      els.replayTxt.innerHTML = "正在回放 <b>#" + num + "</b> 的打乱" +
        (withSolution ? "与解法" : "") +
        (dnfReason ? '<span class="tm-replay-bar__dnf">DNF</span>' : "");
    }
    if (blk && blk.classList) blk.classList.toggle("is-replaying", !!on);
    if (els.newBtn) els.newBtn.textContent = on ? "换这一把" : "换打乱";
    if (els.copyBtn) {
      els.copyBtn.textContent = on ? "复制这一把" : "复制";
      els.copyBtn.title = on ? "复制该把成绩的打乱公式" : "复制当前打乱公式";
    }
  }
  /* 仅复位回放状态（不重新渲染），用于「接下来马上就要换新打乱」的场景。
     同时把打乱区还原成「当前这一把」（liveScramble）——
     手动输入模式下 newScramble 会原样返回，不还原的话画面会一直停在回放的那把历史上。 */
  function clearSolveView() {
    if (!viewingSolve) return;
    viewingSolve = false; viewingSolveNum = 0;
    viewingScramble = "";
    curScramble = liveScramble;
    setReplayUI(false);
  }
  /* 退出回放并把打乱区还原为「当前这一把」（不重新生成打乱，避免看一眼历史就丢掉当前打乱） */
  function exitSolveView() {
    if (!viewingSolve) return;
    clearSolveView();
    curScramble = liveScramble;
    renderScramble();
    if (opt.event === "bld") computeBld(); else renderBld();
  }
  /* 转法串 → 便于换行的 token 片段 */
  function fmtMoves(str) {
    var moves = String(str || "").split(/\s+/).filter(Boolean);
    if (!moves.length) return "—";
    return moves.map(function (m) { return '<span class="tm-mv">' + m + "</span>"; }).join("");
  }

  /* 工具带提示文案：三盲 + 分段开时必须写明「第一下空格 = 标记记忆结束」，
     否则与速拧的「空格 = 开始 / 停止」口径对不上。 */
  function updateToolsHint() {
    if (!els.toolsHint) return;
    var split = opt.event === "bld" && !!opt.bld && opt.bld.split !== false;
    els.toolsHint.textContent = split
      ? "空格 = 开始 / 标记记忆结束 / 停止 · N = 换打乱 · Esc = 重置"
      : "空格 = 开始 / 停止 · N = 换打乱 · Esc = 重置";
  }

  /* 事件切换时显隐三盲专属 UI（参数面板 / 解法面板 / 统计弹窗分析段 / 隐藏「手动输入」） */
  function applyEventUI() {
    var isBld = opt.event === "bld";
    exitSolveView();   /* 切换项目时退出“查看历史解法”状态 */
    if (review) exitReview();   /* 切换项目时退出复盘（临时区一并清空） */
    if (els.bldParams) els.bldParams.hidden = !isBld;
    syncDnfReasonButtons();   /* DNF 归因按钮随项目切换立即显隐 */
    /* 打乱题型条：仅三盲显示；显示时按当前模式再同步子控件显隐 */
    if (els.scrtypes) els.scrtypes.hidden = !isBld;
    if (!isBld && els.scrtypeCfg) { els.scrtypeCfg.hidden = true; scrPanelOpen = false; }
    else if (isBld) syncScrtypeUI();
    /* 桌面单屏：工具带上的「三盲参数」入口只在三盲项目下出现。
       按钮本身另有一层「只在桌面单屏可显示」的 CSS，窄屏继续隐藏。 */
    if (els.bldOpen) els.bldOpen.hidden = !isBld;
    if (els.bldAnalysis) els.bldAnalysis.hidden = !isBld;
    manualSegs().forEach(function (seg) { seg.hidden = isBld; });
    /* 展开图：所有项目都显示（v2.0.26 —— 之前只有三盲有）。
       三盲画「按坐标系预摆后的打乱」，速拧画当前打乱本身（二阶用 2 阶展开图）。 */
    if (els.bldNetSide) els.bldNetSide.hidden = false;
    /* 四阶 / 五阶：每面 16/25 格贴纸，图区加宽一档，保证单张贴纸仍看得清 */
    if (els.scrambleBlock) {
      els.scrambleBlock.classList.toggle("is-big", opt.event === "4x4" || opt.event === "5x5");
    }
    if (!isBld) renderSpeedNet();
    if (isBld && els.manualBox) els.manualBox.hidden = true;
    /* 三盲不需要 15 秒观察（盲拧靠记忆，观察无意义）→ 隐藏该选项并强制关闭；
       切回速拧时还原用户原本的观察偏好 */
    if (els.inspectLabel) els.inspectLabel.hidden = isBld;
    if (els.inspectSeg) els.inspectSeg.hidden = isBld;
    if (els.settingsInspectWrap) els.settingsInspectWrap.hidden = isBld;
    if (els.settingsManualWrap) els.settingsManualWrap.hidden = isBld;
    /* 工具带提示：三盲下要把「第一下空格 = 标记记忆结束」写出来，
       否则与速拧的「空格 = 开始 / 停止」对不上（分段关闭时仍是简单口径）。 */
    updateToolsHint();
    setInspect(isBld ? 0 : speedInspect, true);
    if (isBld) applyBldCollapse();                        /* 恢复上次收起/展开状态 */
    updateBldReveal();                                    /* 解法面板按显示时机显隐 */
    relocateBldParams();                                  /* 手机端把三盲参数搬进设置，桌面端还原到主流程 */
  }

  /* 手机端：把「三盲参数」面板整体搬进设置弹窗，主流程底部只留计时区（更干净）。
     桌面端保持原有右侧抽屉，节点留在页面主流程。节点移动不丢失任何事件绑定。 */
  var bldParamsHome = null;   /* 首次移出时记住原位，桌面 / 切项目时还原 */
  function relocateBldParams() {
    if (!els.bldParams || !els.settingsBldHost) return;
    var mobile = window.matchMedia('(max-width: 600px)').matches;
    var isBld = opt.event === 'bld';
    var inHost = els.bldParams.parentElement === els.settingsBldHost;
    /* v2.6.5：「三盲参数」升级为「参数设置」，分区常驻，内容按项目填充；
       目前只有三盲内容，其余项目陆续往里加。 */
    if (els.settingsParamH) els.settingsParamH.hidden = false;
    if (els.settingsParamHost) els.settingsParamHost.hidden = !isBld;
    if (els.settingsBldHost) els.settingsBldHost.hidden = !(mobile && isBld);
    if (mobile && isBld) {
      if (!inHost) {
        if (!bldParamsHome) {
          bldParamsHome = { parent: els.bldParams.parentElement, next: els.bldParams.nextElementSibling };
        }
        els.settingsBldHost.appendChild(els.bldParams);
      }
      els.bldParams.hidden = false;   /* 显示与否由设置弹窗（父级）控制 */
    } else {
      if (inHost && bldParamsHome) {
        if (bldParamsHome.next && bldParamsHome.next.parentElement === bldParamsHome.parent) {
          bldParamsHome.parent.insertBefore(els.bldParams, bldParamsHome.next);
        } else {
          bldParamsHome.parent.appendChild(els.bldParams);
        }
      }
      els.bldParams.hidden = !isBld;  /* 桌面端回到主流程，按项目显隐 */
    }
  }

  /* v2.6.5：打开设置时把主界面的题型条 + 组合参数面板整体搬进「参数设置」，
     关闭后原样搬回。复用同一批 DOM 和同一份 opt，避免出现两套控件需要同步。
     主界面题型条在设置关闭后依旧保留，切换依然方便。 */
  var scrCfgHome = null;
  function relocateScrCfg(toSettings) {
    if (!els.scrtypes || !els.scrtypeCfg || !els.settingsScrHost) return;
    if (opt.event !== 'bld') toSettings = false;
    if (toSettings === scrCfgInSettings) return;
    if (toSettings) {
      if (!scrCfgHome) {
        scrCfgHome = {
          parent: els.scrtypes.parentElement,
          anchor: els.scrtypeCfg.nextElementSibling
        };
      }
      els.settingsScrHost.appendChild(els.scrtypes);
      els.settingsScrHost.appendChild(els.scrtypeCfg);
      els.scrtypes.hidden = false;
      scrCfgInSettings = true;
      syncScrtypeUI();
    } else {
      if (scrCfgHome) {
        var anchor = scrCfgHome.anchor;
        if (anchor && anchor.parentElement === scrCfgHome.parent) {
          scrCfgHome.parent.insertBefore(els.scrtypes, anchor);
          scrCfgHome.parent.insertBefore(els.scrtypeCfg, anchor);
        } else {
          scrCfgHome.parent.appendChild(els.scrtypes);
          scrCfgHome.parent.appendChild(els.scrtypeCfg);
        }
      }
      scrCfgInSettings = false;
      syncScrtypeUI();
    }
  }

  /* 三盲参数面板：收起后只留一行摘要，点标题展开 */
  function applyBldCollapse() {
    var collapsed = opt.bldCollapsed !== false;
    if (!els.bldParams) return;
    els.bldParams.classList.toggle("is-collapsed", collapsed);
    if (els.bldBody) els.bldBody.hidden = collapsed;
    if (els.bldParamsToggle) els.bldParamsToggle.setAttribute("aria-expanded", String(!collapsed));
    /* 工具带按钮自报状态：折叠时提示可展开，展开时提示可收起 */
    if (els.bldOpen) {
      els.bldOpen.setAttribute("aria-expanded", String(!collapsed));
      els.bldOpen.textContent = collapsed ? "参数设置 ▸" : "参数设置 ▾";
    }
    renderBldSummary();
  }
  function toggleBldCollapse() {
    opt.bldCollapsed = !(opt.bldCollapsed !== false);
    saveOpt();
    applyBldCollapse();
  }
  /* 收起时显示当前坐标系与编码习惯摘要 */
  function renderBldSummary() {
    if (!els.bldSummary || !opt.bld) return;
    var b = opt.bld;
    var orient = (window.BLDEngine && window.BLDEngine.CUBE_ORIENTATIONS[b.orientation])
      ? window.BLDEngine.CUBE_ORIENTATIONS[b.orientation].label : ("#" + b.orientation);
    /* 定向题型生效时在摘要尾追加题型名，一眼看出这把是什么专项 */
    var scr = b.scr || {};
    var tail = (b.floatBuffer ? " · 浮动" : "") +
      (scr.mode && scr.mode !== "normal" ? " · " + scrTypeLabel(curScrType) : "");
    els.bldSummary.textContent = orient + " · 棱 " + b.edgeBuffer + "/" + b.edgeOrder +
      " · 角 " + b.cornerBuffer + "/" + b.cornerOrder + tail;
  }

  /* 打乱题型条 UI 同步：seg 选中态 + 预设下拉 / 自定义配置行的显隐 */
  function syncScrtypeUI() {
    var scr = (opt.bld && opt.bld.scr) || defaultScr();
    if (els.scrtypeSeg) {
      els.scrtypeSeg.querySelectorAll("[data-st]").forEach(function (btn) {
        btn.classList.toggle("is-active", btn.dataset.st === scr.mode);
      });
    }
    if (els.scrtypePreset) {
      /* v2.3.1：预设下拉不再常驻——点「预设」才就地展开，选完自动收起 */
      els.scrtypePreset.hidden = !(scr.mode === "preset" && (scrPanelOpen || scrCfgInSettings));
      els.scrtypePreset.value = scr.preset;
    }
    if (els.scrFlipMode) {
      els.scrFlipMode.value = scr.flipMode === "merge" ? "merge" : "separate";
    }
    if (els.scrtypeCfg) {
      /* v2.3.1：组合配置同样按「展开态」控制，而不是 mode === custom；
         否则应用出题后仍会一直挂在界面上挡住打乱与计时区 */
      els.scrtypeCfg.hidden = !(scr.mode === "custom" && (scrPanelOpen || scrCfgInSettings));
      if (scr.mode === "custom") {
        var c = scr.custom;
        if (els.scrELen) els.scrELen.value = c.eLen;
        if (els.scrEFlip) els.scrEFlip.value = c.eFlip;
        if (els.scrCLen) els.scrCLen.value = c.cLen;
        if (els.scrCFlip) els.scrCFlip.value = c.cFlip;
        if (els.scrEPar) els.scrEPar.checked = !!c.ePar;
        if (els.scrCPar) els.scrCPar.checked = !!c.cPar;
      }
    }
  }
  /* v2.6.5：预设下拉与管理列表。内置三套 + 用户自建，自建项随 opt 云同步。 */
  function escText(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function presetSummary(cfg) {
    var parts = [];
    [["eLen", "棱"], ["eFlip", "棱翻"], ["cLen", "角"], ["cFlip", "角翻"],
     ["eSmall", "棱小环"], ["cSmall", "角小环"]].forEach(function (p) {
      if (cfg[p[0]]) parts.push(p[1] + " " + cfg[p[0]]);
    });
    if (cfg.eParity) parts.push("棱奇偶");
    if (cfg.cParity) parts.push("角奇偶");
    return parts.join(" · ") || "不限";
  }
  function customToCfg() {
    /* 直接读组合面板当前输入，用户不必先点「应用出题」也能把刚调好的参数存下来。 */
    var cfg = {};
    var val = function (el) { return el ? String(el.value || "").trim() : ""; };
    var eLen = val(els.scrELen), eFlip = val(els.scrEFlip),
        cLen = val(els.scrCLen), cFlip = val(els.scrCFlip);
    if (eLen) cfg.eLen = eLen;
    if (eFlip) cfg.eFlip = eFlip;
    if (cLen) cfg.cLen = cLen;
    if (cFlip) cfg.cFlip = cFlip;
    if (els.scrEPar && els.scrEPar.checked) cfg.eParity = "odd";
    if (els.scrCPar && els.scrCPar.checked) cfg.cParity = "odd";
    return cfg;
  }
  function renderPresetUI() {
    var scr = (opt.bld && opt.bld.scr) || defaultScr();
    var all = BUILTIN_PRESETS.concat(scr.presets || []);
    if (!presetById(scr.preset)) scr.preset = BUILTIN_PRESETS[0].id;
    if (els.scrtypePreset) {
      els.scrtypePreset.innerHTML = all.map(function (p) {
        return '<option value="' + escText(p.id) + '">' + escText(p.name) + "</option>";
      }).join("");
      els.scrtypePreset.value = scr.preset;
    }
    if (els.presetList) {
      els.presetList.innerHTML = all.map(function (p) {
        var builtin = BUILTIN_PRESETS.some(function (b) { return b.id === p.id; });
        return '<div class="tm-preset-item' + (scr.preset === p.id ? " is-active" : "") +
          '" data-id="' + escText(p.id) + '">' +
          '<span class="tm-preset-item__name">' + escText(p.name) + "</span>" +
          '<span class="tm-preset-item__cfg">' + escText(presetSummary(p.cfg)) + "</span>" +
          (builtin ? '<span class="tm-preset-item__badge">内置</span>' :
            '<button type="button" class="btn btn--sm btn--ghost" data-act="rename">改名</button>' +
            '<button type="button" class="btn btn--sm btn--ghost" data-act="del">删除</button>') +
          "</div>";
      }).join("");
    }
  }

  /* 题型变更后重出一把（仅 idle；跑表 / 确认中不打断计时流程） */
  function scrTypeReapply() {
    if (opt.event === "bld" && state === "idle" && !viewingSolve && !review) newScramble();
  }

  function populateOrientation() {
    if (!els.orientSel || !window.BLDEngine) return;
    els.orientSel.innerHTML = "";
    window.BLDEngine.CUBE_ORIENTATIONS.forEach(function (o, i) {
      var op = document.createElement("option");
      op.value = String(i);
      op.textContent = o.label;
      els.orientSel.appendChild(op);
    });
  }

  function syncBldParamsUI() {
    if (!opt.bld) return;
    if (els.orientSel) els.orientSel.value = String(opt.bld.orientation);
    if (els.lenInput) els.lenInput.value = opt.bld.len;
    if (els.ebuf) els.ebuf.value = opt.bld.edgeBuffer;
    if (els.eorder) els.eorder.value = opt.bld.edgeOrder;
    if (els.eorient) els.eorient.checked = !!opt.bld.edgeOrientFlag;
    if (els.eskip) els.eskip.checked = !!opt.bld.edgeSkip;
    if (els.cbuf) els.cbuf.value = opt.bld.cornerBuffer;
    if (els.corder) els.corder.value = opt.bld.cornerOrder;
    if (els.cororient) els.cororient.checked = !!opt.bld.cornerOrientFlag;
    if (els.corskip) els.corskip.checked = !!opt.bld.cornerSkip;
    if (els.fbuf) els.fbuf.checked = !!opt.bld.floatBuffer;
    if (els.bldSplit) els.bldSplit.checked = opt.bld.split !== false;
    if (els.revealSeg) {
      var after = opt.bld.showAfter !== false;
      els.revealSeg.querySelectorAll("[data-reveal]").forEach(function (b) {
        b.classList.toggle("is-active", (b.dataset.reveal === "after") === after);
      });
    }
    if (els.stepEdge) els.stepEdge.value = opt.bld.steps.edge;
    if (els.stepCorner) els.stepCorner.value = opt.bld.steps.corner;
    if (els.stepFlip) els.stepFlip.value = opt.bld.steps.flip;
    if (els.stepTwist) els.stepTwist.value = opt.bld.steps.twist;
    if (els.stepParity) els.stepParity.value = opt.bld.steps.parity;
    renderBldSummary();
  }

  function readBldParams() {
    if (!opt.bld) opt.bld = defaultBld();
    var b = opt.bld;
    if (els.orientSel) b.orientation = parseInt(els.orientSel.value, 10) || 0;
    if (els.lenInput) b.len = clamp(parseInt(els.lenInput.value, 10) || 20, 12, 30);
    if (els.ebuf) b.edgeBuffer = (els.ebuf.value || "A").toUpperCase().slice(0, 1);
    if (els.eorder) b.edgeOrder = (els.eorder.value || "").toUpperCase().replace(/[^A-Z]/g, "");
    if (els.eorient) b.edgeOrientFlag = els.eorient.checked;
    if (els.eskip) b.edgeSkip = els.eskip.checked;
    if (els.cbuf) b.cornerBuffer = (els.cbuf.value || "J").toUpperCase().slice(0, 1);
    if (els.corder) b.cornerOrder = (els.corder.value || "").toUpperCase().replace(/[^A-Z]/g, "");
    if (els.cororient) b.cornerOrientFlag = els.cororient.checked;
    if (els.corskip) b.cornerSkip = els.corskip.checked;
    if (els.fbuf) b.floatBuffer = els.fbuf.checked;
    if (els.bldSplit) b.split = els.bldSplit.checked;
    if (els.stepEdge || els.stepCorner || els.stepFlip || els.stepTwist || els.stepParity) {
      b.steps = normSteps({
        edge: els.stepEdge && els.stepEdge.value,
        corner: els.stepCorner && els.stepCorner.value,
        flip: els.stepFlip && els.stepFlip.value,
        twist: els.stepTwist && els.stepTwist.value,
        parity: els.stepParity && els.stepParity.value
      });
    }
    var warn = "";
    if (window.BLDEngine) {
      var v = window.BLDEngine.validate(b);
      if (!v.edge) warn = "棱顺序 + 缓冲块需覆盖 12 个不重复的棱位";
      else if (!v.corner) warn = "角顺序 + 缓冲块需覆盖 8 个不重复的角位";
    }
    if (els.bldWarn) {
      els.bldWarn.hidden = !warn;
      if (warn) els.bldWarn.textContent = warn;
    }
    updateToolsHint();   /* 参数（尤其是「分段」）一变，工具带提示口径跟着变 */
    saveOpt();
  }

  function onBldParamChange() {
    readBldParams();
    renderBldSummary();
    if (opt.event === "bld") computeBld();   /* 参数变了，按当前打乱重算解法 */
  }

  function copyBld() {
    if (!curBld) return;
    var txt = "坐标 " + curBld.orientationLabel +
      "\n棱 " + (curBld.edge || "") +
      "\n翻 " + (curBld.flip || "") +
      "\n角 " + (curBld.corner || "") +
      "\n扭 " + (curBld.twist || "") +
      "\n奇偶 " + curBld.parity +
      "\n复杂度 " + curBld.complexity;
    if (navigator.clipboard) navigator.clipboard.writeText(txt).catch(function () {});
    flashBtn(els.bldCopy, "已复制 ✓", "复制解法");
  }

  function resetBld() {
    opt.bld = defaultBld();
    syncBldParamsUI();
    readBldParams();
    if (opt.event === "bld") computeBld();
  }

  /* ---------- 计时状态机 ---------- */
  function stopRaf() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }

  function startInspect() {
    state = "inspect";
    inspectStart = performance.now();
    pendingPenalty = "";
    els.time.textContent = String(opt.inspect);
    inspectTick();
    paint();
  }

  function inspectTick() {
    if (state !== "inspect") return;
    var left = opt.inspect - (performance.now() - inspectStart) / 1000;
    var warn = false, danger = false;
    if (left > 0) {
      els.time.textContent = String(Math.ceil(left));
      warn = left <= 8; danger = left <= 3;
    } else if (left > -2) {
      els.time.textContent = "+2";
      pendingPenalty = "+2"; danger = true;
    } else {
      els.time.textContent = "DNF";
      pendingPenalty = "DNF"; danger = true;
    }
    els.stage.classList.toggle("is-warn", warn);
    els.stage.classList.toggle("is-danger", danger);
    els.pen.hidden = !pendingPenalty;
    if (pendingPenalty) els.pen.textContent = pendingPenalty;
    raf = requestAnimationFrame(inspectTick);
  }

  function toReady() {
    if (state !== "inspect" && state !== "idle") return;
    clearTimeout(holdTimer);
    stopRaf();
    state = "ready";
    els.time.textContent = "0.00";
    paint();
  }

  function startRun() {
    if (state !== "ready") return;
    /* 观察超时罚时（以真正开始计时的时刻为准） */
    if (inspectStart) {
      var over = (performance.now() - inspectStart) / 1000 - opt.inspect;
      if (over > 2) pendingPenalty = "DNF";
      else if (over > 0) pendingPenalty = "+2";
      else pendingPenalty = "";
    } else {
      pendingPenalty = "";
    }
    state = "running";
    runStart = performance.now();
    memoMs = 0; memoMarked = false; pendingDnfReason = "";
    if (els.memo) { els.memo.classList.remove("is-done"); els.memo.textContent = ""; }
    runTick();
    paint();
  }

  /* 三盲：是否启用「记忆 / 执行」分段计时 */
  function bldSplitOn() {
    return opt.event === "bld" && !!opt.bld && opt.bld.split !== false;
  }

  /* 三盲：标记「记忆结束」，之后的时间计入执行段。
     触发 = 计时中再按一次空格（或手机端点按计时区），不占用 M 键。 */
  function markMemo() {
    if (state !== "running" || !bldSplitOn() || memoMarked) return;
    memoMs = performance.now() - runStart;
    memoMarked = true;
    if (els.memo) {
      els.memo.textContent = "记忆 " + S.fmt(memoMs) + " · 执行中";
      els.memo.classList.add("is-done");
    }
    paint();
  }

  /* 设置计时区时间文本：含冒号（M:SS.xx，即 ≥60s）时切到 .is-long 缩小字号，
     避免手机端长格式把舞台撑破屏幕 */
  function setTimeText(str) {
    if (!els.time) return;
    els.time.textContent = str;
    els.time.classList.toggle("is-long", String(str).indexOf(":") >= 0);
  }
  function runTick() {
    if (state !== "running") return;
    var elapsed = performance.now() - runStart;
    setTimeText(S.fmt(elapsed));
    if (bldSplitOn() && els.memo) {
      els.memo.textContent = memoMarked
        ? "记忆 " + S.fmt(memoMs) + " · 执行 " + S.fmt(elapsed - memoMs)
        : "记忆 " + S.fmt(elapsed) + (uiTouch ? " · 点按计时区标记记忆结束" : " · 按空格标记记忆结束");
    }
    raf = requestAnimationFrame(runTick);
  }

  function stop() {
    if (state !== "running") return;
    stopRaf();
    rawMs = performance.now() - runStart;
    state = "confirm";
    /* 全屏计时下完成一把时退出全屏，确认栏才会露出来 */
    if (document.body.classList.contains("tm-fullscreen")) {
      document.body.classList.remove("tm-fullscreen");
      if (els.fsBtn) { els.fsBtn.textContent = "⛶"; els.fsBtn.setAttribute("aria-pressed", "false"); }
    }
    showConfirm();
    updateBldReveal();   /* 计时完成：按“显示时机”设置，此时解法面板出现 */
    paint();
  }

  function discard() {
    stopRaf();
    rawMs = 0;
    pendingPenalty = "";
    state = "idle";
    if (els.confirm) els.confirm.hidden = true;
    next(true);
  }

  function confirmOk() {
    if (state !== "confirm") return;
    var note = els.noteDraft ? els.noteDraft.value.trim() : "";
    var entry = { ms: Math.round(rawMs), pen: pendingPenalty || "", date: Date.now() };
    if (note) entry.note = note;
    /* 打乱公式随成绩一起存档（v2.0.55：所有项目）。
       之前只有三盲在 bld.scramble 里带了打乱，速拧成绩完全不记 ——
       复盘时想看这把用的什么打乱只能干瞪眼，csTimer 导出的打乱槽位也一直是空串。
       注意必须在 next() 生成新打乱之前取；回放历史时 curScramble 是那把历史的，
        pending 的这一把属于 liveScramble（不能张冠李戴）。 */
    var myScramble = viewingSolve ? liveScramble : curScramble;
    if (myScramble) entry.scramble = myScramble;
    /* 三盲：把当前打乱对应的解法 + 指标一并存入成绩（分析用）。 */
    var bldPayload = buildBldEntry(myScramble);
    if (bldPayload) entry.bld = bldPayload;
    /* 复盘模式（v2.2.0-E）：成绩只进临时区，不写正式成绩与统计 */
    if (review) {
      review.solves.push(entry);
      resetAfterConfirm();
      state = "idle";
      els.time.textContent = "0.00";
      updateBldReveal();
      renderReview();
      paint();
      return;
    }
    solves().unshift(entry);
    saveData();
    resetAfterConfirm();
    next(false);
  }
  /* 确认完成后共用的收尾（正式/复盘两条路径都要走） */
  function resetAfterConfirm() {
    rawMs = 0;
    pendingPenalty = "";
    pendingDnfReason = "";
    if (els.confirm) els.confirm.hidden = true;
    if (els.noteDraft) els.noteDraft.value = "";   /* 备注已附到本次成绩，清空草稿 */
  }
  /* 三盲解法载荷抽取（confirmOk 正式路径与复盘临时区共用） */
  function buildBldEntry(myScramble) {
    if (opt.event !== "bld" || !curBld || !opt.bld) return null;
    var b = opt.bld;
    var payload = {
      scramble: myScramble,
      orientation: b.orientation,
      orientationLabel: curBld.orientationLabel,
      edgeBuffer: b.edgeBuffer, edgeOrder: b.edgeOrder,
      edgeOrientFlag: !!b.edgeOrientFlag, edgeSkip: !!b.edgeSkip,
      floatBuffer: !!b.floatBuffer,
      cornerBuffer: b.cornerBuffer, cornerOrder: b.cornerOrder,
      cornerOrientFlag: !!b.cornerOrientFlag, cornerSkip: !!b.cornerSkip,
      edge: curBld.edge, flip: curBld.flip, corner: curBld.corner, twist: curBld.twist,
      edgeRoles: curBld.edgeRoles || null, cornerRoles: curBld.cornerRoles || null,
      parity: curBld.parity, complexity: curBld.complexity,
      difficulty: curBld.difficulty,
      scrType: scrTypeLabel(curScrType),
      dnfReason: pendingPenalty === "DNF" ? pendingDnfReason || "other" : ""
    };
    if (window.BLDEngine && window.BLDEngine.bldMetrics && curBld.difficulty) {
      payload.metrics = window.BLDEngine.bldMetrics(curBld.difficulty, memoMs, rawMs, b.steps);
    }
    return payload;
  }

  function togglePenalty(p) {
    if (state !== "confirm") return;
    pendingPenalty = pendingPenalty === p ? "" : p;
    showConfirm();
  }

  /* ---------- 复盘模式（v2.2.0-E） ----------
     确认条「↺ 复盘」进入：锁定当前打乱反复练，成绩只进临时区（不写正式成绩/统计），
     退出复盘即清空临时区回主舞台。复盘期间 N 键/「换打乱」不再换题。 */
  var review = null;   /* { scramble: 锁定的打乱, solves: [entry…] } */
  function enterReview() {
    if (state !== "confirm" || review) return;
    var scr = liveScramble || curScramble;
    review = { scramble: scr, solves: [] };
    resetAfterConfirm();
    state = "idle";
    els.time.textContent = "0.00";
    updateBldReveal();
    if (els.reviewShare) els.reviewShare.hidden = opt.event !== "bld";
    showReview();
    paint();
  }
  function exitReview() {
    if (!review) return;
    review = null;
    if (els.review) els.review.hidden = true;
    next(false);   /* 退出即回主舞台：换一把新打乱 */
  }
  function showReview() {
    if (els.review) els.review.hidden = !review;
    /* v2.2.7：进入/刷新复盘条时，同步强制解法面板可见。
       不依赖 updateBldReveal 的调用时机，双保险避免复盘中看不到整把解法。 */
    if (review && opt.event === "bld" && els.bld) els.bld.hidden = false;
    renderReview();
  }
  function renderReview() {
    if (!review) return;
    if (els.reviewN) els.reviewN.textContent = review.solves.length + " 把";
    if (!els.reviewList) return;
    var parts = review.solves.map(function (s, i) {
      var pen = s.pen === "DNF" ? '<span class="tm-review__dnf">DNF</span>'
              : s.pen === "+2" ? '<span class="tm-review__p2">+2</span>' : "";
      var reason = (s.bld && s.bld.dnfReason && s.pen === "DNF")
        ? "·" + (s.bld.dnfReason === "memo" ? "记忆" : s.bld.dnfReason === "exec" ? "执行" : "其他") : "";
      return '<span class="tm-review__item">#' + (i + 1) + " " + S.fmt(s.ms) +
        (s.pen === "+2" ? "+2s" : "") + pen + reason + "</span>";
    });
    els.reviewList.innerHTML = parts.join("") ||
      '<span class="tm-review__empty">还没有临时成绩，开一把试试</span>';
  }
  /* 复盘区海报分享：把最近一把临时成绩按正式海报口径生成（仅三盲） */
  function shareReviewLast() {
    if (!review || !review.solves.length) return;
    var s = review.solves[review.solves.length - 1];
    var rec = normSolve(s);
    if (rec) shareBldPoster(rec, review.solves.length);
  }

  /* DNF 一级直录（v2.2.0）：归因按钮点一下即按「DNF + 归因」落盘，不再二级展开。
     旧链路（togglePenalty("DNF") → 行内选归因 → 再点记录）移除。 */
  function confirmDnf(reason) {
    if (state !== "confirm") return;
    pendingPenalty = "DNF";
    pendingDnfReason = reason || "other";
    confirmOk();
  }

  /* DNF 归因按钮只在三盲项目出现：其它项目保留「记录 / +2 / 复盘 / 作废」。
     timer.css 已有 [hidden]{display:none!important}，能盖掉 .btn 的 inline-flex。 */
  function syncDnfReasonButtons() {
    var isBld = opt.event === "bld";
    [els.dnfMemo, els.dnfExec, els.dnfOther].forEach(function (b) { if (b) b.hidden = !isBld; });
  }

  function showConfirm() {
    var eff = pendingPenalty === "DNF" ? Infinity
            : rawMs + (pendingPenalty === "+2" ? 2000 : 0);
    setTimeText(pendingPenalty === "DNF" ? "DNF" : S.fmt(eff));
    els.confirm.hidden = false;
    els.confirmTime.textContent = pendingPenalty === "DNF" ? "DNF"
      : S.fmt(eff) + (pendingPenalty === "+2" ? "（含 +2）" : "");
    els.btnPlus2.classList.toggle("is-on", pendingPenalty === "+2");
    syncDnfReasonButtons();
    renderConfirmMetrics();
  }

  /* 确认区：展示本次盲拧指标（记忆/执行/占比/TPS/每公式秒数）；DNF 时给出归因选择 */
  function renderConfirmMetrics() {
    if (!els.confirmMetrics) return;
    if (opt.event !== "bld" || !curBld || !curBld.difficulty) { els.confirmMetrics.innerHTML = ""; }
    else {
      var m = window.BLDEngine && window.BLDEngine.bldMetrics
        ? window.BLDEngine.bldMetrics(curBld.difficulty, memoMs, rawMs, opt.bld.steps)
        : null;
      if (!m) { els.confirmMetrics.innerHTML = ""; }
      else {
        var parts = [];
        parts.push(metric("估算步数", m.steps + " 步"));
        if (m.split) {
          parts.push(metric("记忆", fmt3(m.memoMs)));
          parts.push(metric("执行", fmt3(m.execMs)));
          parts.push(metric("记忆占比", (m.memoRatio * 100).toFixed(3) + "%"));
          parts.push(metric("记忆速度", m.lettersPerMin.toFixed(3) + " 字母/分"));
          parts.push(metric("执行 TPS", m.tpsExec.toFixed(3)));
        }
        /* 未分段（没标记记忆结束）时不给 TPS：那是用总时间除出来的混合值，
           当成手速会误导，直接不显示。 */
        parts.push(metric("每公式秒数", m.secPerAlg.toFixed(3) + "s"));
        els.confirmMetrics.innerHTML = '<div class="tm-confirm__metrics">' + parts.join("") + "</div>";
      }
    }
  }
  /* 确认区指标统一 3 位小数：秒表式格式（<60s → "28.975"，≥60s → "1:05.234"） */
  function fmt3(ms) {
    if (ms == null || !isFinite(ms) || ms < 0) return "--";
    var s = ms / 1000;
    if (s >= 60) {
      var m2 = Math.floor(s / 60);
      var r = s - m2 * 60;
      return m2 + ":" + (r < 10 ? "0" : "") + r.toFixed(3);
    }
    return s.toFixed(3);
  }

  function metric(label, val, note) {
    return '<div class="tm-metric"><span class="tm-metric__k">' + label + "</span>" +
           '<span class="tm-metric__v">' + val + (note ? ' <i class="tm-metric__note">' + note + "</i>" : "") + "</span></div>";
  }

  function next(keepState) {
    stopRaf();
    clearSolveView();  /* 记录/换打乱后退出“查看历史解法”状态（随后会生成新打乱，无需还原） */
    inspectStart = 0;
    pendingPenalty = "";
    state = "idle";
    els.time.textContent = "0.00";
    /* 复盘模式：打乱已锁定，不重新出题（curScramble 保持不变） */
    if (!review && !opt.manual) newScramble();
    paint();
    renderStrip();
    renderList();
  }

  /* ---------- 长按充能条（v2.5.2） ----------
     与按下 / 松开严格同步：holdBarStart 写时长并重启动画，holdBarFlash 在到达
     阈值那一刻把条打满、转绿、放光环，420ms 后收起（此时表已经起/已就绪）。
     CSS 的动画时长取 --tm-hold-ms，改阈值时这里和 CSS 不用各改一遍。 */
  var _holdFlash = 0;
  function holdBarStart(ms) {
    if (!els.stage) return;
    clearTimeout(_holdFlash);
    els.stage.classList.remove("is-charged", "is-holding");
    els.stage.style.setProperty("--tm-hold-ms", Math.max(80, ms | 0) + "ms");
    void els.stage.offsetWidth;   /* 强制回流：连续按住时动画才会从 0 重新走 */
    els.stage.classList.add("is-holding");
  }
  function holdBarStop() {
    /* 只收“充能中”，不动“已上弦”的绿色闪现：松手起表那 420ms 要留给闪一下，
       否则按下→松开间隔太短时用户根本看不到条充满。 */
    if (!els.stage) return;
    els.stage.classList.remove("is-holding");
  }
  function holdBarReset() {
    if (!els.stage) return;
    clearTimeout(_holdFlash);
    els.stage.classList.remove("is-holding", "is-charged");
  }
  function holdBarFlash() {
    if (!els.stage) return;
    els.stage.classList.remove("is-holding");
    els.stage.classList.add("is-charged");
    clearTimeout(_holdFlash);
    _holdFlash = setTimeout(function () {
      if (els.stage) els.stage.classList.remove("is-charged");
    }, 420);
  }

  /* ---------- 按键 / 指针 ---------- */
  function press() {
    if (holding) return;
    holding = true;
    if (state === "idle") {
      /* 长按才触发，避免手机上点按 / 误触直接开始计时 */
      holdBarStart(ARM_MS);
      paint();   /* 显示“保持按住…”提示 */
      holdTimer = setTimeout(function () {
        if (state !== "idle" || !holding) return;
        holdBarFlash();
        if (opt.inspect > 0) startInspect(); else toReady();
        paint();
      }, ARM_MS);
      return;
    }
    if (state === "inspect") {
      holdBarStart(HOLD_MS);
      holdTimer = setTimeout(function () {
        holdBarFlash();
        toReady();
      }, HOLD_MS);
      return;
    }
    if (state === "running") {
      /* 三盲分段计时：全程只用空格 —— 第一下标记「记忆结束」，第二下才停表。
         非三盲或关闭分段时维持原样：一下停表。 */
      if (bldSplitOn() && !memoMarked) { markMemo(); return; }
      stop(); return;
    }
    if (state === "confirm") { confirmOk(); return; }
  }
  function release(cancel) {
    holding = false;
    clearTimeout(holdTimer);
    holdBarStop();
    if (cancel) return;       /* 滑动取消：不进入计时 */
    if (state === "ready") startRun();
  }
  function abortKey() {
    holdBarReset();
    if (state === "confirm") { discard(); return; }
    if (state === "running" || state === "inspect" || state === "ready") {
      stopRaf();
      state = "idle";
      pendingPenalty = "";
      inspectStart = 0;
      els.time.textContent = "0.00";
      if (els.confirm) els.confirm.hidden = true;
      exitSolveView();   /* 中途取消：退出“查看历史解法”状态 */
      updateBldReveal();   /* 中途取消：若设为“计时后显示”，则解法重新收起 */
      paint();
    }
  }

  function isFormTarget(t) {
    var tag = t && t.tagName ? t.tagName.toLowerCase() : "";
    return tag === "input" || tag === "select" || tag === "textarea";
  }
  /* 焦点在普通按钮 / 链接上时，空格与回车交给元素本身（按钮默认就响应这两个键）。
     否则：用鼠标点过「换打乱」等按钮后（按钮保持焦点），再按空格会莫名其妙起表，
     而且按钮从此没法用键盘激活。计时舞台自身也是按钮，排除在外——
     舞台获得焦点时按空格仍然要起表。 */
  function isBtnTarget(t) {
    var tag = t && t.tagName ? t.tagName.toLowerCase() : "";
    if (tag !== "button" && tag !== "a") return false;
    return !(els.stage && (t === els.stage || els.stage.contains(t)));
  }

  /* 统计弹窗 / 导入映射弹窗打开时，主键盘逻辑让位给弹窗 */
  function strictModalOpen() {
    return (els.modal && !els.modal.hidden) || (els.mapModal && !els.mapModal.hidden);
  }

  function bindInput() {
    document.addEventListener("keydown", function (e) {
      var k = e.key || "", code = e.code || "";
      if (strictModalOpen()) return;
      if (els.exportMenu && !els.exportMenu.hidden) {          /* 导出菜单：只处理 Esc */
        if (code === "Escape" || k === "Escape") { e.preventDefault(); toggleExportMenu(false); }
        return;
      }
      if (isFormTarget(e.target)) {
        if (code === "Escape" || k === "Escape") e.target.blur();
        return;
      }
      /* Esc 全局兜底：不管焦点在哪儿（含按钮）都要能作废当前把 */
      if (code === "Escape" || k === "Escape" || k === "Esc") { e.preventDefault(); abortKey(); return; }
      /* 焦点在按钮 / 链接上：空格与回车交给元素原生行为，别拿去起表 ——
         否则鼠标点过「换打乱」后按钮仍持焦点，按空格会莫名其妙开始计时，
         且按钮从此无法用键盘激活（计时舞台自身除外，见 isBtnTarget）。 */
      if (isBtnTarget(e.target)) return;
      if (code === "Space" || code === "Spacebar" || k === " " || k === "Spacebar" ||
          code === "Enter" || k === "Enter") {
        e.preventDefault();
        if (e.repeat) return;
        press();
        return;
      }
      /* M 键不再参与分段（用户要求全用空格）；旧键位彻底移除，避免误触 */
      if ((k === "n" || k === "N") && (state === "idle" || state === "confirm")) {
        if (review) return;   /* 复盘模式打乱已锁定：N 不换题 */
        e.preventDefault();
        if (state === "confirm") discard(); else next(false);
      }
    });
    document.addEventListener("keyup", function (e) {
      var k = e.key || "", code = e.code || "";
      if (strictModalOpen()) return;
      if (els.exportMenu && !els.exportMenu.hidden) return;
      if (isFormTarget(e.target)) return;
      if (code === "Space" || code === "Spacebar" || k === " " || k === "Spacebar" ||
          code === "Enter" || k === "Enter") {
        e.preventDefault();
        release();
      }
    });

    els.stage.addEventListener("pointerdown", function (e) {
      if (e.button != null && e.button !== 0 && e.pointerType === "mouse") return;
      /* 计时区内的按钮（右上角全屏 ⛶ 等）必须能正常点击：
         pointerdown 上调 preventDefault 会抑制后续兼容鼠标事件，
         按钮上的 click 再也不触发（表现为"点全屏没反应"）。
         命中交互元素时整体让位，不起表、不阻止默认行为。 */
      if (e.target && e.target.closest &&
          e.target.closest("button, a, input, select, textarea")) return;
      e.preventDefault();
      pressX = e.clientX; pressY = e.clientY;
      press();
    });
    /* 按下后若发生明显滑动（滚动页面），取消本次长按，避免误触计时 */
    els.stage.addEventListener("pointermove", function (e) {
      if (!holding) return;
      var dx = e.clientX - pressX, dy = e.clientY - pressY;
      if (dx * dx + dy * dy > 144) release(true);   /* 移动 >12px 视为滚动，取消 */
    });
    window.addEventListener("pointerup", function () { release(); });
    window.addEventListener("pointercancel", function () { release(true); });

    /* 视口变化（横竖屏切换 / 缩放）时刷新提示文案与观察按钮标签，
       让「空格 / 计时区」「15 秒观察 / 15s」随移动端断点正确切换。 */
    var lastTouchUI = isTouchUI();
    uiTouch = lastTouchUI;   /* 计时中的提示文案也按同一判据，避免桌面/手机两套口径不一致 */
    window.addEventListener("resize", function () {
      if (els.state) els.state.innerHTML = stateText();
      if (isTouchUI() !== lastTouchUI) {
        lastTouchUI = isTouchUI();
        uiTouch = lastTouchUI;
        if (els.inspectSeg) buildInspect();
      }
    });
  }

  /* ---------- 渲染 ---------- */
  function paint() {
    var st = els.stage.classList;
    st.remove("is-inspect", "is-ready", "is-running", "is-stopped", "is-warn", "is-danger");
    if (state === "inspect") st.add("is-inspect");
    else if (state === "ready") st.add("is-ready");
    else if (state === "running") st.add("is-running");
    else if (state === "confirm") st.add("is-stopped");
    els.state.innerHTML = stateText();
    if (state !== "inspect" && state !== "confirm") {
      els.pen.hidden = !pendingPenalty;
      if (pendingPenalty) els.pen.textContent = pendingPenalty;
    }
  }

  /* 是否手机端：决定提示文案说「空格」还是「计时区」。
     必须与 timer.css 的移动端断点（max-width: 600px）保持一致，
     否则会出现「桌面布局却提示长按计时区」的错配。
     注意：不能靠 navigator.maxTouchPoints / 'ontouchstart' —— 桌面 Chromium 也会返回真值。 */
  function isTouchUI() {
    try {
      return !!(window.matchMedia && window.matchMedia("(max-width: 600px)").matches);
    } catch (e) { return false; }
  }

  /* 状态提示文案：idle 分支随「是否启用观察」变化；手机端不提空格键 */
  function stateText() {
    var touch = isTouchUI();
    if (state === "idle") {
      if (holding) return "保持按住…";
      if (opt.inspect > 0) {
        return touch
          ? "长按计时区开始（进入 " + opt.inspect + " 秒观察）"
          : '长按此处或长按 <b>空格</b> 开始（进入 ' + opt.inspect + " 秒观察）";
      }
      return touch ? "长按计时区预备 · 松开开始" : "长按 <b>空格</b> 预备 · 松开开始";
    }
    if (state === "inspect") return touch ? "观察中 · 继续按住计时区预备" : "观察中 · 继续按住 <b>空格</b> 预备";
    if (state === "ready") return touch ? "松开计时区开始计时" : "松开 <b>空格</b> 开始计时";
    if (state === "running") {
      /* 三盲分段：提示随「记忆段 / 执行段」变化，且强调是一路按空格 */
      if (bldSplitOn() && !memoMarked) {
        return touch ? "记忆段 · 点按计时区标记记忆结束" : "记忆中 · 按 <b>空格</b> 标记记忆结束";
      }
      if (bldSplitOn()) return touch ? "执行段 · 点按计时区停止" : "执行中 · 按 <b>空格</b> 停止";
      return touch ? "计时中 · 点按计时区停止" : "计时中 · 按 <b>空格</b> 停止";
    }
    return touch ? "待确认 · 点记录 / 点作废" : "待确认 · 空格记录 / Esc 作废";
  }

  function renderStrip() {
    var arr = solves(), s = S.sessionStats(arr);
    var isBld = opt.event === "bld";

    if (isBld) {
      /* 盲拧：大量 DNF 会让 aoN 整片作废 → 改用「成功率 / 平均 / mea」口径。
         5 格 = 次数 · 成功率 · 单次最好 · 平均 · 最佳 mea12 */
      if (els.kBestK) els.kBestK.textContent = "成功率";
      if (els.kAo5K) els.kAo5K.textContent = "单次最好";
      if (els.kAo12K) els.kAo12K.textContent = "平均";
      if (els.kAo100K) els.kAo100K.textContent = "最佳 mea12";

      els.kCount.textContent = s.count;
      if (els.kBest) {
        els.kBest.textContent = s.successRate == null ? "--" : Math.round(s.successRate * 100) + "%";
        els.kBest.classList.remove("is-dnf");
        els.kBest.classList.toggle("is-best", s.successRate != null && s.successRate >= 0.5);
      }
      els.kAo5.textContent = s.best == null ? "--" : S.fmt(s.best);
      els.kAo5.classList.toggle("is-dnf", false);
      els.kAo5.classList.toggle("is-best", s.best != null);
      setAvgEl(els.kAo12, s.mean);          /* 平均：有效成绩平均（DNF 不计入、不作废） */
      setAvgEl(els.kAo100, s.bestMea12);    /* 最佳 mea12：稳定水准 */
      /* 口径说明放到 title：门槛是「窗口内成功过半」，光看数字看不出来 */
      if (els.kAo12) els.kAo12.title = "本组全部有效成绩的平均（DNF 不计入、不作废）";
      if (els.kAo100) els.kAo100.title = "所有「连续 12 把」窗口里最好的一个 mea12；"
        + "窗口内须成功 ≥ " + meaNeed(12) + " 把才计入（样本太少的窗口不算）";
    } else {
      if (els.kBestK) els.kBestK.textContent = "单次最好";
      if (els.kAo5K) els.kAo5K.textContent = "当前 ao5";
      if (els.kAo12K) els.kAo12K.textContent = "当前 ao12";
      if (els.kAo100K) els.kAo100K.textContent = "当前 ao100";

      els.kCount.textContent = s.count;
      els.kBest.textContent = s.best == null ? "--" : S.fmt(s.best);
      els.kBest.classList.toggle("is-best", s.best != null);
      els.kBest.classList.remove("is-dnf");
      els.kAo5.classList.remove("is-best");
      setAvgEl(els.kAo5, s.ao5);
      setAvgEl(els.kAo12, s.ao12);
      setAvgEl(els.kAo100, s.ao100);
      /* 切回速拧要把三盲那套 mea 口径的 title 清掉，否则鼠标悬停还在讲 mea */
      if (els.kAo12) els.kAo12.title = "csTimer 口径 ao12：最近 12 次去掉 1 个最好、1 个最差";
      if (els.kAo100) els.kAo100.title = "csTimer 口径 ao100：最近 100 次各去 5 个最好 / 最差";
      if (els.kAo5) els.kAo5.title = "csTimer 口径 ao5：最近 5 次去掉 1 个最好、1 个最差";
    }
  }
  function setAvgEl(el, v) {
    if (!el) return;
    if (v == null) { el.textContent = "--"; el.classList.remove("is-dnf"); return; }
    if (v === Infinity) { el.textContent = "DNF"; el.classList.add("is-dnf"); return; }
    el.textContent = S.fmt(v); el.classList.remove("is-dnf");
  }

  /* ---------- 计时数字下方：对比 / ao5 / ao12（csTimer 手机版那一行小字） ----------
     仅在手机端显示（CSS 控制），桌面端仍用统计条。
     速拧：最近一次与「本组有效平均」的差 + ao5 + ao12
     三盲：滚动成功率 + mea5 + mea12（aoN 会被 DNF 整片作废，改用 mea 口径） */
  function refreshAo() {
    if (!els.ao) return;
    var arr = solves();
    if (!arr.length) { els.ao.hidden = true; return; }
    els.ao.hidden = false;
    var s = S.sessionStats(arr), isBld = opt.event === "bld";

    if (isBld) {
      if (els.aoCmp) {
        els.aoCmp.textContent = "成功率 " +
          (s.successRate == null ? "--" : Math.round(s.successRate * 100) + "%");
        els.aoCmp.classList.remove("is-better", "is-worse");
      }
      if (els.ao5) {
        els.ao5.textContent = "mea5 " + fmtOrDash(S.meaN(arr, 5, 0));
        els.ao5.title = "最近连续 5 次剔除 DNF 后的平均（需成功 ≥ " + meaNeed(5) + " 把）";
      }
      if (els.ao12) {
        els.ao12.textContent = "mea12 " + fmtOrDash(S.meaN(arr, 12, 0));
        els.ao12.title = "最近连续 12 次剔除 DNF 后的平均（需成功 ≥ " + meaNeed(12) + " 把）";
      }
      return;
    }
    /* 对比：最近一次（有效）与本组平均的差，快=绿 慢=红，中文习惯涨红跌绿 → 这里用「更快=绿」 */
    if (els.aoCmp) {
      var last = arr[0], v = S.val(last);
      var txt = "", cls = "";
      if (v !== Infinity && s.mean != null && isFinite(v)) {
        var d = (v - s.mean) / 1000;
        txt = "(" + (d >= 0 ? "+" : "−") + Math.abs(d).toFixed(2) + ")";
        cls = d < 0 ? "is-better" : (d > 0 ? "is-worse" : "");
      }
      els.aoCmp.textContent = txt;
      els.aoCmp.classList.remove("is-better", "is-worse");
      if (cls) els.aoCmp.classList.add(cls);
    }
    if (els.ao5) els.ao5.textContent = "ao5 " + fmtOrDash(s.ao5);
    if (els.ao12) els.ao12.textContent = "ao12 " + fmtOrDash(s.ao12);
  }
  function fmtOrDash(v) {
    if (v == null) return "--";
    if (v === Infinity) return "DNF";
    return S.fmt(v);
  }
  /* mea 门槛：窗口内「有效（非 DNF）把数」的最小值，由 stats.js 统一定义。
     这里只做一层兜底 —— 万一 stats.js 没加载到，仍按「过半」口径，
     避免门槛判定整个失效（历史上这里漏过定义，导致 refreshAo 直接抛 ReferenceError）。 */
  function meaNeed(n) {
    return (S && S.meaMinValid) ? S.meaMinValid(n) : Math.ceil(n / 2);
  }

  /* ---------- 分组控件 ---------- */
  function renderGroups() {
    if (!els.groupSel) return;
    var gs = groupsOf(opt.event), cur = curGroup(opt.event);
    els.groupSel.innerHTML = "";
    gs.forEach(function (g) {
      var o = document.createElement("option");
      o.value = g.id;
      o.textContent = g.name + "（" + g.solves.length + " 次）";
      els.groupSel.appendChild(o);
    });
    els.groupSel.value = cur.id;
    if (els.groupMeta) {
      /* v2.3.0：手机上分组条只有一行高，长句会把下拉挤掉；只留「次数 · 分组数」，
         分组名与项目在上面的下拉与底栏已经表达过了 */
      els.groupMeta.textContent = cur.solves.length + " 次 · 共 " + gs.length + " 个分组";
    }
    var only = gs.length <= 1;
    if (els.groupDel) els.groupDel.disabled = only;
    els.groupDel.title = only ? "至少保留一个分组" : "删除当前分组";
  }

  function selectGroup(id) {
    var box = eventBox(opt.event);
    var hit = box.groups.some(function (g) { return g.id === id; });
    if (!hit) return;
    box.cur = id;
    saveData();
    renderGroups(); renderStrip(); renderList();
  }

  function createGroup(name) {
    var box = eventBox(opt.event);
    var g = mkGroup(name || ("分组 " + (box.groups.length + 1)));
    box.groups.push(g);
    box.cur = g.id;
    saveData();
    renderGroups(); renderStrip(); renderList();
    return g;
  }

  function renameGroup() {
    var g = curGroup(opt.event);
    var nv = window.prompt("重命名分组（当前：" + g.name + "）", g.name);
    if (nv == null) return;
    nv = nv.trim();
    if (!nv || nv === g.name) return;
    g.name = nv;
    saveData(); renderGroups(); renderList();
  }

  function deleteGroup() {
    var box = eventBox(opt.event);
    if (box.groups.length <= 1) { window.alert("至少要保留一个分组。"); return; }
    var g = curGroup(opt.event);
    if (!window.confirm("删除分组「" + g.name + "」及其 " + g.solves.length +
                        " 条成绩？此操作不可撤销。")) return;
    box.groups = box.groups.filter(function (x) { return x.id !== g.id; });
    box.cur = box.groups[0].id;
    saveData(); renderGroups(); renderStrip(); renderList();
  }

  function clearGroup(btn) {
    var g = curGroup(opt.event);
    if (!g.solves.length) return;
    if (!window.confirm("确定清空分组「" + g.name + "」的 " + g.solves.length +
                        " 条成绩吗？此操作不可撤销。")) return;
    g.solves = [];
    saveData(); renderGroups(); renderStrip(); renderList();
    /* flashBtn 的回调只认「按钮元素」；事件对象 / 无参调用时回落到工具栏按钮 */
    var target = (btn && btn.tagName) ? btn : els.clearBtn;
    flashBtn(target, "已清空 ✓", target === els.clearBtn ? "清空本组" : "清空当前分组");
  }

  /* ---------- 成绩列表 ---------- */
  /* 表头与数据行共用同一套 grid 列宽，但表头在 .tm-list 这个滚动容器外面：
     Windows 下滚动条占 15px，行宽比表头窄 15px，后五列整体错位（体检报告 P1-1）。
     这里把实测差值写进 --tm-sbw，timer.css 的表头用 margin-right 让位；
     macOS / 手机的覆盖式滚动条差值本来就是 0，不会误推。 */
  var _sbwFrame = 0;
  var _sbwTimer = 0;
  var _sbwRO = null;
  function syncListScrollbar() {
    var l = els.list;
    if (!l) return;
    /* 滚动条会随行数 / 高度晚一拍出现或消失；用 ResizeObserver 兜住所有后续变化
       （窗口缩放、字号调整、抽屉让位），否则会留下「已经不滚了但还在让位」的错位。 */
    if (_sbwRO === null && window.ResizeObserver) {
      try {
        _sbwRO = new ResizeObserver(function () { scheduleListScrollbar(); });
        _sbwRO.observe(l);
      } catch (e) { _sbwRO = false; }
    }
    var w = Math.max(0, l.offsetWidth - l.clientWidth);
    document.documentElement.style.setProperty("--tm-sbw", w + "px");
  }
  function scheduleListScrollbar() {
    if (_sbwFrame) return;
    _sbwFrame = requestAnimationFrame(function () {
      _sbwFrame = 0;
      syncListScrollbar();
      /* 第二拍：行刚插进去时高度还在变，滚动条可能还没出现，180ms 后再校一次 */
      clearTimeout(_sbwTimer);
      _sbwTimer = setTimeout(syncListScrollbar, 180);
    });
  }
  function renderList() {
    var arr = solves(), list = els.list;
    list.innerHTML = "";
    var has = arr.length > 0;
    els.empty.hidden = has;
    els.listHead.hidden = !has;

    /* 三盲：DNF 占比高，aoN 会整列变成 DNF，故换成「滚动成功率 / mea」三列；
       速拧仍保留 csTimer 口径的 ao5 / ao12 / ao100。
       注意：列标题要在「无成绩提前返回」之前同步，否则切项目时标题会停在上一档。 */
    var isBld = opt.event === "bld";
    if (els.lh1) els.lh1.textContent = isBld ? "成功率" : "ao5";
    if (els.lh2) els.lh2.textContent = isBld ? "mea5" : "ao12";
    if (els.lh3) els.lh3.textContent = isBld ? "mea12" : "ao100";
    if (els.listHead) els.listHead.title = isBld
      ? "成功率 = 最近 5 次里成功的比例；mea5 / mea12 = 最近连续 5 / 12 次剔除 DNF 后的平均。"
        + "窗口内成功把数须达到过半（mea5 ≥ 3 把、mea12 ≥ 6 把），否则记 —（样本太少不参与统计）"
      : "ao5 / ao12 / ao100 = csTimer 口径的滚动去尾平均（窗口内 DNF 过多时该格为 DNF）";

    refreshAo();

    if (!has) { scheduleListScrollbar(); return; }

    var show = Math.min(arr.length, MAX_ROWS);
    var s = S.sessionStats(arr);
    var frag = document.createDocumentFragment();
    for (let i = 0; i < show; i++) {
      let rec = arr[i], v = S.val(rec);
      let num = arr.length - i;
      var li = document.createElement("li");
      li.className = "tm-list__item";
      if (viewingSolve && num === viewingSolveNum) li.classList.add("is-viewing");

      var idx = document.createElement("span");
      idx.className = "tm-list__idx";
      idx.textContent = "#" + (arr.length - i);

      var t = document.createElement("span");
      t.className = "tm-list__t";
      if (rec.pen === "DNF") { t.textContent = "DNF"; t.classList.add("is-dnf"); }
      else {
        t.textContent = S.fmt(v) + (rec.pen === "+2" ? "+" : "");
        if (rec.pen === "+2") t.classList.add("is-plus");
        else if (v === s.best) t.classList.add("is-best");
        else if (v === s.worst) t.classList.add("is-worst");
      }
      /* 三盲：在时间下方显示复杂度 + 执行 TPS，并把解法写进 tooltip */
      if (rec.bld && rec.bld.complexity != null) {
        var cm = document.createElement("span");
        cm.className = "tm-list__cmplx";
        cm.textContent = "C" + rec.bld.complexity;
        t.appendChild(cm);
      }
      /* 只有分段计时（记忆/执行分开）的成绩才展示 TPS：未分段的那是用总时间
         混算出来的，不代表手速，历史上存下来的也一并隐藏。 */
      if (rec.bld && rec.bld.metrics && rec.bld.metrics.split && rec.bld.metrics.tpsExec != null) {
        var tp = document.createElement("span");
        tp.className = "tm-list__tps";
        tp.textContent = "TPS " + (rec.bld.metrics.tpsExec || rec.bld.metrics.tpsAll || 0).toFixed(2);
        t.appendChild(tp);
      }
      /* 三盲分段：在时间下方显示「记忆 / 复原」用时。仅对真正启用过分段计时的成绩
         （metrics.split 为真）才显示；关分段后记录的旧成绩 memoMs=0 会误导，必须跳过。 */
      if (rec.bld && rec.bld.metrics && rec.bld.metrics.split &&
          isFinite(rec.bld.metrics.memoMs) && isFinite(rec.bld.metrics.execMs)) {
        var me = document.createElement("span");
        me.className = "tm-list__split";
        me.textContent = "记 " + S.fmt(rec.bld.metrics.memoMs) + " · 复 " + S.fmt(rec.bld.metrics.execMs);
        me.title = "记忆 " + S.fmt(rec.bld.metrics.memoMs) + " · 复原 " + S.fmt(rec.bld.metrics.execMs) + "（分段计时）";
        t.appendChild(me);
      }
      if (rec.bld) {
        li.title = "坐标 " + (rec.bld.orientationLabel || "") +
          " · 棱 " + (rec.bld.edge || "") + " · 翻 " + (rec.bld.flip || "") +
          " · 角 " + (rec.bld.corner || "") + " · 扭 " + (rec.bld.twist || "") +
          " · 复杂度 " + rec.bld.complexity;
      } else if (rec.scramble) {
        /* 速拧：悬停即见这把的打乱公式（复盘时不用逐条点开） */
        li.title = "打乱 " + rec.scramble;
      }

      li.appendChild(idx);
      li.appendChild(t);
      if (isBld) {
        /* 成功率（近 5）· mea5 · mea12 —— 都不受 DNF 作废影响 */
        li.appendChild(rateCell(S.succN(arr, 5, i)));
        li.appendChild(meaCell(S.meaN(arr, 5, i), 5));
        li.appendChild(meaCell(S.meaN(arr, 12, i), 12));
      } else {
        li.appendChild(avgCell(S.avgN(arr, 5, i)));
        li.appendChild(avgCell(S.avgN(arr, 12, i)));
        li.appendChild(avgCell(S.avgN(arr, 100, i)));
      }

      var del = document.createElement("button");
      del.type = "button"; del.className = "tm-list__del"; del.textContent = "✕";
      del.title = "删除该次成绩";
      del.setAttribute("aria-label", "删除该次成绩");
      del.addEventListener("click", function (e) {
        e.stopPropagation();   /* 点删除不触发“打开详情” */
        var a = solves(); a.splice(i, 1);
        saveData(); renderGroups(); renderStrip(); renderList();
      });
      li.appendChild(del);
      /* 备注标记放最后、整行跨度显示，避免挤乱上方 6 列网格对齐 */
      if (rec.note) {
        var nt = document.createElement("span");
        nt.className = "tm-list__note";
        nt.textContent = "备注：" + rec.note;
        nt.title = "备注：" + rec.note;
        li.appendChild(nt);
      }

      /* 点任意成绩行 → 打开详情/编辑面板（三盲含解法只读展示 + 主舞台回放入口） */
      li.style.cursor = "pointer";
      li.addEventListener("click", function (e) {
        if (e.target.closest(".tm-list__del")) return;
        Array.prototype.forEach.call(list.children, function (c) { c.classList.remove("is-viewing"); });
        li.classList.add("is-viewing");
        openSolveDetail(rec, num);
      });

      frag.appendChild(li);
    }
    if (arr.length > MAX_ROWS) {
      var more = document.createElement("li");
      more.className = "tm-list__more";
      more.textContent = "仅显示最近 " + MAX_ROWS + " 条，本分组共 " + arr.length + " 条";
      frag.appendChild(more);
    }
    list.appendChild(frag);
    scheduleListScrollbar();   /* 行数 / 内容宽度变了，滚动条是否出现也会变 */
  }
  function avgCell(v) {
    var sp = document.createElement("span");
    sp.className = "tm-list__a";
    if (v == null) { sp.textContent = "—"; return sp; }
    if (v === Infinity) { sp.textContent = "DNF"; sp.classList.add("is-dnf"); return sp; }
    sp.textContent = S.fmt(v);
    return sp;
  }
  /* 三盲列①：滚动成功率（近 5 次）——成功率是盲拧最核心的稳定性指标 */
  function rateCell(v) {
    var sp = document.createElement("span");
    sp.className = "tm-list__a tm-list__rate";
    if (v == null) { sp.textContent = "—"; return sp; }
    sp.textContent = Math.round(v * 100) + "%";
    if (v >= 0.8) sp.classList.add("is-best");
    else if (v < 0.5) sp.classList.add("is-worst");
    sp.title = "最近 5 次成功率 " + Math.round(v * 100) + "%（DNF 不计入完成）";
    return sp;
  }
  /* 三盲列②③：mea（窗口内剔除 DNF 后取平均；窗口内无有效成绩记 —） */
  function meaCell(v, n) {
    n = n || 5;
    var sp = document.createElement("span");
    sp.className = "tm-list__a";
    var need = meaNeed(n);
    if (v == null) {
      sp.textContent = "—";
      sp.title = "最近连续 " + n + " 次里成功不足 " + need + " 把，样本太少不计 mea" + n;
      return sp;
    }
    sp.textContent = S.fmt(v);
    sp.title = "最近连续 " + n + " 次剔除 DNF 后的平均（需成功 ≥ " + need + " 把；不作废、不显示 DNF）";
    return sp;
  }

  /* ---------- 成绩详情 / 编辑（复盘面板） ---------- */
  var solvePen = "";   /* 编辑面板里当前选中的罚时（事件级变量，面板重开时重置） */
  function fmtDateTime(ts) {
    var d = new Date(ts || Date.now());
    function p(n) { return (n < 10 ? "0" : "") + n; }
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " +
           p(d.getHours()) + ":" + p(d.getMinutes());
  }
  /* 点任意成绩行打开：可改时间 / 罚时 / 备注；三盲含解法只读展示 + 主舞台回放入口 */
  function openSolveDetail(rec, num) {
    if (!els.solveModal) return;
    solvePen = rec.pen || "";
    els.solveNum.textContent = num;
    var sec = (rec.pen === "DNF") ? "" : (rec.ms / 1000).toFixed(2);
    var html = "";
    html += '<div class="tm-solve__meta">' + fmtDateTime(rec.date) + (rec.note ? " · 含备注" : "") + "</div>";
    html += '<div class="tm-field"><label class="tm-field__k">时间（秒）</label>' +
            '<input class="input" id="tm-solve-ms" type="number" step="0.01" min="0" inputmode="decimal"' +
            ' value="' + (sec != null ? sec : "") + '"' + (rec.pen === "DNF" ? ' disabled placeholder="DNF 不计时间"' : "") + "></div>";
    html += '<div class="tm-field"><label class="tm-field__k">罚时</label>' +
            '<div class="seg tm-solve__pen" id="tm-solve-pen" role="group" aria-label="罚时">' +
            '<button type="button" class="seg__btn' + (solvePen === "" ? " is-active" : "") + '" data-pen="">无</button>' +
            '<button type="button" class="seg__btn' + (solvePen === "+2" ? " is-active" : "") + '" data-pen="+2">+2</button>' +
            '<button type="button" class="seg__btn' + (solvePen === "DNF" ? " is-active" : "") + '" data-pen="DNF">DNF</button>' +
            "</div></div>";
    html += '<div class="tm-field"><label class="tm-field__k">备注</label>' +
            '<textarea class="input tm-solve__note" id="tm-solve-note" rows="2" placeholder="这把的练习笔记…">' +
            S.escapeHtml(rec.note || "") + "</textarea></div>";
    if (rec.bld) {
      var b = rec.bld;
      html += '<div class="tm-solve__bld"><div class="tm-h3">三盲解法（只读）</div>';
      html += '<div class="tm-solve__bld-row"><span>打乱</span><b>' + S.escapeHtml(b.scramble || "（未记录）") + "</b></div>";
      html += '<div class="tm-solve__bld-row"><span>坐标</span><b>' + S.escapeHtml(b.orientationLabel || "") + "</b></div>";
      html += '<div class="tm-solve__bld-row"><span>棱</span><b>' + S.escapeHtml(b.edge || "") + "</b><span>翻色</span><b>" + S.escapeHtml(b.flip || "") + "</b></div>";
      html += '<div class="tm-solve__bld-row"><span>角</span><b>' + S.escapeHtml(b.corner || "") + "</b><span>扭</span><b>" + S.escapeHtml(b.twist || "") + "</b></div>";
      if (b.complexity != null) html += '<div class="tm-solve__bld-row"><span>复杂度</span><b>' + b.complexity + " 码</b></div>";
      if (b.difficulty && (b.difficulty.notation || isFinite(+b.difficulty.edgeF))) html += '<div class="tm-solve__bld-row"><span>主记法</span><b>' + S.escapeHtml((window.BLDEngine && window.BLDEngine.notationOf) ? window.BLDEngine.notationOf(b.difficulty) : (b.difficulty.notation || "")) + "</b></div>";
      if (b.dnfReason) html += '<div class="tm-solve__bld-row"><span>DNF 归因</span><b>' + (b.dnfReason === "memo" ? "记忆错" : b.dnfReason === "exec" ? "执行错" : "其他") + "</b></div>";
      if (b.metrics) {
        var m = b.metrics;
        if (m.split) {
          html += '<div class="tm-solve__bld-row"><span>记忆</span><b>' + fmt3(m.memoMs) + "</b><span>执行</span><b>" + fmt3(m.execMs) + "</b></div>";
          html += '<div class="tm-solve__bld-row"><span>记忆速度</span><b>' + (m.lettersPerMin || 0).toFixed(3) + " 字母/分</b><span>执行 TPS</span><b>" + (m.tpsExec || 0).toFixed(3) + "</b></div>";
        }
      }
      html += '<button type="button" class="btn btn--sm btn--ghost tm-solve__replay" id="tm-solve-replay">在主舞台回放这把打乱</button>';
      html += '<button type="button" class="btn btn--sm btn--ghost tm-solve__share" id="tm-solve-share">生成分享海报</button></div>';
    } else {
      /* 速拧（v2.0.55）：打乱公式独立展示 + 回放入口 —— 复盘核心诉求 */
      var scrTxt = rec.scramble || "";
      if (scrTxt) {
        html += '<div class="tm-solve__scr"><div class="tm-h3">打乱公式</div>' +
                '<div class="tm-solve__scr-text">' + fmtMoves(scrTxt) + "</div>" +
                '<button type="button" class="btn btn--sm btn--ghost tm-solve__replay" id="tm-solve-replay">在主舞台回放这把打乱</button></div>';
      } else {
        html += '<div class="tm-solve__scr tm-solve__scr--empty">这条成绩还没有记录打乱公式（旧版本记录的数据）</div>';
      }
    }
    html += '<div class="tm-solve__btns">' +
            '<button type="button" class="btn btn--sm btn--primary" id="tm-solve-save">保存</button>' +
            '<button type="button" class="btn btn--sm btn--ghost" id="tm-solve-del">删除这把</button></div>';
    els.solveBody.innerHTML = html;

    var penSeg = els.solveBody.querySelector("#tm-solve-pen");
    var msInput = els.solveBody.querySelector("#tm-solve-ms");
    penSeg.addEventListener("click", function (e) {
      var b = e.target.closest("[data-pen]");
      if (!b) return;
      solvePen = b.dataset.pen || "";
      Array.prototype.forEach.call(penSeg.children, function (c) { c.classList.remove("is-active"); });
      b.classList.add("is-active");
      msInput.disabled = (solvePen === "DNF");
      if (solvePen === "DNF") msInput.value = ""; else if (!msInput.value) msInput.value = (rec.ms / 1000).toFixed(2);
    });
    els.solveBody.querySelector("#tm-solve-save").addEventListener("click", function () { saveSolveEdit(rec, msInput); });
    els.solveBody.querySelector("#tm-solve-del").addEventListener("click", function () {
      var a = solves();
      for (var k = 0; k < a.length; k++) { if (a[k] === rec) { a.splice(k, 1); break; } }
      saveData(); closeSolveModal(); renderGroups(); renderStrip(); renderList();
      if (els.modal && !els.modal.hidden) openStats();
    });
    var replay = els.solveBody.querySelector("#tm-solve-replay");
    if (replay) replay.addEventListener("click", function () { closeSolveModal(); viewSolve(rec, num); });
    var shareBtn = els.solveBody.querySelector("#tm-solve-share");
    if (shareBtn) shareBtn.addEventListener("click", function () { shareBldPoster(rec, num); });

    els.solveModal.hidden = false;
    if (msInput) msInput.focus();
  }
  function saveSolveEdit(rec, msInput) {
    var sec = parseFloat(msInput.value);
    if (solvePen !== "DNF" && !(sec > 0)) { msInput.classList.add("is-err"); msInput.focus(); return; }
    rec.ms = solvePen === "DNF" ? rec.ms : Math.round(sec * 1000);
    rec.pen = solvePen;
    var noteEl = els.solveBody.querySelector("#tm-solve-note");
    var note = noteEl ? noteEl.value.trim() : "";
    if (note) rec.note = note; else delete rec.note;
    saveData();
    closeSolveModal();
    renderGroups(); renderStrip(); renderList();
    if (els.modal && !els.modal.hidden) openStats();
  }
  function closeSolveModal() {
    if (els.solveModal) els.solveModal.hidden = true;
    if (els.list) Array.prototype.forEach.call(els.list.children, function (c) { c.classList.remove("is-viewing"); });
  }

  /* ---------- 三盲复盘分享海报（一键生成 PNG，可保存 / 走系统分享） ----------
     配色口径：**跟随当前生效的站点主题与配色方案** —— 直接读 html 上生效的
     CSS 变量（--bg / --fg / --brand / --gold / --green / --violet / --red …），
     所以 6 套配色 × 明暗两态各得其所；浅色主题自动取到各 token 的深色取值，
     可读性由设计令牌本身保证（palettes.css 已逐档校正过对比度）。
     颜色同时承担信息分类：顶部品牌渐变、难度档色阶（绿→红）、
     编码类别色（棱蓝 / 翻色金 / 角绿 / 扭紫）、指标四格四色。
     内容：用时 + 难度档 + 打乱公式 + 解法编码（坐标/棱/翻色/角/扭/主记法）+ 分段指标 + 笔记。 */
  var POSTER_W = 840;

  /* --- 颜色工具：把 CSS 变量解析成可混算的 rgba --- */
  function posterCssVar(name, fallback) {
    try {
      var v = getComputedStyle(document.documentElement).getPropertyValue(name);
      v = (v || "").trim();
      return v || fallback || "";
    } catch (e) { return fallback || ""; }
  }
  function posterParseColor(str) {
    var s = String(str == null ? "" : str).trim(), m;
    if ((m = /^#([0-9a-f]{3})$/i.exec(s))) {
      var t = m[1];
      return [parseInt(t[0] + t[0], 16), parseInt(t[1] + t[1], 16), parseInt(t[2] + t[2], 16), 1];
    }
    if ((m = /^#([0-9a-f]{6})$/i.exec(s))) {
      var h = m[1];
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), 1];
    }
    if ((m = /^rgba?\(([^)]+)\)$/i.exec(s))) {
      var p = m[1].split(/[,\s/]+/).filter(function (x) { return x !== ""; });
      if (p.length >= 3) {
        return [Math.round(parseFloat(p[0])), Math.round(parseFloat(p[1])), Math.round(parseFloat(p[2])),
                p.length > 3 ? parseFloat(p[3]) : 1];
      }
    }
    return null;
  }
  function posterRgba(c, a) {
    if (!c) return "rgba(0,0,0,0)";
    var al = (a == null ? (c[3] == null ? 1 : c[3]) : a);
    return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + (Math.round(al * 1000) / 1000) + ")";
  }
  function posterMix(a, b, t) {
    if (!a) return b; if (!b) return a;
    return [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t),
            Math.round(a[2] + (b[2] - a[2]) * t), 1];
  }
  function posterLin(v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  function posterLum(c) {
    return c ? 0.2126 * posterLin(c[0]) + 0.7152 * posterLin(c[1]) + 0.0722 * posterLin(c[2]) : 0;
  }

  /* 当前主题调色板：色值全部取自生效的 CSS 变量（跟随 6 套配色 × 明暗） */
  function posterPalette() {
    var WHITE = [255, 255, 255, 1], BLACK = [0, 0, 0, 1];
    var bg = posterParseColor(posterCssVar("--bg", "#0B0D14")) || [11, 13, 20, 1];
    var isDark = posterLum(bg) < 0.34;
    function C(name, fb) {
      return posterParseColor(posterCssVar(name, "")) || posterParseColor(fb) || [128, 128, 128, 1];
    }
    var fg = C("--fg", isDark ? "#EEF2F8" : "#101828");
    var brand = C("--brand", "#5B8DEF");
    var violet = C("--violet", isDark ? "#A78BFA" : "#6D4AE0");
    var gold = C("--gold", isDark ? "#FFC857" : "#8A5600");
    var green = C("--green", isDark ? "#34D399" : "#15803D");
    var amber = C("--amber", isDark ? "#FBBF24" : "#B45309");
    var red = C("--red", isDark ? "#F87171" : "#C0392B");
    var P = {
      isDark: isDark,
      bg: posterRgba(bg),
      /* 面板底：以底色为基、向前景微混（深底抬亮一档 / 浅底压灰一档），比只画描边更有层次 */
      panel: posterRgba(posterMix(bg, fg, isDark ? 0.06 : 0.045)),
      line: posterRgba(fg, isDark ? 0.10 : 0.13),
      lineStrong: posterRgba(fg, isDark ? 0.16 : 0.20),
      fg: posterRgba(fg),
      fg2: posterRgba(C("--fg-2", isDark ? "#AEB8CA" : "#475467")),
      fg3: posterRgba(C("--fg-3", isDark ? "#7C8798" : "#667085")),
      brand: posterRgba(brand),
      /* 品牌色的「对比强化版」：深底提亮 / 浅底压深，用于小字与细线 */
      brandPop: posterRgba(isDark ? posterMix(brand, WHITE, 0.36) : posterMix(brand, BLACK, 0.12)),
      violet: posterRgba(violet), gold: posterRgba(gold), green: posterRgba(green),
      amber: posterRgba(amber), red: posterRgba(red),
      rgb: { bg: bg, fg: fg, brand: brand, violet: violet, gold: gold, green: green, amber: amber, red: red },
      /* 彩色「柔和底」：把色相与当前底色相混（不透明），深浅主题下都不会糊成一团 */
      soft: function (col, t) {
        var c = posterParseColor(col) || brand;
        return posterRgba(posterMix(bg, c, t == null ? (isDark ? 0.18 : 0.13) : t));
      }
    };
    return P;
  }

  function posterFont(ctx, size, weight) {
    ctx.font = (weight || 400) + " " + size +
      'px "Segoe UI", "Microsoft YaHei", "PingFang SC", system-ui, sans-serif';
  }
  /* 按像素宽度折行（中英混排逐字符测量）；支持手动换行 */
  function posterWrap(ctx, text, maxW) {
    var out = [], cur = "", s = String(text == null ? "" : text);
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if (ch === "\n") { out.push(cur); cur = ""; continue; }
      var t = cur + ch;
      if (ctx.measureText(t).width > maxW && cur) { out.push(cur); cur = ch; } else cur = t;
    }
    out.push(cur);
    return out;
  }
  /* 按「词」折行：以空白切分，保证 R2 / R' / M2 这类公式 token 不被拦腰拆开
     （打乱公式一律走这里；单个 token 本身超宽时才退化为逐字符） */
  function posterWrapTokens(ctx, text, maxW) {
    var s = String(text == null ? "" : text), paras = s.split("\n"), out = [];
    for (var pi = 0; pi < paras.length; pi++) {
      var words = paras[pi].split(/\s+/).filter(function (w) { return w.length; });
      if (!words.length) { out.push(""); continue; }
      var cur = "";
      for (var i = 0; i < words.length; i++) {
        var w = words[i], cand = cur ? cur + " " + w : w;
        if (ctx.measureText(cand).width <= maxW) { cur = cand; continue; }
        if (cur) { out.push(cur); cur = ""; }
        /* 整行放不下单个 token（罕见）→ 逐字符兜底 */
        if (ctx.measureText(w).width <= maxW) { cur = w; continue; }
        var piece = "";
        for (var c = 0; c < w.length; c++) {
          var t = piece + w.charAt(c);
          if (ctx.measureText(t).width > maxW && piece) { out.push(piece); piece = w.charAt(c); }
          else piece = t;
        }
        cur = piece;
      }
      out.push(cur);
    }
    return out;
  }
  /* 解法编码逐字着色：把字符串拆成「字符 + 角色」列表（角色跳过空格，与 codeHtml 同口径） */
  function posterCodeItems(value, roles) {
    var s = String(value == null ? "" : value), ri = 0, items = [];
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (ch === " " || ch === "　" || ch === "	") { items.push({ ch: " ", role: "" }); continue; }
      var role = roles ? roles[ri++] : "";
      items.push({ ch: ch, role: role });
    }
    return items;
  }
  /* 按像素宽度把字符列表折成多行（贪婪打包，遇行满即换行） */
  function posterWrapItems(ctx, items, maxW) {
    var lines = [], cur = [], cw = 0;
    for (var i = 0; i < items.length; i++) {
      var w = ctx.measureText(items[i].ch).width;
      if (cw + w > maxW && cur.length) { lines.push(cur); cur = []; cw = 0; }
      cur.push(items[i]); cw += w;
    }
    if (cur.length) lines.push(cur);
    return lines;
  }
  /* 绘制一行编码（口径与题纸一致）：
     - 普通字母 = 中性前景色（不用类别色，否则借位蓝落在棱读码的蓝底上会「隐形」）
     - 借位 = 品牌蓝 + 柔和蓝底药丸（起新循环借的那个字母，一眼可辨）
     - 归还 = 红 + 下划线 */
  function posterDrawCodeLine(ctx, items, x, y, colBrand, colRed, baseColor) {
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (it.ch === " ") { x += ctx.measureText(" ").width; continue; }
      var w = ctx.measureText(it.ch).width;
      if (it.role === "borrow") {
        ctx.save(); ctx.globalAlpha = 0.22; ctx.fillStyle = colBrand;
        ctx.fillRect(x - 3, y - 27, w + 6, 35); ctx.restore();
      }
      ctx.fillStyle = it.role === "borrow" ? colBrand : it.role === "return" ? colRed : baseColor;
      ctx.fillText(it.ch, x, y);
      if (it.role === "return") {
        ctx.strokeStyle = colRed; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x, y + 7); ctx.lineTo(x + w, y + 7); ctx.stroke();
      }
      x += w;
    }
    return x;
  }
  /* 用时显示：≥60s 用 m:ss.cc，否则 ss.cc；DNF 直接显示 DNF
     （+2 不写在时间尾巴上，改由旁边的琥珀色徽章表达，避免「1:01.20+」这种误读） */
  function posterTime(ms, pen) {
    if (pen === "DNF") return "DNF";
    var s = Math.max(0, ms || 0) / 1000, m = Math.floor(s / 60), rest = s - m * 60;
    return (m > 0 ? m + ":" + (rest < 10 ? "0" : "") : "") + rest.toFixed(2);
  }
  function posterDateTime(ts) {
    var d = new Date(ts || Date.now());
    function p(n) { return (n < 10 ? "0" : "") + n; }
    return d.getFullYear() + "." + p(d.getMonth() + 1) + "." + p(d.getDate()) + " " +
           p(d.getHours()) + ":" + p(d.getMinutes());
  }
  function posterMono(ctx, size, weight) {
    ctx.font = (weight || 400) + " " + size +
      'px "SF Mono","Cascadia Code","Fira Code",Consolas,monospace';
  }
  /* 难度档 → 色阶（难度越高色温越暖）：L1 绿 / L2 蓝 / L3 金 / L4 橙 / L5 红 */
  function posterLevelColor(P, diff) {
    var idx = -1;
    if (window.BLDEngine && window.BLDEngine.levelIndexOf) {
      idx = window.BLDEngine.levelIndexOf(diff && diff.level);
    }
    if (!(idx >= 0)) {
      var m = /L(\d)/i.exec(String((diff && diff.levelCode) || ""));
      idx = m ? (+m[1] - 1) : -1;
    }
    return [P.green, P.brand, P.gold, P.amber, P.red][idx] || P.brand;
  }

  function buildBldPosterCanvas(rec, num) {
    var b = rec.bld || {}, diff = b.difficulty || null, P = posterPalette();
    /* 借位/归还角色：优先用成绩里存下来的；旧成绩没有就从存储的设置重算，
       保证海报一定能为棱/角的借位位置标上颜色（与题纸同口径）。
       ⚠️ 必须要求 edgeOrder/cornerOrder 齐全才重算：readCodes 在空顺序串下会长时间循环
       （旧/异常记录缺这些字段），而且顺序缺失时重算出的角色与存储编码本就对不上。
       另加「字母数一致」校验，避免角色与编码错位标色。 */
    var eRoles = b.edgeRoles || null, cRoles = b.cornerRoles || null;
    function lettersLen(s) { return String(s == null ? "" : s).replace(/[^A-Za-z]/g, "").length; }
    if ((!eRoles || !cRoles) && b.scramble && b.edgeOrder && b.cornerOrder &&
        window.BLDEngine && window.BLDEngine.readCodes) {
      try {
        var ro = window.BLDEngine.readCodes(b.scramble, {
          orientation: b.orientation | 0,
          edgeBuffer: b.edgeBuffer, edgeOrder: b.edgeOrder,
          edgeOrientFlag: !!b.edgeOrientFlag, edgeSkip: !!b.edgeSkip,
          floatBuffer: !!b.floatBuffer,
          cornerBuffer: b.cornerBuffer, cornerOrder: b.cornerOrder,
          cornerOrientFlag: !!b.cornerOrientFlag, cornerSkip: !!b.cornerSkip
        });
        if (!eRoles && ro.edgeRoles && ro.edgeRoles.length === lettersLen(b.edge)) eRoles = ro.edgeRoles;
        if (!cRoles && ro.cornerRoles && ro.cornerRoles.length === lettersLen(b.corner)) cRoles = ro.cornerRoles;
      } catch (e) {}
    }
    var W = POSTER_W, PAD = 64, innerW = W - PAD * 2;
    var canvas = document.createElement("canvas");
    canvas.width = W; canvas.height = 4200;
    var ctx = canvas.getContext("2d"), y = 0;

    function line(color, yy, w) {
      ctx.strokeStyle = color; ctx.lineWidth = w || 1;
      ctx.beginPath(); ctx.moveTo(PAD, yy); ctx.lineTo(W - PAD, yy); ctx.stroke();
    }
    /* 分区标题：左侧色条 + 名称（色条承担分区色彩） */
    function label(txt, color) {
      y += 80;
      ctx.fillStyle = color || P.brand; ctx.fillRect(PAD, y - 26, 5, 30);
      posterFont(ctx, 28, 600); ctx.fillStyle = P.fg2; ctx.fillText(txt, PAD + 20, y);
      y += 16; line(P.line, y, 1); y += 14;
    }
    /* 编码行：键 + 类别色点 + 值（值用类别色，一眼分辨棱/翻色/角/扭） */
    function kv(key, value, color) {
      if (!value) return;
      y += 62;
      posterFont(ctx, 32, 500); ctx.fillStyle = P.fg3; ctx.fillText(key, PAD, y);
      if (color) { ctx.fillStyle = color; ctx.fillRect(PAD + 116, y - 24, 13, 13); }
      posterFont(ctx, 36, 600); ctx.fillStyle = color || P.fg;
      var vx = PAD + 150, lines = posterWrap(ctx, value, W - PAD - vx);
      ctx.fillText(lines[0], vx, y);
      for (var i = 1; i < lines.length; i++) { y += 48; ctx.fillText(lines[i], vx, y); }
    }
    /* 统计格 2×N：每格「标签 + 大数值」，四色区分；用于难度构成 / 分段指标 */
    function posterStatGrid(cells) {
      y += 14;
      var chH = 92, cw = (innerW - 16) / 2;
      for (var k = 0; k < cells.length; k += 2) {
        for (var j = 0; j < 2 && k + j < cells.length; j++) {
          var c = cells[k + j], cxx = PAD + j * (cw + 16);
          ctx.fillStyle = P.soft(c[2], P.isDark ? 0.14 : 0.10); ctx.fillRect(cxx, y, cw, chH);
          ctx.fillStyle = c[2]; ctx.fillRect(cxx, y, cw, 4);
          posterFont(ctx, 26, 500); ctx.fillStyle = P.fg3; ctx.fillText(c[0], cxx + 24, y + 42);
          posterFont(ctx, 38, 700); ctx.fillStyle = c[2]; ctx.fillText(c[1], cxx + 24, y + 84);
        }
        y += chH + 14;
      }
      y -= 14;
    }
    /* 解法编码行（带借位/归还着色）：逐字按角色上色，长串自动折行。
       role=borrow → 品牌蓝；role=return → 红 + 下划线；其余用类别色。 */
    function kvCode(key, value, roles, color) {
      if (!value) return;
      y += 62;
      posterFont(ctx, 30, 500); ctx.fillStyle = P.fg3; ctx.fillText(key, PAD, y);
      if (color) { ctx.fillStyle = color; ctx.fillRect(PAD + 118, y - 24, 13, 13); }
      posterFont(ctx, 34, 600);
      var vx = PAD + 168;
      var items = posterCodeItems(value, roles);
      var lines = posterWrapItems(ctx, items, W - PAD - vx);
      for (var i = 0; i < lines.length; i++) {
        posterDrawCodeLine(ctx, lines[i], vx, y + i * 48, P.brand, P.red, P.fg);
      }
      if (lines.length > 1) y += (lines.length - 1) * 48;
    }

    /* 背景：底色 + 两处极淡的品牌/紫光晕（增加层次，浅色主题下同样成立） */
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, W, canvas.height);
    var glow = ctx.createRadialGradient(W - 60, -40, 0, W - 60, -40, 900);
    glow.addColorStop(0, posterRgba(P.rgb.brand, P.isDark ? 0.22 : 0.13));
    glow.addColorStop(1, posterRgba(P.rgb.brand, 0));
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, 900);
    var glow2 = ctx.createRadialGradient(40, 1300, 0, 40, 1300, 900);
    glow2.addColorStop(0, posterRgba(P.rgb.violet, P.isDark ? 0.16 : 0.10));
    glow2.addColorStop(1, posterRgba(P.rgb.violet, 0));
    ctx.fillStyle = glow2; ctx.fillRect(0, 400, W, 1600);

    /* 顶部品牌条：品牌 → 紫 → 金 三段渐变（海报的「色彩名片」） */
    var g = ctx.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, P.brand); g.addColorStop(0.55, P.violet); g.addColorStop(1, P.gold);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, 10);

    /* 页眉：四色小色块（呼应魔方多面）+ 标题 + 时间 */
    y = 124;
    ctx.textAlign = "left";
    var mosaic = [P.brand, P.violet, P.gold, P.green];
    for (var mi = 0; mi < mosaic.length; mi++) {
      ctx.fillStyle = mosaic[mi]; ctx.fillRect(PAD + mi * 22, y - 24, 16, 16);
    }
    posterFont(ctx, 32, 600); ctx.fillStyle = P.fg;
    ctx.fillText("魔方先生 · 三盲复盘", PAD + 108, y);
    ctx.textAlign = "right";
    posterFont(ctx, 30, 400); ctx.fillStyle = P.fg3;
    ctx.fillText(posterDateTime(rec.date) + (num != null ? "  #" + num : ""), W - PAD, y);
    ctx.textAlign = "left";
    y += 42; line(P.lineStrong, y, 2);

    /* 用时（主视觉）：品牌 → 紫 渐变字；DNF 用红 */
    y = 340;
    var tStr = posterTime(rec.ms, rec.pen);
    posterFont(ctx, 164, 700);
    if (rec.pen === "DNF") {
      ctx.fillStyle = P.red;
    } else {
      var tg = ctx.createLinearGradient(0, y - 132, 0, y + 18);
      tg.addColorStop(0, P.brandPop); tg.addColorStop(1, P.violet);
      ctx.fillStyle = tg;
    }
    ctx.fillText(tStr, PAD - 6, y);
    if (rec.pen === "+2") {
      var tw = ctx.measureText(tStr).width, cwid = 82, cx = PAD + tw + 18;
      ctx.fillStyle = P.soft(P.amber); ctx.fillRect(cx, y - 50, cwid, 54);
      posterFont(ctx, 34, 700); ctx.fillStyle = P.amber; ctx.fillText("+2", cx + 20, y - 10);
    }

    /* 徽章行：难度档（绿→红色阶）+ 编码量（紫）+ DNF 归因（红） */
    y += 78;
    var badges = [];
    if (diff && isFinite(+diff.score)) {
      var lvCol = posterLevelColor(P, diff);
      badges.push({
        text: "难度 " + (+diff.score) + " · " + (diff.level || "") + (diff.levelCode ? " " + diff.levelCode : ""),
        color: lvCol, soft: P.soft(lvCol, P.isDark ? 0.20 : 0.16)
      });
    }
    if (b.complexity != null) {
      badges.push({ text: "编码 " + b.complexity + " 码", color: P.violet, soft: P.soft(P.violet) });
    }
    if (b.dnfReason) {
      badges.push({
        text: "DNF " + (b.dnfReason === "memo" ? "记忆错" : b.dnfReason === "exec" ? "执行错" : "其他"),
        color: P.red, soft: P.soft(P.red)
      });
    }
    posterFont(ctx, 32, 600);
    var bx = PAD;
    for (var bi = 0; bi < badges.length; bi++) {
      var bd = badges[bi], bw = ctx.measureText(bd.text).width + 60;
      if (bx + bw > W - PAD) { bx = PAD; y += 68; }
      ctx.fillStyle = bd.soft; ctx.fillRect(bx, y - 44, bw, 58);
      ctx.fillStyle = bd.color; ctx.fillRect(bx, y - 44, 6, 58);
      ctx.fillText(bd.text, bx + 28, y);
      bx += bw + 16;
    }

    /* 打乱公式：金 = 站点「公式 / 重点」语义色，面板 + 等宽字
       （注意：折行测量必须与绘制同字体，即先 posterMono 再 posterWrap） */
    var scN = (b.scramble || "").trim().split(/\s+/).filter(Boolean).length;
    label("打乱公式 · " + scN + " 步", P.gold);
    posterMono(ctx, 42, 600);
    var scrLines = posterWrapTokens(ctx, b.scramble || "（未记录打乱）", innerW - 64);
    var scrLh = 58, scrTop = y + 16, scrH = 50 + (scrLines.length - 1) * scrLh + 26;
    ctx.fillStyle = P.panel; ctx.fillRect(PAD, scrTop, innerW, scrH);
    ctx.fillStyle = P.gold; ctx.fillRect(PAD, scrTop, 5, scrH);
    ctx.fillStyle = P.gold;
    for (var si = 0; si < scrLines.length; si++) {
      ctx.fillText(scrLines[si], PAD + 28, scrTop + 50 + si * scrLh);
    }
    y = scrTop + scrH;

    /* 解法编码：按类别着色（棱=品牌蓝 / 翻色=金 / 角=绿 / 扭=紫）；
       棱/角读码逐字上色——借位=品牌蓝、归还=红+下划线（与题纸同口径）。 */
    if (b.edge || b.corner || b.flip || b.twist || diff) {
      label("解法编码", P.brand);
      kv("坐标", b.orientationLabel, P.fg2);
      var pflip = b.parityFlip || (opt.bld && opt.bld.parityFlip) || "none";
      var parityTxt = (b.parity === 1)
        ? (pflip === "edge" ? "奇偶带翻棱" : pflip === "corner" ? "奇偶带翻角" : "奇")
        : "偶";
      kv("奇偶", parityTxt, diff && diff.parityF ? P.red : P.green);
      kvCode("棱读码", b.edge, eRoles, P.brand);
      kv("棱翻色", b.flip, P.gold);
      kvCode("角读码", b.corner, cRoles, P.green);
      kv("角翻色", b.twist, P.violet);
      if (diff) {
        var nota = (window.BLDEngine && window.BLDEngine.notationOf)
          ? window.BLDEngine.notationOf(diff) : (diff.notation || "");
        kv("主记法", nota, P.brandPop);
      }
    }

    /* 难度构成：把难度各分量拆开陈列（条数 / 翻色 / 奇偶 / 借位 / 环数 / 浮动） */
    if (diff && isFinite(+diff.score)) {
      label("难度构成", P.amber);
      var borrowTxt = (diff.borrowEdge || diff.borrowCorner)
        ? (diff.borrowEdge + "棱/" + diff.borrowCorner + "角") : "无";
      posterStatGrid([
        ["棱条数", (diff.edgeF || 0) + " 条", P.brand],
        ["翻色条数", (diff.flipF || 0) + " 条", P.gold],
        ["角条数", (diff.cornerF || 0) + " 条", P.green],
        ["扭角条数", (diff.twistF || 0) + " 条", P.violet],
        ["奇偶", diff.parityF ? "奇" : "偶", diff.parityF ? P.red : P.green],
        ["借位", borrowTxt, P.amber],
        ["棱环数", (diff.edgeCycles || 0) + " 环", P.brand],
        ["角环数", (diff.cornerCycles || 0) + " 环", P.green],
        ["总条数", (diff.total || 0) + " 条", P.fg2],
        ["浮动缓冲", b.floatBuffer ? "是" : "否", b.floatBuffer ? P.brand : P.fg3]
      ]);
    }

    /* 分段指标：执行分段计时才展示；扩到 8 格（记忆/执行/速度/TPS/占比/每字母/整体TPS/每条） */
    if (b.metrics && (b.metrics.split || (b.metrics.memoMs && b.metrics.execMs))) {
      var m = b.metrics;
      label("分段指标", P.violet);
      posterStatGrid([
        ["记忆", fmt3(m.memoMs), P.brand],
        ["执行", fmt3(m.execMs), P.green],
        ["记忆速度", (m.lettersPerMin || 0).toFixed(1) + " 字母/分", P.violet],
        ["执行 TPS", (m.tpsExec || 0).toFixed(2), P.gold],
        ["记忆占比", Math.round((m.memoRatio || 0) * 100) + "%", P.violet],
        ["每字母耗时", (m.secPerLetter || 0).toFixed(2) + "s", P.brand],
        ["整体 TPS", (m.tpsAll || 0).toFixed(2), P.gold],
        ["每条耗时", (m.secPerAlg || 0).toFixed(2) + "s", P.green]
      ]);
    }

    /* 参数设置：缓冲 / 顺序（复盘时核对自己的记法体系） */
    if (b.edgeBuffer || b.cornerBuffer) {
      label("参数设置", P.fg2);
      posterStatGrid([
        ["棱缓冲", String(b.edgeBuffer || "?"), P.brand],
        ["棱顺序", (b.edgeOrder || "").slice(0, 12), P.brand],
        ["角缓冲", String(b.cornerBuffer || "?"), P.green],
        ["角顺序", (b.cornerOrder || "").slice(0, 12), P.green]
      ]);
    }

    /* 练习笔记：琥珀色边条（笔记 = 待复盘项） */
    if (rec.note) {
      label("练习笔记", P.amber);
      posterFont(ctx, 34, 500);
      var allNote = posterWrap(ctx, rec.note, innerW - 60);
      var noteLines = allNote.slice(0, 4);
      if (allNote.length > 4) {
        noteLines[3] = noteLines[3].slice(0, Math.max(0, noteLines[3].length - 1)) + "…";
      }
      var noteH = 56 + noteLines.length * 50;
      ctx.fillStyle = P.panel; ctx.fillRect(PAD, y, innerW, noteH);
      ctx.fillStyle = P.amber; ctx.fillRect(PAD, y, 5, noteH);
      ctx.fillStyle = P.fg2;
      for (var ni = 0; ni < noteLines.length; ni++) {
        ctx.fillText(noteLines[ni], PAD + 28, y + 64 + ni * 50);
      }
      y += noteH;
    }

    /* 页脚：四色色块 + 站点署名 */
    y += 80; line(P.lineStrong, y, 2);
    y += 56;
    var fdots = [P.brand, P.violet, P.gold, P.green];
    for (var di = 0; di < fdots.length; di++) {
      ctx.fillStyle = fdots[di]; ctx.fillRect(PAD + di * 20, y - 20, 14, 14);
    }
    posterFont(ctx, 30, 500); ctx.fillStyle = P.fg2;
    ctx.fillText("魔方先生SSR魔方训练中心 · 三盲专项训练", PAD + 100, y);
    ctx.textAlign = "right";
    posterFont(ctx, 26, 400); ctx.fillStyle = P.fg3;
    ctx.fillText("由三盲复盘一键生成", W - PAD, y);
    ctx.textAlign = "left";
    y += 6;

    /* 裁剪到实际内容高度（避免底部大片空白） */
    var finalH = Math.max(600, Math.min(canvas.height, Math.round(y + 74)));
    var out = document.createElement("canvas");
    out.width = W; out.height = finalH;
    var octx = out.getContext("2d");
    octx.drawImage(canvas, 0, 0, W, finalH, 0, 0, W, finalH);
    return out;
  }

  /* 预览层：生成后**立即**展示效果（不再直接弹系统分享）；
     预览层内提供「分享」（系统分享可用时）/「保存图片」/「关闭」 */
  function posterPreview(blob, fname, title) {
    var url = URL.createObjectURL(blob);
    var file = null;
    try { file = new File([blob], fname, { type: "image/png" }); } catch (e) { file = null; }
    var canShare = !!(file && navigator.canShare && navigator.canShare({ files: [file] }));
    var wrap = document.createElement("div");
    wrap.className = "tm-poster";
    wrap.innerHTML = '<div class="tm-poster__box">' +
      '<img class="tm-poster__img" alt="三盲复盘海报">' +
      '<div class="tm-poster__bar">' +
      '<span class="tm-poster__hint">长按图片可保存 / 转发</span>' +
      (canShare ? '<button type="button" class="btn btn--sm btn--primary" id="tm-poster-share">分享</button>' : "") +
      '<button type="button" class="btn btn--sm ' + (canShare ? "btn--ghost" : "btn--primary") +
        '" id="tm-poster-save">保存图片</button>' +
      '<button type="button" class="btn btn--sm btn--ghost" id="tm-poster-close">关闭</button>' +
      "</div></div>";
    wrap.querySelector("img").src = url;
    document.body.appendChild(wrap);
    function close() {
      URL.revokeObjectURL(url);
      if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
    }
    wrap.querySelector("#tm-poster-save").addEventListener("click", function () {
      var a = document.createElement("a");
      a.href = url; a.download = fname;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
    });
    if (canShare) {
      wrap.querySelector("#tm-poster-share").addEventListener("click", function () {
        navigator.share({ files: [file], title: title || "三盲复盘海报" }).catch(function () {});
      });
    }
    wrap.querySelector("#tm-poster-close").addEventListener("click", close);
    wrap.addEventListener("click", function (e) { if (e.target === wrap) close(); });
  }

  /* 入口：生成海报 → 一律先弹预览层（预览里再决定保存或分享） */
  function shareBldPoster(rec, num) {
    var canvas;
    try { canvas = buildBldPosterCanvas(rec, num); } catch (err) { canvas = null; }
    if (!canvas) return;
    var fname = "三盲复盘-" + posterDateTime(rec.date).replace(/[:.\s]/g, "") + ".png";
    var title = "三盲复盘 " + posterTime(rec.ms, rec.pen);
    canvas.toBlob(function (blob) {
      if (!blob) return;
      posterPreview(blob, fname, title);
    }, "image/png");
  }

  /* ---------- 事件切换 / 打乱来源 ---------- */
  function selectEvent(key) {
    if (opt.event === key) return;
    opt.event = key; saveOpt();
    refreshEventActive();
    applyEventUI();
    applyBldCollapse();
    if (opt.event === "bld") syncBldParamsUI();
    next(false);
    renderGroups();
  }
  function refreshEventActive() {
    [els.events, els.settingsEvents].forEach(function (c) {
      if (!c) return;
      Array.prototype.forEach.call(c.children, function (ch) {
        ch.classList.toggle("is-active", ch.dataset.event === opt.event);
      });
    });
  }
  function buildEventsInto(container, onPick) {
    container.innerHTML = "";
    EVENTS.forEach(function (ev) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "seg__btn" + (ev.key === opt.event ? " is-active" : "");
      b.textContent = ev.label;
      b.dataset.event = ev.key;
      b.addEventListener("click", function () { onPick(ev.key); b.blur(); });
      container.appendChild(b);
    });
  }
  function buildEvents() { buildEventsInto(els.events, selectEvent); }

  /* ---------- 设置弹窗（手机端：主题 + 项目 + 打乱 + 数据） ---------- */
  /* 主题 API 兜底（v2.2.8）：theme.js 若因网络/加载顺序未就绪，计时器不能因此整体瘫痪。
     此前 refreshThemeActive() 与 init 里直接调 Theme.get()/mode()/onChange()，
     一旦 Theme 未定义，init 抛错中断 → 后续所有事件绑定都不执行 → 表现为
     「所有按钮点了没反应」（线上偶发复现）。这里统一走安全包装。 */
  function themeApi() { return (typeof window.Theme === "object" && window.Theme) ? window.Theme : null; }
  function themeGet() {
    var t = themeApi();
    if (t && t.get) { try { return t.get(); } catch (e) {} }
    return document.documentElement.getAttribute("data-theme") || "auto";
  }
  function themeMode() {
    var t = themeApi();
    if (t && t.mode) { try { return t.mode(); } catch (e) {} }
    var m = document.documentElement.getAttribute("data-theme");
    if (m === "light" || m === "dark") return m;
    try { return matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"; } catch (e) { return "dark"; }
  }
  function themeCall(fn, arg) {
    var t = themeApi();
    if (t && typeof t[fn] === "function") { try { return t[fn](arg); } catch (e) {} }
    return null;
  }
  function refreshThemeActive() {
    if (els.settingsTheme) {
      Array.prototype.forEach.call(els.settingsTheme.children, function (ch) {
        ch.classList.toggle("is-active", ch.dataset.themePref === themeGet());
      });
    }
    /* 工具栏里的主题按钮：文案写「点一下会切到哪个模式」 */
    var light = themeMode() === "light";
    if (els.themeToggle) {
      els.themeToggle.textContent = light ? "🌙 深色" : "☀ 浅色";
      els.themeToggle.setAttribute("aria-label", light ? "切换到深色主题" : "切换到浅色主题");
    }
    /* 底部图标栏的主题按钮：图标 + 文案都跟着当前模式走 */
    if (els.barTheme) {
      var ico = els.barTheme.querySelector(".tm-bottom-bar__ico");
      var lbl = els.barTheme.querySelector(".tm-bottom-bar__lbl");
      if (ico) ico.textContent = light ? "🌙" : "☀";
      if (lbl) lbl.textContent = light ? "深色" : "浅色";
      els.barTheme.setAttribute("aria-label", light ? "切换到深色主题" : "切换到浅色主题");
    }
  }
  /* 字体缩放：把两个比例写到 :root 的 CSS 变量上，所有断点的 font-size 都包了
     calc(... * var(--tm-scramble-scale) / var(--tm-time-scale))，改一处即整体生效。 */
  function applyFontScale() {
    var r = document.documentElement;
    r.style.setProperty("--tm-scramble-scale", String(opt.scrambleScale));
    r.style.setProperty("--tm-time-scale", String(opt.timeScale));
    if (els.fontScrambleVal) els.fontScrambleVal.textContent = Math.round(opt.scrambleScale * 100) + "%";
    if (els.fontTimeVal) els.fontTimeVal.textContent = Math.round(opt.timeScale * 100) + "%";
    syncSideHeight();   /* 字号变了，左栏工具宫格的按钮行高跟着变 */
  }

  /* ---------- 桌面左栏：工具面板高度跟随内容（v2.5.1） ----------
     面板是 fixed 在左上角的方块，列表用 padding-top 给它让位。原来两处都用
     --tm-side-w（正方形），宽屏 420px 时按钮其实只排到 ~215px，于是成绩列表
     上方空出两百多像素的空白。这里量出面板真实高度写进 --tm-side-h，
     面板 height 与列表 padding-top 都改用它，空白消失、列表能多显示几行。 */
  var _sideTimer = 0;
  function syncSideHeight() {
    var doc = document.documentElement;
    var panel = document.getElementById("tm-tools-panel");
    if (!panel) return;
    var desk = window.matchMedia && window.matchMedia("(min-width: 1025px) and (min-height: 660px)").matches;
    if (!desk) { doc.style.removeProperty("--tm-side-h"); return; }
    var prev = panel.style.height;
    panel.style.height = "auto";
    var h = panel.offsetHeight;
    panel.style.height = prev;
    if (!h) return;
    doc.style.setProperty("--tm-side-h", h + "px");
  }
  function scheduleSideHeight() {
    clearTimeout(_sideTimer);
    _sideTimer = setTimeout(syncSideHeight, 120);
  }

  /* ---------- 展开图皮肤 / 大小 / 打乱颜色（v2.2.0-D） ----------
     glass = 无底板玻璃融合（默认）；default = 经典主题底板；rounded / outline = 两种描边风格。
     大小走 CSS 变量 --tm-net-zoom 缩放容器宽，canvas 自适应跟随（手机断点仍用固定宽不受影响）。 */
  var NET_SKINS = ["glass", "default", "rounded", "outline"];
  function netOpts() {
    /* v2.6.5：所有皮肤一律不画实心底板 —— CSS 也已把 canvas 底改为透明。
       只留贴纸 + 描边，展开图直接融进页面底色。 */
    return { plate: "none", skin: opt.netSkin };
  }
  function applyNetStyle() {
    var r = document.documentElement;
    r.style.setProperty("--tm-net-zoom", String(opt.netZoom || 1));
    r.style.setProperty("--tm-scr-color", opt.scrColor || "");
    if (els.bldNetSide) els.bldNetSide.setAttribute("data-net-skin", opt.netSkin || "glass");
  }
  function syncNetSettingsUI() {
    if (els.netZoom) els.netZoom.value = String(opt.netZoom);
    if (els.netZoomVal) els.netZoomVal.textContent = Math.round(opt.netZoom * 100) + "%";
    if (els.netSkinSeg) els.netSkinSeg.querySelectorAll("[data-skin]").forEach(function (b) {
      b.classList.toggle("is-active", b.dataset.skin === opt.netSkin);
    });
    if (els.scrColorSeg) els.scrColorSeg.querySelectorAll("[data-color]").forEach(function (b) {
      b.classList.toggle("is-active", (b.dataset.color || "") === (opt.scrColor || ""));
    });
  }
  /* 显示偏好三处入口（设置面板 / 工具带 / 手机底栏）状态统一同步。
     v2.2.4：打乱公式隐藏后曾点不回来（元素自身 display:none 失去点击热区），
     现在「设置 → 显示」常驻开关 + 原位可点提示双保险。 */
  function syncDisplaySettingsUI() {
    var scrHidden = document.body.classList.contains("tm-scrtext-hidden");
    if (els.setScrText) {
      els.setScrText.textContent = scrHidden ? "打乱公式：已隐藏" : "打乱公式：显示中";
      els.setScrText.classList.toggle("btn--secondary", !scrHidden);
      els.setScrText.classList.toggle("btn--ghost", scrHidden);
      els.setScrText.setAttribute("aria-pressed", String(!scrHidden));
    }
    var listHidden = document.body.classList.contains("tm-list-hidden");
    if (els.setList) {
      els.setList.textContent = listHidden ? "成绩列表：已隐藏" : "成绩列表：显示中";
      els.setList.classList.toggle("btn--secondary", !listHidden);
      els.setList.classList.toggle("btn--ghost", listHidden);
      els.setList.setAttribute("aria-pressed", String(!listHidden));
    }
    var drawerOpen = document.body.classList.contains("tm-drawer-open");
    if (els.setDrawer) {
      els.setDrawer.textContent = drawerOpen ? "展开图：展开中" : "展开图：收起";
      els.setDrawer.classList.toggle("btn--secondary", drawerOpen);
      els.setDrawer.classList.toggle("btn--ghost", !drawerOpen);
      els.setDrawer.setAttribute("aria-pressed", String(drawerOpen));
    }
    /* v2.2.5 底栏第 7 格「公式」：显示时高亮，隐藏时关闭高亮 */
    if (els.barScramble) {
      els.barScramble.classList.toggle("is-on", !scrHidden);
      els.barScramble.setAttribute("aria-pressed", String(!scrHidden));
    }
  }
  function openSettings() {
    if (els.settingsEvents) buildEventsInto(els.settingsEvents, selectEvent);
    refreshThemeActive();
    syncDisplaySettingsUI();
    /* 打开设置时把滑块与百分比标签同步成当前值（首次加载或换设备后保持一致） */
    if (els.fontScramble) els.fontScramble.value = String(opt.scrambleScale);
    if (els.fontTime) els.fontTime.value = String(opt.timeScale);
    applyFontScale();
    applyNetStyle();
    syncNetSettingsUI();
    /* 个性化面板：每次打开设置都把控件同步成当前配置（换设备同步下来后尤其重要） */
    if (window.TimerPersonal && window.TimerPersonal.sync) window.TimerPersonal.sync();
    relocateScrCfg(true);
    els.settingsModal.hidden = false;
    if (els.settingsBtn) els.settingsBtn.blur();
  }
  function closeSettings() {
    relocateScrCfg(false);
    els.settingsModal.hidden = true;
  }

  /* 「观察」开关：15 秒 WCA 观察 ↔ 不用观察（空格直接起停）。
     三盲时由 applyEventUI 强制设为 0，silent=true 跳过持久化以免覆盖用户的速拧偏好。 */
  /* 「观察」开关可能同时存在于工具栏（桌面）与设置弹窗（手机）两处，
     用 data-inspect-seg 统一收集，保证两处渲染与选中态始终一致。 */
  function inspectSegs() {
    var out = [];
    Array.prototype.forEach.call(document.querySelectorAll("[data-inspect-seg]"), function (el) {
      out.push(el);
    });
    if (!out.length && els.inspectSeg) out.push(els.inspectSeg);
    return out;
  }
  function syncInspectActive() {
    inspectSegs().forEach(function (seg) {
      Array.prototype.forEach.call(seg.children, function (c) {
        c.classList.toggle("is-active", c.dataset.inspect === String(opt.inspect));
      });
    });
  }
  function setInspect(v, silent) {
    v = (parseInt(v, 10) === 0) ? 0 : 15;
    if (!silent) speedInspect = v;    /* 用户手动选的是速拧偏好，三盲强制 0 不影响它 */
    if (opt.inspect === v) { syncInspectActive(); return; }
    opt.inspect = v;
    if (!silent) saveOpt();
    if (state === "inspect" || state === "ready") abortKey();   /* 中途切换不留脏状态 */
    syncInspectActive();
    paint();
  }
  function buildInspect() {
    var segs = inspectSegs();
    if (!segs.length) return;
    /* 手机端空间紧张用短标签，桌面端保留完整说明 */
    var labels = isTouchUI()
      ? [["15", "15s"], ["0", "无"]]
      : [["15", "15 秒观察"], ["0", "不用观察"]];
    segs.forEach(function (seg) {
      seg.innerHTML = "";
      labels.forEach(function (o) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "seg__btn" + (String(opt.inspect) === o[0] ? " is-active" : "");
        b.textContent = o[1];
        b.dataset.inspect = o[0];
        b.addEventListener("click", function () { setInspect(o[0]); b.blur(); });
        seg.appendChild(b);
      });
    });
  }

  /* 「打乱来源」开关同样可能在打乱区（桌面）与设置弹窗（手机）两处，
     用 data-manual-seg 收集，保持两处选中态一致。 */
  function manualSegs() {
    var out = [];
    Array.prototype.forEach.call(document.querySelectorAll("[data-manual-seg]"), function (el) {
      out.push(el);
    });
    if (!out.length && els.manualSeg) out.push(els.manualSeg);
    return out;
  }
  function setManual(on, silent) {
    opt.manual = !!on; saveOpt();
    manualSegs().forEach(function (seg) {
      Array.prototype.forEach.call(seg.children, function (c) {
        c.classList.toggle("is-active", c.dataset.manual === (on ? "1" : "0"));
      });
    });
    els.manualBox.hidden = !on;
    els.newBtn.hidden = !!on;
    if (on) {
      els.manualInput.value = curScramble || "";
    } else if (!silent) {
      newScramble();
    }
  }

  /* ---------- 统计弹窗 ---------- */
  var statScope = "group";   /* 统计范围：group(本组) / event(全部分组) / all(全部项目) */
  var bldStatLevel = "";     /* 三盲难度筛选：空 = 全部等级；否则只统计/列出该等级 */
  function getStatArr(scope) {
    if (scope === "event") return allSolves(opt.event);
    if (scope === "all") {
      if (opt.event === "bld") return allSolves("bld");
      return allSolves("3x3").concat(allSolves("2x2"));   /* 速拧项目合并对比，盲拧单列 */
    }
    return solves();
  }

  /* ---------- 手机端视图 dock（v2.2.5，对应 csTimer 底栏第 3 格） ----------
     打乱区下方的展示位，5 个视图共用同一容器；统计口径一律复用 TimerStats，
     绝不另写一套，避免与本页弹窗统计出现两套数字。 */
  var dockView = "net";
  var VIEW_TITLES = {
    net: "打乱图案", stats: "数据统计", daily: "逐日统计", review: "解法复盘", bld: "三盲读码"
  };
  function renderViewDock(view) {
    if (!els.viewDock) return;
    dockView = view;
    var title = VIEW_TITLES[view] || "打乱图案";
    if (els.viewDockTitle) els.viewDockTitle.textContent = title;
    var body = els.viewDockBody;
    if (!body) return;
    if (view === "net") {
      /* 展开图/3D 图本来就在页面顶部打乱区常驻，dock 里给一句指引即可，
         避免把 canvas 搬来搬去破坏桌面布局与 ResizeObserver。 */
      body.innerHTML = '<p class="tm-view-dock__hint">展开图显示在页面顶部的打乱区右侧；三阶可切换到 3D 图。选择其他视图可在这里看统计、复盘与读码。</p>';
      return;
    }
    var arr = getStatArr(statScope);
    if (opt.event === "bld" && bldStatLevel) {
      arr = arr.filter(function (r) { return r.bld && r.bld.difficulty && r.bld.difficulty.level === bldStatLevel; });
    }
    if (view === "stats") {
      var s = S.sessionStats(arr);
      var rows = opt.event === "bld"
        ? [["次数", s.count], ["有效", s.valid], ["DNF", s.dnf],
           ["成功率", s.successRate == null ? "--" : Math.round(s.successRate * 100) + "%"],
           ["单次最好", s.best == null ? "--" : S.fmt(s.best)],
           ["平均", s.mean == null ? "--" : S.fmt(s.mean)],
           ["mea12", s.mea12 == null ? "--" : S.fmt(s.mea12)]]
        : [["次数", s.count], ["单次最好", s.best == null ? "--" : S.fmt(s.best)],
           ["平均", s.mean == null ? "--" : S.fmt(s.mean)],
           ["当前 ao5", S.avgText ? S.avgText(s.ao5) : (s.ao5 == null ? "--" : S.fmt(s.ao5))],
           ["当前 ao12", S.avgText ? S.avgText(s.ao12) : (s.ao12 == null ? "--" : S.fmt(s.ao12))],
           ["最好 ao12", s.bestAo12 == null ? "--" : S.fmt(s.bestAo12)]];
      body.innerHTML = '<div class="tm-view-stats">' + rows.map(function (r) {
        return '<div class="tm-view-stats__cell"><span class="k">' + r[0] + '</span><span class="v">' + r[1] + '</span></div>';
      }).join("") + '</div>';
      return;
    }
    if (view === "daily") {
      var dayHtml = S.dailyChart ? S.dailyChart(arr) : "";
      var noData = !dayHtml || dayHtml.replace(/<[^>]*>/g, "").trim() === "暂无数据";
      body.innerHTML = noData
        ? '<p class="tm-view-dock__hint">还没有成绩记录。完成几把练习后，这里会显示逐日成绩趋势。</p>'
        : '<div class="tm-view-chart">' + dayHtml + '</div>';
      return;
    }
    if (view === "review") {
      /* v2.2.6：复盘进行中优先展示复盘临时区（之前展示正式成绩，与复盘状态脱节）；
         「进入复盘」只在确认条出现时可用，否则给提示，不再静默失败 */
      if (review) {
        var tmp = review.solves.map(function (s, i) {
          return '<div class="tm-view-review__row"><span>#' + (i + 1) + '</span><span>' +
                 (s.pen === "DNF" ? "DNF" : S.fmt(s.ms)) + '</span></div>';
        }).join("");
        body.innerHTML = '<p class="tm-view-dock__hint">复盘进行中：已锁定打乱，成绩记入临时区（' +
          review.solves.length + ' 把）。点「退出复盘」回到正式练习。</p>' +
          '<div class="tm-view-review">' + (tmp || '<p>还没有临时成绩</p>') + '</div>';
        return;
      }
      var recent = arr.slice(0, 8).map(function (r, i) {
        return '<div class="tm-view-review__row"><span>#' + (i + 1) + '</span><span>' +
               (r.pen === "DNF" ? "DNF" : S.fmt(S.val(r))) + '</span></div>';
      }).join("");
      var canEnter = els.confirm && !els.confirm.hidden;
      body.innerHTML =
        (canEnter
          ? '<p class="tm-view-dock__hint">打乱已锁定，点下方「进入复盘」可多把一起回看。</p>'
          : '<p class="tm-view-dock__hint">完成一把并停在确认条时，「进入复盘」才会生效；现在先正常练一把。</p>') +
        '<div class="tm-view-review">' + (recent || '<p>暂无成绩</p>') + '</div>' +
        '<button class="btn btn--sm btn--secondary" id="tm-view-review-go" type="button"' +
        (canEnter ? '' : ' disabled') + '>进入复盘</button>';
      var go = document.getElementById("tm-view-review-go");
      if (go) go.addEventListener("click", function () {
        if (els.reviewBtn) els.reviewBtn.click();
        els.viewDock.hidden = true;
      });
      return;
    }
    if (view === "bld") {
      if (opt.event !== "bld") {
        body.innerHTML = '<p class="tm-view-dock__hint">当前不是三盲项目。「三盲读码」只在三盲下显示；切到三盲项目后可查看解法与缓冲块读码。</p>';
        return;
      }
      var bldHtml = "";
      if (els.bld && els.bld.innerHTML) bldHtml = els.bld.innerHTML;
      body.innerHTML = bldHtml
        ? '<div class="tm-view-bld">' + bldHtml + '</div>'
        : '<p class="tm-view-dock__hint">计时后这里会显示三盲解法；也可在设置 → 三盲参数里改为「立即显示」。</p>';
      return;
    }
  }
  function openViewSheet() {
    if (!els.viewSheet) return;
    Array.prototype.forEach.call(els.viewList ? els.viewList.children : [], function (b) {
      var on = b.dataset.view === dockView;
      b.classList.toggle("is-on", on);
      var r = b.querySelector(".tm-view__radio");
      if (r) r.textContent = on ? "●" : "○";
    });
    els.viewSheet.hidden = false;
    if (els.barView) els.barView.setAttribute("aria-expanded", "true");
  }
  function closeViewSheet() {
    if (!els.viewSheet) return;
    els.viewSheet.hidden = true;
    if (els.barView) els.barView.setAttribute("aria-expanded", "false");
  }
  function openStats() {
    var allArr = getStatArr(statScope);
    /* 三盲难度筛选：选中等级后整份统计（概览/图表/专项）都只算该等级 */
    var arr = allArr;
    if (opt.event === "bld" && bldStatLevel) {
      arr = allArr.filter(function (r) {
        return r.bld && r.bld.difficulty && r.bld.difficulty.level === bldStatLevel;
      });
    }
    var s = S.sessionStats(arr), g = curGroup(opt.event);
    if (statScope === "group") els.modalEvent.textContent = eventDef(opt.event).label + " · " + g.name;
    else if (statScope === "event") els.modalEvent.textContent = eventDef(opt.event).label + " · 全部分组（" + arr.length + " 次）";
    else els.modalEvent.textContent = (opt.event === "bld" ? "三盲" : "三阶 + 二阶") + " · 全部项目（" + arr.length + " 次）";
    if (opt.event === "bld" && bldStatLevel) els.modalEvent.textContent += " · " + bldStatLevel;
    var cells;
    if (opt.event === "bld") {
      /* 盲拧：aoN 会被 DNF 整片作废 → 换成成功率 / mea 口径 */
      cells = [
        ["次数", String(s.count)],
        ["有效次数", String(s.valid)],
        ["DNF 次数", String(s.dnf)],
        ["成功率", s.successRate == null ? "--" : Math.round(s.successRate * 100) + "%",
          s.successRate != null && s.successRate >= 0.5],
        ["单次最好", s.best == null ? "--" : S.fmt(s.best), s.best != null],
        ["平均", s.mean == null ? "--" : S.fmt(s.mean)],
        ["当前 mea3（≥" + meaNeed(3) + " 把）", s.mea3 == null ? "--" : S.fmt(s.mea3)],
        ["当前 mea12（≥" + meaNeed(12) + " 把）", s.mea12 == null ? "--" : S.fmt(s.mea12)],
        ["最佳 mea3（≥" + meaNeed(3) + " 把）", s.bestMea3 == null ? "--" : S.fmt(s.bestMea3), s.bestMea3 != null],
        ["最佳 mea12（≥" + meaNeed(12) + " 把）", s.bestMea12 == null ? "--" : S.fmt(s.bestMea12), s.bestMea12 != null],
        ["单次最差", s.worst == null ? "--" : (s.worst === Infinity ? "DNF" : S.fmt(s.worst))]
      ];
    } else {
      cells = [
        ["次数", String(s.count)],
        ["有效次数", String(s.valid)],
        ["单次最好", s.best == null ? "--" : S.fmt(s.best), s.best != null],
        ["单次最差", s.worst == null ? "--" : (s.worst === Infinity ? "DNF" : S.fmt(s.worst))],
        ["平均", s.mean == null ? "--" : S.fmt(s.mean)],
        ["当前 ao5", avgText(s.ao5)],
        ["当前 ao12", avgText(s.ao12)],
        ["当前 ao100", avgText(s.ao100)],
        ["最好 ao5", s.bestAo5 == null ? "--" : S.fmt(s.bestAo5), s.bestAo5 != null],
        ["最好 ao12", s.bestAo12 == null ? "--" : S.fmt(s.bestAo12), s.bestAo12 != null],
        ["最好 ao100", s.bestAo100 == null ? "--" : S.fmt(s.bestAo100), s.bestAo100 != null]
      ];
    }
    /* 三盲 + 分段计时：概览直接给出三行均值（记忆 / 复原 / 复原 TPS），
       口径与三盲专项分析 ⑧ 表完全一致（TimerStats.splitStats：仅分段且非 DNF）。
       无分段样本时不追加，避免出现一排「--」。 */
    if (opt.event === "bld" && S.splitStats) {
      var sp = S.splitStats(arr);
      if (sp) {
        cells.push(["平均记忆", sp.memo ? S.fmt(sp.memo.mean) : "--"]);
        cells.push(["平均复原", sp.exec ? S.fmt(sp.exec.mean) : "--"]);
        cells.push(["复原 TPS", sp.tps ? sp.tps.mean.toFixed(2) : "--"]);
      }
    }
    var html = "";
    cells.forEach(function (c) {
      html += '<div class="tm-cell"><span class="tm-cell__k">' + c[0] + '</span>' +
              '<span class="tm-cell__v' + (c[2] ? " is-best" : "") + '">' + c[1] + "</span></div>";
    });
    els.statGrid.innerHTML = html;

    els.chartDaily.innerHTML = S.dailyChart(arr);
    els.chartTrend.innerHTML = S.trendChart(arr);
    els.chartDist.innerHTML = S.distChart(arr);
    if (els.chartProgress) els.chartProgress.innerHTML = S.progressChart(arr, opt.event === "bld");
    if (opt.event === "bld" && els.bldAnalysis && window.TimerBldStats) {
      els.bldAnalysis.hidden = false;
      els.bldAnalysis.innerHTML = window.TimerBldStats.renderReport(arr, { level: bldStatLevel, allSolves: allArr });
    } else if (els.bldAnalysis) {
      els.bldAnalysis.hidden = true;
      els.bldAnalysis.innerHTML = "";
    }
    els.modal.hidden = false;
    if (els.modalClose && els.modalClose.focus) els.modalClose.focus();
  }
  function avgText(v) {
    if (v == null) return "--";
    return v === Infinity ? "DNF" : S.fmt(v);
  }
  /* ---------- 练习笔记汇总（聚合所有项目/分组里带备注的成绩，导出文本供 AI 分析） ---------- */
  var lastNotesMd = "";
  function gatherNotes() {
    var out = [];
    ["3x3", "2x2", "bld"].forEach(function (k) {
      var box = data[k];
      if (!box || !box.groups) return;
      var ev = (k === "3x3") ? "三阶" : (k === "2x2") ? "二阶" : "三盲";
      box.groups.forEach(function (g) {
        (g.solves || []).forEach(function (rec) {
          if (rec && rec.note && String(rec.note).trim()) {
            out.push({
              event: ev, group: g.name || "默认分组",
              date: rec.date, ms: rec.ms, pen: rec.pen || "",
              note: String(rec.note).trim(), bld: rec.bld || null
            });
          }
        });
      });
    });
    out.sort(function (a, b) { return (a.date || 0) - (b.date || 0); });
    return out;
  }
  function buildNotesMd(notes) {
    if (!notes.length) return "";
    var lines = ["# 魔方计时器 · 练习笔记汇总", "", "共 " + notes.length + " 条带备注的成绩。下面是每次练习的笔记，供复盘与 AI 分析。", ""];
    var cur = "";
    notes.forEach(function (n) {
      var d = fmtDateTime(n.date);
      var sec = (n.pen === "DNF") ? "DNF" : (n.ms != null ? (n.ms / 1000).toFixed(2) + "s" : "");
      var head = "## [" + n.event + " · " + n.group + "] " + d + (sec ? " " + sec : "") + (n.pen ? " (" + n.pen + ")" : "");
      if (head !== cur) { lines.push(""); lines.push(head); cur = head; }
      lines.push("");
      lines.push(n.note);
      if (n.bld && n.bld.edge) lines.push("> 三盲解法：棱 " + n.bld.edge + "｜角 " + n.bld.corner + (n.bld.flip ? "｜翻色 " + n.bld.flip : "") + (n.bld.twist ? "｜扭 " + n.bld.twist : ""));
      lines.push("");
    });
    return lines.join("\n");
  }
  function renderNotesSummary(filter) {
    var notes = gatherNotes();
    lastNotesMd = buildNotesMd(notes);
    var evs = {}; notes.forEach(function (n) { evs[n.event] = 1; });
    var evKeys = Object.keys(evs);
    var filtered = (filter && filter !== "all") ? notes.filter(function (n) { return n.event === filter; }) : notes;
    var html = '<div class="tm-notes-toolbar">';
    html += '<label class="tm-field__k">项目</label>';
    html += '<select class="select" id="tm-notes-filter">';
    html += '<option value="all">全部（' + notes.length + '）</option>';
    evKeys.forEach(function (k) {
      html += '<option value="' + k + '">' + k + '（' + notes.filter(function (n) { return n.event === k; }).length + '）</option>';
    });
    html += '</select><span style="flex:1"></span>';
    html += '<button class="btn btn--sm btn--secondary" id="tm-notes-copy" type="button">复制全部（供 AI 分析）</button>';
    html += '<button class="btn btn--sm btn--ghost" id="tm-notes-dl" type="button">下载 .md</button>';
    html += '</div>';
    if (!notes.length) {
      html += '<div class="tm-chart__empty" style="padding:24px 12px">还没有任何练习笔记。在成绩确认栏或点开任意成绩补备注，这里就会自动汇总。</div>';
    } else {
      html += '<div class="tm-notes-list" id="tm-notes-list">';
      var cur = "";
      filtered.forEach(function (n) {
        var d = fmtDateTime(n.date);
        var sec = (n.pen === "DNF") ? "DNF" : (n.ms != null ? (n.ms / 1000).toFixed(2) + "s" : "");
        var head = n.event + " · " + n.group + " · " + d + (sec ? " · " + sec : "") + (n.pen ? " · " + n.pen : "");
        if (head !== cur) { html += '<div class="tm-notes-grp">' + S.escapeHtml(head) + "</div>"; cur = head; }
        html += '<div class="tm-notes-item">' + S.escapeHtml(n.note) + "</div>";
      });
      html += "</div>";
    }
    els.notesBody.innerHTML = html;
    if (els.notesModal) els.notesModal.hidden = false;
    var f = document.getElementById("tm-notes-filter");
    if (f) f.addEventListener("change", function () { renderNotesSummary(f.value); });
    var cp = document.getElementById("tm-notes-copy");
    if (cp) cp.addEventListener("click", function () {
      copyNotesMd();
      cp.textContent = "已复制 ✓"; setTimeout(function () { cp.textContent = "复制全部（供 AI 分析）"; }, 1500);
    });
    var dl = document.getElementById("tm-notes-dl");
    if (dl) dl.addEventListener("click", downloadNotesMd);
  }
  function openNotesSummary() { renderNotesSummary("all"); }
  function closeNotesModal() { if (els.notesModal) els.notesModal.hidden = true; }
  function copyNotesMd() {
    if (!lastNotesMd) lastNotesMd = buildNotesMd(gatherNotes());
    if (!lastNotesMd) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(lastNotesMd).then(function () {}, function () { fallbackCopy(lastNotesMd); });
    } else fallbackCopy(lastNotesMd);
  }
  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
  }
  function downloadNotesMd() {
    if (!lastNotesMd) lastNotesMd = buildNotesMd(gatherNotes());
    if (!lastNotesMd) return;
    var blob = new Blob([lastNotesMd], { type: "text/markdown;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = "练习笔记汇总_" + stamp() + ".md";
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function closeStats() { els.modal.hidden = true; }

  /* ---------- 下载 ---------- */
  function stamp() {
    var d = new Date();
    return d.getFullYear() + ("0" + (d.getMonth() + 1)).slice(-2) + ("0" + d.getDate()).slice(-2) +
      "_" + ("0" + d.getHours()).slice(-2) + ("0" + d.getMinutes()).slice(-2) + ("0" + d.getSeconds()).slice(-2);
  }
  function download(name, text, mime) {
    var blob = new Blob([text], { type: mime || "text/plain;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  /* ---------- 导出 ---------- */
  var EXPORT_LABEL = "导出 ▾";

  /* ① JSON：本站完整备份（含分组，可原样导回） */
  function exportJson() {
    var payload = {
      app: "mrcube-timer",
      version: 2,
      exportedAt: new Date().toISOString(),
      events: data
    };
    download("timer-" + stamp() + ".json", JSON.stringify(payload, null, 2), "application/json");
    flashBtn(els.exportBtn, "已导出 ✓", EXPORT_LABEL);
  }

  /* ② csTimer 导出格式（cstimer.net「导出」产生的就是这个 txt，可双向互导）
     每个「分组」导成一个 csTimer 会话（名字沿用分组名，打乱类型写进会话选项），
     这样在 csTimer 里能直接看到分组名与正确的打乱类型。
     单条：[ [penalty, timeMs], 打乱, 备注, 时间戳(秒) ]，csTimer 内部按「旧 → 新」排列。 */
  function csTimerSolve(rec) {
    var pen = rec.pen === "DNF" ? -1 : (rec.pen === "+2" ? 2000 : 0);
    /* csTimer 官方会话条目是 4 元素：[ [penalty, timeMs], 打乱, 备注, 时间戳(秒) ]。
       曾经少写「打乱」槽位只导出 3 元素，而本站解析器按官方格式读 e[3] → 时间戳丢失 →
       normSolve 用 Date.now() 兜底 → 成绩签名每次都变 → 重复导入同一文件会翻倍。
       务必保持 4 元素（打乱槽位用空串占位）。 */
    return [[pen, Math.round(rec.ms)], rec.scramble || "", rec.note || "", Math.round((rec.date || Date.now()) / 1000)];
  }
  function csTimerStat(list) {
    var total = list.length, dnf = 0, sum = 0, n = 0;
    list.forEach(function (r) {
      /* list 为「新 → 旧」，取到的是第一项＝最新 */
      if (r.pen === "DNF") { dnf++; return; }
      sum += r.ms + (r.pen === "+2" ? 2000 : 0); n++;
    });
    return [total, dnf, n ? Math.round(sum / n) : 0];
  }
  function csTimerPayload() {
    var sessions = [];
    /* 有 csTimer 打乱类型的项目才进 TXT（三盲没有对应类型，不进） */
    EVENT_KEYS.filter(function (k) { return !!SCR_TYPE[k]; }).forEach(function (k) {
      groupsOf(k).forEach(function (g) {
        if (!g.solves.length) return;
        sessions.push({ event: k, name: g.name, solves: g.solves.slice().sort(newestFirst) });
      });
    });
    var obj = {}, sd = {};
    sessions.forEach(function (s, i) {
      obj["session" + (i + 1)] = s.solves.slice().reverse().map(csTimerSolve);
      var newest = s.solves[0], oldest = s.solves[s.solves.length - 1];
      sd[String(i + 1)] = {
        name: s.name,
        opt: { scrType: SCR_TYPE[s.event] },
        rank: i + 1,
        stat: csTimerStat(s.solves),
        date: [oldest ? Math.round(oldest.date / 1000) : null,
               newest ? Math.round(newest.date / 1000) : null]
      };
    });
    obj.properties = { sessionN: sessions.length, sessionData: JSON.stringify(sd) };
    return obj;
  }
  function exportCsTimerTxt() {
    download("cstimer_" + stamp() + ".txt", JSON.stringify(csTimerPayload()));
    flashBtn(els.exportBtn, "已导出 ✓", EXPORT_LABEL);
  }

  /* ③ 纯时间列表（当前分组 · 每行一条 · 旧 → 新），可直接用本站导入回灌 */
  function plainText() {
    return solves().slice().reverse().map(function (r) {
      if (r.pen === "DNF") return "DNF";
      var s = (r.ms / 1000).toFixed(2);
      return r.pen === "+2" ? s + "+" : s;
    }).join("\r\n");
  }
  function exportPlainTxt() {
    download("times-" + opt.event + "-" + stamp() + ".txt", plainText());
    flashBtn(els.exportBtn, "已导出 ✓", EXPORT_LABEL);
  }

  /* ---------- 导入：解码 ---------- */
  function toArray(v) {
    if (Array.isArray(v)) return v;
    if (typeof v === "string") {
      try { var a = JSON.parse(v); return Array.isArray(a) ? a : null; } catch (e) { return null; }
    }
    return null;
  }
  function isPenCode(v) { return v === 0 || v === -1 || v === 1 || v === 2 || v === 2000; }
  function isPlausibleMs(v) { return typeof v === "number" && isFinite(v) && v >= 500 && v < 36e5; }
  function penOf(p) {
    if (p === -1 || p === 2) return "DNF";      /* csTimer 用 -1；早期编码用 2 */
    if (p > 0) return "+2";                     /* csTimer 用 2000；早期编码用 1 */
    return "";
  }
  function tsToMs(ts) {
    if (typeof ts !== "number" || !isFinite(ts) || ts <= 0) return 0;
    if (ts > 1e11) return Math.round(ts);        /* 已是毫秒 */
    if (ts > 1e8) return Math.round(ts * 1000);  /* 秒（1973 年之后） */
    return 0;
  }
  /* 兼容三种单条成绩形态：
       [ [penalty, timeMs], 打乱, 备注, 时间戳 ]  ← csTimer 官方会话条目（4 元素）
       [ [penalty, timeMs], 备注, 时间戳 ]         ← 本站历史导出（3 元素，缺打乱槽位）
       [penalty, timeMs]                          ← 扁平条目 / 直接粘贴的会话数组
       { ms, pen, date }                          ← 本站 JSON 导出                     */
  function parseCsTimerSolves(raw) {
    var arr = toArray(raw);
    if (!arr || !arr.length) return [];
    var out = [];
    for (var i = 0; i < arr.length; i++) {
      var e = arr[i], inner = null, ts = null, note = "", scr = "";
      if (typeof e === "number") inner = [0, e];
      else if (Array.isArray(e)) {
        if (Array.isArray(e[0])) {
          inner = e[0];
          if (typeof e[3] === "number") {                 /* 官方 4 元素：打乱/备注/时间戳 */
            ts = e[3];
            if (typeof e[2] === "string") note = e[2];
            if (typeof e[1] === "string") scr = e[1];    /* 打乱槽位：以前被丢掉了，白存 */
          } else if (typeof e[2] === "number") {          /* 历史 3 元素：备注/时间戳 */
            ts = e[2];
            if (typeof e[1] === "string") note = e[1];
          }
        }
        else if (typeof e[0] === "number") { inner = e; ts = (typeof e[2] === "number" ? e[2] : null); }
        else continue;
      } else if (e && typeof e === "object" && typeof e.ms === "number") {
        var o0 = normSolve(e);
        if (o0) out.push(o0);
        continue;
      } else continue;

      if (!inner || typeof inner[1] !== "number" || !isFinite(inner[1])) continue;
      var p = inner[0], t = inner[1];
      if (isPenCode(t) && isPlausibleMs(p)) { var tmp = p; p = t; t = tmp; }   /* 防御：两字段颠倒 */
      var s = normSolve({ ms: t, pen: penOf(p), date: tsToMs(ts), note: note, scramble: scr });
      if (s) out.push(s);
    }
    return out;
  }

  /* 会话元信息：csTimer 把打乱类型放在 sessionData[i].opt.scrType（默认 333 时省略） */
  function sessionMeta(props, i) {
    var sd = props ? props.sessionData : null;
    if (typeof sd === "string") { try { sd = JSON.parse(sd); } catch (e) { sd = null; } }
    if (!sd || typeof sd !== "object") sd = {};
    var e = sd[String(i)] || sd[i] || {};
    var o = (e.opt && typeof e.opt === "object") ? e.opt : {};
    var t = o.scrType || e.scrType || "";
    if (typeof t !== "string") t = "";
    var nm = e.name;
    var name = (typeof nm === "string") ? nm.trim() : "";
    /* 兜底：本站旧版导出把类型写成 properties.scrType 数组/字符串 */
    if (!t && props) {
      var arr = props.scrType;
      if (Array.isArray(arr)) {
        var v = arr[i - 1];
        if (Array.isArray(v)) v = v[0];
        if (v != null && typeof v !== "object") t = String(v);
      } else if (typeof arr === "string" && i === 1) {
        t = arr;
      }
    }
    return { name: name, scrType: t };
  }

  /* 按会话拆分 csTimer 导出文件；非该格式返回 null */
  function parseCsTimerExport(obj) {
    var keys = Object.keys(obj).filter(function (k) { return /^session\d+$/.test(k); });
    if (!keys.length) return null;
    var props = obj.properties;
    if (typeof props === "string") { try { props = JSON.parse(props); } catch (e) { props = null; } }
    if (!props || typeof props !== "object") props = {};
    var maxIdx = 0;
    keys.forEach(function (k) { maxIdx = Math.max(maxIdx, parseInt(k.slice(7), 10) || 0); });
    var n = parseInt(props.sessionN, 10);
    if (!isFinite(n) || n < maxIdx) n = maxIdx;
    var sessions = [], total = 0;
    for (var i = 1; i <= n; i++) {
      var list = parseCsTimerSolves(obj["session" + i]);
      if (!list.length) continue;
      total += list.length;
      var meta = sessionMeta(props, i);
      var hasType = !!meta.scrType;
      var guess = guessEvent(meta.scrType, meta.name);
      var assumed = false, unknown = false;
      if (!hasType && !guess) { guess = "3x3"; assumed = true; }  /* csTimer 默认类型 333 会被省略 */
      else if (hasType && !guess) { unknown = true; }
      sessions.push({
        idx: i, scrType: meta.scrType, name: meta.name, solves: list,
        guess: guess, assumed: assumed, unknown: unknown,
        label: meta.name || ("会话 " + i)
      });
    }
    return { sessions: sessions, total: total, n: n };
  }

  /* 会话 → 项目：先看 csTimer 打乱类型，再看会话名 */
  function guessEvent(scrType, name) {
    var s = String(scrType || "").toLowerCase(), n = String(name || "");
    if (!s) {
      if (/2x2|二阶/.test(n)) return "2x2";
      if (/4x4|四阶/.test(n)) return "4x4";
      if (/5x5|五阶/.test(n)) return "5x5";
      if (/3x3|三阶/.test(n)) return "3x3";
      return "";
    }
    if (/^222/.test(s) || /2x2|二阶/.test(n)) return "2x2";
    if (/^444/.test(s) || /4x4|四阶/.test(n)) return "4x4";
    if (/^555/.test(s) || /5x5|五阶/.test(n)) return "5x5";
    if (/^333/.test(s) || /3x3|三阶/.test(n)) return "3x3";
    if (/^(ll|oll|pll|zbl?|cmll|coll|lse|2gen|3gen|f2l|lsll|ls|roux|eoline|eocross|sbrx|mt|cross|edges|corners|half|easy|rru|ni|oh|fm|zb|wv|eo|dr)/.test(s)) return "3x3";
    return "";
  }
  /* 纯文本文件指纹（保证同一文件重复导入幂等） */
  function hash32(str) {
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
    }
    return h.toString(36);
  }

  /* 本站 JSON 备份：v2 还原分组、v1 并入当前分组 */
  function parseOwnJson(obj) {
    var ev = obj.events, v2 = null, v1 = emptyEventsObj(), hasV1 = false;
    EVENT_KEYS.forEach(function (k) {
      var e = ev[k];
      if (!e) return;
      if (Array.isArray(e)) {
        v1[k] = e.map(normSolve).filter(Boolean);
        if (v1[k].length) hasV1 = true;
      } else if (e && typeof e === "object" && Array.isArray(e.groups)) {
        if (!v2) v2 = emptyEventsObj();
        e.groups.forEach(function (g) {
          if (!g || typeof g !== "object") return;
          var o = mkGroup(g.name, g.id);
          o.solves = (Array.isArray(g.solves) ? g.solves : []).map(normSolve).filter(Boolean);
          if (o.solves.length) v2[k].push(o);
        });
      }
    });
    if (v2) {
      var any = 0;
      EVENT_KEYS.forEach(function (k) { any += v2[k].length; });
      return any ? { groups: v2 } : { empty: "json" };
    }
    return hasV1 ? { events: v1 } : { empty: "json" };
  }

  /* 纯文本：每行一条，支持 12.34 / 12.34+ / 1:23.45 / DNF，可带行首序号（1. 1) #1 -） */
  function parsePlainText(txt) {
    var arr = [];
    txt.split(/\r?\n/).forEach(function (raw) {
      var line = raw.replace(/,/g, ".").trim();
      if (!line) return;
      if (/^dnf$/i.test(line) || /\bdnf\b/i.test(line)) { arr.push({ ms: 0, pen: "DNF", date: 0 }); return; }
      /* 序号后必须跟空白，否则 "12.34" 会被当成「12. 34」截断 */
      var body = line.replace(/^\s*#?\d+\s*(?:[)\]\-–—]|\.)\s+/, "").replace(/^\s*#\d+\s+/, "");
      var plus = /\+/.test(body);
      body = body.replace(/\+/g, " ");
      var m = body.match(/(\d+):(\d{1,3}(?:\.\d+)?)/);          /* 分:秒 */
      var sec = m ? parseInt(m[1], 10) * 60 + parseFloat(m[2])
                  : parseFloat((body.match(/\d+(?:\.\d+)?/) || [])[0]);
      if (!isFinite(sec) || sec <= 0) return;
      arr.push({ ms: Math.round(sec * 1000), pen: plus ? "+2" : "", date: 0 });
    });
    if (arr.length) {
      var h = hash32(txt);
      arr.forEach(function (s, i) { s.src = h + ":" + i; });   /* 无时间戳 → 用文件指纹做身份 */
    }
    return arr;
  }

  /* 解析入口：返回
       { csTimer: sessions } | { groups: {...} } | { events: {...} } | { empty: ... } | null */
  function parseImport(txt) {
    var obj = null, isJson = true;
    try { obj = JSON.parse(txt); } catch (e) { isJson = false; }

    if (isJson && obj && typeof obj === "object" && !Array.isArray(obj)) {
      /* ① csTimer 导出文件 → 交给映射弹窗确认分组归属 */
      var cs = parseCsTimerExport(obj);
      if (cs) return cs.sessions.length ? { csTimer: cs.sessions } : { empty: "csTimer" };
      /* ② 本站 JSON 备份 */
      if (obj.events && typeof obj.events === "object") return parseOwnJson(obj);
      if (Array.isArray(obj.solves)) {
        var one = emptyEventsObj();
        one[opt.event] = obj.solves.map(normSolve).filter(Boolean);
        return one[opt.event].length ? { events: one } : { empty: "json" };
      }
      return null;   /* 合法 JSON 但不是已知结构：明确报错，避免把 JSON 文本当成绩解析 */
    }
    if (isJson && Array.isArray(obj)) {
      var e2 = emptyEventsObj();
      e2[opt.event] = parseCsTimerSolves(obj);      /* 裸数组：可能是直接粘贴的会话数组 */
      return e2[opt.event].length ? { events: e2 } : null;
    }
    var plain = parsePlainText(txt);
    if (!plain.length) return null;
    var out = emptyEventsObj();
    out[opt.event] = plain;
    return { events: out };
  }

  /* ---------- 导入：合并（多重集合去重，同秒/同名成绩不会被误删） ---------- */
  function addSolve(g, s, rem, i) {
    s = normSolve(s);
    if (!s) return false;
    if (s.src) s.date = Date.now() + i;            /* 无真实时间戳 → 用当前时间并保持行序 */
    var sig = solveSig(s);
    if (rem[sig] > 0) { rem[sig]--; return false; }
    g.solves.push(s);
    return true;
  }
  function sigIndex(k) {
    var rem = {};
    allSolves(k).forEach(function (s) {
      var sig = solveSig(s);
      rem[sig] = (rem[sig] || 0) + 1;
    });
    return rem;
  }
  /* 收尾：组内排序；多分组时清掉空分组（保留至少一个）；修正当前分组指向 */
  function tidyBox(k, prefer) {
    var box = eventBox(k);
    box.groups.forEach(function (g) { g.solves.sort(newestFirst); });
    if (box.groups.length > 1) {
      var kept = box.groups.filter(function (g) { return g.solves.length > 0; });
      if (kept.length) box.groups = kept;
    }
    if (!box.groups.length) box.groups = [mkGroup("默认分组")];
    var preferHit = prefer && box.groups.some(function (g) { return g.id === prefer; });
    if (preferHit) box.cur = prefer;
    else if (!box.groups.some(function (g) { return g.id === box.cur; })) box.cur = box.groups[0].id;
  }
  /* csTimer 会话 → 各成一个分组（同名则并入既有分组，保证重复导入幂等） */
  function importSessions(picks) {
    var added = 0, created = 0, per = {};
    var byEvent = {};
    picks.forEach(function (p) { (byEvent[p.event] = byEvent[p.event] || []).push(p); });
    Object.keys(byEvent).forEach(function (k) {
      var box = eventBox(k), rem = sigIndex(k), first = null, evAdded = 0;
      byEvent[k].forEach(function (p) {
        var g = findGroup(k, p.name);
        if (!g) {
          g = mkGroup(p.name || ("导入 " + stamp()));
          box.groups.push(g);
          created++;
        }
        if (!first) first = g.id;
        p.solves.forEach(function (s, i) { if (addSolve(g, s, rem, i)) evAdded++; });
      });
      added += evAdded;
      if (evAdded) per[k] = evAdded;
      tidyBox(k, evAdded ? first : null);   /* 有新增才跳转；计数必须按项目各自统计 */
    });
    return { added: added, created: created, perEvent: per };
  }
  /* 扁平成绩 → 并入目标项目的「当前分组」 */
  function mergeEvents(incoming) {
    var added = 0, per = {};
    EVENT_KEYS.forEach(function (k) {
      var inc = incoming[k];
      if (!inc || !inc.length) return;
      var g = curGroup(k), rem = sigIndex(k), evAdded = 0;
      inc.forEach(function (s, i) { if (addSolve(g, s, rem, i)) evAdded++; });
      added += evAdded;
      if (evAdded) per[k] = evAdded;
      tidyBox(k, g.id);
    });
    return { added: added, created: 0, perEvent: per };
  }

  function finishImport(res) {
    saveData();
    renderGroups(); renderStrip(); renderList();
    if (!res.added) {
      window.alert("没有新增成绩。\n可能原因：① 文件里的成绩都已存在（重复导入不会重复添加）；" +
                   "② 分组映射里所有会话都被设成了「忽略」。");
      return;
    }
    var parts = [];
    EVENT_KEYS.forEach(function (k) {
      if (res.perEvent && res.perEvent[k]) parts.push(eventDef(k).label + " " + res.perEvent[k] + " 条");
    });
    window.alert("导入完成：新增 " + res.added + " 条成绩" +
      (res.created ? "，新建 " + res.created + " 个分组" : "") +
      (parts.length > 1 ? "\n（" + parts.join(" / ") + "，另一项目的数据在「项目」里切换查看）" : "") +
      "。\n（按成绩与时间合并去重，重复导入不会重复添加。）");
  }

  function importFile(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      var parsed;
      try { parsed = parseImport(String(reader.result || "")); } catch (e) { parsed = null; }
      if (!parsed) {
        window.alert("导入失败：无法解析文件内容。\n支持 csTimer 导出的 .txt、本站导出的 .json，" +
                     "以及每行一个时间的纯文本。");
        return;
      }
      if (parsed.empty) {
        window.alert(parsed.empty === "csTimer"
          ? "这个 csTimer 文件里没有任何成绩（都是空会话）。"
          : "这个备份文件里没有任何成绩。");
        return;
      }
      if (parsed.csTimer) { openMapDialog(parsed.csTimer); return; }
      if (parsed.groups) {
        var picks = [];
        EVENT_KEYS.forEach(function (k) {
          (parsed.groups[k] || []).forEach(function (g) {
            picks.push({ event: k, name: g.name, solves: g.solves });
          });
        });
        finishImport(importSessions(picks));
        return;
      }
      finishImport(mergeEvents(parsed.events));
    };
    reader.readAsText(file);
  }

  /* ---------- 导入：分组映射弹窗 ---------- */
  var pendingSessions = null;

  function openMapDialog(sessions) {
    pendingSessions = sessions;
    els.mapRows.innerHTML = "";
    sessions.forEach(function (s, i) {
      var row = document.createElement("div");
      row.className = "tm-map__row";

      var name = document.createElement("span");
      name.className = "tm-map__name";
      name.textContent = s.label + (s.scrType ? "（" + s.scrType + "）" : "");
      name.title = name.textContent;

      var tag = document.createElement("span");
      tag.className = "tm-map__tag";
      if (s.unknown) { tag.textContent = "类型 " + s.scrType + " 本站不支持"; tag.classList.add("is-bad"); }
      else if (s.assumed) { tag.textContent = "无类型信息 · 默认三阶"; tag.classList.add("is-assume"); }
      else { tag.textContent = "自动识别"; tag.classList.add("is-ok"); }

      var cnt = document.createElement("span");
      cnt.className = "tm-map__n";
      cnt.textContent = s.solves.length + " 次";

      var sel = document.createElement("select");
      sel.className = "input tm-map__sel";
      sel.dataset.i = String(i);
      sel.setAttribute("aria-label", "会话 " + s.idx + " 导入到哪个项目");
      [["", "忽略"], ["3x3", "三阶"], ["2x2", "二阶"]].forEach(function (o) {
        var op = document.createElement("option");
        op.value = o[0];
        op.textContent = o[1];
        sel.appendChild(op);
      });
      sel.value = s.guess || "";
      sel.addEventListener("change", updateMapSum);

      row.appendChild(name);
      row.appendChild(tag);
      row.appendChild(cnt);
      row.appendChild(sel);
      els.mapRows.appendChild(row);
    });
    updateMapSum();
    els.mapModal.hidden = false;
    if (els.mapOk && els.mapOk.focus) els.mapOk.focus();
  }

  function pickedSessions() {
    var out = [];
    if (!pendingSessions) return out;
    var sels = els.mapRows.querySelectorAll(".tm-map__sel");
    Array.prototype.forEach.call(sels, function (sel) {
      if (!sel.value) return;
      var s = pendingSessions[parseInt(sel.dataset.i, 10)];
      if (s) out.push({ event: sel.value, name: s.label, solves: s.solves });
    });
    return out;
  }

  function updateMapSum() {
    var picks = pickedSessions(), n = 0, labels = [], groups = 0;
    picks.forEach(function (p) {
      n += p.solves.length;
      groups++;
      var lab = eventDef(p.event).label;
      if (labels.indexOf(lab) < 0) labels.push(lab);
    });
    els.mapSum.textContent = n
      ? "将向 " + labels.join(" / ") + " 导入 " + n + " 条成绩，建成 " + groups + " 个分组"
      : "未选择任何分组（点了确认也不会导入）";
    els.mapSum.classList.toggle("is-warn", !n);
  }

  function closeMapDialog() {
    els.mapModal.hidden = true;
    pendingSessions = null;
  }

  function confirmMapImport() {
    var picks = pickedSessions();
    closeMapDialog();
    if (!picks.length) {
      window.alert("没有选择任何要导入的分组（全部为「忽略」），已取消。");
      return;
    }
    finishImport(importSessions(picks));
  }

  /* ---------- 导出菜单 ---------- */
  function toggleExportMenu(on) {
    if (!els.exportMenu) return;
    var open = (on == null) ? els.exportMenu.hidden : !!on;
    els.exportMenu.hidden = !open;
    els.exportBtn.setAttribute("aria-expanded", open ? "true" : "false");
  }

  function flashBtn(btn, txt, back) {
    if (!btn) return;
    var old = btn.textContent;
    btn.textContent = txt;
    setTimeout(function () { btn.textContent = old || back; }, 1000);
  }

  /* ---------- 初始化 ---------- */
  function init() {
    els = {
      stage: $("tm-stage"), time: $("tm-time"), state: $("tm-state"), pen: $("tm-pen"),
      scramble: $("tm-scramble"), newBtn: $("tm-new"), copyBtn: $("tm-copy"),
      scrambleBlock: $("tm-scramble-block"),
      replayBar: $("tm-replay-bar"), replayTxt: $("tm-replay-txt"), replayReturn: $("tm-replay-return"),
      events: $("tm-events"), manualSeg: $("tm-manual-seg"), manualBox: $("tm-manual-box"),
      manualInput: $("tm-manual-input"), manualApply: $("tm-manual-apply"),
      confirm: $("tm-confirm"), confirmTime: $("tm-confirm-time"),
      btnOk: $("tm-confirm-ok"), btnPlus2: $("tm-confirm-plus2"),
      btnDrop: $("tm-confirm-drop"),
      strip: $("tm-strip"), kCount: $("k-count"), kBest: $("k-best"),
      kAo5: $("k-ao5"), kAo12: $("k-ao12"), kAo100: $("k-ao100"),
      ao: $("tm-ao"), aoCmp: $("tm-ao-cmp"), ao5: $("tm-ao-5"), ao12: $("tm-ao-12"),
      barStats: $("tm-bar-stats"), barSettings: $("tm-bar-settings"),
      barList: $("tm-bar-list"), barTheme: $("tm-bar-theme"),
      /* v2.2.5 csTimer 手机工具栏新增项 */
      barAccount: $("tm-bar-account"), barView: $("tm-bar-view"),
      barDonate: $("tm-bar-donate"), barScramble: $("tm-bar-scramble"),
      viewSheet: $("tm-view-sheet"), viewList: $("tm-view-list"), viewClose: $("tm-view-close"),
      viewDock: $("tm-view-dock"), viewDockTitle: $("tm-view-dock-title"),
      viewDockBody: $("tm-view-dock-body"), viewDockClose: $("tm-view-dock-close"),
      donateSheet: $("tm-donate-sheet"), donateClose: $("tm-donate-close"),
      donateCopy: $("tm-donate-copy"),
      /* csTimer 式工具面板与列表开关（v2.2.0-B） */
      toolsWrap: $("tm-tools"), toolsLaunch: $("tm-tools-launch"),
      listToggle: $("tm-list-toggle"),
      listExpand: $("tm-list-expand"),
      drawerToggle: $("tm-drawer-toggle"), drawerClose: $("tm-drawer-close"),
      fsBtn: $("tm-fs-btn"),
      kCountK: $("k-count-k"), kBestK: $("k-best-k"),
      kAo5K: $("k-ao5-k"), kAo12K: $("k-ao12-k"), kAo100K: $("k-ao100-k"),
      list: $("tm-list"), listWrap: $("tm-list-wrap"), empty: $("tm-empty"),
      listHead: document.querySelector(".tm-list-head"),
      lh1: $("tm-lh-1"), lh2: $("tm-lh-2"), lh3: $("tm-lh-3"),
      groupSel: $("tm-group-sel"), groupNew: $("tm-group-new"),
      groupRen: $("tm-group-ren"), groupDel: $("tm-group-del"), groupMeta: $("tm-group-meta"),
      statsBtn: $("tm-stats"), exportBtn: $("tm-export"), exportMenu: $("tm-export-menu"),
      importBtn: $("tm-import"),
      importFile: $("tm-import-file"), clearBtn: $("tm-clear"),
      settingsBtn: $("tm-settings"), settingsModal: $("tm-settings-modal"),
      settingsClose: $("tm-settings-close"),
      settingsEvents: $("tm-settings-events"), settingsTheme: $("tm-settings-theme"),
      settingsNext: $("tm-settings-next"),
      settingsImport: $("tm-settings-import"), settingsClear: $("tm-settings-clear"),
      settingsExport: $("tm-settings-export"), settingsExportMenu: $("tm-settings-export-menu"),
      /* 显示偏好统一入口（v2.2.4） */
      setScrText: $("tm-set-scrtext"), setList: $("tm-set-list"), setDrawer: $("tm-set-drawer"),
      themeToggle: $("tm-theme-toggle"),
      modal: $("tm-modal"), modalClose: $("tm-modal-close"), modalEvent: $("tm-modal-event"),
      statGrid: $("tm-stat-grid"), chartDaily: $("tm-chart-daily"),
      chartTrend: $("tm-chart-trend"), chartDist: $("tm-chart-dist"),
      inspectSeg: $("tm-inspect-seg"), inspectLabel: $("tm-inspect-label"),
      settingsInspectWrap: $("tm-settings-inspect-wrap"),
      settingsManualWrap: $("tm-settings-manual-wrap"),
      settingsBldHost: $("tm-settings-bld-host"), settingsParamH: $("tm-settings-param-h"),
      settingsParamHost: $("tm-settings-param-host"), settingsScrHost: $("tm-settings-scr-host"),
      fontScramble: $("tm-font-scramble"), fontScrambleVal: $("tm-font-scramble-val"),
      fontTime: $("tm-font-time"), fontTimeVal: $("tm-font-time-val"),
      netZoom: $("tm-net-zoom"), netZoomVal: $("tm-net-zoom-val"),
      netSkinSeg: $("tm-net-skin"), scrColorSeg: $("tm-scr-color"),
      mapModal: $("tm-map"), mapRows: $("tm-map-rows"), mapSum: $("tm-map-sum"),
      mapOk: $("tm-map-ok"), mapCancel: $("tm-map-cancel"),
      bldParams: $("tm-bld-params"), bld: $("tm-bld"), bldMeta: $("tm-bld-meta"),
      bldParamsToggle: $("tm-bld-collapse"), bldBody: $("tm-bld-body"), bldSummary: $("tm-bld-summary"),
      bldOpen: $("tm-bld-open"),
      bldNetSide: $("tm-bld-net-side"),
      bldRows: $("tm-bld-rows"), bldCopy: $("tm-bld-copy"), bldPeek: $("tm-bld-peek"),
      bldNet: $("tm-bld-net"), bldNet3d: $("tm-bld-net3d"), netSwitch: $("tm-net-switch"),
      bldNetCap: $("tm-bld-net-cap"), bldDiff: $("tm-bld-diff"),
      orientSel: $("tm-bld-orient"), lenInput: $("tm-bld-len"),
      ebuf: $("tm-bld-ebuf"), eorder: $("tm-bld-eorder"),
      eorient: $("tm-bld-eorient"), eskip: $("tm-bld-eskip"),
      cbuf: $("tm-bld-cbuf"), corder: $("tm-bld-corder"),
      cororient: $("tm-bld-cororient"), corskip: $("tm-bld-corskip"),
      fbuf: $("tm-bld-fbuf"),
      /* 打乱题型（v2.2.0 定向打乱） */
      scrtypes: $("tm-scrtypes"), scrtypeSeg: $("tm-scrtype-seg"),
      scrtypePreset: $("tm-scrtype-preset"), scrtypeCfg: $("tm-scrtype-cfg"),
      scrELen: $("tm-scr-elen"), scrEFlip: $("tm-scr-eflip"),
      scrCLen: $("tm-scr-clen"), scrCFlip: $("tm-scr-cflip"),
      scrEPar: $("tm-scr-epar"), scrCPar: $("tm-scr-cpar"),
      scrFlipMode: $("tm-scr-flipmode"),
      scrApply: $("tm-scr-apply"), scrCfgHint: $("tm-scr-cfg-hint"),
      scrCfgClose: $("tm-scr-cfg-close"),
      /* v2.6.5 自定义预设 */
      presetManage: $("tm-preset-manage"), presetModal: $("tm-preset-modal"),
      presetClose: $("tm-preset-close"), presetList: $("tm-preset-list"),
      presetName: $("tm-preset-name"), presetAdd: $("tm-preset-add"), presetTip: $("tm-preset-tip"),
      bldReset: $("tm-bld-reset"), bldWarn: $("tm-bld-warn"),
      bldAnalysis: $("tm-bld-analysis"),
      /* 分段计时与步数配置 */
      bldSplit: $("tm-bld-split"), bldStepsBtn: $("tm-bld-steps-toggle"),
      toolsHint: $("tm-tools-hint"),
      revealSeg: $("tm-bld-reveal-seg"),
      stepEdge: $("tm-step-edge"), stepCorner: $("tm-step-corner"),
      stepFlip: $("tm-step-flip"), stepTwist: $("tm-step-twist"), stepParity: $("tm-step-parity"),
      bldStepsWrap: $("tm-bld-steps"),
      /* 计时中：记忆/执行分段提示 */
      memo: $("tm-memo"),
      /* 确认区：本次指标 + DNF 三归因一级直录按钮 */
      confirmMetrics: $("tm-confirm-metrics"),
      dnfMemo: $("tm-dnf-memo"), dnfExec: $("tm-dnf-exec"), dnfOther: $("tm-dnf-other"),
      reviewBtn: $("tm-confirm-review"),
      /* 复盘模式（v2.2.0-E） */
      review: $("tm-review"), reviewN: $("tm-review-n"), reviewList: $("tm-review-list"),
      reviewShare: $("tm-review-share"), reviewClear: $("tm-review-clear"), reviewExit: $("tm-review-exit"),
      /* 练习笔记（草稿，记录时附到本次成绩） */
      noteDraft: $("tm-note-draft"),
      /* 成绩详情 / 编辑弹窗 */
      solveModal: $("tm-solve-modal"), solveClose: $("tm-solve-close"),
      solveNum: $("tm-solve-num"), solveBody: $("tm-solve-body"),
      /* 练习笔记汇总弹窗 */
      notesBtn: $("tm-notes"), notesModal: $("tm-notes-modal"), notesClose: $("tm-notes-close"),
      notesBody: $("tm-notes-body"),
      /* 统计范围选择 */
      statScope: $("tm-stat-scope"), chartProgress: $("tm-chart-progress")
    };
    if (!els.stage) return;

    loadData(); loadOpt(); applyFontScale(); applyNetStyle(); applyNetMode(); syncNetSettingsUI();
    /* 字体/图标加载完再量一次左栏工具面板高度（首帧量到的是回退字体下的行高） */
    if (document.readyState === "complete") setTimeout(scheduleSideHeight, 60);
    else window.addEventListener("load", function () { setTimeout(scheduleSideHeight, 60); });

    /* 云端同步把数据写进 localStorage 后自动重读并重绘（下载/双向同步后无需手动刷新）。
       引擎在应用远端快照后会派发 sync:status，detail 里带 result.kind。 */
    var lastSyncRefresh = 0;
    window.addEventListener("sync:status", function (e) {
      var st = (e && e.detail) || {};
      var hit = false;
      Object.keys(st).forEach(function (id) {
        var r = st[id] && st[id].result;
        if (r && (r.kind === "downloaded" || r.kind === "remotekept")) hit = true;
      });
      if (!hit) return;
      var now = Date.now();
      if (now - lastSyncRefresh < 1500) return;   /* 防抖：1.5s 内只重读一次 */
      lastSyncRefresh = now;
      try { loadData(); renderGroups(); renderStrip(); renderList(); } catch (err) {}
    });

    /* 列表显示开关（csTimer 式）：手机默认隐藏让计时区占满一屏；
       v2.2.0-B 桌面横版列表在左侧、默认显示，两端的偏好分开存（互不干扰）。
       点底部「列表」（手机）或工具面板「☰ 成绩列表」（桌面）切换。 */
    function isDesktopTall() {
      return window.matchMedia("(min-width: 1025px) and (min-height: 660px)").matches;
    }
    function listPrefKey() { return isDesktopTall() ? "timer_list_hidden_d" : "timer_list_hidden"; }
    function applyListHidden(hidden) {
      document.body.classList.toggle("tm-list-hidden", hidden);
      if (els.barList) {
        els.barList.classList.toggle("is-on", !hidden);
        els.barList.setAttribute("aria-pressed", String(!hidden));
      }
      if (els.listToggle) {
        els.listToggle.setAttribute("aria-pressed", String(!hidden));
        els.listToggle.textContent = hidden ? "☰ 显示列表" : "☰ 隐藏列表";
      }
      try { localStorage.setItem(listPrefKey(), hidden ? "1" : "0"); } catch (e) {}
      syncDisplaySettingsUI();
    }
    function applyListPref() {
      /* v2.2.8：手机端也默认「显示」成绩列表——csTimer 手机版主界面就是
         打乱 → 计时 → 数据行 → 成绩列表 → 工具栏，列表常驻。旧版手机默认隐藏，
         中间会空出一大片，看起来既不像 csTimer 又浪费屏。 */
      var dft = false;
      var saved = null;
      try {
        /* 一次性迁移：旧版手机默认隐藏，用户哪怕没主动点过也会被存成 "1"，
           升级后会继续看不到列表。清一次旧偏好，让新的「默认显示」生效；
           之后用户再点「列表」按钮照常保存自己的选择。 */
        if (!localStorage.getItem("timer_list_default_v228")) {
          localStorage.removeItem("timer_list_hidden");
          localStorage.setItem("timer_list_default_v228", "1");
        }
        saved = localStorage.getItem(listPrefKey());
      } catch (e) {}
      applyListHidden(saved === null ? dft : saved === "1");
    }

    /* v2.3.0 手机端：列表常驻一张「迷你卡」（分组下拉 + 表头 + 约 2 行），
       点底栏「列表」或卡片上的「展开」撑成抽屉看全部。csTimer 手机版主界面
       同样只留一小块成绩区，完整列表单独打开——计时区才能占满一屏。 */
    function isMobileLayout() {
      return window.matchMedia(
        "(max-width: 600px), (max-width: 1024px) and (orientation: portrait) and (pointer: coarse)"
      ).matches;
    }
    function setListOpen(open) {
      document.body.classList.toggle("tm-list-open", open);
      if (els.barList) {
        els.barList.classList.toggle("is-on", open);
        els.barList.setAttribute("aria-pressed", String(open));
      }
      if (els.listExpand) {
        els.listExpand.textContent = open ? "收起 ▴" : "展开 ▾";
        els.listExpand.setAttribute("aria-expanded", String(open));
      }
    }
    function toggleListOpen() {
      setListOpen(!document.body.classList.contains("tm-list-open"));
    }
    applyListPref();
    window.addEventListener("resize", function () {
      applyListPref();   /* 跨过桌面/手机断点时按各自偏好重放 */
    });

    buildInspect();
    buildEvents();
    if (els.settingsEvents) buildEventsInto(els.settingsEvents, selectEvent);
    setManual(false, true);
    manualSegs().forEach(function (seg) {
      seg.addEventListener("click", function (e) {
        var b = e.target.closest("[data-manual]");
        if (!b) return;
        if (b.dataset.manual === "1") { setManual(true); els.manualInput.focus(); }
        else { setManual(false); }
        b.blur();
      });
    });
    els.manualApply.addEventListener("click", function () {
      curScramble = els.manualInput.value.trim();
      opt.manualText = curScramble; saveOpt();
      renderScramble();
      els.manualApply.blur();
    });
    els.manualInput.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); els.manualApply.click(); }
    });
    els.manualInput.addEventListener("input", function () {
      opt.manualText = els.manualInput.value; saveOpt();
    });

    els.newBtn.addEventListener("click", function () {
      /* 回放中点「换这一把」= 离开回放，换一把新打乱 */
      if (viewingSolve) { clearSolveView(); renderList(); }
      newScramble();
      els.newBtn.blur();
    });
    els.copyBtn.addEventListener("click", function () {
      if (navigator.clipboard) navigator.clipboard.writeText(curScramble).catch(function () {});
      flashBtn(els.copyBtn, "已复制 ✓", viewingSolve ? "复制这一把" : "复制");
      els.copyBtn.blur();
    });

    els.btnOk.addEventListener("click", function () { confirmOk(); this.blur(); });
    els.btnPlus2.addEventListener("click", function () { togglePenalty("+2"); this.blur(); });
    els.btnDrop.addEventListener("click", function () { discard(); this.blur(); });

    /* 分组控件 */
    els.groupSel.addEventListener("change", function () { selectGroup(els.groupSel.value); });
    els.groupNew.addEventListener("click", function () {
      var nv = window.prompt("新建分组名称", opt.event === "3x3" ? "三阶分组" : "二阶分组");
      if (nv == null) return;
      createGroup(nv.trim() || undefined);
      els.groupNew.blur();
    });
    els.groupRen.addEventListener("click", function () { renameGroup(); els.groupRen.blur(); });
    els.groupDel.addEventListener("click", function () { deleteGroup(); els.groupDel.blur(); });

    els.statsBtn.addEventListener("click", function () { openStats(); els.statsBtn.blur(); });
    els.modalClose.addEventListener("click", closeStats);
    els.modal.addEventListener("click", function (e) {
      if (e.target.dataset && e.target.dataset.close) closeStats();
    });
    /* 成绩详情/编辑弹窗：关闭 + 范围切换 */
    if (els.solveClose) els.solveClose.addEventListener("click", closeSolveModal);
    if (els.solveModal) els.solveModal.addEventListener("click", function (e) {
      if (e.target.dataset && e.target.dataset.close) closeSolveModal();
    });
    if (els.notesBtn) els.notesBtn.addEventListener("click", openNotesSummary);
    if (els.notesClose) els.notesClose.addEventListener("click", closeNotesModal);
    if (els.notesModal) els.notesModal.addEventListener("click", function (e) {
      if (e.target.dataset && e.target.dataset.close) closeNotesModal();
    });
    if (els.statScope) els.statScope.addEventListener("click", function (e) {
      var b = e.target.closest("[data-scope]");
      if (!b) return;
      statScope = b.dataset.scope || "group";
      Array.prototype.forEach.call(els.statScope.children, function (c) { c.classList.remove("is-active"); });
      b.classList.add("is-active");
      openStats();
      b.blur();
    });
    /* 三盲难度筛选：点等级徽章 → 报告全部指标按该等级重算，并列出该等级逐把打乱 */
    if (els.bldAnalysis) els.bldAnalysis.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("[data-bld-level]");
      if (!b) return;
      bldStatLevel = b.getAttribute("data-bld-level") || "";
      openStats();   /* 整份统计重算：概览、图表与专项分析同步按等级筛选 */
    });
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape" && e.code !== "Escape") return;
      if (els.viewSheet && !els.viewSheet.hidden) { e.stopPropagation(); closeViewSheet(); return; }
      if (els.donateSheet && !els.donateSheet.hidden) { e.stopPropagation(); els.donateSheet.hidden = true; return; }
      if (els.viewDock && !els.viewDock.hidden) { e.stopPropagation(); els.viewDock.hidden = true; return; }
      if (!els.solveModal.hidden) { e.stopPropagation(); closeSolveModal(); return; }
      if (els.notesModal && !els.notesModal.hidden) { e.stopPropagation(); closeNotesModal(); return; }
      if (!els.settingsModal.hidden) { e.stopPropagation(); closeSettings(); return; }
      if (!els.modal.hidden) { e.stopPropagation(); closeStats(); return; }
      if (!els.mapModal.hidden) { e.stopPropagation(); closeMapDialog(); }
    }, true);

    /* 导出菜单项：主工具栏菜单与「设置 → 数据」里的菜单共用同一套动作 */
    function runExp(kind) {
      if (kind === "cstimer") exportCsTimerTxt();
      else if (kind === "txt") exportPlainTxt();
      else exportJson();
    }
    function bindExportMenu(menu) {
      if (!menu) return;
      menu.addEventListener("click", function (e) {
        var b = e.target.closest("[data-exp]");
        if (!b) return;
        if (menu === els.exportMenu) toggleExportMenu(false);
        else menu.hidden = true;
        runExp(b.dataset.exp);
        b.blur();
      });
    }
    els.exportBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      toggleExportMenu();
      els.exportBtn.blur();
    });
    bindExportMenu(els.exportMenu);
    bindExportMenu(els.settingsExportMenu);
    document.addEventListener("click", function (e) {
      if (els.exportMenu.hidden) return;
      if (e.target === els.exportBtn || els.exportMenu.contains(e.target)) return;
      toggleExportMenu(false);
    });

    els.importBtn.addEventListener("click", function () { els.importFile.click(); });
    els.importFile.addEventListener("change", function () {
      importFile(els.importFile.files && els.importFile.files[0]);
      els.importFile.value = "";
    });
    els.mapCancel.addEventListener("click", closeMapDialog);
    els.mapOk.addEventListener("click", confirmMapImport);
    els.mapModal.addEventListener("click", function (e) {
      if (e.target.dataset && e.target.dataset.close) closeMapDialog();
    });
    els.clearBtn.addEventListener("click", function () { clearGroup(els.clearBtn); });

    /* 设置弹窗：手机端把「主题」「项目」「打乱」「数据」收进这里
       （主界面只留最常用的几个按钮） */
    if (els.settingsBtn) {
      els.settingsBtn.addEventListener("click", openSettings);
      els.settingsClose.addEventListener("click", closeSettings);
      els.settingsModal.addEventListener("click", function (e) {
        if (e.target.dataset && e.target.dataset.close) closeSettings();
      });
      if (els.settingsTheme) {
        els.settingsTheme.addEventListener("click", function (e) {
          var b = e.target.closest("[data-theme-pref]");
          if (!b) return;
          themeCall("set", b.dataset.themePref);
          refreshThemeActive();
          b.blur();
        });
      }
      if (els.settingsNext) {
        els.settingsNext.addEventListener("click", function () {
          next(false);
          closeSettings();
        });
      }
      if (els.settingsImport) {
        els.settingsImport.addEventListener("click", function () {
          closeSettings();
          els.importFile.click();
        });
      }
      if (els.settingsClear) {
        els.settingsClear.addEventListener("click", function () { clearGroup(els.settingsClear); });
      }
      /* 字体大小：打乱公式 / 计时数字，拖动即实时预览并自动保存 */
      if (els.fontScramble) {
        els.fontScramble.addEventListener("input", function () {
          opt.scrambleScale = parseFloat(this.value) || 1;
          applyFontScale(); saveOpt();
        });
      }
      if (els.fontTime) {
        els.fontTime.addEventListener("input", function () {
          opt.timeScale = parseFloat(this.value) || 1;
          applyFontScale(); saveOpt();
        });
      }
      /* 展开图大小 / 皮肤 / 打乱颜色：实时预览 + 自动保存（v2.2.0-D） */
      if (els.netZoom) {
        els.netZoom.addEventListener("input", function () {
          opt.netZoom = clamp(parseFloat(this.value) || 1, 0.7, 2);
          applyNetStyle();
          if (els.netZoomVal) els.netZoomVal.textContent = Math.round(opt.netZoom * 100) + "%";
          saveOpt();
          renderNet();     /* canvas 宽在绘制时按容器实测，容器变宽后必须重画才真的变大 */
        });
      }
      /* v2.6.5：展开图 / 3D 图切换 */
      if (els.netSwitch) {
        els.netSwitch.addEventListener("click", function (e) {
          var btn = e.target.closest("[data-net-mode]");
          if (!btn) return;
          opt.netMode = btn.dataset.netMode === "3d" ? "3d" : "flat";
          saveOpt();
          applyNetMode();
          renderNet();   /* 切到 3D 时才真正绘制，换模式后需要重画 */
          btn.blur();
        });
      }
      if (els.netSkinSeg) {
        els.netSkinSeg.addEventListener("click", function (e) {
          var btn = e.target.closest("[data-skin]");
          if (!btn) return;
          opt.netSkin = btn.dataset.skin;
          saveOpt();
          syncNetSettingsUI();
          applyNetStyle();                   /* 容器 data-net-skin 控制 canvas 透明底 */
          renderNet();                       /* 皮肤改变画法，重画当前展开图 */
          btn.blur();
        });
      }
      if (els.scrColorSeg) {
        els.scrColorSeg.addEventListener("click", function (e) {
          var btn = e.target.closest("[data-color]");
          if (!btn) return;
          opt.scrColor = btn.dataset.color || "";
          saveOpt();
          syncNetSettingsUI();
          applyNetStyle();                   /* 颜色走 CSS 变量，无需重画 */
          btn.blur();
        });
      }
      /* 「设置 → 数据 → 导出 ▾」：展开/收起内联菜单 */
      if (els.settingsExport && els.settingsExportMenu) {
        els.settingsExport.addEventListener("click", function (e) {
          e.stopPropagation();
          els.settingsExportMenu.hidden = !els.settingsExportMenu.hidden;
          els.settingsExport.setAttribute("aria-expanded", String(!els.settingsExportMenu.hidden));
          this.blur();
        });
      }
    }
    /* 主题变化：同步设置弹窗的选中态 + 工具栏按钮文案，
       并重绘三盲展开图（它的底板取的是当前主题的卡片底色，不重绘会留着旧底色） */
    if (themeApi() && typeof themeApi().onChange === "function") {
      themeApi().onChange(function () {
        refreshThemeActive();
        renderNet();
      });
    }
    refreshThemeActive();
    /* 手机端工具栏的主题开关：一键浅色 ↔ 深色（导航被收起时也能切） */
    if (els.themeToggle) {
      els.themeToggle.addEventListener("click", function () {
        themeCall("toggle");
        refreshThemeActive();
        this.blur();
      });
    }

    /* 手机端底部图标栏（v2.2.5 csTimer 复刻，7 格）：
       设置 / 账户 / 视图切换 / logo / 列表 / 捐赠 / 打乱公式显隐。
       旧版 4 格（统计/设置/列表/主题）已并入：统计→视图切换或设置里的「数据」，
       主题→设置弹窗第一项，列表与设置保留原逻辑。 */
    if (els.barSettings) els.barSettings.addEventListener("click", function () { openSettings(); this.blur(); });
    if (els.barList) els.barList.addEventListener("click", function () {
      /* 手机端：整块隐藏会让计时区和底栏之间凭空少一截，改「迷你卡 ↔ 抽屉」；
         桌面端列表独占右列，仍是显示 / 隐藏。 */
      if (isMobileLayout()) toggleListOpen();
      else applyListHidden(!document.body.classList.contains("tm-list-hidden"));
      this.blur();
    });
    if (els.listExpand) els.listExpand.addEventListener("click", function () {
      toggleListOpen();
      this.blur();
    });
    /* 左2 账户：复用全站现成的账号面板（登录/注册/云同步/导入导出） */
    if (els.barAccount) els.barAccount.addEventListener("click", function () {
      if (window.AccountUI && AccountUI.open) AccountUI.open();
      else if (els.settingsImport) { openSettings(); els.settingsImport.focus(); }
      this.blur();
    });
    /* 左3 视图切换：弹出单选面板，选中后在打乱区下方渲染对应内容 */
    if (els.barView) els.barView.addEventListener("click", function () { openViewSheet(); this.blur(); });
    if (els.viewClose) els.viewClose.addEventListener("click", closeViewSheet);
    if (els.viewSheet) els.viewSheet.addEventListener("click", function (e) {
      if (e.target.dataset && e.target.dataset.close) closeViewSheet();
    });
    if (els.viewList) els.viewList.addEventListener("click", function (e) {
      var b = e.target.closest("[data-view]");
      if (!b) return;
      closeViewSheet();
      renderViewDock(b.dataset.view);
      if (els.viewDock) els.viewDock.hidden = false;
      window.scrollTo(0, 0);
    });
    if (els.viewDockClose) els.viewDockClose.addEventListener("click", function () {
      if (els.viewDock) els.viewDock.hidden = true;
    });
    /* 右2 捐赠：站点现成的微信二维码 + 联系方式（vip-gate.js 的同款素材） */
    if (els.barDonate) els.barDonate.addEventListener("click", function () {
      if (els.donateSheet) els.donateSheet.hidden = false;
      this.blur();
    });
    if (els.donateClose) els.donateClose.addEventListener("click", function () {
      if (els.donateSheet) els.donateSheet.hidden = true;
    });
    if (els.donateSheet) els.donateSheet.addEventListener("click", function (e) {
      if (e.target.dataset && e.target.dataset.close) els.donateSheet.hidden = true;
    });
    if (els.donateCopy) els.donateCopy.addEventListener("click", function () {
      var wx = "gamejia001";
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(wx).then(function () {
          els.donateCopy.textContent = "已复制";
          setTimeout(function () { els.donateCopy.textContent = "复制"; }, 1400);
        }).catch(function () {});
      }
    });
    /* 工具面板（桌面横版）：入口点击弹出右下角面板，点面板外收起（v2.2.0-B） */
    /* 桌面锁屏：右侧展开图/读码抽屉的开关（手机端按钮由 CSS 隐藏，不参与） */
    function toggleDrawer(on) {
      var wasOpen = document.body.classList.contains("tm-drawer-open");
      var open = on == null ? !wasOpen : !!on;
      document.body.classList.toggle("tm-drawer-open", open);
      if (els.drawerToggle) {
        els.drawerToggle.setAttribute("aria-expanded", String(open));
        els.drawerToggle.textContent = open ? "▦ 收起展开图" : "▦ 展开图";
      }
      syncDrawerBldClass();
      syncDisplaySettingsUI();
      /* 抽屉把展开图从「栏内小图」换成「整幅大图」：容器宽度变了，而 canvas 的
         style.width 是按绘制当时的容器宽算死的（cube-net.js），必须等一帧布局
         稳定后按新宽度重绘，否则会被 max-width 拉伸、贴纸变糊。 */
      if (open !== wasOpen) {
        requestAnimationFrame(function () { renderNet(); });
      }
    }
    if (els.drawerToggle) els.drawerToggle.addEventListener("click", function () { toggleDrawer(); });
    if (els.drawerClose) els.drawerClose.addEventListener("click", function () { toggleDrawer(false); });
    /* 弹窗与展开图抽屉互斥：弹窗是真正意义上的模态层，抽屉留在下面既会从玻璃底
       透出来（设置/统计弹窗是半透明的），又抢不到焦点。任一弹窗转成可见就收起抽屉，
       用户关掉弹窗可以再点一次「展开图」拿回来。 */
    (function watchModalOpen() {
      if (typeof MutationObserver !== "function") return;
      var modals = document.querySelectorAll(".tm-modal");
      if (!modals.length) return;
      var mo = new MutationObserver(function (list) {
        for (var i = 0; i < list.length; i++) {
          if (list[i].target.hidden) continue;
          if (!document.body.classList.contains("tm-drawer-open")) return;
          toggleDrawer(false);
          return;
        }
      });
      for (var i = 0; i < modals.length; i++) mo.observe(modals[i], { attributes: true, attributeFilter: ["hidden"] });
    })();
    if (els.toolsLaunch && els.toolsWrap) {
      els.toolsLaunch.addEventListener("click", function (e) {
        e.stopPropagation();
        var open = els.toolsWrap.classList.toggle("is-open");
        els.toolsLaunch.setAttribute("aria-expanded", String(open));
        els.toolsLaunch.textContent = open ? "工具 ▴" : "工具 ▾";
        this.blur();
      });
      document.addEventListener("click", function (e) {
        if (!els.toolsWrap.classList.contains("is-open")) return;
        if (e.target.closest && e.target.closest("#tm-tools")) return;
        els.toolsWrap.classList.remove("is-open");
        els.toolsLaunch.setAttribute("aria-expanded", "false");
        els.toolsLaunch.textContent = "工具 ▾";
      });
    }
    /* 桌面：工具面板里的「☰ 成绩列表」开关（手机用底部栏的「列表」） */
    if (els.listToggle) els.listToggle.addEventListener("click", function () {
      applyListHidden(!document.body.classList.contains("tm-list-hidden"));
      this.blur();
    });
    /* csTimer 式：点击打乱公式文字隐藏 / 显示（偏好持久化） */
    if (els.scramble) {
      els.scramble.title = "点击隐藏 / 显示打乱公式";
      els.scramble.style.cursor = "pointer";
      try {
        if (localStorage.getItem("timer_scrtext_hidden") === "1") {
          document.body.classList.add("tm-scrtext-hidden");
        }
      } catch (e) {}
      syncDisplaySettingsUI();
      els.scramble.addEventListener("click", function () {
        var hidden = document.body.classList.toggle("tm-scrtext-hidden");
        try { localStorage.setItem("timer_scrtext_hidden", hidden ? "1" : "0"); } catch (e) {}
        syncDisplaySettingsUI();
      });
    }
    /* 设置面板里的显示偏好：直接复用原有开关逻辑，避免两套状态漂移 */
    if (els.setScrText) els.setScrText.addEventListener("click", function () {
      if (els.scramble) els.scramble.click();
      syncDisplaySettingsUI();
    });
    /* 底栏第 7 格「公式」：与点打乱文字、设置面板三处共用同一个开关 */
    if (els.barScramble) els.barScramble.addEventListener("click", function () {
      if (els.scramble) els.scramble.click();
      syncDisplaySettingsUI();
      this.blur();
    });
    if (els.setList) els.setList.addEventListener("click", function () {
      applyListHidden(!document.body.classList.contains("tm-list-hidden"));
    });
    if (els.setDrawer) els.setDrawer.addEventListener("click", function () {
      toggleDrawer();
    });
    if (els.barTheme) els.barTheme.addEventListener("click", function () {
      themeCall("toggle"); refreshThemeActive(); this.blur();
    });

    /* 全屏计时按钮（位于计时区内右上角）：点击切换 body.tm-fullscreen。
       stop() 进入确认态时会自动退出全屏，确保确认栏可点。 */
    if (els.fsBtn) els.fsBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      var on = document.body.classList.toggle("tm-fullscreen");
      this.textContent = on ? "⤡" : "⛶";
      this.setAttribute("aria-pressed", String(on));
      this.blur();
    });

    /* 防误操作：手机下拉刷新 / 误点返回会导致整页重载。
       若此时正停在「待确认」状态（成绩已测出但还没点记录），
       就在页面离开前先把它记下来，别让刚做完的一把白做。 */
    function rescuePendingSolve() {
      if (state !== "confirm") return;
      try { confirmOk(); } catch (e) { /* 尽力而为，失败不影响卸载 */ }
    }
    window.addEventListener("pagehide", rescuePendingSolve);

    /* 跨越手机/桌面断点时，重新决定三盲参数面板该在「设置弹窗」还是「主流程抽屉」 */
    var _rpTimer = null;
    window.addEventListener("resize", function () {
      clearTimeout(_rpTimer);
      _rpTimer = setTimeout(relocateBldParams, 150);
      scheduleSideHeight();   /* 左栏工具面板高度随宽度/断点变化 */
      scheduleListScrollbar();   /* 列表可能从「不滚动」变成「要滚动条」，差值要重算 */
    });

    /* 网页放大 / 缩放（Ctrl+、系统缩放、窗口调整）后布局宽度变化：
       展开图 canvas 的宽度是绘制时按旧容器宽算死的（drawScrambleNet 写死
       style.width），不重绘就会错位 / 超出解法面板 —— 复盘信息显示不准确。
       防抖 200ms 后按当前容器宽重绘最近一次渲染的展开图。 */
    var _netTimer = 0;
    window.addEventListener("resize", function () {
      clearTimeout(_netTimer);
      _netTimer = setTimeout(function () {
        _netTimer = 0;
        if (opt.event === "bld") {
          if (els.bld && !els.bld.hidden && lastBldView) renderBldNetFrom(lastBldView);
        } else {
          renderSpeedNet();   /* 速拧展开图同样是画死的 canvas 宽，缩放后必须重绘 */
        }
      }, 200);
    });

    /* 三盲：参数面板 + 解法面板 */
    populateOrientation();
    syncBldParamsUI();
    syncScrtypeUI();
    if (els.bldParamsToggle) els.bldParamsToggle.addEventListener("click", toggleBldCollapse);
    /* 桌面单屏：工具带「三盲参数」是唯一的开/关按钮——点开抽屉，再点即收起。
       面板标题栏里的折叠按钮在桌面隐藏（见 timer.css），两端共用同一份 collapsed 状态。 */
    if (els.bldOpen) els.bldOpen.addEventListener("click", function () {
      toggleBldCollapse();
      this.blur();
    });
    [els.orientSel, els.lenInput, els.ebuf, els.eorder, els.eorient, els.eskip,
     els.cbuf, els.corder, els.cororient, els.corskip, els.fbuf].forEach(function (el) {
      if (!el) return;
      el.addEventListener("change", onBldParamChange);
      if (el.tagName === "INPUT" && el.type === "text") el.addEventListener("input", onBldParamChange);
    });
    if (els.bldReset) els.bldReset.addEventListener("click", function () { resetBld(); els.bldReset.blur(); });
    if (els.bldCopy) els.bldCopy.addEventListener("click", function () { copyBld(); });
    /* v2.6.5「看答案」：临时露出整把读码，不改动用户设定的显示时机；换题自动复位。 */
    if (els.bldPeek) els.bldPeek.addEventListener("click", function () {
      answerPeek = !answerPeek;
      updateBldReveal();
      this.blur();
    });
    if (els.replayReturn) els.replayReturn.addEventListener("click", function () { exitSolveView(); renderList(); els.replayReturn.blur(); });
    /* 分段计时开关 + 步数估算配置 */
    [els.bldSplit, els.stepEdge, els.stepCorner, els.stepFlip, els.stepTwist, els.stepParity].forEach(function (el) {
      if (!el) return;
      el.addEventListener("change", function () { readBldParams(); });
    });
    if (els.bldStepsBtn && els.bldStepsWrap) {
      els.bldStepsBtn.addEventListener("click", function () {
        els.bldStepsWrap.hidden = !els.bldStepsWrap.hidden;
        els.bldStepsBtn.setAttribute("aria-expanded", String(!els.bldStepsWrap.hidden));
      });
    }
    /* 解法显示时机：计时后显示 / 立即显示 */
    if (els.revealSeg) {
      els.revealSeg.addEventListener("click", function (e) {
        var b = e.target.closest("[data-reveal]");
        if (!b || !opt.bld) return;
        opt.bld.showAfter = (b.dataset.reveal === "after");
        saveOpt();
        syncBldParamsUI();
        updateBldReveal();
        b.blur();
      });
    }
    /* 确认区：DNF 三种归因一级直录（v2.2.0）—— 点一下即按「DNF + 归因」落盘 */
    if (els.dnfMemo) els.dnfMemo.addEventListener("click", function () { confirmDnf("memo"); });
    if (els.dnfExec) els.dnfExec.addEventListener("click", function () { confirmDnf("exec"); });
    if (els.dnfOther) els.dnfOther.addEventListener("click", function () { confirmDnf("other"); });
    /* 复盘模式（v2.2.0-E）：确认条入口 + 复盘区三操作 */
    if (els.reviewBtn) els.reviewBtn.addEventListener("click", function () { enterReview(); });
    if (els.reviewShare) els.reviewShare.addEventListener("click", function () { shareReviewLast(); });
    if (els.reviewClear) els.reviewClear.addEventListener("click", function () {
      if (!review) return;
      review.solves = [];
      renderReview();
      els.reviewClear.blur();
    });
    if (els.reviewExit) els.reviewExit.addEventListener("click", function () { exitReview(); });
    /* 打乱题型：切换即出题（v2.2.0）；组合 / 预设的参数就地展开，再点一次收起 */
    if (els.scrtypeSeg) els.scrtypeSeg.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-st]");
      if (!btn || !opt.bld) return;
      var mode = btn.dataset.st;
      var hasPanel = (mode === "custom" || mode === "preset");
      /* 已是该模式且面板开着 → 收起面板，模式保持不变（成绩分组/打乱口径不动） */
      if (hasPanel && opt.bld.scr.mode === mode && scrPanelOpen) {
        scrPanelOpen = false;
        syncScrtypeUI();
        btn.blur();
        return;
      }
      opt.bld.scr.mode = mode;
      scrPanelOpen = hasPanel;
      saveOpt();
      syncScrtypeUI();
      scrTypeReapply();
      btn.blur();
    });
    if (els.scrtypePreset) els.scrtypePreset.addEventListener("change", function () {
      if (!opt.bld) return;
      opt.bld.scr.preset = this.value;
      scrPanelOpen = false;      /* 选完即收起，回到练习界面 */
      saveOpt();
      syncScrtypeUI();
      scrTypeReapply();
      this.blur();
    });
    /* v2.6.7：翻色口径切换后立即保存并按新口径重出一题（仅 idle，不打断跑表）。
       separate=卷面翻色块数、merge=彳亍并入编码；切换对组合与预设都生效。 */
    if (els.scrFlipMode) els.scrFlipMode.addEventListener("change", function () {
      if (!opt.bld) return;
      opt.bld.scr.flipMode = this.value === "merge" ? "merge" : "separate";
      saveOpt();
      scrPanelOpen = false;
      syncScrtypeUI();
      scrTypeReapply();
      this.blur();
    });
    if (els.scrApply) els.scrApply.addEventListener("click", function () {
      if (!opt.bld) return;
      var c = opt.bld.scr.custom;
      c.eLen = els.scrELen ? els.scrELen.value.trim() : "";
      c.eFlip = els.scrEFlip ? els.scrEFlip.value.trim() : "";
      c.cLen = els.scrCLen ? els.scrCLen.value.trim() : "";
      c.cFlip = els.scrCFlip ? els.scrCFlip.value.trim() : "";
      c.ePar = !!(els.scrEPar && els.scrEPar.checked);
      c.cPar = !!(els.scrCPar && els.scrCPar.checked);
      opt.bld.scr.mode = "custom";
      /* 参数体检：写法识别不了就提示，不出题（避免静默回落常规造成误会） */
      if (window.BldCore && window.BldCore.validateBldCfg && els.scrCfgHint) {
        var bad = window.BldCore.validateBldCfg(scrCfgOf() || {})
          .filter(function (i) { return i.level === "error"; });
        if (bad.length) {
          els.scrCfgHint.textContent = bad.map(function (i) { return i.message; }).join("；");
          els.scrCfgHint.classList.add("is-warn");
          return;
        }
        els.scrCfgHint.classList.remove("is-warn");
        els.scrCfgHint.textContent = "留空 = 不限 · 区间写法 10-12 / 10,12";
      }
      scrPanelOpen = false;    /* 应用成功即收起面板，界面回到只剩题型条 */
      saveOpt();
      syncScrtypeUI();
      scrTypeReapply();
      els.scrApply.blur();
    });
    /* v2.3.1：面板 ✕ = 仅收起面板，保留已选中的题型与参数（再点「组合」即恢复） */
    if (els.scrCfgClose) els.scrCfgClose.addEventListener("click", function () {
      if (!opt.bld) return;
      scrPanelOpen = false;
      syncScrtypeUI();
      this.blur();
    });

    /* v2.6.5：自定义预设 —— 打开 / 关闭管理弹层 */
    var presetEditingId = null;
    function openPresetModal() {
      presetEditingId = null;
      if (els.presetName) els.presetName.value = "";
      if (els.presetAdd) els.presetAdd.textContent = "存为预设";
      if (els.presetTip) els.presetTip.textContent = "";
      renderPresetUI();
      if (els.presetModal) els.presetModal.hidden = false;
    }
    function closePresetModal() {
      if (els.presetModal) els.presetModal.hidden = true;
    }
    if (els.presetManage) els.presetManage.addEventListener("click", function () {
      openPresetModal(); this.blur();
    });
    if (els.presetClose) els.presetClose.addEventListener("click", closePresetModal);
    if (els.presetModal) els.presetModal.addEventListener("click", function (e) {
      if (e.target && e.target.dataset && e.target.dataset.close) closePresetModal();
    });
    if (els.presetAdd) els.presetAdd.addEventListener("click", function () {
      if (!opt.bld) return;
      var scr = opt.bld.scr;
      var name = els.presetName ? els.presetName.value.trim().slice(0, 24) : "";
      if (!name) {
        if (els.presetTip) { els.presetTip.textContent = "请先给预设取个名字"; els.presetTip.classList.add("is-warn"); }
        return;
      }
      if (presetEditingId) {
        var editing = findUserPreset(presetEditingId);
        if (editing) {
          editing.name = name;
          if (els.presetTip) els.presetTip.textContent = "已改名：" + name;
        }
        presetEditingId = null;
        if (els.presetAdd) els.presetAdd.textContent = "存为预设";
      } else {
        var id = "u" + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
        if (!Array.isArray(scr.presets)) scr.presets = [];
        if (scr.presets.length >= 30) {
          if (els.presetTip) { els.presetTip.textContent = "预设最多 30 个，请先删除不用的"; els.presetTip.classList.add("is-warn"); }
          return;
        }
        scr.presets.push({ id: id, name: name, cfg: customToCfg() });
        scr.preset = id;
        if (els.presetTip) { els.presetTip.classList.remove("is-warn"); els.presetTip.textContent = "已保存：" + name; }
      }
      if (els.presetName) els.presetName.value = "";
      saveOpt();
      renderPresetUI();
      syncScrtypeUI();
      if (els.presetList) els.presetList.scrollTop = 0;
    });
    if (els.presetList) els.presetList.addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-act]");
      var item = e.target.closest(".tm-preset-item");
      if (!item) return;
      var id = item.dataset.id;
      var scr = opt.bld && opt.bld.scr;
      if (!scr) return;
      if (btn && btn.dataset.act === "rename") {
        var p = findUserPreset(id);
        if (!p) return;
        presetEditingId = id;
        if (els.presetName) { els.presetName.value = p.name; els.presetName.focus(); }
        if (els.presetAdd) els.presetAdd.textContent = "保存修改";
        if (els.presetTip) els.presetTip.textContent = "改名后点「保存修改」";
        return;
      }
      if (btn && btn.dataset.act === "del") {
        if (!window.confirm("删除这个预设？")) return;
        scr.presets = (scr.presets || []).filter(function (x) { return x.id !== id; });
        if (scr.preset === id) scr.preset = BUILTIN_PRESETS[0].id;
        if (presetEditingId === id) {
          presetEditingId = null;
          if (els.presetAdd) els.presetAdd.textContent = "存为预设";
          if (els.presetName) els.presetName.value = "";
        }
        saveOpt();
        renderPresetUI();
        scrTypeReapply();
        return;
      }
      /* 点整行 = 选用该预设出题 */
      scr.preset = id;
      scr.mode = "preset";
      scrPanelOpen = false;
      saveOpt();
      renderPresetUI();
      syncScrtypeUI();
      scrTypeReapply();
      closePresetModal();
    });
    renderPresetUI();
    applyEventUI();
    applyBldCollapse();
    renderBldSummary();

    /* 手机端：顶部导航隐藏，点顶部把手显示/隐藏 */
    var navHandle = document.getElementById("tm-nav-handle");
    if (navHandle) {
      navHandle.addEventListener("click", function () {
        document.body.classList.toggle("tm-nav-visible");
      });
    }

    bindInput();

    curScramble = opt.manual ? opt.manualText : "";
    if (opt.manual) els.manualInput.value = opt.manualText;
    next(true);
    renderGroups();
  }

  /* 供冒烟测试使用 */
  window.__tm = {
    get state() { return state; },
    get event() { return opt.event; },
    get solves() { return solves().slice(); },
    get scramble() { return curScramble; },
    get inspect() { return opt.inspect; },
    /* 三盲分段计时状态（验证脚本 / 调试用）：memoMarked = 是否已按空格标记记忆结束 */
    get memoMs() { return memoMs; },
    get memoMarked() { return memoMarked; },
    get mapOpen() { return !!(els.mapModal && !els.mapModal.hidden); },
    get exportMenuOpen() { return !!(els.exportMenu && !els.exportMenu.hidden); },
    press: press, release: release,
    /* 蓝牙计时器 / 智能魔方计时：由硬件事件驱动起停。
       与键盘 press/release 的区别：跳过「长按防误触」与观察倒计时——
       观察由实体计时器自己的宽限期处理；软件侧只负责被叫起停。 */
    btArm: function () {
      /* 手已放上计时器（HANDS_ON / GET_SET）：进入 ready，等 RUNNING */
      if (state === "idle" || state === "inspect") {
        clearTimeout(holdTimer); stopRaf(); toReady();
      }
      return state;
    },
    btStart: function () {
      /* RUNNING：确保 ready 后立即起表；已在计时则忽略（硬件可能重复推流） */
      if (state === "running") return "running";
      if (state === "idle" || state === "inspect") {
        clearTimeout(holdTimer); stopRaf(); toReady();
      }
      if (state !== "ready") return state;      /* confirm 等状态不抢现有流程 */
      startRun();
      return "running";
    },
    btStop: function () {
      /* STOPPED：停表并进入确认栏（+2/DNF 仍由用户判断，不自动确认） */
      if (state === "running") { stop(); return "confirm"; }
      return state;
    },
    openSettings: openSettings, closeSettings: closeSettings,
    setEvent: function (k) {
      opt.event = k; buildEvents(); applyEventUI();
      if (k === "bld") syncBldParamsUI();
      next(true); renderGroups();
    },
    get bld() { return curBld ? JSON.parse(JSON.stringify(curBld)) : null; },
    get bldParams() { return opt.bld ? JSON.parse(JSON.stringify(opt.bld)) : null; },
    get showAfter() { return !!(opt.bld && opt.bld.showAfter !== false); },
    get bldHidden() { return !!(els.bld && els.bld.hidden); },
    setBldParams: function (partial) {
      if (!opt.bld) opt.bld = defaultBld();
      for (var k in partial) if (Object.prototype.hasOwnProperty.call(partial, k)) opt.bld[k] = partial[k];
      syncBldParamsUI(); readBldParams();
      if (opt.event === "bld") computeBld();
      updateBldReveal();
      return curBld ? JSON.parse(JSON.stringify(curBld)) : null;
    },
    setInspect: setInspect,
    addSolve: function (ms, pen) {
      solves().unshift({ ms: ms, pen: pen || "", date: Date.now() });
      saveData(); renderGroups(); renderStrip(); renderList();
    },
    clear: function () {
      data["3x3"] = emptyBox(); data["2x2"] = emptyBox();
      saveData(); renderGroups(); renderStrip(); renderList();
    },
    stats: function () { return S.sessionStats(solves()); },
    openStats: openStats, closeStats: closeStats,
    exportPayload: function () { return { app: "mrcube-timer", version: 2, events: data }; },
    csTimerPayload: csTimerPayload,     /* csTimer TXT 导出的对象结构（测试用） */
    plainText: plainText,               /* 纯时间列表 TXT 内容（测试用） */
    parseImport: parseImport,
    mergeEvents: mergeEvents,
    /* 分组相关 */
    groups: function (k) {
      k = k || opt.event;
      var box = eventBox(k);
      return box.groups.map(function (g) {
        return { id: g.id, name: g.name, n: g.solves.length, cur: g.id === box.cur };
      });
    },
    solvesOf: function (k) { return allSolves(k).slice(); },
    curGroup: function (k) { var g = curGroup(k); return { id: g.id, name: g.name, n: g.solves.length }; },
    allSolves: function () { return allSolves(opt.event).slice(); },
    selectGroup: selectGroup, createGroup: createGroup, deleteGroup: deleteGroup,
    clearGroup: clearGroup,
    mergeTxt: function (txt) {          /* 解析并直接合并（csTimer 文件按猜测自动映射；测试用） */
      var p = parseImport(txt);
      if (!p) return -1;
      if (p.empty) return 0;
      if (p.groups) {
        var picks = [];
        EVENT_KEYS.forEach(function (k) {
          (p.groups[k] || []).forEach(function (g) { picks.push({ event: k, name: g.name, solves: g.solves }); });
        });
        return importSessions(picks).added;
      }
      if (!p.csTimer) return mergeEvents(p.events).added;
      var picks2 = [];
      p.csTimer.forEach(function (s) {
        if (s.guess) picks2.push({ event: s.guess, name: s.label, solves: s.solves });
      });
      return importSessions(picks2).added;
    },
    openMap: function (txt) {           /* 打开导入映射弹窗（测试用） */
      var p = parseImport(txt);
      if (!p || !p.csTimer) return false;
      openMapDialog(p.csTimer);
      return true;
    },
    mapRows: function () {
      var out = [];
      Array.prototype.forEach.call(els.mapRows.querySelectorAll(".tm-map__row"), function (row) {
        out.push({
          name: row.querySelector(".tm-map__name").textContent,
          tag: row.querySelector(".tm-map__tag").textContent,
          n: row.querySelector(".tm-map__n").textContent,
          value: row.querySelector(".tm-map__sel").value
        });
      });
      return out;
    },
    setMapChoice: function (i, ev) {
      var sel = els.mapRows.querySelectorAll(".tm-map__sel")[i];
      if (sel) { sel.value = ev; updateMapSum(); }
    },
    mapSum: function () { return els.mapSum.textContent; },
    confirmMap: confirmMapImport,
    toggleExportMenu: toggleExportMenu
  };

  /* 个性化设置（tools/timer/personal.js）的读写入口：它直接改 opt 并复用 saveOpt，
     因此个性化跟着 timer_options_v1 一起云同步 —— 不必新增 localStorage 键
     （新键必须进 LSProvider 同步清单，漏一个 = 该类数据永不进快照）。 */
  window.TimerOpt = {
    get: function () { return opt; },
    save: saveOpt,
    applyFontScale: applyFontScale
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
