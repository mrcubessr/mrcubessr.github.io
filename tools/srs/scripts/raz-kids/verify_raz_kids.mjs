#!/usr/bin/env node
/* =============================================================
 * RAZ 启蒙词库（raz-kids）· 真实浏览器端到端回归验证
 * -------------------------------------------------------------
 * 为什么需要它：数据层正确 ≠ 界面正确。CSS 把容器 display:none 掉、
 * hidden 被 display 覆盖、词表脚本没加载、进度迁移错位（orange 同形词）
 * 这类问题只看数据或 curl 发现不了，必须在真浏览器里跑一遍。
 *
 * 覆盖：
 *   A. 旧 raz-aa 进度迁移（旧卡调度字段 + 复习记录迁到新卡，旧牌组删除）
 *   B. 首页渲染（40 组、第一阶/第二阶分段、计数）
 *   C. 复习页（配图 / emoji 兜底、翻面、评分、完成页、重学）
 *   D. 幂等（再刷一次不重复迁移）
 *   E. 全新浏览器直接打开复习页（书签场景）也能自动建组
 *
 * 用法：
 *   node scripts/raz-kids/verify_raz_kids.mjs [--root <fto-site 根目录>] [--port 9344]
 * 环境变量：CHROME_PATH 指定 chrome/edge 可执行文件
 * 依赖：Node >= 22（自带全局 WebSocket，无需 npm 安装）
 * ============================================================= */
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const argOf = (name, dflt) => {
  const i = argv.indexOf('--' + name);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : dflt;
};
const ROOT = argOf('root', path.resolve(HERE, '../../../..'));   // fto-site 根（scripts/raz-kids 往上 4 层）
const PORT = Number(argOf('port', '9344'));
const OUT = argOf('out', path.join(os.tmpdir(), 'raz-kids-verify'));
const ORIGIN = 'http://127.0.0.1:' + PORT;
const SRS = ORIGIN + '/tools/srs/';

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.ico': 'image/x-icon',
};

/* 播种页：只在验证时由本服务器虚拟提供，不落地到仓库 */
const SEED_HTML = `<!DOCTYPE html><meta charset="utf-8"><title>seed</title>
<script src="/tools/srs/js/sm2.js"></script>
<script src="/tools/srs/js/db.js"></script>
<script>
window.__seed = async function () {
  var DB = window.SRSDB, now = Date.now();
  var mk = function (deckId, front, back, reps, interval, mark) {
    return {
      id: deckId + ':en2zh:' + front, deckId: deckId, front: front, back: back,
      hint: '', dir: 'en2zh', head: 'x', created: now - 86400000,
      state: 'review', step: 0, ease: 2.6, interval: interval, reps: reps, lapses: 0,
      due: now + 3600000, lastReviewed: now - 60000, totalTimeMs: 1234, flags: 0,
      mark: mark || '', emoji: '', img: ''
    };
  };
  var deckA = { id: 'raz-aa-颜色', name: 'RAZ AA · 颜色', type: 'raz', desc: '', config: {}, created: now - 86400000, _theme: '颜色' };
  var deckB = { id: 'raz-aa-食物', name: 'RAZ AA · 食物', type: 'raz', desc: '', config: {}, created: now - 86400000, _theme: '食物' };
  var cards = [
    mk('raz-aa-颜色', 'orange color', '橙色', 5, 10, 'red'),
    mk('raz-aa-颜色', 'red', '红色', 2, 3),
    mk('raz-aa-食物', 'orange', '橙子', 4, 6),
    mk('raz-aa-食物', 'eggnog', '蛋奶酒', 9, 20)   // 新词库已剔除，复习记录应被丢弃
  ];
  await DB.putDeck(deckA); await DB.putDeck(deckB);
  await DB.putCards(cards);
  for (var i = 0; i < cards.length; i++) {
    await DB.addReview({
      cardId: cards[i].id, deckId: cards[i].deckId, ts: now - 3600000,
      grade: 2, prevInterval: 1, nextInterval: cards[i].interval, elapsedMs: 800
    });
  }
  return { decks: 2, cards: cards.length, reviews: cards.length };
};
</script>`;

