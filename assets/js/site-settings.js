/*!
 * site-settings.js — 站点设置（主题 / 配色 / 玻璃外观 集中在一处）
 * ---------------------------------------------------------------
 * 原来三套设置各有一个入口，彼此独立：
 *   主题 → theme.js 的 .nav-theme-btn（导航右上）
 *   配色 → palette.js 劫持同一个按钮弹出的下拉面板
 *   玻璃 → glass-theme.js 的 .nav-glass-btn
 * 本文件把三者收拢成「一个组件、三个选项卡」：
 *   ① 主题    明暗三态（跟随系统 / 浅色 / 深色，写回 Theme）
 *   ② 配色    6 套方案卡片（写回 Palette）
 *   ③ 玻璃外观 开关 / 壁纸 / 常用滑杆（写回 GlassTheme，深度项走原面板）
 *
 * 挂载方式（由 site-nav.js 自动加载本文件，页面无需加 <script>）：
 *   <div data-site-settings="dialog">   导航「⚙ 站点设置」打开的模态框（自动创建）
 *   <div data-site-settings="inline">   主页内联「设置」板块
 *
 * 设计约束：不修改 theme.js / palette.js / glass-theme.js 的任何内部状态，
 * 一律通过它们对外的 window.Theme / Palette / GlassTheme 接口读写，
 * 所以三套 localStorage 键、首屏防闪逻辑、跨标签页同步都保持原样。
 */
