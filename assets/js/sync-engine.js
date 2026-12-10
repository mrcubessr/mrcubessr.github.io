/* =============================================================
 * sync-engine.js — 全站统一同步引擎
 * -------------------------------------------------------------
 * 依赖：assets/js/cloud-store.js、assets/js/account.js（先于本文件引入）
 *
 * 每个功能注册一个 Provider：
 *   SyncEngine.register({
 *     id: 'srs',                      // 唯一
 *     label: '记忆卡',                 // 面板展示名
 *     path: 'srs.json',               // 仓库内文件
 *     getSnapshot: () => Promise<obj>,// 本地数据 → 可序列化对象
 *     applySnapshot: (obj, opts) => Promise,// 远端对象 → 写回本地；opts.mode='merge'|'replace'
 *     subscribe: (cb) => unsub        // 本地变更回调（触发防抖上传）
 *     pushDebounce: 800,              // 可选：本 scope 的上传防抖（默认 3000）
 *     alwaysMerge: true,              // 可选：远端时间戳不新也合并（课堂投屏高频拉取场景）
 *     mergeOnPush: true               // 可选：上传前先把远端合并进本机（两端同时加分不丢）
 *   });
 *
 * 策略（用户已拍板：LWW 最后写入胜）
 *   比较基准 = localStamp(id) = max(本机最后修改时间, 上次同步 _ts)，
 *   即「本机数据真正的版本」，而不是只看「上次同步时间」——
 *   否则本机刚改的新数据会被云端的中间版本顶掉（丢数据）。
 *   · 登录成功 / 周期(5min) → pullAll：远端 _ts > localStamp ⇒ 应用远端（replace），否则本机已是最新
 *   · alwaysMerge：计分页等场景远端 _ts ≤ localStamp 时也做增量合并（merge，幂等只增，不丢本机数据）
 *   · 本地变更 → 防抖(默认3s/可按 scope 配) → push：远端 _ts > localStamp 说明云端更新 ——
 *     「远端优先」先应用远端，绝不静默覆盖；mergeOnPush 的 scope 会先把远端合并进本机再上传
 *   · 写冲突 409 → 重新读取并按同样规则重试一次
 *   · forcePushAll 为危险路径（盲目覆盖云端），必须由 UI 二次确认后才调用
 * ============================================================= */