function startServer() {
  const srv = http.createServer((req, res) => {
    const u = decodeURIComponent(req.url.split('?')[0]);
    if (u === '/__seed.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(SEED_HTML);
    }
    const f = path.join(ROOT, u);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
      res.writeHead(404); return res.end('not found');
    }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise(r => srv.listen(PORT, '127.0.0.1', () => r(srv)));
}

function findChrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const cands = process.platform === 'win32' ? [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  ] : ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'];
  for (const c of cands) if (fs.existsSync(c)) return c;
  throw new Error('找不到 Chrome/Edge，请用 CHROME_PATH 指定');
}

const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
const ok = (cond, msg) => { console.log((cond ? '  [OK]   ' : '  [FAIL] ') + msg); if (!cond) fails.push(msg); };

async function launch(profile, dbgPort) {
  const chrome = spawn(findChrome(), [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
    '--remote-debugging-port=' + dbgPort, '--user-data-dir=' + profile,
    '--window-size=1000,1000', 'about:blank',
  ], { stdio: 'ignore' });
  let list = null;
  for (let i = 0; i < 60; i++) {
    try {
      list = await new Promise((res, rej) => {
        http.get({ host: '127.0.0.1', port: dbgPort, path: '/json/list' }, r => {
          let d = ''; r.on('data', c => d += c); r.on('end', () => { try { res(JSON.parse(d)); } catch (e) { rej(e); } });
        }).on('error', rej);
      });
      if (list && list.some(t => t.type === 'page')) break;
    } catch { /* 还没起 */ }
    await sleep(500);
  }
  const target = list && list.find(t => t.type === 'page');
  if (!target) throw new Error('Chrome 调试端口未就绪');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej); });
  let id = 0; const pending = new Map();
  ws.addEventListener('message', e => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) {
      const p = pending.get(m.id); pending.delete(m.id);
      m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result);
    }
  });
  const send = (method, params) => new Promise((res, rej) => {
    const i = ++id; pending.set(i, { res, rej });
    ws.send(JSON.stringify({ id: i, method, params: params || {} }));
  });
  await send('Page.enable'); await send('Runtime.enable');
  const ev = async expr => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) {
      // 不静默吞异常：页面脚本没加载 / 表达式写错时必须直接失败，
      // 否则断言会拿到 undefined 而"看起来通过"。
      throw new Error('页面内执行失败: ' + JSON.stringify(r.exceptionDetails).slice(0, 400));
    }
    return r.result.value;
  };
  const nav = async url => { await send('Page.navigate', { url }); };
  const space = async () => {
    const p = { key: ' ', code: 'Space', windowsVirtualKeyCode: 32, nativeVirtualKeyCode: 32, text: ' ' };
    await send('Input.dispatchKeyEvent', { type: 'keyDown', ...p });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', ...p });
    await sleep(380);
  };
  const shot = async name => {
    const s = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
    fs.writeFileSync(path.join(OUT, name), Buffer.from(s.data, 'base64'));
  };
  const close = async () => { try { await send('Browser.close'); } catch { /* ignore */ } chrome.kill(); await sleep(400); };
  return { send, ev, nav, space, shot, close };
}

const STATE = `(() => {
  var pic = document.getElementById('qPic');
  var img = pic ? pic.querySelector('img') : null;
  var h = function (el) { return el ? Math.round(el.getBoundingClientRect().height) : -1; };
  return {
    done: !document.getElementById('doneBox').hidden,
    quizH: h(document.getElementById('quiz')),
    gradesH: h(document.getElementById('grades')),
    picH: h(pic),
    imgSrc: img ? (img.currentSrc || img.src) : null,
    imgLoaded: img ? (img.complete && img.naturalWidth > 0) : null,
    emoji: pic ? pic.textContent : '',
    aEn: (document.getElementById('aEn') || {}).textContent,
    aText: (document.getElementById('aText') || {}).textContent,
    answerShown: !document.getElementById('answerBox').hidden,
    redoHidden: document.getElementById('btnRedoAll').hidden,
    prog: (document.getElementById('progText') || {}).textContent
  };
})()`;

