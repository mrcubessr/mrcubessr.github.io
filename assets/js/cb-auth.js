/* =============================================================
 * cb-auth.js — Supabase 账号（邮箱 / 手机号验证码，注册即登录，免记密码）
 * -------------------------------------------------------------
 * 依赖：assets/js/cb-config.js（先于本文件加载）
 *
 * 设计：
 *   · 支持两种通道：邮箱验证码（免费）与手机号短信验证码（Supabase 短信需另购 SMS provider）
 *     两者仅「发送验证码」目标不同，校验/登录流程完全一致（signInWithOtp → verifyOtp）
 *   · 用户不存在时 shouldCreateUser:true 自动注册并登录
 *   · 会话由 SDK 持久化（Supabase 默认 localStorage 存储，自动续期）
 *   · 状态变更广播 window 事件 'sb:change'（并附带 'cb:change' 以兼容旧监听）
 *   · 未配置 url/key 时，所有登录相关方法 reject 并给出指引，不影响页面其它功能
 *
 * 版本：使用 @supabase/supabase-js v2（UMD 全局名 window.supabase）
 * 对外：ensure / sendCode / verifyCode / getUser / signOut / isLoggedIn / onChange / client / refresh
 * ============================================================= */
(function (global) {
  'use strict';

  /* 兜底 SDK：仅在 cb-config 既没配 sdkUrl 也没配 sdkFallbackUrl 时使用。
     仍然写死具体版本号，绝不使用 `@2` 这类浮动标签（上游一发新版就会换掉用户手里的代码）。 */
  var DEFAULT_SDK = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.117.1/dist/umd/supabase.min.js';

  /* 超时：单次登录/验证码请求到点就中断并给出可操作提示，避免"一直转圈、用户不知道发生了什么" */
  var REQ_TIMEOUT_MS = 20000;
  var SDK_TIMEOUT_MS = 15000;
  var TIMEOUT_MARK = '__wb_timeout__';

  var state = {
    sdkReady: false,
    client: null,          // supabase 客户端
    clientBase: '',        // 该 client 创建时所用的入口地址（直连 or 代理）
    base: '',              // 当前选定入口：'' = 还没探测
    user: null,            // { uid, phone, email, nickName }
    error: '',
    pending: null          // 待验证句柄：{ channel, account }
  };
  var subs = [];
  var sdkPromise = null;

  /* 双通道（2026-10-09）：国内部分网络直连 *.supabase.co 不通（手机流量尤其常见）。
     cb-config 配了 supabaseProxyUrl 时，启动先并行探测「直连 + 代理」谁能通，
     通谁用谁（直连优先），并把结果记在 localStorage，下次直接用不重复探测。 */
  var BASE_MEM_KEY = 'cb_auth_base';
  var BASE_MODE_KEY = 'cb_auth_base_mode';       /* auto | direct | proxy —— 换设备登录失败时可手动切通道 */
  var PENDING_KEY = 'cb_auth_pending_v1';        /* 待验证码句柄：刷新页面后仍可输码 */
  var PENDING_TTL = 15 * 60 * 1000;

  function normBase(u) { return String(u || '').replace(/\/+$/, ''); }

  function baseMode() {
    try {
      var m = global.localStorage.getItem(BASE_MODE_KEY) || 'auto';
      return (m === 'direct' || m === 'proxy') ? m : 'auto';
    } catch (e) { return 'auto'; }
  }

  function bases() {
    var c = cfg();
    var list = [];
    var mode = baseMode();
    if (mode === 'direct') {
      if (c.supabaseUrl) list.push(normBase(c.supabaseUrl));
      return list;
    }
    if (mode === 'proxy') {
      if (c.supabaseProxyUrl) list.push(normBase(c.supabaseProxyUrl));
      return list;
    }
    if (c.supabaseUrl) list.push(normBase(c.supabaseUrl));
    if (c.supabaseProxyUrl) list.push(normBase(c.supabaseProxyUrl));
    return list;
  }

  function savePending(p) {
    try { global.localStorage.setItem(PENDING_KEY, JSON.stringify(p)); } catch (e) {}
  }
  function loadPending() {
    var raw = '';
    try { raw = global.localStorage.getItem(PENDING_KEY) || ''; } catch (e) { return null; }
    if (!raw) return null;
    try {
      var p = JSON.parse(raw);
      if (!p || !p.account || !p.channel || !p.ts || Date.now() - p.ts > PENDING_TTL) {
        global.localStorage.removeItem(PENDING_KEY);
        return null;
      }
      return { channel: p.channel, account: p.account };
    } catch (e) {
      try { global.localStorage.removeItem(PENDING_KEY); } catch (e2) {}
      return null;
    }
  }
  function clearPending() {
    try { global.localStorage.removeItem(PENDING_KEY); } catch (e) {}
  }

  /** 探测单个入口：GET <base>/auth/v1/health（带 apikey，否则 401 会误判为不通） */
  function probeBase(base, timeoutMs) {
    if (!base || !global.fetch) return Promise.resolve(false);
    var tmo = timeoutMs || 5000;
    var ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) { try { ctl.abort(); } catch (e) {} } }, tmo);
    return global.fetch(base + '/auth/v1/health', {
      method: 'GET',
      headers: { apikey: cfg().anonKey || '' },
      signal: ctl ? ctl.signal : undefined
    }).then(function (r) { clearTimeout(timer); return !!(r && r.ok); },
      function () { clearTimeout(timer); return false; });
  }

  /** 并行探测所有入口，取第一个通的；全不通回退直连（让后续请求自然报网络错误） */
  function raceBases(list) {
    if (!list.length) return Promise.resolve('');
    return new Promise(function (resolve) {
      var pending = list.length, done = false;
      list.forEach(function (base) {
        probeBase(base, 5000).then(function (ok) {
          if (done) return;
          if (ok) {
            done = true;
            state.base = base;
            try { global.localStorage.setItem(BASE_MEM_KEY, base); } catch (e) {}
            return resolve(base);
          }
          if (--pending === 0 && !done) { done = true; resolve(list[0]); }
        });
      });
    });
  }

  /** 选定入口（幂等）：有记忆先复查记忆通道（快），不通再全量并行探测 */
  function resolveBase() {
    if (state.base) return Promise.resolve(state.base);
    var list = bases();
    if (!list.length) return Promise.resolve('');
    var mem = null;
    try { mem = global.localStorage.getItem(BASE_MEM_KEY); } catch (e) {}
    if (mem && list.indexOf(normBase(mem)) >= 0) {
      mem = normBase(mem);
      return probeBase(mem, 4000).then(function (ok) {
        if (ok) { state.base = mem; return mem; }
        return raceBases(list);
      });
    }
    return raceBases(list);
  }

  function cfg() { return global.CB_CONFIG || {}; }

  function emit() {
    var snap = CBAuth.get();
    try { global.dispatchEvent(new CustomEvent('sb:change', { detail: snap })); } catch (e) {}
    try { global.dispatchEvent(new CustomEvent('cb:change', { detail: snap })); } catch (e) {}
    subs.forEach(function (fn) { try { fn(snap); } catch (e) {} });
  }

  /** 规范化手机号：支持 11 位国内号，可带 +86 */
  function normPhone(phone, withCode) {
    var p = String(phone || '').replace(/[\s-]/g, '');
    if (p.indexOf('+') === 0) return withCode ? p : p.replace(/^\+86/, '');
    if (/^86\d{11}$/.test(p)) p = p.slice(2);
    if (!/^\d{11}$/.test(p)) return p;
    return withCode ? ('+86 ' + p) : p;
  }

  var RE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  function normEmail(email) { return String(email || '').trim().toLowerCase(); }

  /** 自动识别通道：手机号 / 邮箱 */
  function detectChannel(account) {
    var a = String(account || '').trim();
    if (RE_EMAIL.test(a)) return 'email';
    if (/^(\+?86)?\d{11}$/.test(a.replace(/[\s-]/g, ''))) return 'phone';
    return '';
  }

  /* ---------- 错误汉化：把英文/原始报错翻成"看得懂 + 知道怎么办"的中文 ----------
     匹配优先看结构特征（name / status / code），其次才看文案：
     网络层失败在浏览器里文案各不相同（Chrome "Failed to fetch"、Safari "Load failed"、
     Firefox "NetworkError..."），但 supabase-js 一律包成 AuthRetryableFetchError + status 0。 */
  function friendly(e) {
    var raw = (e && e.message) ? String(e.message) : String(e || '');
    var name = (e && e.name) ? String(e.name) : '';
    var code = (e && e.code) ? String(e.code) : '';
    var status = (e && typeof e.status === 'number') ? e.status : null;
    var m = raw.toLowerCase();
    var isNet = (name === 'AuthRetryableFetchError') || status === 0 ||
      m.indexOf('failed to fetch') >= 0 || m.indexOf('load failed') >= 0 ||
      m.indexOf('networkerror') >= 0 || m.indexOf('network request failed') >= 0 ||
      m.indexOf('fetch failed') >= 0;
    var head = '';
    if (m.indexOf(TIMEOUT_MARK) >= 0 || m.indexOf('aborted') >= 0) {
      head = '连接登录服务超时（' + (REQ_TIMEOUT_MS / 1000) + " 秒无响应）。请检查网络后重试。";
    } else if (isNet) {
      head = "连不上登录服务（网络层失败）。请换一个网络重试（Wi-Fi ↔ 移动数据）；若开着代理 / VPN / 广告拦截，请先关掉。";
    } else if (code === 'email_address_not_authorized' || m.indexOf('email address not authorized') >= 0 ||
               code === 'unexpected_failure' || m.indexOf('error sending magic link') >= 0 ||
               m.indexOf('error sending confirmation') >= 0 || m.indexOf('error sending recovery') >= 0) {
      head = "验证码邮件发不出去。Supabase 默认邮件服务只允许发给项目团队成员、且每小时限 2 封 —— " +
             "请改用「使用密码登录」，或先在 Supabase 配置自定义 SMTP。";
    } else if (code === 'over_email_send_rate_limit' || m.indexOf('for security purposes') >= 0 ||
               m.indexOf('email rate limit') >= 0) {
      head = "验证码发送太频繁（免费邮件服务每小时限 2 封）。请稍后再试，或改用「使用密码登录」。";
    } else if (code === 'over_request_rate_limit' || status === 429) {
      head = "请求过于频繁，请稍等一会儿再试。";
    } else if (code === 'invalid_credentials' || m.indexOf('invalid login credentials') >= 0) {
      head = "邮箱或密码不正确。若这个号当初是用验证码注册、还没设过密码，请先用验证码登录一次并在面板里设置密码。";
    } else if (code === 'email_not_confirmed' || m.indexOf('email not confirmed') >= 0) {
      head = "该邮箱还没通过验证。请先用验证码登录一次完成验证，或去 Supabase 后台手动确认该用户。";
    } else if (code === 'user_already_exists' || m.indexOf('already registered') >= 0) {
      head = "该账号已存在，请直接登录。";
    } else if (code === 'otp_expired' || m.indexOf('token has expired') >= 0 ||
               m.indexOf('invalid token') >= 0 || m.indexOf('token is invalid') >= 0) {
      head = "验证码不正确或已过期，请重新获取。";
    }
    if (!head) return raw || '未知错误';   /* 已是中文可读的（配置/加载类）原样透出 */
    return head + "（原始提示：" + raw + "）";
  }

  /* ---------- 带超时的 fetch：交给 supabase-js 当底层请求实现 ---------- */
  function timedFetch(input, init) {
    var base = global.fetch;
    if (!base) return Promise.reject(new Error('当前浏览器不支持 fetch，无法登录'));
    if (typeof AbortController === 'undefined') return base(input, init);

    var ctl = new AbortController();
    var init2 = Object.assign({}, init || {}, { signal: ctl.signal });
    /* 尊重上层（supabase-js）已有的取消信号，转发到我们自己的 controller */
    if (init && init.signal) {
      if (init.signal.aborted) { try { ctl.abort(); } catch (e) {} }
      else {
        try { init.signal.addEventListener('abort', function () { try { ctl.abort(); } catch (e) {} }); } catch (e) {}
      }
    }
    var timer = setTimeout(function () { try { ctl.abort(); } catch (e) {} }, REQ_TIMEOUT_MS);

    return base(input, init2).then(function (r) { clearTimeout(timer); return r; },
      function (e) {
        clearTimeout(timer);
        if (ctl.signal.aborted && !(init && init.signal && init.signal.aborted)) {
          throw new Error(TIMEOUT_MARK + " 请求 " + (REQ_TIMEOUT_MS / 1000) + " 秒无响应");
        }
        throw e;
      });
  }

  function loadSdk(urls) {
    if (global.supabase && global.supabase.createClient) return Promise.resolve(global.supabase);
    if (sdkPromise) return sdkPromise;
    var list = (urls && urls.length) ? urls : sdkSources();

    function loadOne(url) {
      return new Promise(function (res, rej) {
        var s = document.createElement('script');
        s.src = url;
        s.async = true;
        var done = false;
        var t = setTimeout(function () {
          if (done) return; done = true;
          rej(new Error('登录组件加载超时：' + url));
        }, SDK_TIMEOUT_MS);
        s.onload = function () { if (done) return; done = true; clearTimeout(t); res(global.supabase || null); };
        s.onerror = function () { if (done) return; done = true; clearTimeout(t); rej(new Error('资源加载失败：' + url)); };
        document.head.appendChild(s);
      });
    }

    /* 逐个源尝试：自托管 → 固定版本 CDN 兜底 */
    sdkPromise = list.reduce(function (p, url) {
      return p.catch(function () { return loadOne(url); });
    }, Promise.reject(new Error('start')))
      .then(function (sb) {
        if (!sb || !sb.createClient) throw new Error('Supabase SDK 未加载（资源加载了但不是预期的库）');
        return sb;
      })
      .catch(function () {
        sdkPromise = null;   /* 允许"重试"再次尝试，而不是永久失败 */
        throw new Error('登录组件（Supabase SDK）加载失败：请刷新页面重试；若反复失败，可能是该资源被网络或浏览器插件拦截。');
      });
    return sdkPromise;
  }

  /* 可用的 SDK 源：优先站点自托管，其次固定版本 CDN */
  function sdkSources() {
    var c = cfg();
    var list = [];
    if (c.sdkUrl) list.push(c.sdkUrl);
    if (c.sdkFallbackUrl && c.sdkFallbackUrl !== c.sdkUrl) list.push(c.sdkFallbackUrl);
    if (!list.length) list.push(DEFAULT_SDK);
    return list;
  }

  /** 初始化并拿到 client（幂等）；入口地址经 resolveBase 自动选直连/代理 */
  function ensure() {
    var c = cfg();
    if (!c.supabaseUrl || !c.anonKey) {
      return Promise.reject(new Error('尚未配置 Supabase：请在 assets/js/cb-config.js 填入 supabaseUrl 与 anonKey'));
    }
    if (!c.enabled) return Promise.reject(new Error('账号登录未启用'));
    if (state.client && state.clientBase && state.clientBase === state.base) return Promise.resolve(state.client);

    return loadSdk().then(function (sb) {
      return resolveBase().then(function (base) {
        if (!base) base = normBase(c.supabaseUrl);
        state.base = base;
        if (state.client && state.clientBase === base) return state.client;
        var client = sb.createClient(base, c.anonKey, { global: { fetch: timedFetch } });
        state.client = client;
        state.clientBase = base;
        state.sdkReady = true;
        state.error = '';
        return client;
      });
    });
  }

  function toUser(u) {
    if (!u) return null;
    var md = u.user_metadata || {};
    return {
      uid: u.id || u.uid || u.user_id || '',
      phone: u.phone || '',
      email: u.email || '',
      nickName: md.nickName || md.nickname || ''
    };
  }

  /** 拉取当前登录态（页面加载时调用一次） */
  function refresh() {
    var c = cfg();
    if (!c.enabled || !c.supabaseUrl || !c.anonKey) return Promise.resolve(null);
    return ensure().then(function (client) {
      if (!client.auth || typeof client.auth.getUser !== 'function') return null;
      return client.auth.getUser().then(function (r) {
        if (r && r.error) throw r.error;
        state.user = toUser(r && r.data && r.data.user);
        state.error = '';
        emit();
        return state.user;
      });
    }).catch(function (e) {
      // 未登录也会走到这里（无会话），不算致命错误
      state.user = null;
      state.error = e && e.message ? e.message : String(e || '');
      emit();
      return null;
    });
  }

  var CBAuth = {
    configured: function () {
      var c = cfg();
      return !!(c.enabled && c.supabaseUrl && c.anonKey);
    },
    /** 当前状态副本 */
    get: function () {
      return {
        ready: state.sdkReady,
        user: state.user,
        error: state.error,
        configured: CBAuth.configured()
      };
    },
    isLoggedIn: function () { return !!(state.user && state.user.uid); },
    uid: function () { return state.user ? state.user.uid : ''; },
    isAdmin: function () {
      var c = cfg();
      var u = CBAuth.uid();
      return !!(u && c.adminUids && c.adminUids.indexOf(u) >= 0);
    },
    ensure: ensure,
    refresh: refresh,
    detectChannel: detectChannel,
    client: function () { return state.client; },

    /**
     * 发送验证码（用户不存在时会在 verifyCode 阶段自动注册）
     * @param {string} account 手机号或邮箱
     * @param {string} [channel] 'phone' | 'email'，不传则自动识别
     */
    sendCode: function (account, channel) {
      var ch = channel || detectChannel(account);
      if (!ch) return Promise.reject(new Error('请填写正确的手机号或邮箱地址'));
      var acc = (ch === 'email') ? normEmail(account) : normPhone(account, false);
      if (ch === 'phone' && !/^\d{11}$/.test(acc.replace(/^\+86/, ''))) {
        return Promise.reject(new Error('请填写正确的 11 位手机号'));
      }
      if (ch === 'email' && !RE_EMAIL.test(acc)) {
        return Promise.reject(new Error('请填写正确的邮箱地址'));
      }

      state.pending = null;
      return ensure().then(function (client) {
        return client.auth.signInWithOtp({
          [ch === 'email' ? 'email' : 'phone']: acc,
          options: { shouldCreateUser: true }
        }).then(function (r) {
          if (r && r.error) throw r.error;          /* 原样抛出，交给外层 friendly() 翻译 */
          state.pending = { channel: ch, account: acc, ts: Date.now() };
          savePending(state.pending);
          return r && r.data;
        });
      }).catch(function (e) {
        throw new Error(friendly(e));
      });
    },

    /**
     * 校验验证码并完成登录/注册
     * @param {string} token 验证码
     */
    verifyCode: function (token) {
      /* 用户收到邮件后可能刷新过页面（或切到别的标签），内存句柄会丢 —— 从 localStorage 恢复 */
      if (!state.pending) state.pending = loadPending();
      if (!state.pending) return Promise.reject(new Error('请先获取验证码（若刚刷新过页面，请重新获取）'));
      var pending = state.pending;
      var code = String(token || '').trim();
      if (!/^\d{4,10}$/.test(code)) return Promise.reject(new Error('请输入验证码（4-10 位数字）'));

      var client = state.client;
      if (!client || !client.auth) return Promise.reject(new Error('账号未初始化'));

      var accountKey = pending.channel === 'email' ? 'email' : 'phone';
      // Supabase 邮箱 OTP 校验：手填 6 位码时 type 应为 'email'；
      // 'magiclink' 仅用于 PKCE/链接回调场景。手机号仍为 'sms'。
      var codeType = pending.channel === 'email' ? 'email' : 'sms';
      function tryVerify(type) {
        return client.auth.verifyOtp({
          [accountKey]: pending.account,
          token: code,
          type: type
        }).then(function (r) {
          if (r && r.error) throw r.error;
          return r;
        });
      }

      // 若项目仍开启「Confirm email」，新用户首次会走 Confirm signup 模板，
      // 此时同一段 6 位码还能用 type='signup' 再验证一次，作兜底尝试。
      return tryVerify(codeType).catch(function (err) {
        if (pending.channel === 'email') {
          return tryVerify('signup').catch(function () { throw err; });
        }
        throw err;
      }).then(function (r) {
        state.pending = null;
        clearPending();
        return refresh().then(function () { emit(); return state.user; });
      }).catch(function (e) {
        throw new Error(friendly(e));
      });
    },

    /**
     * 邮箱 + 密码登录（免验证码，适合换设备）
     * @param {string} email
     * @param {string} password
     */
    loginWithPassword: function (email, password) {
      var acc = normEmail(email);
      if (!RE_EMAIL.test(acc)) return Promise.reject(new Error('请填写正确的邮箱地址'));
      if (!password || password.length < 6) return Promise.reject(new Error('密码至少 6 位'));
      return ensure().then(function (client) {
        return client.auth.signInWithPassword({ email: acc, password: password }).then(function (r) {
          if (r && r.error) throw r.error;
          return refresh().then(function () { emit(); return state.user; });
        });
      }).catch(function (e) {
        throw new Error(friendly(e));
      });
    },

    /**
     * 为已登录账号设置 / 修改密码（无需输旧密码，当前会话即凭证）
     * 适用于：此前用验证码注册、尚未设过密码的账号。
     * @param {string} newPassword
     */
    setPassword: function (newPassword) {
      if (!CBAuth.isLoggedIn()) return Promise.reject(new Error('请先登录'));
      if (!newPassword || newPassword.length < 6) return Promise.reject(new Error('密码至少 6 位'));
      var client = state.client;
      if (!client || !client.auth) return Promise.reject(new Error('账号未初始化'));
      return client.auth.updateUser({ password: newPassword }).then(function (r) {
        if (r && r.error) throw r.error;
        return true;
      }).catch(function (e) {
        throw new Error(friendly(e));
      });
    },

    /**
     * 重置密码邮件（换设备登录时忘记密码的自救入口）。
     * 注意：Supabase 免费邮件服务同样受「仅团队成员 + 每小时 2 封」限制，
     * 发不出去时界面会给出改用验证码登录的提示。
     */
    resetPassword: function (email) {
      var acc = normEmail(email);
      if (!RE_EMAIL.test(acc)) return Promise.reject(new Error('请填写正确的邮箱地址'));
      return ensure().then(function (client) {
        return client.auth.resetPasswordForEmail(acc).then(function (r) {
          if (r && r.error) throw r.error;
          return true;
        });
      }).catch(function (e) { throw new Error(friendly(e)); });
    },

    /** 当前通道模式：auto 直连优先 / direct 只走直连 / proxy 只走代理 */
    baseMode: baseMode,
    /** 手动切通道（换设备登录不上时自检用）——重建 client，避免沿用旧入口 */
    setBaseMode: function (mode) {
      mode = (mode === 'direct' || mode === 'proxy') ? mode : 'auto';
      try { global.localStorage.setItem(BASE_MODE_KEY, mode); } catch (e) {}
      try { global.localStorage.removeItem(BASE_MEM_KEY); } catch (e) {}
      state.base = '';
      state.client = null;
      state.clientBase = '';
      return mode;
    },

    /**
     * 一键复制的排障信息：不含密钥，只有通道 / 网络状态 / SDK / 最近错误。
     * 换设备登录失败时贴出来能快速分清「网络不通」还是「账号/验证码问题」。
     */
    diagnostics: function () {
      var c = cfg();
      return {
        time: new Date().toISOString(),
        href: location.href,
        ua: navigator.userAgent || '',
        sdk: (global.supabase && global.supabase.createClient) ? 'loaded' : 'not-loaded',
        baseMode: baseMode(),
        activeBase: state.base || '(未探测)',
        direct: normBase(c.supabaseUrl) || '(未配置)',
        proxy: normBase(c.supabaseProxyUrl) || '(未配置)',
        online: navigator.onLine !== false,
        secure: (window.isSecureContext === true || location.protocol === 'https:' ||
                 location.hostname === 'localhost' || location.hostname === '127.0.0.1'),
        loggedIn: CBAuth.isLoggedIn(),
        lastError: state.error || ''
      };
    },

    /** 连通性自检：先选定入口（直连/代理自动二选一），再探 /auth/v1/health。
        只用于提示"网络是否通"，不阻塞登录。返回 Promise<boolean>（true = 能连上登录服务）。 */
    probe: function (timeoutMs) {
      if (!global.fetch) return Promise.resolve(false);
      return resolveBase().then(function (base) {
        if (!base) return false;
        return probeBase(base, timeoutMs || 6000);
      });
    },
    /** 当前生效的入口地址（调试用：直连 supabaseUrl 或代理 supabaseProxyUrl） */
    activeBase: function () { return state.base; },
    /** 把原始报错翻译成可读中文（面板/其它调用方都可复用） */
    friendlyError: friendly,

    signOut: function () {
      var client = state.client;
      var p = (client && client.auth && typeof client.auth.signOut === 'function')
        ? client.auth.signOut().catch(function () {}) : Promise.resolve();
      return p.then(function () {
        state.user = null;
        state.pending = null;
        clearPending();
        emit();
      });
    },

    onChange: function (fn) {
      if (typeof fn === 'function') subs.push(fn);
      return function () { var i = subs.indexOf(fn); if (i >= 0) subs.splice(i, 1); };
    },

    /** 供数据存储层使用：拿到 client 实例（用于 from()） */
    app: function () { return state.client; },
    /** 内部状态（调试/测试用） */
    _state: state
  };

  global.CBAuth = CBAuth;
  try { state.pending = loadPending(); } catch (e) {}

  // 页面加载后自动恢复会话
  try {
    if (typeof document !== 'undefined') {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () { refresh(); });
      } else {
        refresh();
      }
    }
  } catch (e) {}
})(typeof window !== 'undefined' ? window : this);