(function (global) {
  'use strict';

  var PUSH_DEBOUNCE = 3000;   // 本地变更后防抖上传
  var PULL_INTERVAL = 300000; // 周期拉取 5 分钟
  var FILE_VER = 1;

  var providers = {};   // id -> provider
  var timers = {};      // id -> push debounce timer
  var applying = {};    // id -> bool，应用远端期间抑制回弹上传
  var stat = {};        // id -> {state,lastTs,error,label}
  var listeners = [];
  var started = false;
  var pullTimer = null;

  /** 后端选择：CloudBase（手机号账号）优先，否则 GitHub（手动 token） */
  function backend() {
    if (global.CBAuth && global.CBAuth.isLoggedIn() && global.CbStore && global.CbStore.isReady()) {
      return global.CbStore;
    }
    if (global.Account && global.Account.isLoggedIn() && global.CloudStore && global.CloudStore.isReady()) {
      return global.CloudStore;
    }
    return null;
  }
  function CS() { return backend() || global.CloudStore || global.CbStore; }
  function AC() { return global.Account; }
  /** 当前使用的后端名：'supabase' | 'github' | '' */
  function backendName() {
    if (!backend()) return '';
    return (backend() === global.CbStore) ? 'supabase' : 'github';
  }
  function ready() { return !!backend(); }

  function tsKey(id) { return 'sync_ts_' + id; }
  function getTs(id) { try { return parseInt(localStorage.getItem(tsKey(id)) || '0', 10) || 0; } catch (e) { return 0; } }
  function setTs(id, v) { try { localStorage.setItem(tsKey(id), String(v)); } catch (e) {} }

  /* 本机数据的「最后修改时间」。
     仅看 lastTs（上次同步时间）会误判：本机改动后 lastTs 不更新，
     于是「本机刚改的新版」会被当成旧版而被云端中间版本顶掉 → 丢数据。
     用 max(lastTs, 本地最后修改) 作为本机数据版本，才是真正的「最新版」比较。 */
  function modKey(id) { return 'sync_mod_' + id; }
  function getMod(id) { try { return parseInt(localStorage.getItem(modKey(id)) || '0', 10) || 0; } catch (e) { return 0; } }
  function setMod(id, v) { try { localStorage.setItem(modKey(id), String(v)); } catch (e) {} }
  /** 本机数据版本戳：取「本机最后修改」与「已同步基线」的较大者 */
  function localStamp(id) { return Math.max(getTs(id), getMod(id)); }

  /* ---- 空数据保护（2026-10-10 事故教训：本机/云端任一侧为空时，LWW 会把空数据
          当「新版本」传播，抹掉有数据的一侧）----
          铁律：空快照绝不覆盖非空数据，无论时间戳新旧。 ---- */
  /** 快照是否为空：优先用 provider.isEmptySnap(snap)（可感知 JSON 内容级空，如 0 条成绩），否则退化为 null/'' 判断 */
  function snapEmpty(p, snap) {
    if (!snap) return true;
    if (typeof p.isEmptySnap === 'function') {
      try { return !!p.isEmptySnap(snap); } catch (e) { return false; }
    }
    var ks = Object.keys(snap);
    if (!ks.length) return true;
    for (var i = 0; i < ks.length; i++) {
      var v = snap[ks[i]];
      if (v != null && String(v) !== '') return false;
    }
    return true;
  }
  /** 云端数据是否为空（无文件 / 无负载 / 内容级为空） */
  function remoteEmpty(p, r) { return !r || !r.data || snapEmpty(p, r.data.data); }

  function setStat(id, s) {
    stat[id] = Object.assign({ label: (providers[id] && providers[id].label) || id }, stat[id] || {}, s);
    emit();
  }
  /** 记录某次操作的结果（供面板展示「已下载/已上传/已是最新/出错」） */
  function setResult(id, kind, detail) {
    var base = stat[id] || (stat[id] = {});
    base.label = base.label || (providers[id] && providers[id].label) || id;
    base.result = { kind: kind, detail: detail || '', at: Date.now() };
    emit();
  }
  function emit() {
    try { global.dispatchEvent(new CustomEvent('sync:status', { detail: SyncEngine.status() })); } catch (e) {}
    listeners.forEach(function (fn) { try { fn(SyncEngine.status()); } catch (e) {} });
  }
  function wrap(data) { return { _v: FILE_VER, _ts: Date.now(), data: data }; }

  /* ---------------- 单个 scope 的推拉 ---------------- */

  /* 应用远端快照（合并期间抑制回弹上传）。opts.mode: 'replace'(权威覆盖) | 'merge'(增量合并)。
     applySnapshot 可返回 {changed:false} 表示「合并没有带来变化」，避免状态无谓抖动。 */
  function applyRemote(p, data, opts) {
    var mode = (opts && opts.mode) || 'replace';
    var remoteTs = (opts && opts.remoteTs) || 0;
    applying[p.id] = true;
    return Promise.resolve(p.applySnapshot(data, { mode: mode }))
      .then(function (res) {
        var changed = !(res && res.changed === false);
        setTs(p.id, Math.max(getTs(p.id), remoteTs));
        setStat(p.id, { state: 'idle', lastTs: getTs(p.id), error: '' });
        setResult(p.id, changed ? (mode === 'merge' ? 'merged' : 'downloaded') : 'uptodate',
          changed ? '已从云端更新' : '本机已是最新');
        return { id: p.id, kind: changed ? (mode === 'merge' ? 'merged' : 'downloaded') : 'uptodate', detail: changed ? '已从云端更新' : '本机已是最新' };
      })
      .catch(function (e) {
        setStat(p.id, { state: 'error', error: e && e.message || String(e) });
        setResult(p.id, 'error', e && e.message || String(e));
        throw e;
      })
      .then(function (v) { applying[p.id] = false; return v; },
        function (e) { applying[p.id] = false; throw e; });
  }

  /** 拉取单个 scope：远端更新则写回本地；返回结构化结果 */
  function pullScope(p, force) {
    if (!ready()) return Promise.resolve({ id: p.id, kind: 'skipped', detail: '未就绪' });
    setStat(p.id, { state: 'syncing', error: '' });
    return CS().read(p.path).then(function (r) {
      if (!r || !r.data) { // 云端还没有这个文件
        setTs(p.id, 0);
        // 本机也是空数据 → 不上传、不建空云端文件（否则会占位并成为后续空覆盖的跳板）
        return Promise.resolve(p.getSnapshot()).then(function (snap) {
          if (!force && snapEmpty(p, snap)) {
            setStat(p.id, { state: 'idle', lastTs: 0, error: '' });
            setResult(p.id, 'uptodate', '本机与云端均为空');
            return { id: p.id, kind: 'uptodate', detail: '本机与云端均为空' };
          }
          return pushScope(p, true).then(function () {
            return { id: p.id, kind: 'uploaded-new', detail: '云端无数据，已上传本机' };
          });
        });
      }
      var remoteTs = r.data._ts || 0;
      var localTs = localStamp(p.id);   // 本机数据的真实版本（含未同步的本地改动）
      /* v2.6.7：时间戳不能单独决定「谁是新版」。新电脑首次登录时，本机一个成绩
         都没有，但页面初始化写过一次 opt（timer_options_v1），watcher 会把
         sync_mod 打成「刚刚」—— 于是 localStamp 远大于云端旧数据的 _ts，
         原实现据此判定「本机已是最新」直接返回，云端数据永远拉不下来
         （实测复现：登录后成绩 0 条、引擎返回 uptodate/emptykept）。
         本机为空而云端有数据时没有任何数据可丢，必须以云端为准。 */
      return Promise.resolve(p.getSnapshot()).then(function (localSnap) {
        var localEmpty = snapEmpty(p, localSnap);
        var remoteIsEmpty = snapEmpty(p, r.data.data);
        if (!force && localEmpty && !remoteIsEmpty) {
          return applyRemote(p, r.data.data, { mode: 'replace', remoteTs: remoteTs })
            .then(function (v) {
              /* 把本机残留的 mod 戳压回云端水位，避免下次 pull 又被判「本机更新」 */
              setMod(p.id, remoteTs);
              return v;
            });
        }
        if (!force && remoteTs <= localTs) {
          /* alwaysMerge（课堂多端投屏）：远端时间戳不新，也可能带着别处刚加的课中计数，
             照样做增量合并——合并是幂等的「只增」操作，不会丢本机数据 */
          if (p.alwaysMerge) return applyRemote(p, r.data.data, { mode: 'merge', remoteTs: remoteTs });
          setStat(p.id, { state: 'idle', lastTs: getTs(p.id) });
          setResult(p.id, 'uptodate', '本机已是最新');
          return { id: p.id, kind: 'uptodate', detail: '本机已是最新' };
        }
        // 铁律：云端是空数据而本机有数据 → 绝不应用，不用空数据抹掉本机
        if (!force && remoteIsEmpty) {
          setStat(p.id, { state: 'idle', lastTs: getTs(p.id), error: '' });
          if (!localEmpty) {
            setResult(p.id, 'emptykept', '云端为空，已保留本机数据');
            return { id: p.id, kind: 'emptykept', detail: '云端为空，已保留本机数据' };
          }
          setTs(p.id, remoteTs);
          setResult(p.id, 'uptodate', '本机与云端均为空');
          return { id: p.id, kind: 'uptodate', detail: '本机与云端均为空' };
        }
        return applyRemote(p, r.data.data, { mode: 'replace', remoteTs: remoteTs });
      });
    }).catch(function (e) {
      setStat(p.id, { state: 'error', error: e && e.message || String(e) });
      setResult(p.id, 'error', e && e.message || String(e));
      return { id: p.id, kind: 'error', detail: e && e.message || String(e) };
    });
  }

  /** 上传单个 scope：LWW；非强制时若远端比本机已同步的还新，则先应用远端（绝不覆盖更新的云端） */
  function pushScope(p, force) {
    if (!ready()) return Promise.resolve({ id: p.id, kind: 'skipped', detail: '未就绪' });
    setStat(p.id, { state: 'syncing', error: '' });
    return Promise.resolve(p.getSnapshot()).then(function (snap) {
      var payload = wrap(snap);
      return CS().read(p.path).then(function (r) {
        var remoteTs = (r && r.data && r.data._ts) || 0;
        var localTs = localStamp(p.id);   // 本机数据的真实版本（含未同步的本地改动）
        // 云端比「本机数据」更新（不只是比上次同步新）→ 远端优先，先应用，绝不静默覆盖
        if (!force && remoteTs > localTs) {
          // 铁律：云端是空数据而本机有数据 → 不应用云端（否则空云端会抹掉本机）
          if (snapEmpty(p, snap) || !snapEmpty(p, r.data.data)) {
            return applyRemote(p, r.data.data, { mode: 'replace', remoteTs: remoteTs }).then(function (v) {
              /* 应用远端后，若本机还有改在云端旧版之后的未同步改动，把合并结果继续推上去，
                 否则这笔本机改动会一直悬着没人上传 */
              if (getMod(p.id) > remoteTs) {
                return Promise.resolve(p.getSnapshot()).then(function (snap2) {
                  return writeWithRetry(p, wrap(snap2), 0).then(function () {
                    setResult(p.id, 'uploaded', '已备份到云端');
                    return { id: p.id, kind: 'uploaded', detail: '已备份到云端' };
                  });
                });
              }
              return v;
            });
          }
          setStat(p.id, { state: 'idle', lastTs: getTs(p.id), error: '' });
          setResult(p.id, 'emptykept', '云端为空，已保留本机数据');
          return { id: p.id, kind: 'emptykept', detail: '云端为空，已保留本机数据' };
        }
        /* 铁律：本机是空数据而云端有数据 → 绝不上传（时间戳再新也不许空覆盖）。
           v2.6.7 修正：新电脑首次登录时，本机必然是空的（连 sync_mod 都是页面
           初始化写 opt 时刚打的戳，比云端旧数据还"新"），原实现走到这里直接
           emptykept 返回 → 云端数据永远拉不下来（实测复现：登录后仍 0 条成绩）。
           正确做法是「先下载云端」，本机空没有任何数据可丢，不存在覆盖风险。 */
        if (!force && snapEmpty(p, snap) && !remoteEmpty(p, r)) {
          return applyRemote(p, r.data.data, { mode: 'replace', remoteTs: remoteTs })
            .then(function (v) {
              /* 下载后把本机残留的 mod 戳对齐到云端，否则下一次 pull 仍会因
                 mod > 远端 _ts 判定「本机更新」而跳过，形成永久卡死 */
              setMod(p.id, Math.min(getMod(p.id), remoteTs) || remoteTs);
              return v;
            });
        }
        // 两边都空：无需上传，避免空文件反复互刷
        if (!force && snapEmpty(p, snap)) {
          setStat(p.id, { state: 'idle', lastTs: getTs(p.id), error: '' });
          setResult(p.id, 'uptodate', '本机与云端均为空');
          return { id: p.id, kind: 'uptodate', detail: '本机与云端均为空' };
        }
        /* mergeOnPush：上传前先把远端增量合并进本机（课堂两端同时加分时，
           避免用本机旧计数覆盖另一端刚加的计数）；有变化则重新取快照（getSnapshot 可能是
           异步的，必须 Promise.resolve 后再 wrap，否则会把 Promise 序列化成 {} 抹掉云端） */
        if (!force && p.mergeOnPush && r && r.data && r.data.data && typeof p.mergeSnapshot === 'function') {
          return Promise.resolve(p.mergeSnapshot(r.data.data)).then(function (res) {
            if (res && res.changed === false) return writeWithRetry(p, payload, 0);
            return Promise.resolve(p.getSnapshot()).then(function (snap2) {
              return writeWithRetry(p, wrap(snap2), 0);
            });
          }).then(function () {
            setResult(p.id, 'uploaded', '已备份到云端');
            return { id: p.id, kind: 'uploaded', detail: '已备份到云端' };
          });
        }
        return writeWithRetry(p, payload, 0).then(function () {
          setResult(p.id, 'uploaded', '已备份到云端');
          return { id: p.id, kind: 'uploaded', detail: '已备份到云端' };
        });
      });
    }).catch(function (e) {
      setStat(p.id, { state: 'error', error: e && e.message || String(e) });
      setResult(p.id, 'error', e && e.message || String(e));
      return { id: p.id, kind: 'error', detail: e && e.message || String(e) };
    });
  }

  function writeWithRetry(p, payload, attempt) {
    var sha = null;
    return CS().read(p.path).then(function (r) {
      sha = r ? r.sha : null;
      return CS().write(payload, p.path, sha);
    }).then(function () {
      setTs(p.id, payload._ts);
      setStat(p.id, { state: 'idle', lastTs: payload._ts, error: '' });
      return 'pushed';
    }).catch(function (e) {
      // 409 并发：重读一次再写（LWW：仍以本机 now 时间戳为准）
      if ((e && e.status === 409 || /\(409\)/.test((e && e.message) || '')) && attempt < 1) {
        return writeWithRetry(p, wrap(payload.data), attempt + 1);
      }
      throw e;
    });
  }

  /* 补推「本机有未同步改动」的 scope。
     场景：本地改动后 3 秒防抖还没到就关页 / 刷新，push 被丢掉；
     之后每次登录或周期只 pullAll，会把状态显示成「本机已是最新」，
     但云端其实还是旧版，这条改动就永远悬着。
     判定用 sync_mod_* > sync_ts_*：push 成功后 ts 会追平/超过 mod，条件自然消失。 */
  function flushOne(p) {
    if (!ready()) return Promise.resolve({ id: p.id, kind: 'skipped', detail: '未就绪' });
    if (getMod(p.id) <= getTs(p.id)) {
      return Promise.resolve({ id: p.id, kind: 'skipped', detail: '无本机改动' });
    }
    return pushScope(p, false).catch(function () {
      return { id: p.id, kind: 'error', detail: '补传失败' };
    });
  }
  function flushLocal() {
    if (!ready()) return Promise.resolve([]);
    return Promise.all(SyncEngine.providers().map(flushOne));
  }

  function schedulePush(p) {
    if (timers[p.id]) clearTimeout(timers[p.id]);
    timers[p.id] = setTimeout(function () {
      timers[p.id] = null;
      if (applying[p.id]) return; // 正在应用远端，忽略回弹
      pushScope(p);
    }, p.pushDebounce || PUSH_DEBOUNCE);
  }

  /* ---------------- 高频拉取（课堂多端投屏场景） ---------------- */
  var fastTimers = {};   // id -> interval id
  /** 对指定 scope 每 ms 毫秒拉一次并合并（不影响全站 5 分钟周期）；后台标签页自动暂停省请求 */
  function fastPull(id, ms) {
    var p = providers[id];
    if (!p) return;
    stopFastPull(id);
    fastTimers[id] = setInterval(function () {
      if (!ready()) return;
      if (global.document && global.document.hidden) return; // 后台标签页不打扰
      pullScope(p, false);
    }, Math.max(500, ms || 2500));
  }
  function stopFastPull(id) {
    if (fastTimers[id]) { clearInterval(fastTimers[id]); delete fastTimers[id]; }
  }

  /* ---------------- 对外 API ---------------- */

  var SyncEngine = {
    register: function (p) {
      if (!p || !p.id) throw new Error('Provider 需要 id');
      p.path = p.path || (p.id + '.json');
      p.label = p.label || p.id;
      providers[p.id] = p;
      stat[p.id] = stat[p.id] || { state: 'idle', lastTs: getTs(p.id), error: '', label: p.label };

      // 订阅本地变更 → 防抖上传
      if (typeof p.subscribe === 'function') {
        try {
          p.subscribe(function () {
            if (applying[p.id]) return;          // 正在应用远端，不算本机改动
            setMod(p.id, Date.now());            // 记录本机修改时间，供「最新版」判定
            schedulePush(p);
          });
        } catch (e) { /* 订阅失败不影响其它功能 */ }
      }

      // 已登录则立即拉一次；随后补推本机未同步改动
      // （provider 可能晚于账号就绪才注册，此时 onAuthChange 的 flushLocal 已经跑过了）
      if (ready()) pullScope(p).then(function () { flushOne(p); });
      emit();
      return p;
    },

    unregister: function (id) {
      if (timers[id]) { clearTimeout(timers[id]); delete timers[id]; }
      delete providers[id];
      emit();
    },

    providers: function () { return Object.keys(providers).map(function (k) { return providers[k]; }); },

    /** 登录 / 手动触发：全量拉取本站已注册的所有 scope（只应用比本机新的） */
    pullAll: function (force) {
      if (!ready()) return Promise.resolve([]);
      return Promise.all(SyncEngine.providers().map(function (p) {
        return pullScope(p, force).catch(function () { return { id: p.id, kind: 'error', detail: '拉取失败' }; });
      }));
    },

    /** 全量上传（安全：云端更新时自动保留云端，不会用旧本机覆盖） */
    pushAll: function () {
      if (!ready()) return Promise.resolve([]);
      return Promise.all(SyncEngine.providers().map(function (p) {
        return pushScope(p, false).catch(function () { return { id: p.id, kind: 'error', detail: '上传失败' }; });
      }));
    },

    /** 全量强制上传（危险：盲目覆盖云端，UI 必须二次确认后才调用） */
    forcePushAll: function () {
      if (!ready()) return Promise.resolve([]);
      return Promise.all(SyncEngine.providers().map(function (p) {
        return pushScope(p, true).catch(function () { return { id: p.id, kind: 'error', detail: '上传失败' }; });
      }));
    },

    /** 只补推本机有未同步改动的 scope（登录 / 启动 / 周期兜底，不盲覆盖） */
    flushLocal: flushLocal,

    /** 安全双向同步：先拉云端更新，再推本机改动（均为 LWW，不丢数据） */
    syncAll: function () {
      if (!ready()) return Promise.resolve({ pull: [], push: [] });
      return SyncEngine.pullAll().then(function (pull) {
        return SyncEngine.pushAll().then(function (push) {
          return { pull: pull, push: push };
        });
      });
    },

    /** 检测「上传会覆盖云端较新数据」的 scope，供 UI 二次确认时列出 */
    conflictScopes: function () {
      if (!ready()) return Promise.resolve([]);
      return Promise.all(SyncEngine.providers().map(function (p) {
        return CS().read(p.path).then(function (r) {
          var remoteTs = (r && r.data && r.data._ts) || 0;
          var localTs = localStamp(p.id);   // 与 pushScope 同口径，避免漏报/误报
          if (remoteTs > localTs) return { id: p.id, label: p.label, remoteTs: remoteTs, lastTs: localTs };
          return null;
        }).catch(function () { return null; });
      })).then(function (arr) { return arr.filter(Boolean); });
    },

    /** 单个 scope 的安全同步（绝不盲覆盖：以最新版为准） */
    pull: function (id) { var p = providers[id]; return p ? pullScope(p, false) : Promise.resolve(null); },
    push: function (id) { var p = providers[id]; return p ? pushScope(p, false) : Promise.resolve(null); },
    /** 危险：无条件用云端覆盖本机（必须由用户二次确认后调用） */
    forcePull: function (id) { var p = providers[id]; return p ? pullScope(p, true) : Promise.resolve(null); },
    /** 危险：无条件用本机覆盖云端（必须由用户二次确认后调用） */
    forcePush: function (id) { var p = providers[id]; return p ? pushScope(p, true) : Promise.resolve(null); },

    status: function () {
      var out = {};
      Object.keys(providers).forEach(function (id) {
        out[id] = Object.assign({ lastTs: getTs(id) }, stat[id] || {});
      });
      return out;
    },
    onStatus: function (fn) {
      if (typeof fn === 'function') listeners.push(fn);
      return function () { var i = listeners.indexOf(fn); if (i >= 0) listeners.splice(i, 1); };
    },
    isReady: ready,
    /** 当前使用的后端：'cloudbase' | 'github' | ''（未登录） */
    backend: backendName,

    /** 启动周期拉取（登录后可调用；引擎也会在登录事件时自动调用） */
    start: function () {
      if (started) return;
      started = true;
      if (pullTimer) clearInterval(pullTimer);
      pullTimer = setInterval(function () {
        if (!ready()) return;
        if (global.document && global.document.hidden) return; // 后台标签页不打扰
        SyncEngine.pullAll().then(function () { flushLocal(); });
      }, PULL_INTERVAL);
    },
    stop: function () {
      started = false;
      if (pullTimer) { clearInterval(pullTimer); pullTimer = null; }
    },

    /** 高频拉取单个 scope（课堂投屏：电脑端大屏 + 手机操作，秒级同步） */
    fastPull: fastPull,
    stopFastPull: stopFastPull
  };

  /* ---------------- 账号状态联动（CloudBase / GitHub 通用） ---------------- */
  function onAuthChange() {
    if (AC() && AC().isLoggedIn()) {
      try { AC().applyToCloudStore(); } catch (e) {}
    }
    if (ready()) {
      SyncEngine.start();
      SyncEngine.pullAll().then(function () { flushLocal(); });
    } else {
      SyncEngine.stop();
      Object.keys(stat).forEach(function (id) { stat[id] = Object.assign({}, stat[id], { state: 'idle', error: '' }); });
      emit();
    }
  }
  try {
    global.addEventListener('account:change', onAuthChange);   // GitHub 账号
    global.addEventListener('sb:change', onAuthChange);          // Supabase 账号
    global.addEventListener('cb:change', onAuthChange);          // 兼容旧监听
  } catch (e) {}

  // 若脚本加载时已登录，启动一次并补推本机未同步改动
  try { if (ready()) { SyncEngine.start(); SyncEngine.pullAll().then(function () { flushLocal(); }); } } catch (e) {}
  // CloudBase 会话是异步恢复的，恢复后再拉一次 + 补推
  try {
    if (global.CBAuth && global.CBAuth.onChange) {
      global.CBAuth.onChange(function () {
        if (ready()) { SyncEngine.start(); SyncEngine.pullAll().then(function () { flushLocal(); }); }
      });
    }
  } catch (e) {}

  global.SyncEngine = SyncEngine;
})(typeof window !== 'undefined' ? window : this);