(function () {
  'use strict';

  if (window.SiteSettings) return;

  var CSS_HREF = '/assets/css/site-settings.css';
  var TAB_KEY = 'mf_settings_tab';

  var MODES = [
    { v: 'auto',  name: '跟随系统' },
    { v: 'light', name: '浅色' },
    { v: 'dark',  name: '深色' }
  ];
  var WALLS = [
    { v: 'aurora',   name: '极光 A' },
    { v: 'aurora-b', name: '极光 B' },
    { v: 'none',     name: '纯色' },
    { v: 'image',    name: '我的图片' }
  ];
  var RANGES = [
    { k: 'blur',   name: '雾化',       min: 0, max: 48, unit: 'px' },
    { k: 'alpha',  name: '玻璃透明度', min: 0, max: 80, unit: '%'  },
    { k: 'hi',     name: '顶部高光',   min: 0, max: 80, unit: '%'  },
    { k: 'radius', name: '面板圆角',   min: 0, max: 24, unit: 'px' },
    { k: 'scrim',  name: '背景暗化',   min: 0, max: 80, unit: '%'  }
  ];
  var GEAR = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<circle cx="12" cy="12" r="3"></circle>' +
    '<path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>' +
    '</svg>';

  /* ---------------- 基础工具 ---------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function unitOf(k) {
    for (var i = 0; i < RANGES.length; i++) if (RANGES[i].k === k) return RANGES[i].unit;
    return '';
  }
  function show(v, unit) { return String(v) + (unit || ''); }

  function themeApi() { return window.Theme || null; }
  function paletteApi() { return window.Palette || null; }
  function glassApi() { return window.GlassTheme || null; }

  function paletteList() {
    var p = paletteApi();
    var l = p && p.list;
    return Array.isArray(l) ? l : [];
  }
  function curPalette() {
    var p = paletteApi();
    return (p && p.get && p.get()) || '';
  }
  function curMode() {
    var t = themeApi();
    return (t && t.get && t.get()) || 'auto';
  }
  function effMode() {
    var t = themeApi();
    if (t && t.mode) { try { return t.mode(); } catch (e) {} }
    return curMode() === 'light' ? 'light' : 'dark';
  }
  function glassState() {
    var g = glassApi();
    if (!g || !g.state) return null;
    try { return g.state(); } catch (e) { return null; }
  }
  /* 数值项（雾化/透明度/高光/圆角/暗化）是「深色」「浅色」各一套，
     存在 state.dark / state.light 里，顶层读不到，必须走档案。 */
  function glassProf() {
    var g = glassApi();
    if (!g) return null;
    if (g.profile) { try { return g.profile(); } catch (e) {} }
    var st = glassState();
    if (!st) return null;
    return effMode() === 'light' ? (st.light || {}) : (st.dark || {});
  }
  function setGlassNum(k, v) {
    var g = glassApi();
    if (!g) return;
    if (g.setProfile) { g.setProfile(k, v); return; }
    /* 退路：直接改当前明暗档位的整包档案 */
    if (!g.set || !g.state) return;
    var st = glassState();
    if (!st) return;
    var key = effMode() === 'light' ? 'light' : 'dark';
    var src = st[key] || {};
    var next = {};
    for (var p in src) if (Object.prototype.hasOwnProperty.call(src, p)) next[p] = src[p];
    next[k] = v;
    g.set(key, next);
  }

  /* ---------------- 结构 ---------------- */
  function tabsHTML() {
    return '<div class="sst-tabs" role="tablist" aria-label="设置分区">' +
      '<button type="button" class="sst-tab is-active" role="tab" data-sst-tab="theme">主题</button>' +
      '<button type="button" class="sst-tab" role="tab" data-sst-tab="palette">配色</button>' +
      '<button type="button" class="sst-tab" role="tab" data-sst-tab="glass">玻璃外观</button>' +
      '</div>';
  }

  function paneTheme() {
    var seg = '';
    for (var i = 0; i < MODES.length; i++) {
      seg += '<button type="button" class="seg__btn" data-sst-mode="' + MODES[i].v + '">' + MODES[i].name + '</button>';
    }
    return '<div class="sst-pane is-active" data-sst-pane="theme">' +
      '<div class="sst-row"><span class="sst-lab">明暗模式</span><span class="seg">' + seg + '</span></div>' +
      '<p class="sst-hint">当前：<b data-sst-curmode>—</b>。选「跟随系统」时，站点会跟随设备的深色 / 浅色偏好自动切换；' +
      '选「浅色」「深色」则固定不变。</p>' +
      '</div>';
  }

  function panePalette() {
    var list = paletteList();
    var cur = curPalette();
    var cards = '';
    for (var i = 0; i < list.length; i++) {
      var it = list[i] || {};
      cards += '<button type="button" class="sst-pal' + ((it.id || '') === cur ? ' is-active' : '') + '"' +
        ' data-sst-pal="' + esc(it.id || '') + '"' +
        ' style="--a:' + esc(it.pa || '#5B8DEF') + ';--b:' + esc(it.pb || '#A78BFA') + ';--c:' + esc(it.pc || '#0B0D14') + '">' +
        '<span class="sst-pal__sw" aria-hidden="true"></span>' +
        '<span class="sst-pal__nm">' + esc(it.name || '') + '</span>' +
        '<span class="sst-pal__ds">' + esc(it.desc || '') + '</span>' +
        '</button>';
    }
    var note = list.length
      ? '<p class="sst-hint">配色与明暗互相独立保存：换配色时会同时切到该方案推荐的明暗，' +
        '你也可以在上面单独再改明暗。</p>'
      : '<p class="sst-hint">配色方案模块未加载（本页没有引入 palette.js）。</p>';
    return '<div class="sst-pane" data-sst-pane="palette">' +
      '<div class="sst-pals">' + cards + '</div>' +
      note +
      '</div>';
  }

  function paneGlass() {
    var st = glassState();
    if (!st) {
      return '<div class="sst-pane" data-sst-pane="glass">' +
        '<p class="sst-hint">玻璃外观模块未加载（本页没有引入 glass-theme.js），所以这里没有可调的项。</p>' +
        '</div>';
    }

    var wallSeg = '';
    for (var i = 0; i < WALLS.length; i++) {
      wallSeg += '<button type="button" class="seg__btn" data-sst-wall="' + WALLS[i].v + '">' + WALLS[i].name + '</button>';
    }

    var sliders = '';
    var stp = glassProf() || {};
    for (var j = 0; j < RANGES.length; j++) {
      var r = RANGES[j];
      var v = typeof stp[r.k] === 'number' ? stp[r.k] : r.min;
      sliders += '<label class="sst-slider">' +
        '<span class="sst-lab">' + r.name + '</span>' +
        '<input type="range" min="' + r.min + '" max="' + r.max + '" step="1" value="' + v + '"' +
        ' data-sst-g="' + r.k + '" aria-label="' + r.name + '">' +
        '<span class="sst-slider__v" data-sst-gv="' + r.k + '">' + show(v, r.unit) + '</span>' +
        '</label>';
    }

    return '<div class="sst-pane' + (st.on ? '' : ' sst-glass-off') + '" data-sst-pane="glass">' +
      '<div class="sst-row"><span class="sst-lab">玻璃外观</span>' +
        '<span class="seg">' +
          '<button type="button" class="seg__btn" data-sst-glass-on="1">开启</button>' +
          '<button type="button" class="seg__btn" data-sst-glass-on="0">关闭</button>' +
        '</span></div>' +
      '<div class="sst-row"><span class="sst-lab">背景壁纸</span><span class="seg">' + wallSeg + '</span></div>' +
      sliders +
      '<div class="sst-row"><span class="sst-lab">更多</span>' +
        '<button type="button" class="sst-link" data-sst-more>背景图片 · 补雾化 · 保真度 →</button></div>' +
      '<p class="sst-hint">「开启 / 关闭」只管玻璃质感，与明暗、配色互不影响；' +
      '三项设置分别记在本机浏览器里，换设备不会同步。</p>' +
      '</div>';
  }

  function bodyHTML() {
    return '<div class="sst-body">' + paneTheme() + panePalette() + paneGlass() + '</div>';
  }

  function headHTML() {
    return '<div class="sst-head">' +
      '<span class="sst-head__icon" aria-hidden="true">' + GEAR + '</span>' +
      '<h2 class="sst-head__title" id="sstTitle">站点设置</h2>' +
      '<span class="sst-head__sub">主题 · 配色 · 玻璃外观</span>' +
      '<button type="button" class="sst-x" data-sst-close aria-label="关闭设置" title="关闭（Esc）">✕</button>' +
      '</div>';
  }

  /* ---------------- 状态同步 ---------------- */
  function syncRoot(root) {
    if (!root) return;

    /* 主题 */
    var m = curMode(), eff = effMode();
    all('[data-sst-mode]', root).forEach(function (b) {
      var on = b.getAttribute('data-sst-mode') === m;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var cm = $('[data-sst-curmode]', root);
    if (cm) {
      var mName = m === 'light' ? '浅色' : (m === 'dark' ? '深色' : '跟随系统');
      cm.textContent = mName + '（现在显示' + (eff === 'light' ? '浅色' : '深色') + '）';
    }

    /* 配色 */
    var cur = curPalette();
    all('[data-sst-pal]', root).forEach(function (b) {
      var on = (b.getAttribute('data-sst-pal') || '') === cur;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    /* 玻璃外观 */
    var st = glassState();
    if (!st) return;
    all('[data-sst-glass-on]', root).forEach(function (b) {
      var on = (b.getAttribute('data-sst-glass-on') === '1') === !!st.on;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    all('[data-sst-wall]', root).forEach(function (b) {
      var on = b.getAttribute('data-sst-wall') === (st.wall || 'aurora');
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    all('[data-sst-g]', root).forEach(function (inp) {
      var k = inp.getAttribute('data-sst-g');
      var stp = glassProf() || {};
      var v = typeof stp[k] === 'number' ? stp[k] : parseInt(inp.value, 10);
      if (document.activeElement !== inp) inp.value = v;
      var lab = $('[data-sst-gv="' + k + '"]', root);
      if (lab) lab.textContent = show(v, unitOf(k));
    });
    var pane = $('[data-sst-pane="glass"]', root);
    if (pane) pane.classList.toggle('sst-glass-off', !st.on);
  }

  function syncAll() {
    all('[data-site-settings]').forEach(function (root) {
      if (root.getAttribute('data-sst-built') === '1') syncRoot(root);
    });
  }

  /* ---------------- 选项卡 ---------------- */
  function switchTab(btn, persist) {
    var root = btn.closest('[data-site-settings]');
    if (!root) return;
    var name = btn.getAttribute('data-sst-tab');
    all('[data-sst-tab]', root).forEach(function (b) {
      var on = b === btn;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    all('[data-sst-pane]', root).forEach(function (p) {
      p.classList.toggle('is-active', p.getAttribute('data-sst-pane') === name);
    });
    if (persist !== false) {
      try { sessionStorage.setItem(TAB_KEY, name); } catch (e) {}
    }
  }

  function restoreTab(root) {
    var want = '';
    try { want = sessionStorage.getItem(TAB_KEY) || ''; } catch (e) {}
    if (!want) return;
    var btn = $('[data-sst-tab="' + want + '"]', root);
    if (btn) switchTab(btn, false);
  }

  /* ---------------- 交互 ---------------- */
  function onRootClick(e) {
    var t = e.target;
    if (!t || !t.closest) return;

    var tab = t.closest('[data-sst-tab]');
    if (tab) { e.preventDefault(); switchTab(tab); return; }

    if (t.closest('[data-sst-close]')) { e.preventDefault(); close(); return; }

    var mb = t.closest('[data-sst-mode]');
    if (mb) {
      e.preventDefault();
      var ta = themeApi();
      if (ta && ta.set) ta.set(mb.getAttribute('data-sst-mode'));
      syncAll();
      return;
    }

    var pc = t.closest('[data-sst-pal]');
    if (pc) {
      e.preventDefault();
      var pa = paletteApi();
      if (pa && pa.set) pa.set(pc.getAttribute('data-sst-pal') || '');
      syncAll();
      return;
    }

    var go = t.closest('[data-sst-glass-on]');
    if (go) {
      e.preventDefault();
      var ga1 = glassApi();
      if (ga1 && ga1.enable) ga1.enable(go.getAttribute('data-sst-glass-on') === '1');
      syncAll();
      return;
    }

    var wb = t.closest('[data-sst-wall]');
    if (wb) {
      e.preventDefault();
      var ga2 = glassApi();
      if (ga2 && ga2.set) ga2.set('wall', wb.getAttribute('data-sst-wall'));
      syncAll();
      return;
    }

    if (t.closest('[data-sst-more]')) {
      e.preventDefault();
      openAdvanced();
    }
  }

  function onRootInput(e) {
    var inp = e.target;
    if (!inp || !inp.closest) return;
    var hit = inp.closest('[data-sst-g]');
    if (!hit) return;
    var k = hit.getAttribute('data-sst-g');
    var v = parseInt(hit.value, 10);
    if (isNaN(v)) return;

    var root = hit.closest('[data-site-settings]');
    var lab = root && $('[data-sst-gv="' + k + '"]', root);
    if (lab) lab.textContent = show(v, unitOf(k));

    var g = glassApi();
    if (!g || (!g.set && !g.setProfile)) return;
    var st = glassState();
    if (st && !st.on && g.enable) g.enable(true);   /* 拖动细分项 = 想看效果，顺手打开玻璃 */
    setGlassNum(k, v);
    if (root) syncRoot(root);
  }

  function bindRoot(root) {
    root.addEventListener('click', onRootClick);
    root.addEventListener('input', onRootInput);
    root.addEventListener('change', onRootInput);
  }

  /* ---------------- 模态框 ---------------- */
  var modal = null;
  var lastFocus = null;

  function ensureCSS() {
    if (document.querySelector('link[data-site-settings-css]')) return;
    var l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = CSS_HREF;
    l.setAttribute('data-site-settings-css', '');
    document.head.appendChild(l);
  }

  function buildDialog() {
    var host = $('[data-site-settings="dialog"]');
    if (!host) {
      host = document.createElement('div');
      host.setAttribute('data-site-settings', 'dialog');
      document.body.appendChild(host);
    }
    if (host.getAttribute('data-sst-built') === '1') {
      modal = $('.sst-modal', host);
      return modal;
    }
    host.innerHTML =
      '<div class="sst-modal" hidden role="dialog" aria-modal="true" aria-labelledby="sstTitle">' +
        '<div class="sst-modal__mask" data-sst-close></div>' +
        '<div class="sst-modal__panel" role="document">' +
          headHTML() + tabsHTML() + bodyHTML() +
        '</div>' +
      '</div>';
    host.setAttribute('data-sst-built', '1');
    bindRoot(host);
    restoreTab(host);
    modal = $('.sst-modal', host);
    return modal;
  }

  function onKey(e) {
    if (!modal || modal.hasAttribute('hidden')) return;
    if (e.key === 'Escape' || e.keyCode === 27) {
      e.preventDefault();
      close();
      return;
    }
    if (e.key !== 'Tab' && e.keyCode !== 9) return;
    /* 极简焦点陷阱：Tab 不跑出弹窗 */
    var panel = $('.sst-modal__panel', modal);
    if (!panel) return;
    var f = all('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])', panel)
      .filter(function (el) { return el.offsetParent !== null; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  function open() {
    buildDialog();
    if (!modal || !modal.hasAttribute('hidden')) return;
    lastFocus = document.activeElement;
    modal.removeAttribute('hidden');
    document.body.classList.add('sst-lock');
    syncAll();
    var x = $('.sst-x', modal);
    if (x && x.focus) { try { x.focus({ preventScroll: true }); } catch (e) { x.focus(); } }
    document.addEventListener('keydown', onKey, true);
  }

  function close() {
    if (!modal || modal.hasAttribute('hidden')) return;
    modal.setAttribute('hidden', '');
    document.body.classList.remove('sst-lock');
    document.removeEventListener('keydown', onKey, true);
    if (lastFocus && lastFocus.focus && document.contains(lastFocus)) {
      try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
    }
    lastFocus = null;
  }

  function toggle() {
    if (modal && !modal.hasAttribute('hidden')) close();
    else open();
  }

  /* 深度项（背景图片 / 补雾化 / 保真度）仍在原来的玻璃面板里，跳过去即可 */
  function openAdvanced() {
    var g = glassApi();
    if (!g || !g.open) return;
    close();
    window.setTimeout(function () {
      try { g.open(); } catch (e) {}
    }, 180);
  }

  /* ---------------- 主页内联挂载 ---------------- */
  function mountInline() {
    all('[data-site-settings="inline"]').forEach(function (host) {
      if (host.getAttribute('data-sst-built') === '1') return;
      host.innerHTML = '<div class="sst-inline">' + tabsHTML() + bodyHTML() + '</div>';
      host.setAttribute('data-sst-built', '1');
      bindRoot(host);
      restoreTab(host);
    });
  }

  /* ---------------- 导航入口 ---------------- */
  function injectNavButton() {
    var nav = document.getElementById('siteNav');
    if (!nav) return false;
    var inner = nav.querySelector('.nav-inner');
    if (!inner) return false;
    if (inner.querySelector('.nav-settings-btn')) return true;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'nav-settings-btn';
    b.id = 'navSettingsBtn';
    b.setAttribute('aria-label', '站点设置');
    b.setAttribute('title', '站点设置');
    b.innerHTML = GEAR;
    b.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      open();
    });
    inner.appendChild(b);
    return true;
  }

  function watchNav() {
    if (injectNavButton()) return;
    /* site-nav.js 异步注入导航，这里轮询 + 监听，谁先成功算谁 */
    var tries = 0;
    var iv = window.setInterval(function () {
      tries += 1;
      if (injectNavButton() || tries > 40) window.clearInterval(iv);
    }, 150);
    if ('MutationObserver' in window) {
      var mo = new MutationObserver(function () {
        if (injectNavButton()) mo.disconnect();
      });
      var host = document.getElementById('siteNav') || document.body;
      try { mo.observe(host, { childList: true, subtree: true }); } catch (e) {}
      window.setTimeout(function () { try { mo.disconnect(); } catch (e) {} }, 8000);
    }
  }

  /* ---------------- 外部状态变化 → 同步 UI ---------------- */
  var syncTimer = 0;
  function scheduleSync() {
    if (syncTimer) return;
    syncTimer = window.setTimeout(function () {
      syncTimer = 0;
      syncAll();
    }, 60);
  }

  function watchAttrs() {
    if (!('MutationObserver' in window)) return;
    try {
      new MutationObserver(scheduleSync).observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-theme', 'data-palette', 'data-glass', 'data-g-wall', 'data-theme-pref']
      });
    } catch (e) {}
    window.addEventListener('storage', scheduleSync);
  }

  /* ---------------- 启动 ---------------- */
  function boot() {
    ensureCSS();
    mountInline();
    buildDialog();
    syncAll();
    watchNav();
    watchAttrs();
  }

  window.SiteSettings = {
    open: open,
    close: close,
    toggle: toggle,
    mount: function () { mountInline(); },
    refresh: syncAll
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