(async () => {
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await startServer();
  console.log('静态服务: ' + ORIGIN + '  (root=' + ROOT + ')');

  /* ============ 阶段 1：带旧数据的浏览器，验证迁移 + 首页 + 复习 ============ */
  const b = await launch(path.join(OUT, 'p1'), PORT + 1);

  console.log('\n1) 播种旧 raz-aa 数据…');
  await b.nav(ORIGIN + '/__seed.html');
  await sleep(1200);
  const seeded = await b.ev('window.__seed()');
  console.log('   已播种:', JSON.stringify(seeded));
  ok(seeded && seeded.cards === 4, '旧牌组 / 旧卡 / 旧复习记录已写入');

  console.log('\n2) 打开首页，触发建组 + 进度迁移…');
  await b.nav(SRS + 'index.html?t=' + Date.now());
  await sleep(9000);
  const mig = await b.ev(`(async () => {
    var DB = window.SRSDB, decks = await DB.getDecks(), cards = await DB.getAllCards(),
        reviews = await DB.getReviews(), flag = await DB.getSetting('razKidsMigrated_v1', '');
    var razk = decks.filter(function (d) { return d.id.indexOf('raz-kids-') === 0; });
    var legacy = decks.filter(function (d) { return d.id.indexOf('raz-aa-') === 0; });
    var get = function (id) { return cards.filter(function (c) { return c.id === id; })[0] || null; };
    var pick = function (c) { return c ? { reps: c.reps, interval: c.interval, state: c.state, mark: c.mark, ease: c.ease } : null; };
    var cColor = get('raz-kids-colors:en2zh:orange');
    var cFruit = get('raz-kids-food-fruit:en2zh:orange');
    var cRed = get('raz-kids-colors:en2zh:red');
    var cEgg = cards.filter(function (c) { return c.front === 'eggnog'; }).length;
    var movedReviews = reviews.filter(function (r) { return (r.deckId || '').indexOf('raz-kids-') === 0; });
    return {
      razkDecks: razk.length, razkCards: cards.filter(function (c) { return (c.deckId || '').indexOf('raz-kids-') === 0; }).length,
      legacyDecks: legacy.length, legacyCards: cards.filter(function (c) { return (c.deckId || '').indexOf('raz-aa-') === 0; }).length,
      flag: !!flag, totalReviews: reviews.length, movedReviews: movedReviews.length,
      colorOrange: pick(cColor), fruitOrange: pick(cFruit), red: pick(cRed), eggnog: cEgg,
      withImg: cards.filter(function (c) { return (c.deckId || '').indexOf('raz-kids-') === 0 && c.img; }).length,
      withEmoji: cards.filter(function (c) { return (c.deckId || '').indexOf('raz-kids-') === 0 && c.emoji; }).length
    };
  })()`);
  console.log('   迁移结果:', JSON.stringify(mig));
  ok(mig.razkDecks === 40, 'raz-kids 牌组 40 组（实际 ' + mig.razkDecks + '）');
  ok(mig.razkCards === 462, 'raz-kids 卡片 462 张（实际 ' + mig.razkCards + '）');
  ok(mig.legacyDecks === 0 && mig.legacyCards === 0, '旧 raz-aa 牌组与旧卡已清理');
  ok(mig.flag === true, '迁移标记已写入（保证只迁一次）');
  ok(mig.colorOrange && mig.colorOrange.reps === 5 && mig.colorOrange.interval === 10 && mig.colorOrange.mark === 'red',
    '颜色组 orange 继承旧「orange color」进度（reps=' + (mig.colorOrange && mig.colorOrange.reps) + '）');
  ok(mig.fruitOrange && mig.fruitOrange.reps === 4,
    '水果组 orange 继承旧「orange」进度，未被颜色组串味（reps=' + (mig.fruitOrange && mig.fruitOrange.reps) + '）');
  ok(mig.red && mig.red.reps === 2, '普通词 red 进度已继承（reps=' + (mig.red && mig.red.reps) + '）');
  ok(mig.eggnog === 0, '已剔除的词 eggnog 未残留');
  ok(mig.movedReviews === 3, '复习记录迁到新卡 3 条（eggnog 的已丢弃，实际 ' + mig.movedReviews + '）');
  ok(mig.withImg === 462 && mig.withEmoji === 462, '每张卡都带 img 路径与 emoji 兜底');

  const dom = await b.ev(`(() => {
    var n = function (id) { var e = document.getElementById(id); return e ? e.children.length : -1; };
    return {
      lv1: n('razList1'), lv2: n('razList2'),
      sec1Hidden: document.getElementById('razSec1').hidden,
      sec2Hidden: document.getElementById('razSec2').hidden,
      cnt1: document.getElementById('razCnt1').textContent,
      cnt2: document.getElementById('razCnt2').textContent,
      tab: document.getElementById('razCnt').textContent,
      firstName: (document.querySelector('#razList1 .srs-deck__name') || {}).textContent
    };
  })()`);
  console.log('   首页渲染:', JSON.stringify(dom));
  ok(dom.lv1 === 22 && dom.lv2 === 18, '第一阶 22 组 / 第二阶 18 组（实际 ' + dom.lv1 + ' / ' + dom.lv2 + '）');
  ok(!dom.sec1Hidden && !dom.sec2Hidden, '两段都可见');
  ok(/22 组 · 258 词/.test(dom.cnt1) && /18 组 · 204 词/.test(dom.cnt2), '分段计数正确（' + dom.cnt1 + ' / ' + dom.cnt2 + '）');
  ok(/RAZ 启蒙/.test(dom.firstName || ''), '牌组名带「RAZ 启蒙」（' + dom.firstName + '）');
  await b.ev(`document.querySelector('.srs-tab--raz').click()`);
  await sleep(500);
  await b.shot('01-index-raz.png');

  console.log('\n3) 进入复习页（raz-kids-animals-pet）…');
  await b.nav(SRS + 'review.html?deck=' + encodeURIComponent('raz-kids-animals-pet') + '&t=' + Date.now());
  await sleep(6000);
  const q = await b.ev(STATE);
  console.log('   题面:', JSON.stringify(q));
  ok(q.picH > 0, '题面配图容器可见（高度 ' + q.picH + 'px）');
  ok(q.imgLoaded === true || !!q.emoji, '有图出图、无图回退 emoji（img=' + q.imgLoaded + ' emoji=' + q.emoji + '）');
  ok(q.gradesH === 0, '未翻面时评分按钮隐藏');
  await b.shot('02-question.png');
  await b.space();
  const a = await b.ev(STATE);
  console.log('   答案:', JSON.stringify(a));
  ok(a.answerShown === true, '答案区已展开');
  ok(!!a.aEn && !!a.aText, '答案含英文 + 中文（' + a.aEn + ' / ' + a.aText + '）');

  console.log('\n4) 空格评分走完一轮…');
  let last = null;
  for (let i = 0; i < 30; i++) { await b.space(); last = await b.ev(STATE); if (last.done) break; }
  console.log('   完成页:', JSON.stringify(last));
  ok(last && last.done === true, '走完一轮进入完成页');
  ok(last && last.quizH === 0 && last.gradesH === 0, '完成页旧卡片与评分按钮已隐藏');
  ok(last && last.redoHidden === false, '「全部重新学一遍」按钮已出现');
  await b.shot('03-done.png');

  console.log('\n5) 幂等：再刷一次首页，不应重复迁移…');
  const rvBefore = await b.ev(`(async () => {
    var r = await window.SRSDB.getReviews();
    return r.filter(function (x) { return (x.deckId || '').indexOf('raz-kids-') === 0; }).length;
  })()`);
  await b.nav(SRS + 'index.html?t=' + Date.now());
  await sleep(6000);
  const again = await b.ev(`(async () => {
    var DB = window.SRSDB, decks = await DB.getDecks(), cards = await DB.getAllCards(), reviews = await DB.getReviews();
    return {
      razkDecks: decks.filter(function (d) { return d.id.indexOf('raz-kids-') === 0; }).length,
      razkCards: cards.filter(function (c) { return (c.deckId || '').indexOf('raz-kids-') === 0; }).length,
      reviews: reviews.filter(function (r) { return (r.deckId || '').indexOf('raz-kids-') === 0; }).length
    };
  })()`);
  console.log('   二次加载:', JSON.stringify(again), '（刷新前复习记录 ' + rvBefore + ' 条）');
  ok(again.razkDecks === 40 && again.razkCards === 462, '牌组与卡片数量不变');
  ok(again.reviews === rvBefore, '复习记录未重复膨胀（' + rvBefore + ' → ' + again.reviews + '）');

  console.log('\n5b) 模拟云同步把旧牌组带回本地（多设备场景）…');
  await b.nav(ORIGIN + '/__seed.html');
  await sleep(1200);
  await b.ev('window.__seed()');
  await b.nav(SRS + 'index.html?t=' + Date.now());
  await sleep(6000);
  const resid = await b.ev(`(async () => {
    var DB = window.SRSDB, decks = await DB.getDecks(), cards = await DB.getAllCards(), reviews = await DB.getReviews();
    var c = cards.filter(function (x) { return x.id === 'raz-kids-colors:en2zh:orange'; })[0] || null;
    return {
      legacyDecks: decks.filter(function (d) { return d.id.indexOf('raz-aa-') === 0; }).length,
      legacyCards: cards.filter(function (x) { return (x.deckId || '').indexOf('raz-aa-') === 0; }).length,
      razkDecks: decks.filter(function (d) { return d.id.indexOf('raz-kids-') === 0; }).length,
      reviews: reviews.filter(function (r) { return (r.deckId || '').indexOf('raz-kids-') === 0; }).length,
      colorOrangeReps: c ? c.reps : null
    };
  })()`);
  console.log('   残留处理:', JSON.stringify(resid));
  ok(resid.legacyDecks === 0 && resid.legacyCards === 0, '同步回来的旧牌组被清理干净');
  ok(resid.razkDecks === 40, '新牌组不受影响');
  ok(resid.reviews === rvBefore, '复习记录未被重复迁移（' + rvBefore + ' → ' + resid.reviews + '）');
  await b.close();

  /* ============ 阶段 2：全新浏览器，直接打开复习页 ============ */
  console.log('\n6) 全新浏览器直接打开复习页（书签场景）…');
  const b2 = await launch(path.join(OUT, 'p2'), PORT + 2);
  await b2.nav(SRS + 'review.html?deck=' + encodeURIComponent('raz-kids-animals-farm') + '&t=' + Date.now());
  await sleep(9000);
  const fresh = await b2.ev(STATE);
  const freshDb = await b2.ev(`(async () => {
    var DB = window.SRSDB, decks = await DB.getDecks();
    return { razkDecks: decks.filter(function (d) { return d.id.indexOf('raz-kids-') === 0; }).length };
  })()`);
  console.log('   全新题面:', JSON.stringify(fresh), JSON.stringify(freshDb));
  ok(freshDb.razkDecks === 40, '未访问首页也自动建满 40 组');
  ok(fresh.picH > 0 && (fresh.imgLoaded === true || !!fresh.emoji), '题面正常出图 / emoji');
  await b2.shot('04-fresh-question.png');
  await b2.close();

  srv.close();
  console.log('\n截图输出目录: ' + OUT);
  if (fails.length) { console.log('\n结果：失败 ' + fails.length + ' 项\n - ' + fails.join('\n - ')); process.exit(1); }
  console.log('\n结果：全部通过 ✅');
})().catch(e => { console.error(e); process.exit(1); });
