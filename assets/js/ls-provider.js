/* =============================================================
 * ls-provider.js — 通用 localStorage 同步 Provider
 * -------------------------------------------------------------
 * 适用于以 localStorage 存数据的功能（计时、各训练器、scramble 统计等）。
 * 由 sync-boot.js 加载，页面只需：
 *   SyncBoot.ready(function(){
 *     LSProvider.register({ id:'timer', label:'计时', path:'timer.json',
 *                           keys:['timer_data_v2','timer_options_v1'] });
 *   });
 *
 * 本地变更感知：统一包装 Storage.prototype.setItem/removeItem，
 * 命中本 scope 关注的键即通知引擎（引擎内防抖 3s 上传）。
 * 快照形态：{ key: 原始字符串 }（原样存取，不做 JSON 假设，最安全）。
 * ============================================================= */
(function (global) {
  'use strict';

  /* ---- 全局写监听（只包一次） ---- */
  var watchers = []; // { keys:Set|null, cb }
  var patched = false;

  function fire(k) {
    for (var i = 0; i < watchers.length; i++) {
      var w = watchers[i];
      if (!w.keys || w.keys.has(k)) { try { w.cb(k); } catch (e) {} }
    }
  }

  function patchStorage() {
    if (patched) return;
    patched = true;
    try {
      var P = global.Storage && global.Storage.prototype;
      if (!P) return;
      var oSet = P.setItem, oRm = P.removeItem;
      P.setItem = function (k, v) { var r = oSet.apply(this, arguments); fire(String(k)); return r; };
      P.removeItem = function (k) { var r = oRm.apply(this, arguments); fire(String(k)); return r; };
    } catch (e) { console.warn('[ls-provider] 无法监听 localStorage 写入', e); }
  }

  function LSProvider_register(o) {
    if (!o || !o.id || !o.keys || !o.keys.length) throw new Error('LSProvider 需要 id 与 keys');
    var keys = o.keys.slice();
    var keySet = new Set();
    keys.forEach(function (k) { keySet.add(k); });

    var listeners = [];
    function notify() { listeners.forEach(function (fn) { try { fn(); } catch (e) {} }); }

    patchStorage();
    watchers.push({ keys: keySet, cb: function () { notify(); } });

    function doRegister() {
      if (!global.SyncEngine) { console.warn('[ls-provider] SyncEngine 未就绪'); return; }
      global.SyncEngine.register({
        id: o.id,
        label: o.label || o.id,
        path: o.path || (o.id + '.json'),
        /* 可选：内容级「空数据」判定（整个快照) → bool，供引擎空覆盖保护使用。
           注意要只看数据键、忽略 options 类键（它们永远非空）。 */
        isEmptySnap: typeof o.isEmptySnap === 'function' ? o.isEmptySnap : null,
        getSnapshot: function () {
          var snap = {};
          keys.forEach(function (k) {
            try { snap[k] = localStorage.getItem(k); } catch (e) { snap[k] = null; }
          });
          return Promise.resolve(snap);
        },
        applySnapshot: function (data) {
          if (!data) return Promise.resolve();
          Object.keys(data).forEach(function (k) {
            if (!keySet.has(k)) return; // 只回写本 scope 关注的键
            try {
              if (data[k] == null) localStorage.removeItem(k);
              else localStorage.setItem(k, data[k]);
            } catch (e) {}
          });
          /* v2.6.7：可选的「写回后重绘」钩子。通用 Provider 只负责写
             localStorage，但有些模块（主题/配色/玻璃外观）在初始化时把状态读进了
             内存变量，只写 localStorage 不会让界面变化 —— 必须再调一次它们自己的
             set() 才会重绘。钩子失败不影响同步结果。 */
          if (typeof o.afterApply === 'function') {
            try { o.afterApply(data); } catch (e) { console.warn('[ls-provider] afterApply 失败', e); }
          }
          return Promise.resolve();
        },
        subscribe: function (cb) {
          if (typeof cb === 'function') listeners.push(cb);
          return function () { var i = listeners.indexOf(cb); if (i >= 0) listeners.splice(i, 1); };
        }
      });
    }

    if (global.SyncBoot && !global.SyncBoot.isReady()) global.SyncBoot.ready(doRegister);
    else doRegister();
  }

  /* ---- 全站外观同步（v2.6.7）----
     主题 / 配色 / 玻璃外观此前只存在本机 localStorage，全站 80 个页面共用却从不
     跟账号走 —— 换台电脑登录，界面皮肤全部回默认。键名固定为：
       theme          明暗三态（theme.js）
       mf_palette     配色方案（palette.js）
       mf_glass_on    玻璃外观开关（glass-theme.js）
       mf_glass_wall  壁纸类型
       mf_glass_v1    全部数值 + 自定义图片 dataURL
     由 sync-boot.js 在加载完 ls-provider 后自动注册，页面无需改动。
     刻意不设 isEmptySnap：外观键永远有值，"空"在这里没有意义，交由引擎按
     LWW 时间戳处理即可。 */
  var APPEARANCE_KEYS = ['theme', 'mf_palette', 'mf_glass_on', 'mf_glass_wall', 'mf_glass_v1'];
  var appearanceRegistered = false;
  function registerAppearance() {
    if (appearanceRegistered) return;
    if (!global.SyncEngine) return;
    appearanceRegistered = true;
    LSProvider_register({
      id: 'site-appearance',
      label: '外观（主题/配色/玻璃）',
      path: 'site-appearance.json',
      keys: APPEARANCE_KEYS,
      /* 写回 localStorage 后必须让三个引擎各自重绘 —— 它们把状态读进了内存变量，
         只写键不会让界面变化。三个模块都提供了 set()，这里按已写回的值重放一次。 */
      afterApply: function () {
        try {
          if (global.Theme && typeof global.Theme.set === 'function') {
            var t = localStorage.getItem('theme');
            if (t) global.Theme.set(t);
          }
        } catch (e) {}
        try {
          if (global.Palette && typeof global.Palette.set === 'function') {
            global.Palette.set(localStorage.getItem('mf_palette') || '');
          }
        } catch (e) {}
        try {
          var G = global.GlassTheme;
          if (G && typeof G.set === 'function') {
            /* glass-theme.js 在模块加载时用 readState() 把状态读进了内存变量 state，
               之后不会再读 localStorage —— 只写键不会让界面变化。必须用它的
               set(k, v) 把 wall / on 等字段重放进内存并触发 apply()。
               数值项分「深色/浅色各一套」存在 state.dark / state.light，
               要走 setProfile(k, v) 写当前档位。 */
            var raw = localStorage.getItem('mf_glass_v1');
            var m = raw ? JSON.parse(raw) : null;
            if (m && typeof m === 'object') {
              if (m.wall) G.set('wall', m.wall);
              var on = localStorage.getItem('mf_glass_on');
              if (on != null) G.set('on', on !== '0');
              if (typeof G.setProfile === 'function') {
                var mode = (m.dark && m.light) ? null : null; /* 档位由模块自身判定 */
                ['blur', 'alpha', 'hi', 'radius', 'scrim'].forEach(function (k) {
                  var prof = (typeof G.profile === 'function') ? G.profile() : null;
                  if (prof && m[k] != null && prof[k] !== m[k]) G.setProfile(k, m[k]);
                });
              }
            }
          }
        } catch (e) { console.warn('[ls-provider] 玻璃外观重绘失败', e); }
      }
    });
  }

  global.LSProvider = { register: LSProvider_register, registerAppearance: registerAppearance };
})(typeof window !== 'undefined' ? window : this);
