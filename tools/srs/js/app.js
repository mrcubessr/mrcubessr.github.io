/* =============================================================
 * SRS · 应用层共享逻辑
 * -------------------------------------------------------------
 * 依赖：sm2.js(SM2) / db.js(SRSDB) / data/assoc-words.js(SRS_ASSOC)
 * ============================================================= */
(function (root) {
  'use strict';
  var SM2 = root.SM2, DB = root.SRSDB;
  var DAY = 86400000;

  var PRESET_PREFIX = 'assoc-3bld';          // 旧版单一牌组 id，迁移时删除
  var PRESET_OLD_ID = 'assoc-3bld';
  var PRESET_NAME = '三盲联想词';

  var DEFAULT_DECK_CFG = {
    dirMode: 'mix',      // c2w | w2c | mix（自定义公式牌组默认双向；联想词子牌组强制 c2w）
    heads: [],           // 空 = 全部字头
    dailyNew: 20,
    dailyReview: 200,
    showHint: true,
    // 卡片呈现：字号（px）与文字颜色。留空颜色 = 使用主题默认 token
    qFont: 56,           // 正面大词字号
    aFont: 32,           // 背面答案字号（RAZ 英文也用此值）
    frontColor: '',      // 正面文字颜色（hex 或空）
    backColor: ''        // 背面文字颜色（hex 或空）
  };

  function deckCfg(d) {
    var c = {}, k;
    for (k in DEFAULT_DECK_CFG) c[k] = DEFAULT_DECK_CFG[k];
    if (d && d.config) for (k in d.config) if (d.config[k] !== undefined) c[k] = d.config[k];
    return c;
  }

  function uid(p) {
    return (p || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  function todayStart(cutoffHour) {
    return SM2.dayStart(Date.now(), cutoffHour === undefined ? 4 : cutoffHour);
  }

  /* ---------------- 预置牌组：三盲联想词，按字头拆成独立子牌组 ---------------- */
  /** 返回词表里出现过的字头（字母）列表，升序 */
  function assocLetters() {
    var set = {};
    (root.SRS_ASSOC || []).forEach(function (w) { if (w.h) set[w.h] = 1; });
    return Object.keys(set).sort();
  }
  function assocDeckId(L) { return PRESET_PREFIX + '-' + L; }

  /** 单个字头牌组定义：单向（码→词） */
  function buildAssocDeck(L, now) {
    var c = deckCfg();
    c.dirMode = 'c2w';     // 单向：只看代码 → 回忆联想词
    c.heads = [L];
    c.showHint = true;
    return {
      id: assocDeckId(L),
      name: '联想词 ' + L + ' 组',
      type: 'assoc',
      desc: '代码 → 联想词（' + L + ' 字头，单向记忆）',
      config: c,
      created: now,
      _letter: L
    };
  }

  /** 单个字头的卡片（仅 c2w 单向，front=代码 back=联想词） */
  function buildAssocCards(L, now) {
    var out = [];
    (root.SRS_ASSOC || []).forEach(function (w) {
      if (w.h !== L) return;
      var s = SM2.newCard(assocDeckId(L) + ':c2w:' + w.c, assocDeckId(L), now);
      out.push(Object.assign(s, {
        front: w.c, back: w.w, hint: w.p, dir: 'c2w', head: w.h, created: now
      }));
    });
    return out;
  }

  /** 保证每个字头子牌组存在；已存在则不覆盖进度（仅补齐词表新增的卡）。迁移：删旧单一牌组。 */
  function ensurePresets() {
    var now = Date.now();
    var letters = assocLetters();
    // 1) 迁移：删除旧版单一牌组（含其卡片与复习记录）
    return DB.getDeck(PRESET_OLD_ID).then(function (old) {
      if (!old) return;
      return DB.delDeck(PRESET_OLD_ID);
    }).then(function () {
      // 2) 逐字头确保牌组 + 补齐缺失卡
      return Promise.all(letters.map(function (L) {
        return DB.getDeck(assocDeckId(L)).then(function (d) {
          if (d) {
            return DB.getCards(assocDeckId(L)).then(function (cards) {
              var have = {};
              cards.forEach(function (c) { have[c.id] = 1; });
              var add = buildAssocCards(L, now).filter(function (c) { return !have[c.id]; });
              return add.length ? DB.putCards(add) : null;
            });
          }
          return DB.putDeck(buildAssocDeck(L, now))
            .then(function () { return DB.putCards(buildAssocCards(L, now)); });
        });
      }));
    }).then(function () {
      // 3) 读音去重订正（2026-10-30）：修掉历史遗留的 3 组重复读音。
      //    仅当卡片读音「仍等于旧值」时才改，避免覆盖用户已自行修改过的读音；幂等。
      return fixDuplicatePinyin();
    }).then(function () {
      // 4) 读音回填（2026-11-03）：词表已用 pinyin-pro 给 89 个空读音词补读音，
      //    把旧卡中 hint 仍为空者补上；幂等、不覆盖用户已填值。
      return fillEmptyHint();
    });
  }

  /** 读音去重订正表：code -> [旧读音, 新读音]。新读音取自该词自身的字且声调正确。 */
  var PY_DEDUP_FIX = {
    GD: ['gāo', 'dá'],   // 高达 → 达
    CG: ['chún', 'gāo'], // 唇膏 → 膏（原与鹌鹑蛋 chún 重复）
    FL: ['fèng', 'lí'],  // 凤梨 → 梨（原与凤凰 fèng 重复）
    FG: ['fà', 'gū'],    // 发箍 → 箍（原 fà 让位给润发）
    RF: ['rùn', 'fà']    // 润发 → 发（原与润滑油 rùn 重复）
  };

  function fixDuplicatePinyin() {
    if (!DB.getAllCards) return Promise.resolve();
    return DB.getAllCards().then(function (cards) {
      var ups = [];
      cards.forEach(function (c) {
        var f = PY_DEDUP_FIX[c.front];
        if (f && c.hint === f[0]) {
          var n = Object.assign({}, c, { hint: f[1] });
          ups.push(n);
        }
      });
      return ups.length ? DB.putCards(ups) : null;
    }).catch(function () { /* 订正失败不阻断主流程 */ });
  }

  /** 2026-11-03：把词表里已有读音、但旧卡 hint 为空的卡片补上读音（幂等）。
   *  词表（SRS_ASSOC）已用 pinyin-pro 给 89 个空读音词补了首字读音；存量卡创建时
   *  hint 取自当时的空 p，故需回填。仅当 card.hint 为空且词表有 p 时才补，不覆盖用户已填值。 */
  var _assocByCode = null;
  function assocByCodeMap() {
    if (_assocByCode) return _assocByCode;
    _assocByCode = {};
    (root.SRS_ASSOC || []).forEach(function (w) { _assocByCode[w.c] = w; });
    return _assocByCode;
  }
  function fillEmptyHint() {
    if (!DB.getAllCards) return Promise.resolve();
    var map = assocByCodeMap();
    return DB.getAllCards().then(function (cards) {
      var ups = [];
      cards.forEach(function (c) {
        if (c.deckId && c.deckId.indexOf(PRESET_PREFIX) === 0 &&
            (!c.hint || !c.hint.trim()) && map[c.front] && map[c.front].p) {
          ups.push(Object.assign({}, c, { hint: map[c.front].p }));
        }
      });
      return ups.length ? DB.putCards(ups) : null;
    }).catch(function () { /* 回填失败不阻断主流程 */ });
  }

  /** 重置全部联想词子牌组（含卡片与复习记录） */
  function resetPreset() {
    return Promise.all(assocLetters().map(function (L) {
      return DB.getDeck(assocDeckId(L)).then(function (d) {
        return d ? DB.delDeck(assocDeckId(L)) : null;
      });
    }));
  }

  /* ---------------- 预置牌组：RAZ AA 词汇，按主题拆成独立子牌组 ---------------- */
  var RAZ_PREFIX = 'raz-aa';
  var RAZ_TYPE = 'raz';
  var RAZ_THEME_ORDER = [
    '动物·农场', '动物·宠物', '动物·野生动物', '动物·海洋与水', '颜色', '数字', '衣服', '食物',
    '身体', '人·家庭', '物品·玩具', '场所', '自然·天气', '动作动词', '形容词', '形状',
    '方位·介词', '时间', '职业·社区', '高频功能词', '书的结构', '节日·活动'
  ];
  function razThemes() {
    var set = {}, order = RAZ_THEME_ORDER.slice();
    (root.RAZ_AA || []).forEach(function (w) { if (w.theme) set[w.theme] = 1; });
    order = order.filter(function (t) { return set[t]; });
    Object.keys(set).forEach(function (t) { if (order.indexOf(t) < 0) order.push(t); });
    return order;
  }
  function razDeckId(T) { return RAZ_PREFIX + '-' + T; }
  function buildRazDeck(T, now) {
    var c = deckCfg();
    c.dirMode = 'en2zh';   // 单向：英文 → 中文
    c.heads = [T];
    c.showHint = false;
    c.dailyNew = 10;      // 适合幼儿：每天最多新学 10 张
    c.dailyReview = 200;
    return {
      id: razDeckId(T),
      name: 'RAZ AA · ' + T,
      type: RAZ_TYPE,
      desc: '英文 → 中文（' + T + '，单向认读）',
      config: c,
      created: now,
      _theme: T
    };
  }
  function buildRazCards(T, now) {
    var out = [];
    (root.RAZ_AA || []).forEach(function (w) {
      if (w.theme !== T) return;
      var s = SM2.newCard(razDeckId(T) + ':en2zh:' + w.en, razDeckId(T), now);
      out.push(Object.assign(s, {
        front: w.en, back: w.zh, hint: '', dir: 'en2zh', head: T, created: now,
        emoji: w.emoji || '', img: w.img || ''
      }));
    });
    return out;
  }
  function ensureRazPresets() {
    var now = Date.now();
    var themes = razThemes();
    var emojiByEn = {}, imgByEn = {};
    (root.RAZ_AA || []).forEach(function (w) {
      emojiByEn[w.en] = w.emoji || '';
      imgByEn[w.en] = w.img || '';
    });
    return Promise.all(themes.map(function (T) {
      return DB.getDeck(razDeckId(T)).then(function (d) {
        if (d) {
          return DB.getCards(razDeckId(T)).then(function (cards) {
            var have = {};
            cards.forEach(function (c) { have[c.id] = 1; });
            var add = buildRazCards(T, now).filter(function (c) { return !have[c.id]; });
            // 旧卡补图：把当前词表里对应的 emoji/img 写回
            // 注意：早期版本的卡 img 可能是空字符串（只有 emoji），
            // 因此不能只判 undefined，必须同时判空，否则新配的图永远补不进去。
            var upd = cards.filter(function (c) {
              return !c.img && imgByEn[c.front];
            }).map(function (c) {
              c.emoji = emojiByEn[c.front] || c.emoji || '';
              c.img = imgByEn[c.front] || '';
              return c;
            });
            return Promise.all([
              add.length ? DB.putCards(add) : null,
              upd.length ? DB.putCards(upd) : null
            ]);
          });
        }
        return DB.putDeck(buildRazDeck(T, now))
          .then(function () { return DB.putCards(buildRazCards(T, now)); });
      });
    }));
  }
  function resetRazPreset() {
    return Promise.all(razThemes().map(function (T) {
      return DB.getDeck(razDeckId(T)).then(function (d) {
        return d ? DB.delDeck(razDeckId(T)) : null;
      });
    }));
  }

  /* ---------------- 预置牌组：RAZ 启蒙词库（5 岁前），按组拆成独立子牌组 ----------------
   * 词表来自 data/raz-kids.js（由 scripts/raz-kids/build_raz_kids.py 生成）。
   * 与旧 raz-aa 牌组的关系：本地只要还残留旧牌组，就按单词把旧卡的 SM-2 调度字段
   * 与复习记录迁到新卡，迁完删除旧牌组。是否迁移以"本地实际数据"为准（见
   * ensureRazKidsPresets 里的 hasNew 判据），settings 里的标记只记录最近一次迁移时间。
   * ------------------------------------------------------------------------- */
  var RAZK_PREFIX = 'raz-kids';
  /** 最近一次迁移/清理的时间戳（仅作记录，不作为是否迁移的判据） */
  var RAZK_MIGRATED_KEY = 'razKidsMigrated_v1';
  /** 新卡继承旧卡时复制的调度字段（created 不动，保持新卡排序） */
  var RAZK_INHERIT_FIELDS = [
    'state', 'step', 'ease', 'interval', 'reps', 'lapses',
    'due', 'lastReviewed', 'totalTimeMs', 'flags', 'mark'
  ];

  function razKidsGroups() { return (root.RAZ_KIDS_GROUPS || []).slice(); }
  function razKidsDeckId(gid) { return RAZK_PREFIX + '-' + gid; }

  /** 新词在旧 raz-aa 词表里对应的键：有 legacyEn 用 legacyEn，否则用 en 本身 */
  function razKidsOldKeys(w) { return w.legacyEn ? [w.legacyEn] : [w.en]; }

  function buildRazKidsDeck(g, now) {
    var c = deckCfg();
    c.dirMode = 'en2zh';   // 单向：英文 → 中文
    c.heads = [g.id];
    c.showHint = false;
    c.dailyNew = 10;       // 适合幼儿：每天最多新学 10 张
    c.dailyReview = 200;
    return {
      id: razKidsDeckId(g.id),
      name: 'RAZ 启蒙 · ' + g.name,
      type: RAZ_TYPE,
      desc: '英文 → 中文（' + g.cat + ' · ' + g.name + '，' + g.count + ' 词，单向认读）',
      config: c,
      created: now,
      _group: g.id,
      _level: g.level,
      _cat: g.cat
    };
  }

  function buildRazKidsCards(g, now) {
    var out = [], id = razKidsDeckId(g.id);
    (root.RAZ_KIDS || []).forEach(function (w) {
      if (w.group !== g.id) return;
      var s = SM2.newCard(id + ':en2zh:' + w.en, id, now);
      out.push(Object.assign(s, {
        front: w.en, back: w.zh, hint: '', dir: 'en2zh', head: g.id, created: now,
        emoji: w.emoji || '', img: w.img || '', src: w.src || ''
      }));
    });
    return out;
  }

  /** 把旧卡的调度进度写到新卡上（只在新卡刚创建时调用，不覆盖已有进度） */
  function razKidsInherit(card, w, oldByWord) {
    var keys = razKidsOldKeys(w), old = null, i;
    for (i = 0; i < keys.length; i++) {
      if (oldByWord[keys[i]]) { old = oldByWord[keys[i]]; break; }
    }
    if (!old) return false;
    RAZK_INHERIT_FIELDS.forEach(function (k) {
      if (old[k] !== undefined) card[k] = old[k];
    });
    return true;
  }

  /** 读旧 raz-aa 牌组 / 卡片 / 复习记录；本地没有旧数据时返回 null */
  function razKidsReadLegacy() {
    return DB.getDecks().then(function (decks) {
      var legacyDecks = (decks || []).filter(function (d) {
        return d && d.id && d.id.indexOf(RAZ_PREFIX + '-') === 0;
      });
      if (!legacyDecks.length) return null;
      return DB.getAllCards().then(function (cards) {
        var legacyCards = (cards || []).filter(function (c) {
          return c.deckId && c.deckId.indexOf(RAZ_PREFIX + '-') === 0;
        });
        return DB.getReviews().then(function (reviews) {
          return { decks: legacyDecks, cards: legacyCards, reviews: reviews || [] };
        });
      });
    });
  }

  function ensureRazKidsPresets() {
    var now = Date.now();
    var groups = razKidsGroups();
    if (!groups.length) return Promise.resolve();

    return DB.getDecks().then(function (decks) {
      // 新牌组是否已经建过。建过 = 进度早已迁完；此时本地若还残留旧牌组
      // （多设备云同步把旧数据带回来了），只做清理，不再继承进度 / 迁移复习记录，
      // 否则复习记录会重复。判据用"本地实际数据"而不是 settings 里的标记，
      // 因为标记会随云同步走，另一台设备可能标记已设但本地仍是旧数据。
      var hasNew = (decks || []).some(function (d) {
        return d && d.id && d.id.indexOf(RAZK_PREFIX + '-') === 0;
      });
      return razKidsReadLegacy().then(function (legacy) {
        return { legacy: legacy, inherit: !!legacy && !hasNew };
      });
    }).then(function (ctx) {
      var legacy = ctx.legacy, inherit = ctx.inherit;
      // 旧卡索引：单词 → 旧卡（同词多张时取复习次数更多的）
      var oldByWord = {}, oldIdToWord = {};
      if (inherit) {
        legacy.cards.forEach(function (c) {
          var k = String(c.front || '');
          oldIdToWord[c.id] = k;
          var prev = oldByWord[k];
          if (!prev || (c.reps || 0) > (prev.reps || 0)) oldByWord[k] = c;
        });
      }
      var wordByEn = {};
      (root.RAZ_KIDS || []).forEach(function (w) { wordByEn[w.group + '\u0000' + w.en] = w; });

      return Promise.all(groups.map(function (g) {
        var id = razKidsDeckId(g.id);
        return DB.getDeck(id).then(function (d) {
          if (d) {
            return DB.getCards(id).then(function (cards) {
              var have = {};
              cards.forEach(function (c) { have[c.id] = 1; });
              var fresh = buildRazKidsCards(g, now).filter(function (c) { return !have[c.id]; });
              fresh.forEach(function (c) {
                var w = wordByEn[g.id + '\u0000' + c.front];
                if (inherit && w) razKidsInherit(c, w, oldByWord);
              });
              // 词表是配图的唯一权威：卡上的 img/emoji 与词表不一致就写回。
              // 注意不能只判空——旧卡的 img 指向已删除的 data/img/（RAZ 原书截图），
              // 必须按词表改成 data/img-kids/ 才会换用新图。
              // 用户自己上传的 data: 内嵌图不动。
              var emojiByEn = {}, imgByEn = {};
              (root.RAZ_KIDS || []).forEach(function (w) {
                if (w.group !== g.id) return;
                emojiByEn[w.en] = w.emoji || '';
                imgByEn[w.en] = w.img || '';
              });
              var upd = cards.filter(function (c) {
                var wi = imgByEn[c.front], we = emojiByEn[c.front];
                var userImg = typeof c.img === 'string' && c.img.indexOf('data:') === 0;
                return (wi && !userImg && c.img !== wi) || (we && c.emoji !== we);
              }).map(function (c) {
                c.emoji = emojiByEn[c.front] || c.emoji || '';
                if (imgByEn[c.front]) c.img = imgByEn[c.front];
                return c;
              });
              return Promise.all([
                fresh.length ? DB.putCards(fresh) : null,
                upd.length ? DB.putCards(upd) : null
              ]);
            });
          }
          return DB.putDeck(buildRazKidsDeck(g, now)).then(function () {
            var fresh = buildRazKidsCards(g, now);
            fresh.forEach(function (c) {
              var w = wordByEn[g.id + '\u0000' + c.front];
              if (inherit && w) razKidsInherit(c, w, oldByWord);
            });
            return DB.putCards(fresh);
          });
        });
      })).then(function () {
        if (!legacy) return null;

        // 复习记录迁移：旧 cardId → 旧单词 → 新 cardId
        var moved = [];
        if (inherit) {
          var newIdByOldWord = {};
          (root.RAZ_KIDS || []).forEach(function (w) {
            var nid = razKidsDeckId(w.group) + ':en2zh:' + w.en;
            razKidsOldKeys(w).forEach(function (k) { newIdByOldWord[k] = nid; });
          });
          moved = legacy.reviews.filter(function (r) {
            var word = oldIdToWord[r.cardId];
            return word && newIdByOldWord[word];
          }).map(function (r) {
            var nid = newIdByOldWord[oldIdToWord[r.cardId]];
            var o = {};
            for (var k in r) if (k !== 'id') o[k] = r[k];   // 去掉 id，让 IndexedDB 重新自增
            o.cardId = nid;
            o.deckId = nid.slice(0, nid.indexOf(':en2zh:'));
            return o;
          });
        }
        return Promise.all(moved.map(function (r) { return DB.addReview(r); }))
          .then(function () {
            // 旧牌组连同旧卡、旧复习记录一并删除
            return Promise.all(legacy.decks.map(function (d) { return DB.delDeck(d.id); }));
          })
          .then(function () {
            return DB.setSetting(RAZK_MIGRATED_KEY, String(now));
          });
      });
    });
  }

  function resetRazKidsPreset() {
    return Promise.all(razKidsGroups().map(function (g) {
      return DB.getDeck(razKidsDeckId(g.id)).then(function (d) {
        return d ? DB.delDeck(razKidsDeckId(g.id)) : null;
      });
    }));
  }

  /* ---------------- 队列 ---------------- */
  function matchDir(card, mode) {
    if (!mode || mode === 'mix') return true;
    if (!card.dir) return true;
    return card.dir === mode;
  }
  function matchHead(card, heads) {
    if (!heads || !heads.length) return true;
    return heads.indexOf(card.head) >= 0;
  }

  /**
   * 构建学习队列
   * @param {Object} opts {mode:'due'|'practice'}  practice=忽略到期与每日上限，全组可反复练
   * @returns {Promise<{cards:Array, newCount:number, reviewCount:number, learnCount:number}>}
   */
  function buildQueue(deck, allCards, now, opts) {
    opts = opts || {};
    now = now || Date.now();
    var cfg = deckCfg(deck);
    var pool = allCards.filter(function (c) {
      return matchDir(c, cfg.dirMode) && matchHead(c, cfg.heads);
    });
    // 反复练习模式：不打到期/每日上限，全组可反复练；打乱顺序避免与上次雷同
    if (opts.mode === 'practice') {
      var pq = pool.slice();
      for (var s = pq.length - 1; s > 0; s--) {
        var r = Math.floor(Math.random() * (s + 1));
        var tmp = pq[s]; pq[s] = pq[r]; pq[r] = tmp;
      }
      return Promise.resolve({ cards: pq, newCount: 0, reviewCount: pq.length, learnCount: 0 });
    }
    var due = pool.filter(function (c) { return SM2.isDue(c, now); });
    due.sort(function (a, b) { return (a.due || 0) - (b.due || 0); });

    var learn = due.filter(function (c) { return c.state === 'learning' || c.state === 'relearning'; });
    var rev = due.filter(function (c) { return c.state === 'review'; });
    var fresh = due.filter(function (c) { return c.state === 'new'; });

    return todayNewCount(deck.id, now).then(function (used) {
      var remain = Math.max(0, (cfg.dailyNew || 20) - used);
      var newTake = fresh.slice(0, remain);
      rev = rev.slice(0, cfg.dailyReview || 200);

      // 交替：每 3 张复习插 1 张新卡
      var q = learn.slice(), i = 0, j = 0, n = 0;
      while (i < rev.length || j < newTake.length) {
        for (var t = 0; t < 3 && i < rev.length; t++) q.push(rev[i++]);
        if (j < newTake.length) q.push(newTake[j++]);
        if (++n > 100000) break;
      }
      return {
        cards: q, newCount: newTake.length, reviewCount: rev.length, learnCount: learn.length
      };
    });
  }

  /** 标记名（与浏览页 MARKS 保持一致） */
  var MARK_NAMES = { red: '重点', orange: '需巩固', yellow: '一般', green: '已掌握', blue: '易错' };

  /** 跨所有联想词字母组，收集 mark===mark 的卡，组成一个虚拟牌组（用于"按标记练习"） */
  function buildMarkDeck(mark, now) {
    var c = deckCfg();
    c.dirMode = 'c2w'; c.heads = [];
    var letters = assocLetters();
    return Promise.all(letters.map(function (L) {
      return DB.getCards(assocDeckId(L));
    })).then(function (lists) {
      var cards = [];
      lists.forEach(function (l) {
        (l || []).forEach(function (card) { if (card.mark === mark) cards.push(card); });
      });
      return { cards: cards, config: c, name: '标记·' + (MARK_NAMES[mark] || mark) };
    });
  }

  /** 今日已学新卡数（按复习日志中 isNew 标记统计） */
  function todayNewCount(deckId, now) {
    var from = todayStart();
    return DB.getReviewsByDeck(deckId).then(function (rs) {
      return rs.filter(function (r) { return r.ts >= from && r.isNew; }).length;
    });
  }

  /** 今日已复习次数 */
  function todayReviewCount(deckId, now) {
    var from = todayStart();
    return DB.getReviewsByDeck(deckId).then(function (rs) {
      return rs.filter(function (r) { return r.ts >= from; }).length;
    });
  }

  /* ---------------- 答题 ---------------- */
  function answer(card, grade, elapsedMs, globalCfg) {
    var now = Date.now();
    var wasNew = card.state === 'new';
    var r = SM2.schedule(card, grade, globalCfg, now);
    card.state = r.state; card.interval = r.interval; card.ease = r.ease;
    card.step = r.step; card.reps = r.reps; card.lapses = r.lapses;
    card.due = r.due; card.lastReviewed = now;
    card.totalTimeMs = (card.totalTimeMs || 0) + (elapsedMs || 0);
    return DB.putCard(card).then(function () {
      return DB.addReview({
        cardId: card.id, deckId: card.deckId, ts: now, grade: grade,
        isNew: wasNew, prevInterval: card.interval, nextInterval: r.interval,
        elapsedMs: elapsedMs || 0
      });
    }).then(function () { return r; });
  }

  /* ---------------- 统计 ---------------- */
  function deckStats(deck, cards, reviews, now) {
    now = now || Date.now();
    var cfg = deckCfg(deck);
    var pool = cards.filter(function (c) {
      return matchDir(c, cfg.dirMode) && matchHead(c, cfg.heads);
    });
    var s = { total: pool.length, new: 0, learn: 0, review: 0, due: 0, mature: 0, young: 0 };
    pool.forEach(function (c) {
      if (c.state === 'new') s.new++;
      else if (c.state === 'learning' || c.state === 'relearning') s.learn++;
      else s.review++;
      if (SM2.isDue(c, now)) s.due++;
      if (c.state === 'review') (c.interval >= 21 ? s.mature++ : s.young++);
    });
    return s;
  }

  /** 近 N 天每日复习量（用于热力图/柱状图） */
  function dailyCounts(reviews, days, now) {
    now = now || Date.now();
    var out = [], i, d, key;
    var map = {};
    reviews.forEach(function (r) {
      var ds = SM2.dayStart(r.ts, 4);
      map[ds] = (map[ds] || 0) + 1;
    });
    var today = SM2.dayStart(now, 4);
    for (i = days - 1; i >= 0; i--) {
      d = today - i * DAY;
      out.push({ day: d, count: map[d] || 0 });
    }
    return out;
  }

  /** 未来到期预测 */
  function forecast(cards, days, now) {
    now = now || Date.now();
    var out = [], i, lo, hi;
    var today = SM2.dayStart(now, 4);
    for (i = 0; i < days; i++) {
      lo = today + i * DAY; hi = lo + DAY;
      out.push({
        day: lo,
        n: cards.filter(function (c) {
          return c.state !== 'new' && c.due >= lo && c.due < hi;
        }).length
      });
    }
    return out;
  }

  /** 正确率（非"重来"占比） */
  function accuracy(reviews) {
    if (!reviews.length) return 0;
    var good = reviews.filter(function (r) { return r.grade > 0; }).length;
    return Math.round(good / reviews.length * 100);
  }

  /* ---------------- blddb 范围生成 ---------------- */
  var _idx = null;
  function loadBlddbIndex() {
    if (_idx) return Promise.resolve(_idx);
    return fetch('data/blddb-index.json').then(function (r) { return r.json(); })
      .then(function (j) { _idx = j; return j; });
  }

  /** 取某类型下、符合首字母条件的编码列表 */
  function codesInRange(idx, type, heads, limit) {
    var t = idx[type];
    if (!t) return [];
    var codes = t.codes;
    if (heads && heads.length) {
      var set = {};
      heads.forEach(function (h) { set[h] = 1; });
      codes = codes.filter(function (c) { return set[c[0]]; });
    }
    if (limit && limit > 0) codes = codes.slice(0, limit);
    return codes;
  }

  /** 从 blddb 拉取某类型的公式表（按需，文件较大） */
  function loadAlgs(type, onProgress) {
    return loadBlddbIndex().then(function (idx) {
      var t = idx[type];
      if (!t) return Promise.reject(new Error('未知类型 ' + type));
      var url = '/tools/3bld/blddb/assets/json/' + t.file;
      return fetch(url).then(function (r) {
        if (!r.ok) throw new Error('加载失败 ' + r.status);
        return r.json();
      });
    });
  }

  /* ---------------- 导入导出 ---------------- */
  function exportJSON() {
    return DB.dump().then(function (d) {
      return JSON.stringify(d, null, 2);
    });
  }
  function importJSON(text, mode) {
    var data = JSON.parse(text);
    if (!data || !data.decks) throw new Error('不是有效的备份文件');
    return DB.restore(data, mode);
  }

  root.SRS = {
    PRESET_PREFIX: PRESET_PREFIX, assocLetters: assocLetters, assocDeckId: assocDeckId,
    DEFAULT_DECK_CFG: DEFAULT_DECK_CFG,
    deckCfg: deckCfg, uid: uid, todayStart: todayStart,
    ensurePresets: ensurePresets, resetPreset: resetPreset,
    ensureRazPresets: ensureRazPresets, resetRazPreset: resetRazPreset,
    razThemes: razThemes, razDeckId: razDeckId,
    razKidsGroups: razKidsGroups, razKidsDeckId: razKidsDeckId,
    ensureRazKidsPresets: ensureRazKidsPresets, resetRazKidsPreset: resetRazKidsPreset,
    buildQueue: buildQueue, answer: answer,
    buildMarkDeck: buildMarkDeck, MARK_NAMES: MARK_NAMES,
    todayNewCount: todayNewCount, todayReviewCount: todayReviewCount,
    deckStats: deckStats, dailyCounts: dailyCounts, forecast: forecast, accuracy: accuracy,
    loadBlddbIndex: loadBlddbIndex, codesInRange: codesInRange, loadAlgs: loadAlgs,
    exportJSON: exportJSON, importJSON: importJSON
  };
})(window);
