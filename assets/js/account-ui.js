/* =============================================================
 * account-ui.js — 导航账号位 + 账号面板（自注入样式，无需改页面 CSS）
 * -------------------------------------------------------------
 * 依赖（由 sync-boot.js 按序加载）：cloud-store / account / cb-config / cb-auth / cb-store / sync-engine
 * 行为：
 *   · 导航 .nav-inner 内追加「账号」按钮（未登录=登录 / 已登录=手机号或 @login + 状态点）
 *   · 点击打开面板：
 *       - 主方式：手机号 或 邮箱 + 验证码（注册即登录，无需记密码）
 *         默认邮箱（零短信成本），可切到手机号
 *       - 高级折叠：GitHub 仓库手动开通（作者自用/备用通道）
 *   · 若页面无导航，降级为右下角浮动按钮，保证入口可达
 * ============================================================= */
(function (global) {
  'use strict';
  var AC = function () { return global.Account; };
  var CB = function () { return global.CBAuth; };
  var SE = function () { return global.SyncEngine; };

  var STYLE_ID = 'acct-ui-style';
  var CSS = [
    '.acct-chip{display:inline-flex;align-items:center;gap:6px;margin-left:10px;padding:6px 12px;',
    'font:inherit;font-size:13px;line-height:1;color:var(--fg-2);background:var(--surface-2);',
    'border:1px solid var(--line-2);border-radius:0;cursor:pointer;white-space:nowrap}',
    '.acct-chip:hover{color:var(--on-brand);background:var(--brand);border-color:var(--brand)}',
    '.acct-dot{width:7px;height:7px;flex:0 0 auto;background:var(--fg-3)}',
    '.acct-dot.is-ok{background:var(--green)}',
    '.acct-dot.is-sync{background:var(--amber)}',
    '.acct-dot.is-err{background:var(--red)}',
    /* 手机端顶栏：账号按钮 52×27 拇指按不准，撑到 34px 高且不参与 flex 压缩
       （2026-11-08 实测 360px 宽下被 logo 挤成 52×27） */
    '@media (max-width:1024px){.acct-chip{flex:0 0 auto;min-height:34px;padding:0 12px}}',
    '.acct-fab{position:fixed;right:14px;bottom:14px;z-index:60;padding:9px 14px;font:inherit;font-size:13px;',
    'color:var(--on-brand);background:var(--brand);border:1px solid var(--brand);border-radius:0;cursor:pointer}',
    '.acct-mask{position:fixed;inset:0;z-index:100;background:rgba(0,0,0,.55);display:flex;',
    'align-items:center;justify-content:center;padding:16px}',
    '.acct-modal{position:relative;width:100%;max-width:520px;max-height:86vh;overflow:auto;background:var(--surface);',
    'border:1px solid var(--line);border-radius:0;padding:20px;color:var(--fg)}',
    '.acct-modal h3{margin:0 0 6px;padding-right:32px;font-size:17px}',
    '.acct-x{position:absolute;top:12px;right:12px;width:26px;height:26px;padding:0;font:inherit;font-size:16px;',
    'line-height:1;color:var(--fg-3);background:none;border:1px solid transparent;border-radius:0;cursor:pointer}',
    '.acct-x:hover{color:var(--fg);background:var(--surface-2);border-color:var(--line-2)}',
    '.acct-modal .sub{color:var(--fg-3);font-size:12.5px;margin-bottom:14px;line-height:1.6}',
    '.acct-modal .sub a{color:var(--brand)}',
    '.acct-sec{border-top:1px solid var(--line);margin-top:14px;padding-top:14px}',
    '.acct-sec h4{margin:0 0 8px;font-size:14px}',
    '.acct-f{display:block;margin-bottom:9px;font-size:12.5px;color:var(--fg-2)}',
    '.acct-f input{display:block;width:100%;margin-top:4px;padding:9px 10px;font:inherit;font-size:14px;',
    'color:var(--fg);background:var(--surface-2);border:1px solid var(--line-2);border-radius:0}',
    '.acct-f input:focus{outline:none;border-color:var(--brand)}',
    '.acct-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}',
    '.acct-code-row{display:flex;gap:8px;align-items:stretch}',
    '.acct-code-row input{flex:1 1 auto;min-width:0}',
    '.acct-code-row button{flex:0 0 auto;white-space:nowrap}',
    '.acct-btn{padding:9px 14px;font:inherit;font-size:13px;cursor:pointer;border-radius:0;',
    'background:var(--brand);color:var(--on-brand);border:1px solid var(--brand)}',
    '.acct-btn:hover{filter:brightness(1.08)}',
    '.acct-btn.ghost{background:var(--surface-2);color:var(--fg-2);border:1px solid var(--line-2)}',
    '.acct-btn.ghost:hover{color:var(--on-brand);background:var(--brand);border-color:var(--brand)}',
    '.acct-btn.danger{background:transparent;color:var(--red);border:1px solid var(--red)}',
    '.acct-btn:disabled{opacity:.5;cursor:default;filter:none}',
    '.acct-msg{margin-top:10px;font-size:12.5px;color:var(--fg-3);line-height:1.6}',
    '.acct-msg.err{color:var(--red)}.acct-msg.ok{color:var(--green)}',
    '.acct-net{display:flex;align-items:flex-start;gap:8px;margin:10px 0 2px;padding:9px 11px;',
    'font-size:12.5px;line-height:1.6;color:var(--amber);background:var(--surface-2);border-left:3px solid var(--amber)}',
    '.acct-net span{flex:1 1 auto}',
    '.acct-net[hidden]{display:none}',   /* 显式 display 会盖掉 [hidden]，必须补这一条 */
    '.acct-code{font-size:26px;font-weight:700;letter-spacing:3px;text-align:center;padding:12px;',
    'background:var(--surface-2);border:1px dashed var(--line-2);margin:8px 0}',
    '.acct-scope{display:flex;align-items:center;gap:8px;padding:7px 0;font-size:13px;border-bottom:1px solid var(--line)}',
    '.acct-scope:last-child{border-bottom:none}',
    '.acct-scope .nm{flex:1 1 auto}',
    '.acct-scope .tm{font-size:11.5px;color:var(--fg-3)}',
    '.acct-backend{display:inline-block;margin-bottom:8px;padding:2px 8px;font-size:11.5px;',
    'color:var(--fg-3);border:1px solid var(--line-2);background:var(--surface-2)}',
    '.acct-uid{font-family:ui-monospace,Consolas,monospace;font-size:11px;color:var(--fg-3);',
    'word-break:break-all;user-select:all;cursor:text}',
    '.acct-fold{border-top:1px solid var(--line);margin-top:14px;padding-top:12px}',
    '.acct-fold>summary{cursor:pointer;font-size:13px;color:var(--fg-2);list-style:none}',
    '.acct-fold>summary::-webkit-details-marker{display:none}',
    '.acct-fold>summary::before{content:"▸ ";color:var(--fg-3)}',
    '.acct-fold[open]>summary::before{content:"▾ "}',
    '.acct-tabs{display:flex;gap:0;margin:2px 0 12px;border:1px solid var(--line-2)}',
    '.acct-tab{flex:1 1 0;padding:9px 8px;font:inherit;font-size:13px;cursor:pointer;text-align:center;',
    'background:var(--surface-2);color:var(--fg-2);border:none;border-right:1px solid var(--line-2)}',
    '.acct-tab:last-child{border-right:none}',
    '.acct-tab.is-on{background:var(--brand);color:var(--on-brand)}',
    '.acct-tab small{display:block;margin-top:2px;font-size:10.5px;opacity:.75}',
    '.acct-tip{font-size:12px;color:var(--fg-3);line-height:1.6;margin:-4px 0 8px}',
    '.acct-pri{width:100%;margin-top:2px}',
    '.acct-links{display:flex;justify-content:center;gap:20px;flex-wrap:wrap;margin-top:16px}',
    '.acct-link{background:none;border:none;color:var(--brand);cursor:pointer;font:inherit;font-size:12.5px;padding:2px 0}',
    '.acct-link:hover{text-decoration:underline}',
    '.acct-link.danger{color:var(--red)}',
    '.acct-row--split{display:grid;grid-template-columns:1fr 1fr;gap:8px}',
    '.acct-row--split .acct-btn{padding:9px 8px;font-size:12.5px;text-align:center}',
    '.acct-syncbar{display:flex;align-items:center;gap:8px;padding:9px 11px;font-size:13px;line-height:1.4;margin-bottom:12px;border:1px solid var(--line-2);border-left:3px solid var(--fg-3);background:var(--surface-2)}',
    '.acct-syncbar.is-ok{border-left-color:var(--green)}',
    '.acct-syncbar.is-sync{border-left-color:var(--amber)}',
    '.acct-syncbar.is-err{border-left-color:var(--red)}',
    '.acct-syncbar.is-warn{border-left-color:var(--amber)}',
    '.acct-syncbar .txt{flex:1 1 auto;color:var(--fg-2)}',
    '.acct-syncbar.is-err .txt{color:var(--red)}',
    '.acct-syncbar.is-ok .txt{color:var(--green)}',
    '.acct-result{margin-top:10px;font-size:12.5px;line-height:1.55;color:var(--fg-2)}',
    '.acct-result.ok{color:var(--green)}',
    '.acct-result.err{color:var(--red)}',
    '.acct-badge{display:inline-block;padding:1px 7px;font-size:11px;line-height:1.6;background:var(--surface-2);border:1px solid var(--line-2);color:var(--fg-3);margin-left:6px}',
    '.acct-badge.downloaded{color:var(--green);border-color:var(--green)}',
    '.acct-badge.uploaded{color:var(--brand);border-color:var(--brand)}',
    '.acct-badge.remotekept{color:var(--amber);border-color:var(--amber)}',
    '.acct-badge.uptodate{color:var(--fg-3)}',
    '.acct-badge.error{color:var(--red);border-color:var(--red)}',
    '.acct-tip.warn{color:var(--amber)}',
    '.acct-fold.danger{margin-top:12px}',
    '.acct-fold.danger>summary{color:var(--red)}',
    '.acct-sec[hidden],.acct-result[hidden]{display:none}'
  ].join('\n');

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var s = document.createElement('style');
    s.id = STYLE_ID; s.textContent = CSS;
    document.head.appendChild(s);
  }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ago(ts) {
    if (!ts) return '从未同步';
    var d = Date.now() - ts;
    if (d < 60000) return '刚刚';
    if (d < 3600000) return Math.floor(d / 60000) + ' 分钟前';
    if (d < 86400000) return Math.floor(d / 3600000) + ' 小时前';
    return new Date(ts).toLocaleString();
  }
  /** 13812345678 → 138****5678 */
  function maskPhone(p) {
    p = String(p || '').replace(/^\+86/, '');
    if (p.length < 7) return p;
    return p.slice(0, 3) + '****' + p.slice(-4);
  }
  /** tester@qq.com → te***@qq.com */
  function maskEmail(e) {
    e = String(e || '');
    var i = e.indexOf('@');
    if (i < 2) return e;
    var name = e.slice(0, i), dom = e.slice(i);
    return name.slice(0, 2) + '***' + dom;
  }
  /** 已登录时显示的账号名（优先手机号，其次邮箱） */
  function accountName(u) {
    u = u || {};
    if (u.phone) return maskPhone(u.phone);
    if (u.email) return maskEmail(u.email);
    return '我的账号';
  }

  /* ---------------- 面板 ---------------- */
  var mask = null;
  var cdTimer = null;      // 验证码倒计时
  var cdLeft = 0;
  var loginMode = 'otp';   // 登录方式：otp 验证码 | pwd 密码

  function closePanel() { if (mask) { mask.remove(); mask = null; } }

  function openPanel() {
    closePanel();
    mask = document.createElement('div');
    mask.className = 'acct-mask';
    mask.innerHTML = '<div class="acct-modal" role="dialog" aria-modal="true" aria-label="账号与同步">' +
      '<button class="acct-x" id="acClose" type="button" aria-label="关闭">×</button>' +
      '<div class="acct-body"></div></div>';
    mask.addEventListener('click', function (e) { if (e.target === mask) closePanel(); });
    document.body.appendChild(mask);
    var xBtn = mask.querySelector('#acClose');
    if (xBtn) xBtn.addEventListener('click', closePanel);
    renderPanel();

    var off1 = SE() && SE().onStatus ? SE().onStatus(function () { refreshSyncPanel(); }) : function () {};
    var off2 = function () { refreshSyncPanel(); };
    if (AC() && AC().onChange) AC().onChange(off2);
    if (CB() && CB().onChange) CB().onChange(off2);
    var obs = new MutationObserver(function () { if (!mask) { off1(); try { obs.disconnect(); } catch (e) {} } });
    try { obs.observe(document.body, { childList: true }); } catch (e) {}
  }

  function msg(m, text, cls) {
    var e = m.querySelector('#acMsg');
    if (!e) return;
    e.className = 'acct-msg ' + (cls || '');
    e.textContent = text || '';
  }

  /* 轻量刷新：仅更新状态条与各数据项，不重建整个面板（保留结果提示与按钮状态） */
  function refreshSyncPanel() {
    if (!mask) return;
    var m = mask.querySelector('.acct-body') || mask.querySelector('.acct-modal');
    if (!m) return;
    updateBar(m, overallStatus());
    renderScopes(m);
  }

  /* 状态条：一眼看结果 */
  function updateBar(m, ov) {
    var bar = m.querySelector('#acBar');
    if (!bar) return;
    bar.className = 'acct-syncbar ' + ov.cls;
    var t = bar.querySelector('.txt'); if (t) t.textContent = ov.text;
    var d = bar.querySelector('.acct-dot'); if (d) d.className = 'acct-dot ' + ov.cls;
  }

  /* 本页同步数据项：没有就不占位（状态条已说明"本页暂无需要同步的数据"） */
  function renderScopes(m) {
    var rows = statusRows();
    var sec = m.querySelector('#acScopeSec');
    var list = m.querySelector('#acScopeList');
    if (list) list.innerHTML = rows;
    if (sec) sec.hidden = !rows;
  }

  function statusRows() {
    var S = SE();
    var status = (S && S.status) ? S.status() : {};
    var badgeMap = { downloaded: '已下载', uploaded: '已上传', 'uploaded-new': '已上传', remotekept: '保留云端', emptykept: '保留数据', uptodate: '已是最新', error: '出错', skipped: '' };
    return Object.keys(status).map(function (id) {
      var s = status[id] || {};
      var cls = s.state === 'syncing' ? 'is-sync' : s.state === 'error' ? 'is-err' : (s.lastTs ? 'is-ok' : '');
      var res = s.result || {};
      var badge = res.kind ? '<span class="acct-badge ' + res.kind + '">' + (badgeMap[res.kind] || '') + '</span>' : '';
      var txt = s.state === 'syncing' ? '同步中…' : s.state === 'error' ? ('出错：' + (s.error || '')) : ago(s.lastTs);
      return '<div class="acct-scope"><span class="acct-dot ' + cls + '"></span>' +
        '<span class="nm">' + esc(s.label || id) + '</span>' + badge +
        '<span class="tm">' + esc(txt) + '</span></div>';
    }).join('');
  }

  function overallStatus() {
    var S = SE();
    var st = (S && S.status) ? S.status() : {};
    var keys = Object.keys(st);
    if (!keys.length) return { cls: '', text: '本页暂无需要同步的数据' };
    var anyErr = false, anySync = false, anyTs = 0, anyResult = null, anyResultAt = 0;
    keys.forEach(function (id) {
      var s = st[id] || {};
      if (s.state === 'error') anyErr = true;
      if (s.state === 'syncing') anySync = true;
      if (s.lastTs) anyTs = Math.max(anyTs, s.lastTs);
      if (s.result && s.result.at > anyResultAt) { anyResultAt = s.result.at; anyResult = s.result; }
    });
    if (anySync) return { cls: 'is-sync', text: '正在同步…' };
    if (anyErr) return { cls: 'is-err', text: '同步出错，点按钮重试' };
    if (anyResult) {
      var map = {
        downloaded: '已从云端更新到本机',
        uploaded: '已把本机备份到云端',
        'uploaded-new': '已把本机备份到云端（首次）',
        remotekept: '云端数据较新，已保留云端（本机未覆盖）',
        emptykept: '检测到一侧数据为空，已保留有数据的一方',
        uptodate: '本机与云端均已是最新',
        error: '上次同步出错，请重试'
      };
      return { cls: anyResult.kind === 'error' ? 'is-err' : 'is-ok', text: (map[anyResult.kind] || '已同步') + ' · ' + ago(anyResult.at) };
    }
    if (anyTs) return { cls: 'is-ok', text: '已同步（' + ago(anyTs) + '）' };
    return { cls: '', text: '本页暂无需要同步的数据' };
  }

  function renderPanel() {
    if (!mask) return;
    var m = mask.querySelector('.acct-body');
    if (!m) return;
    var A = AC(), C = CB();

    /* 已登录视图共用的「状态条 + 同步按钮 + 结果 + 数据项」区块 */
    function syncBlock(ov) {
      return '<div class="acct-syncbar ' + ov.cls + '" id="acBar"><span class="acct-dot ' + ov.cls + '"></span><span class="txt">' + esc(ov.text) + '</span></div>' +
        '<button class="acct-btn acct-pri" id="acSync">立即同步（双向）</button>' +
        '<div class="acct-row acct-row--split">' +
          '<button class="acct-btn ghost" id="acDown">↓ 从云端下载到本机</button>' +
          '<button class="acct-btn ghost" id="acUp">↑ 把本机备份到云端</button>' +
        '</div>' +
        '<div class="acct-result" id="acResult" hidden></div>' +
        '<div class="acct-sec" id="acScopeSec" hidden><h4>本页同步数据</h4><div id="acScopeList"></div></div>';
    }

    // ① Supabase 账号已登录
    if (C && C.isLoggedIn()) {
      var u = C.get().user || {};
      var be = (SE() && SE().backend) ? SE().backend() : '';
      m.innerHTML =
        '<h3>' + esc(accountName(u)) + '</h3>' +
        '<div class="acct-backend">已登录 · 云端：' + (be === 'supabase' ? 'Supabase' : 'GitHub 仓库') + '</div>' +
        syncBlock(overallStatus()) +
        '<details class="acct-fold"><summary>登录密码</summary>' +
          '<div class="acct-tip">设置密码后，换设备可直接「邮箱 + 密码」登录，免收验证码。</div>' +
          '<label class="acct-f">新密码<input id="acNewPwd" type="password" autocomplete="new-password" placeholder="至少 6 位"></label>' +
          '<label class="acct-f">确认新密码<input id="acNewPwd2" type="password" autocomplete="new-password" placeholder="再输一次"></label>' +
          '<div class="acct-row"><button class="acct-btn ghost" id="acSetPwd">设置 / 修改密码</button></div>' +
        '</details>' +
        '<details class="acct-fold danger"><summary>高级 / 危险操作</summary>' +
          '<div class="acct-tip warn">仅当你确定要用本机数据替换云端时使用。此操作会丢失云端中比本机更新的数据，且无法恢复。</div>' +
          '<div class="acct-row"><button class="acct-btn danger" id="acForceDown">用云端覆盖本机（丢失本机较新数据）</button></div>' +
          '<div class="acct-row"><button class="acct-btn danger" id="acForceUp">用本机覆盖云端（丢失云端较新数据）</button></div>' +
          '<div class="acct-uid">UID：' + esc(u.uid || '') + '　（管理员配置需要它）</div>' +
        '</details>' +
        '<div class="acct-links"><button class="acct-link danger" id="acOut">退出登录</button></div>' +
        '<div class="acct-msg" id="acMsg"></div>';
      renderScopes(m);
      wireLogged(m, 'cb');
      return;
    }

    // ② GitHub 账号已登录（旧通道）
    if (A && A.isLoggedIn()) {
      var st = A.get();
      m.innerHTML =
        '<h3>已登录 @' + esc(st.login || st.owner) + '</h3>' +
        '<div class="acct-backend">云端：GitHub 仓库 ' + esc(st.owner) + '/' + esc(st.repo) + '</div>' +
        syncBlock(overallStatus()) +
        '<details class="acct-fold danger"><summary>高级 / 危险操作</summary>' +
          '<div class="acct-tip warn">仅当你确定要用本机数据替换云端时使用。此操作会丢失云端中比本机更新的数据，且无法恢复。</div>' +
          '<div class="acct-row"><button class="acct-btn danger" id="acForceDown">用云端覆盖本机（丢失本机较新数据）</button></div>' +
          '<div class="acct-row"><button class="acct-btn danger" id="acForceUp">用本机覆盖云端</button></div>' +
          '<div class="acct-tip">这是备用同步通道（GitHub 仓库）。推荐改用手机号 / 邮箱登录，更方便。</div>' +
        '</details>' +
        '<div class="acct-links"><button class="acct-link danger" id="acOut">退出登录</button></div>' +
        '<div class="acct-msg" id="acMsg"></div>';
      renderScopes(m);
      wireLogged(m, 'gh');
      return;
    }

    // ③ 未登录：单字段「手机号或邮箱」+ 验证码，登录即注册；密码登录为次级入口
    var cbOk = !!(C && C.configured());
    var head = '<h3>登录 / 注册</h3>' +
      '<div class="sub">输入<b>手机号或邮箱</b>，收验证码即可登录；未注册将自动创建账号，<b>登录即注册</b>。</div>';

    var errBox = '<div class="acct-sec"><div class="acct-msg err">账号登录尚未开通：需要在 assets/js/cb-config.js 填入 Supabase 的 supabaseUrl 与 anonKey。</div></div>';

    /* 连通性提示条：登录前先探一次登录服务，连不上就提前讲清楚（只是提示，不阻塞登录） */
    var netStrip = cbOk ? '<div class="acct-net" id="acNet" hidden></div>' : '';

    var otpBody = cbOk
      ? '<label class="acct-f">手机号或邮箱' +
        '<input id="acAccount" type="text" inputmode="email" autocomplete="username" placeholder="请输入手机号或邮箱"></label>' +
        '<label class="acct-f">验证码' +
        '<div class="acct-code-row"><input id="acOtp" inputmode="numeric" maxlength="10" placeholder="请输入验证码">' +
        '<button class="acct-btn ghost" id="acSend" type="button">获取验证码</button></div></label>' +
        '<button class="acct-btn acct-pri" id="acLogin">登录 / 注册</button>'
      : errBox;

    var pwdBody = cbOk
      ? '<label class="acct-f">邮箱' +
        '<input id="acAccount" type="email" autocomplete="username" placeholder="请输入邮箱"></label>' +
        '<label class="acct-f">密码' +
        '<input id="acPwd" type="password" autocomplete="current-password" placeholder="请输入密码"></label>' +
        '<button class="acct-btn acct-pri" id="acLoginPwd">登录</button>' +
        '<div class="acct-links"><button class="acct-link" id="acResetPwd" type="button">忘记密码？发重置邮件</button></div>'
      : errBox;

    var bottomLinks = '<div class="acct-links">' +
      (loginMode === 'otp'
        ? '<button class="acct-link" id="acToPwd" type="button">使用密码登录 ›</button>'
        : '<button class="acct-link" id="acToOtp" type="button">‹ 使用验证码登录</button>') +
      '</div>';

    var ghFold = '<details class="acct-fold"><summary>其他登录方式（GitHub 备用）</summary>' +
      '<div style="margin-top:10px">' +
      '<label class="acct-f">GitHub 用户名<input id="acOwner" placeholder="如 mrcubessr" value="' + esc(A && A.get ? A.get().owner : '') + '"></label>' +
      '<label class="acct-f">同步仓库<input id="acRepo" value="' + esc((A && A.get && A.get().repo) || 'mrcubessr-site-sync') + '"></label>' +
      '<label class="acct-f">访问令牌<input id="acToken" type="password" placeholder="ghp_ / github_pat_..."></label>' +
      '<div class="acct-row"><button class="acct-btn ghost" id="acManual">连接并开通</button></div>' +
      '<div class="acct-msg">仓库需先在 GitHub 建好，令牌权限选 Contents: Read and write。</div>' +
      '</div></details>';

    var troubleFold = cbOk
      ? '<details class="acct-fold"><summary>换设备登录不上？点这里排障</summary>' +
        '<div style="margin-top:10px">' +
        '<div class="acct-tip">① 同一账号在任何设备都能登录；新设备没有旧设备的登录状态是正常的。<br>' +
        '② 收不到验证码：先查垃圾箱；Supabase 免费邮件每小时限 2 封，等一会儿再发。<br>' +
        '③ 若原来只用验证码、没设过密码：在原设备登录 → 账号面板 →「登录密码」里设置一次，之后新设备可直接用邮箱 + 密码。<br>' +
        '④ 还不行就用下面的「通道」切换：直连不通走代理，代理不通走直连。</div>' +
        '<div class="acct-row">' +
        '<button class="acct-btn ghost" data-bm="auto" type="button">自动</button>' +
        '<button class="acct-btn ghost" data-bm="direct" type="button">只走直连</button>' +
        '<button class="acct-btn ghost" data-bm="proxy" type="button">只走代理</button>' +
        '</div>' +
        '<div class="acct-tip" id="acBaseInfo"></div>' +
        '<div class="acct-row"><button class="acct-btn ghost" id="acDiag" type="button">复制诊断信息</button></div>' +
        '</div></details>'
      : '';

    m.innerHTML = head + netStrip + (loginMode === 'pwd' ? pwdBody : otpBody) + bottomLinks +
      troubleFold + ghFold + '<div class="acct-msg" id="acMsg"></div>';
    if (cbOk) {
      if (loginMode === 'pwd') wirePwd(m); else wireOtp(m);
      wireMode(m); runNetProbe(m); wireTrouble(m);
    }
    wireGithub(m);
  }

  /* 登录前连通性自检：不通就提前提示，并给"重新检测"。
     只提示不拦截 —— 探测本身也可能因网络抖动误报，不能让提示挡住登录。 */
  function runNetProbe(m) {
    var C = CB();
    var box = m.querySelector('#acNet');
    if (!box || !C || typeof C.probe !== 'function') return;

    function paint(txt, retryLabel) {
      box.hidden = false;
      box.innerHTML = '<span>' + esc(txt) + '</span>' +
        (retryLabel ? '<button class="acct-link" id="acNetRetry" type="button">' + esc(retryLabel) + '</button>' : '');
      var b = box.querySelector('#acNetRetry');
      if (b) b.onclick = function () { box.hidden = true; runNetProbe(m); };
    }

    box.hidden = true;
    C.probe().then(function (ok) {
      if (!mask || !box.parentNode) return;              /* 面板已关闭 */
      if (ok) { box.hidden = true; return; }
      paint('检测到与登录服务的连接异常（网络不通，或该网络屏蔽了登录服务）。若登录失败，请先换网络再试。', '重新检测');
    });
  }

  /* 换设备登录排障：手动切通道 + 复制诊断信息（不含密钥） */
  function wireTrouble(m) {
    var C = CB();
    var info = m.querySelector('#acBaseInfo');
    function paintInfo() {
      if (!info || !C || typeof C.diagnostics !== 'function') return;
      var d = C.diagnostics();
      var label = d.baseMode === 'auto' ? '自动（直连优先）' : (d.baseMode === 'direct' ? '只走直连' : '只走代理');
      info.textContent = '当前通道：' + label + '；生效入口：' + d.activeBase +
        '；SDK：' + d.sdk + '；网络：' + (d.online ? '在线' : '离线');
    }
    paintInfo();

    Array.prototype.forEach.call(m.querySelectorAll('[data-bm]'), function (b) {
      b.onclick = function () {
        var mode = b.getAttribute('data-bm');
        C.setBaseMode(mode);
        paintInfo();
        msg(m, '已切换通道，正在重新检测…');
        runNetProbe(m);
      };
    });

    var diag = m.querySelector('#acDiag');
    if (diag) diag.onclick = function () {
      var d = C.diagnostics ? C.diagnostics() : {};
      var text = Object.keys(d).map(function (k) { return k + ' = ' + d[k]; }).join('\n');
      function done(ok) { msg(m, ok ? '诊断信息已复制，可发给管理员排查' : '复制失败，请手动截图', ok ? 'ok' : 'err'); }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(fallbackCopy(text)); });
      } else done(fallbackCopy(text));
    };
  }

  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  /* ---------------- 手机号 / 邮箱验证码登录 ---------------- */
  function startCountdown(m) {
    var btn = m.querySelector('#acSend');
    if (!btn) return;
    cdLeft = 60;
    if (cdTimer) clearInterval(cdTimer);
    btn.disabled = true;
    btn.textContent = cdLeft + ' 秒后重发';
    cdTimer = setInterval(function () {
      cdLeft--;
      if (cdLeft <= 0) {
        clearInterval(cdTimer); cdTimer = null;
        if (btn) { btn.disabled = false; btn.textContent = '重新获取'; }
        return;
      }
      if (btn) btn.textContent = cdLeft + ' 秒后重发';
    }, 1000);
  }

  function wireOtp(m) {
    var C = CB();

    m.querySelector('#acSend').onclick = function () {
      var val = (m.querySelector('#acAccount').value || '').trim();
      if (!val) { msg(m, '请输入手机号或邮箱', 'err'); return; }
      var ch = (C.detectChannel ? C.detectChannel(val) : (/^\d/.test(val) ? 'phone' : 'email'));
      var b = this; b.disabled = true; b.textContent = '发送中…';
      msg(m, '正在发送验证码…');
      C.sendCode(val).then(function () {
        msg(m, '验证码已发送，请查收' + (ch === 'email' ? '邮件（注意垃圾箱）' : '短信'), 'ok');
        startCountdown(m);
        var otp = m.querySelector('#acOtp'); if (otp) otp.focus();
      }).catch(function (e) {
        b.disabled = false; b.textContent = '获取验证码';
        msg(m, '发送失败：' + (e && e.message ? e.message : e), 'err');
      });
    };

    m.querySelector('#acLogin').onclick = function () {
      var code = (m.querySelector('#acOtp').value || '').trim();
      if (!code) { msg(m, '请输入验证码', 'err'); return; }
      var b = this; b.disabled = true;
      msg(m, '正在验证…');
      C.verifyCode(code).then(function (user) {
        msg(m, '登录成功' + (user ? '：' + accountName(user) : ''), 'ok');
        setTimeout(function () { renderPanel(); refreshChip(); }, 400);
      }).catch(function (e) {
        b.disabled = false;
        msg(m, '验证失败：' + (e && e.message ? e.message : e), 'err');
      });
    };

    // 回车直接触发登录
    var acc = m.querySelector('#acAccount');
    var otp = m.querySelector('#acOtp');
    if (otp) otp.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); var l = m.querySelector('#acLogin'); if (l) l.click(); }
    });
    if (acc) acc.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); var s = m.querySelector('#acSend'); if (s && !s.disabled) s.click(); }
    });
  }

  /* ---------------- GitHub 手动开通（备用） ---------------- */
  function wireGithub(m) {
    var A = AC();
    var btn = m.querySelector('#acManual');
    if (!btn || !A) return;
    btn.onclick = function () {
      var b = this; b.disabled = true; msg(m, '正在连接…');
      A.loginManual({
        owner: (m.querySelector('#acOwner').value || '').trim(),
        repo: (m.querySelector('#acRepo').value || '').trim(),
        token: (m.querySelector('#acToken').value || '').trim()
      }).then(function (r) {
        msg(m, '已开通为 @' + r.login + (r.warn ? '（警告：' + r.warn + '）' : ''), 'ok');
        setTimeout(function () { renderPanel(); refreshChip(); }, 400);
      }).catch(function (e) { msg(m, '开通失败：' + (e && e.message || e), 'err'); b.disabled = false; });
    };
  }

  /* ---------------- 登录方式切换 / 密码登录 ---------------- */
  function wireMode(m) {
    var o = m.querySelector('#acToOtp');
    var p = m.querySelector('#acToPwd');
    if (o) o.onclick = function () { loginMode = 'otp'; renderPanel(); var a = m.querySelector('#acAccount'); if (a) a.focus(); };
    if (p) p.onclick = function () { loginMode = 'pwd'; renderPanel(); var a = m.querySelector('#acAccount'); if (a) a.focus(); };
  }

  function wirePwd(m) {
    var C = CB();
    m.querySelector('#acLoginPwd').onclick = function () {
      var email = (m.querySelector('#acAccount').value || '').trim();
      var pwd = (m.querySelector('#acPwd').value || '');
      if (!email) { msg(m, '请填写邮箱', 'err'); return; }
      if (!pwd) { msg(m, '请填写密码', 'err'); return; }
      var b = this; b.disabled = true; msg(m, '正在登录…');
      C.loginWithPassword(email, pwd).then(function (user) {
        msg(m, '登录成功' + (user ? '：' + accountName(user) : ''), 'ok');
        setTimeout(function () { renderPanel(); refreshChip(); }, 400);
      }).catch(function (e) {
        b.disabled = false;
        msg(m, '登录失败：' + (e && e.message ? e.message : e), 'err');
      });
    };
    var acc = m.querySelector('#acAccount');
    var reset = m.querySelector('#acResetPwd');
    if (reset) reset.onclick = function () {
      var email = (m.querySelector('#acAccount').value || '').trim();
      if (!email) { msg(m, '请先填写邮箱，再点发重置邮件', 'err'); return; }
      var b = this; b.disabled = true; msg(m, '正在发送重置邮件…');
      C.resetPassword(email).then(function () {
        b.disabled = false;
        msg(m, '重置邮件已发送，请查收（含垃圾箱）。若一直收不到，请改用验证码登录。', 'ok');
      }).catch(function (e) {
        b.disabled = false;
        msg(m, '发送失败：' + (e && e.message ? e.message : e), 'err');
      });
    };
    var pwd = m.querySelector('#acPwd');
    if (acc) acc.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); var l = m.querySelector('#acLoginPwd'); if (l) l.click(); }
    });
    if (pwd) pwd.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); var l = m.querySelector('#acLoginPwd'); if (l) l.click(); }
    });
  }

  /* ---------------- 已登录 ---------------- */
  function wireLogged(m, kind) {
    var S = SE();

    // 同步完成后就地刷新状态条与各数据项，不整面板重建（保留结果提示）
    function updateSyncArea() {
      updateBar(m, overallStatus());
      renderScopes(m);
    }
    function showResult(arr, label) {
      var box = m.querySelector('#acResult');
      if (!box) return;
      var dl = 0, up = 0, keep = 0, same = 0, err = 0;
      [].concat(arr || []).forEach(function (r) {
        if (!r) return;
        if (r.kind === 'downloaded' || r.kind === 'uploaded-new') dl++;
        else if (r.kind === 'uploaded') up++;
        else if (r.kind === 'remotekept' || r.kind === 'emptykept') keep++;
        else if (r.kind === 'error') err++;
        else if (r.kind === 'uptodate' || r.kind === 'skipped') same++;
      });
      box.hidden = false;
      var total = dl + up + keep + same;
      if (err) {
        box.className = 'acct-result err';
        box.textContent = '❌ ' + label + '未完全成功：' + err + ' 项失败' +
          (total ? '，其余 ' + total + ' 项正常' : '') + '。请点按钮重试。';
        return;
      }
      var upWord = (label === '覆盖上传') ? '已用本机覆盖云端 ' : '已备份到云端 ';
      var parts = [];
      if (dl) parts.push('从云端更新到本机 ' + dl + ' 项');
      if (up) parts.push(upWord + up + ' 项');
      if (keep) parts.push('云端有更新、已保留云端 ' + keep + ' 项（未覆盖）');
      if (same) parts.push('已是最新 ' + same + ' 项');
      box.className = 'acct-result ok';
      box.textContent = '✅ ' + label + '成功' + (parts.length ? '：' + parts.join(' · ') : '') + '。';
    }
    function setBusy(btn, on) { if (btn) btn.disabled = !!on; }

    var bSync = m.querySelector('#acSync');
    if (bSync) bSync.onclick = function () {
      var btn = this; setBusy(btn, true);
      S.syncAll().then(function (res) {
        setBusy(btn, false);
        showResult([].concat(res.pull || [], res.push || []), '双向同步');
        updateSyncArea(); refreshChip();
      }).catch(function (e) {
        setBusy(btn, false);
        var box = m.querySelector('#acResult');
        if (box) { box.hidden = false; box.className = 'acct-result err'; box.textContent = '❌ 双向同步失败：' + (e && e.message || e); }
      });
    };
    var bDown = m.querySelector('#acDown');
    if (bDown) bDown.onclick = function () {
      var btn = this; setBusy(btn, true);
      S.pullAll().then(function (r) {
        setBusy(btn, false); showResult(r, '下载'); updateSyncArea(); refreshChip();
      }).catch(function (e) {
        setBusy(btn, false);
        var box = m.querySelector('#acResult');
        if (box) { box.hidden = false; box.className = 'acct-result err'; box.textContent = '❌ 下载失败：' + (e && e.message || e); }
      });
    };
    var bUp = m.querySelector('#acUp');
    if (bUp) bUp.onclick = function () {
      var btn = this; setBusy(btn, true);
      S.pushAll().then(function (r) {
        setBusy(btn, false); showResult(r, '备份'); updateSyncArea(); refreshChip();
      }).catch(function (e) {
        setBusy(btn, false);
        var box = m.querySelector('#acResult');
        if (box) { box.hidden = false; box.className = 'acct-result err'; box.textContent = '❌ 备份失败：' + (e && e.message || e); }
      });
    };
    var bForceDown = m.querySelector('#acForceDown');
    if (bForceDown) bForceDown.onclick = function () {
      var btn = this;
      if (!confirm('确定要用云端数据覆盖本机吗？\n\n本机上比云端新的数据（例如刚记的、还没传云端的成绩）会丢失，且无法恢复。')) return;
      setBusy(btn, true);
      S.pullAll(true).then(function (r) {
        setBusy(btn, false); showResult(r, '强制下载'); updateSyncArea(); refreshChip();
      }).catch(function (e) {
        setBusy(btn, false);
        var box = m.querySelector('#acResult');
        if (box) { box.hidden = false; box.className = 'acct-result err'; box.textContent = '❌ 强制下载失败：' + (e && e.message || e); }
      });
    };
    var bForce = m.querySelector('#acForceUp');
    if (bForce) bForce.onclick = function () {
      var btn = this;
      S.conflictScopes().then(function (conf) {
        var extra = (conf && conf.length)
          ? '\n\n云端以下数据比本机更新，将被本机覆盖而丢失：\n' + conf.map(function (c) { return '· ' + c.label + '（' + ago(c.remoteTs) + '）'; }).join('\n')
          : '';
        if (!confirm('确定要用本机数据覆盖云端吗？此操作会丢失云端中比本机更新的数据，且无法恢复。' + extra)) return;
        setBusy(btn, true);
        S.forcePushAll().then(function (r) {
          setBusy(btn, false); showResult(r, '覆盖上传'); updateSyncArea(); refreshChip();
        }).catch(function (e) {
          setBusy(btn, false);
          var box = m.querySelector('#acResult');
          if (box) { box.hidden = false; box.className = 'acct-result err'; box.textContent = '❌ 覆盖上传失败：' + (e && e.message || e); }
        });
      }).catch(function () {});
    };
    var setPwd = m.querySelector('#acSetPwd');
    if (setPwd) setPwd.onclick = function () {
      var p1 = (m.querySelector('#acNewPwd').value || '');
      var p2 = (m.querySelector('#acNewPwd2').value || '');
      if (!p1) { msg(m, '请输入新密码', 'err'); return; }
      if (p1.length < 6) { msg(m, '密码至少 6 位', 'err'); return; }
      if (p1 !== p2) { msg(m, '两次输入的密码不一致', 'err'); return; }
      var b = this; b.disabled = true; msg(m, '正在设置…');
      CB().setPassword(p1).then(function () {
        msg(m, '密码已设置，下次可用「邮箱 + 密码」登录', 'ok');
        b.disabled = false;
        m.querySelector('#acNewPwd').value = '';
        m.querySelector('#acNewPwd2').value = '';
      }).catch(function (e) {
        msg(m, '设置失败：' + (e && e.message ? e.message : e), 'err'); b.disabled = false;
      });
    };
    var out = m.querySelector('#acOut');
    if (out) out.onclick = function () {
      if (!confirm('退出后本机数据仍保留，但不再同步。确定退出？')) return;
      if (kind === 'cb' && CB()) CB().signOut();
      else if (AC()) AC().logout();
      renderPanel(); refreshChip();
    };
  }

  /* ---------------- 导航账号位 ---------------- */
  function chipState() {
    var S = SE();
    var st = (S && S.status) ? S.status() : {};
    var cls = '';
    var anyErr = false, anySync = false, anyTs = 0;
    Object.keys(st).forEach(function (id) {
      var s = st[id] || {};
      if (s.state === 'error') anyErr = true;
      if (s.state === 'syncing') anySync = true;
      if (s.lastTs) anyTs = Math.max(anyTs, s.lastTs);
    });
    if (anyErr) cls = 'is-err'; else if (anySync) cls = 'is-sync'; else if (anyTs) cls = 'is-ok';
    return { cls: cls };
  }

  function refreshChip() {
    var chip = document.getElementById('acctChip');
    if (!chip) return;
    var A = AC(), C = CB();
    var s = chipState();
    var txt = '登录', title = '登录后可跨设备同步数据';

    if (C && C.isLoggedIn()) {
      var u = C.get().user || {};
      txt = accountName(u);
      title = '已登录（' + (u.uid || '') + '）· 账号与同步设置';
    } else if (A && A.isLoggedIn()) {
      var st = A.get();
      txt = '@' + (st.login || st.owner);
      title = 'GitHub 同步 · 账号与同步设置';
    }

    chip.innerHTML = (txt === '登录') ? '登录' : '<span class="acct-dot ' + s.cls + '"></span>' + esc(txt);
    chip.title = title;
  }

  function ensureChip() {
    if (document.getElementById('acctChip')) return true;
    var inner = document.querySelector('.nav-inner');
    if (inner) {
      var chip = document.createElement('button');
      chip.id = 'acctChip'; chip.type = 'button'; chip.className = 'acct-chip';
      chip.addEventListener('click', openPanel);
      inner.appendChild(chip);
      refreshChip();
      return true;
    }
    return false;
  }

  function boot() {
    injectStyle();
    var tries = 0;
    (function attempt() {
      if (ensureChip()) { bindUpdates(); return; }
      if (++tries > 40) { // 约 10s 后仍无导航 → 右下角浮动入口
        var fab = document.createElement('button');
        fab.className = 'acct-fab'; fab.id = 'acctChip'; fab.textContent = '账号同步';
        fab.addEventListener('click', openPanel);
        document.body.appendChild(fab);
        refreshChip();
        bindUpdates();
        return;
      }
      setTimeout(attempt, 250);
    })();
  }

  function bindUpdates() {
    if (SE() && SE().onStatus) SE().onStatus(refreshChip);
    if (AC() && AC().onChange) AC().onChange(refreshChip);
    if (CB() && CB().onChange) CB().onChange(refreshChip);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else { boot(); }

  global.AccountUI = { open: openPanel, close: closePanel, refresh: refreshChip };
})(typeof window !== 'undefined' ? window : this);
