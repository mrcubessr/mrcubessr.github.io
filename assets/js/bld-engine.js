/* =========================================================
   assets/js/bld-engine.js — 三盲盲拧解法引擎（无 DOM 依赖）

   从 tools/bldtrainer 的读码工具抽取的核心算法：
   · 轻量魔方状态机（initialize / operate / operatealg / track1 / track2）
   · 读码四件套：edgeRead(棱块读码) / edgeOrientation(棱块翻色) /
     cornerRead(角块读码) / cornerOrientation(角块翻色)
   · 坐标朝向 24 种、随机打乱生成、奇偶性

   对外暴露 window.BLDEngine（浏览器）与 module.exports（Node 测试）：
     BLDEngine.readCodes(scramble, opts) -> {
        orientedScramble, edge, flip, corner, twist, parity, complexity
     }
     BLDEngine.getScramble(n)
     BLDEngine.CUBE_ORIENTATIONS   // [{label, prefix}]
     BLDEngine.DEFAULTS
     BLDEngine.validate(opts)
   所有读码结果均为纯文本（已去除原工具的 HTML 着色标签）。

   说明：min2phase 求解器（把读码转成具体步序）不在本引擎，
   仅“从打乱算出读码”不需要它。
   ========================================================= */
(function (root, factory) {
  if (typeof module !== "undefined" && module.exports) module.exports = factory();
  else root.BLDEngine = factory();
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  /* ---------- 编码字母表 ---------- */
  const globalState = "ABCDEFGHIJKLWMNOPQRSTXYZabcdefghijklmnopqrstwxyz123456";
  const eglobalState = "abcdefghijklmnopqrstwxyz";
  const cglobalState = "ABCDEFGHIJKLWMNOPQRSTXYZ";

  /* ---------- 魔方状态（贴纸级模拟） ---------- */
  let cornerCh = " JKLGHIABCDEFXYZWMNRSTOPQ",
      edgeCh = " GHABCDEFOPKLQRSTYZIJWXMN";

  const arra = [[0], [0], [0], [0], [0], [0], [0]];
  const arrc = [[0], [0], [0], [0], [0], [0], [0]];

  function transformation1(transa, transb, transc, transd) {
    arrc[transa][transb] = arra[transa][transb];
    arra[transa][transb] = arrc[transc][transd];
  }
  function transformation2(transa, transb, transc, transd) {
    arrc[transa][transb] = arra[transa][transb];
    arra[transa][transb] = arra[transc][transd];
  }

  function movef() {
    for (let i = 1; i <= 9; i++) { arrc[5][i] = arra[5][i]; }
    arra[5][1] = arra[5][7]; arra[5][7] = arra[5][9]; arra[5][9] = arra[5][3]; arra[5][3] = arrc[5][1];
    arra[5][2] = arra[5][4]; arra[5][4] = arra[5][8]; arra[5][8] = arra[5][6]; arra[5][6] = arrc[5][2];
    for (let i = 1; i <= 3; i++) { transformation2(3, 3 * i, 2, i); }
    for (let i = 1; i <= 3; i++) { transformation2(2, i, 4, 10 - 3 * i); }
    for (let i = 1; i <= 3; i++) { transformation2(4, 3 * i - 2, 1, 6 + i); }
    for (let i = 1; i <= 3; i++) { transformation1(1, 6 + i, 3, 12 - 3 * i); }
  }
  function movex() {
    for (let i = 1; i <= 9; i++) { arrc[3][i] = arra[3][i]; arrc[4][i] = arra[4][i]; }
    arra[3][1] = arra[3][3]; arra[3][3] = arra[3][9]; arra[3][9] = arra[3][7]; arra[3][7] = arrc[3][1];
    arra[3][2] = arra[3][6]; arra[3][6] = arra[3][8]; arra[3][8] = arra[3][4]; arra[3][4] = arrc[3][2];
    arra[4][1] = arra[4][7]; arra[4][7] = arra[4][9]; arra[4][9] = arra[4][3]; arra[4][3] = arrc[4][1];
    arra[4][2] = arra[4][4]; arra[4][4] = arra[4][8]; arra[4][8] = arra[4][6]; arra[4][6] = arrc[4][2];
    for (let i = 1; i <= 9; i++) { transformation2(6, i, 1, 10 - i); }
    for (let i = 1; i <= 9; i++) { transformation1(2, i, 6, 10 - i); }
    for (let i = 1; i <= 9; i++) { transformation1(5, i, 2, i); }
    for (let i = 1; i <= 9; i++) { transformation1(1, i, 5, i); }
  }
  function movey() {
    for (let i = 1; i <= 9; i++) { arrc[1][i] = arra[1][i]; arrc[2][i] = arra[2][i]; }
    arra[2][1] = arra[2][3]; arra[2][3] = arra[2][9]; arra[2][9] = arra[2][7]; arra[2][7] = arrc[2][1];
    arra[2][2] = arra[2][6]; arra[2][6] = arra[2][8]; arra[2][8] = arra[2][4]; arra[2][4] = arrc[2][2];
    arra[1][1] = arra[1][7]; arra[1][7] = arra[1][9]; arra[1][9] = arra[1][3]; arra[1][3] = arrc[1][1];
    arra[1][2] = arra[1][4]; arra[1][4] = arra[1][8]; arra[1][8] = arra[1][6]; arra[1][6] = arrc[1][2];
    for (let i = 1; i <= 9; i++) { transformation2(6, i, 3, i); }
    for (let i = 1; i <= 9; i++) { transformation2(3, i, 5, i); }
    for (let i = 1; i <= 9; i++) { transformation2(5, i, 4, i); }
    for (let i = 1; i <= 9; i++) { arra[4][i] = arrc[6][i]; }
  }
  function movez() { movex(); movey(); movex(); movex(); movex(); }
  function movel() { movey(); movey(); movey(); movef(); movey(); }
  function moveu() { movex(); movex(); movex(); movef(); movex(); }
  function moveb() { movex(); movex(); movef(); movex(); movex(); }
  function mover() { movey(); movef(); movey(); movey(); movey(); }
  function moved() { movex(); movef(); movex(); movex(); movex(); }
  function movedi() { moved(); moved(); moved(); }
  function moveli() { movel(); movel(); movel(); }
  function moveri() { mover(); mover(); mover(); }
  function movefi() { movef(); movef(); movef(); }
  function moveui() { moveu(); moveu(); moveu(); }
  function movebi() { moveb(); moveb(); moveb(); }
  function moved2() { moved(); moved(); }
  function movel2() { movel(); movel(); }
  function mover2() { mover(); mover(); }
  function movef2() { movef(); movef(); }
  function moveu2() { moveu(); moveu(); }
  function moveb2() { moveb(); moveb(); }
  function movexr() { movel(); movex(); }
  function movexf() { moveb(); movez(); }
  function movexu() { moved(); movey(); }
  function movexd() { moveu(); movey(); movey(); movey(); }
  function movexl() { mover(); movex(); movex(); movex(); }
  function movexb() { movef(); movez(); movez(); movez(); }
  function movex2() { movex(); movex(); }
  function movey2() { movey(); movey(); }
  function movez2() { movez(); movez(); }
  function movexi() { movex(); movex(); movex(); }
  function moveyi() { movey(); movey(); movey(); }
  function movezi() { movez(); movez(); movez(); }
  function movem() { mover(); moveli(); movex(); movex(); movex(); }
  function movem2() { mover2(); movel2(); movex2(); }
  function movemi() { movex(); movel(); mover(); mover(); mover(); }
  function moves() { movef(); movef(); movef(); moveb(); movez(); }
  function moves2() { movef2(); moveb2(); movez2(); }
  function movesi() { movez(); movez(); movez(); moveb(); moveb(); moveb(); movef(); }
  function movee() { moveu(); moved(); moved(); moved(); movey(); movey(); movey(); }
  function movee2() { moveu2(); moved2(); movey2(); }
  function moveei() { movey(); moved(); moveu(); moveu(); moveu(); }
  function movexr2() { movexr(); movexr(); }
  function movexf2() { movexf(); movexf(); }
  function movexu2() { movexu(); movexu(); }
  function movexd2() { movexd(); movexd(); }
  function movexl2() { movexl(); movexl(); }
  function movexb2() { movexb(); movexb(); }
  function movexri() { movexr(); movexr(); movexr(); }
  function movexfi() { movexf(); movexf(); movexf(); }
  function movexui() { movexu(); movexu(); movexu(); }
  function movexdi() { movexd(); movexd(); movexd(); }
  function movexli() { movexl(); movexl(); movexl(); }
  function movexbi() { movexb(); movexb(); movexb(); }

  function initialize() {
    arra[1][1] = "D"; arra[1][2] = "E"; arra[1][3] = "G"; arra[1][4] = "C"; arra[1][5] = "U"; arra[1][6] = "G"; arra[1][7] = "A"; arra[1][8] = "A"; arra[1][9] = "J";
    arra[2][1] = "W"; arra[2][2] = "I"; arra[2][3] = "X"; arra[2][4] = "K"; arra[2][5] = "D"; arra[2][6] = "O"; arra[2][7] = "O"; arra[2][8] = "M"; arra[2][9] = "R";
    arra[3][1] = "E"; arra[3][2] = "D"; arra[3][3] = "C"; arra[3][4] = "X"; arra[3][5] = "L"; arra[3][6] = "T"; arra[3][7] = "Q"; arra[3][8] = "L"; arra[3][9] = "M";
    arra[4][1] = "K"; arra[4][2] = "H"; arra[4][3] = "I"; arra[4][4] = "R"; arra[4][5] = "R"; arra[4][6] = "Z"; arra[4][7] = "Z"; arra[4][8] = "P"; arra[4][9] = "S";
    arra[5][1] = "B"; arra[5][2] = "B"; arra[5][3] = "L"; arra[5][4] = "S"; arra[5][5] = "F"; arra[5][6] = "Q"; arra[5][7] = "N"; arra[5][8] = "J"; arra[5][9] = "Y";
    arra[6][1] = "H"; arra[6][2] = "F"; arra[6][3] = "F"; arra[6][4] = "Y"; arra[6][5] = "B"; arra[6][6] = "W"; arra[6][7] = "T"; arra[6][8] = "N"; arra[6][9] = "P";
  }

  function operate(operateChar) {
    switch (operateChar) {
      case "R": mover(); break; case "L": movel(); break; case "F": movef(); break; case "B": moveb(); break;
      case "U": moveu(); break; case "D": moved(); break;
      case "R2": mover2(); break; case "L2": movel2(); break; case "F2": movef2(); break; case "B2": moveb2(); break;
      case "U2": moveu2(); break; case "D2": moved2(); break;
      case "R'": moveri(); break; case "L'": moveli(); break; case "F'": movefi(); break; case "B'": movebi(); break;
      case "U'": moveui(); break; case "D'": movedi(); break;
      case "x": movex(); break; case "x2": movex2(); break; case "x'": movexi(); break;
      case "y": movey(); break; case "y2": movey2(); break; case "y'": moveyi(); break;
      case "z": movez(); break; case "z2": movez2(); break; case "z'": movezi(); break;
      case "r": movexr(); break; case "r2": movexr2(); break; case "r'": movexri(); break;
      case "f": movexf(); break; case "f2": movexf2(); break; case "f'": movexfi(); break;
      case "u": movexu(); break; case "u2": movexu2(); break; case "u'": movexui(); break;
      case "d": movexd(); break; case "d2": movexd2(); break; case "d'": movexdi(); break;
      case "l": movexl(); break; case "l2": movexl2(); break; case "l'": movexli(); break;
      case "b": movexb(); break; case "b2": movexb2(); break; case "b'": movexbi(); break;
      case "S": moves(); break; case "S2": moves2(); break; case "S'": movesi(); break;
      case "M": movem(); break; case "M2": movem2(); break; case "M'": movemi(); break;
      case "E": movee(); break; case "E2": movee2(); break; case "E'": moveei(); break;
      case "Rw": movexr(); break; case "Rw2": movexr2(); break; case "Rw'": movexri(); break;
      case "Fw": movexf(); break; case "Fw2": movexf2(); break; case "Fw'": movexfi(); break;
      case "Uw": movexu(); break; case "Uw2": movexu2(); break; case "Uw'": movexui(); break;
      case "Dw": movexd(); break; case "Dw2": movexd2(); break; case "Dw'": movexdi(); break;
      case "Lw": movexl(); break; case "Lw2": movexl2(); break; case "Lw'": movexli(); break;
      case "Bw": movexb(); break; case "Bw2": movexb2(); break; case "Bw'": movexbi(); break;
      default: break;
    }
  }

  function operatealg(s1) {
    initialize();
    const arr = s1.split(" ");
    const validMoves = [
      "R", "L", "F", "B", "U", "D", "R2", "L2", "F2", "B2", "U2", "D2", "R'", "L'", "F'", "B'", "U'", "D'",
      "x", "x2", "x'", "y", "y2", "y'", "z", "z2", "z'",
      "r", "r2", "r'", "f", "f2", "f'", "u", "u2", "u'", "d", "d2", "d'", "l", "l2", "l'", "b", "b2", "b'",
      "S", "S2", "S'", "M", "M2", "M'", "E", "E2", "E'",
      "Rw", "Rw2", "Rw'", "Fw", "Fw2", "Fw'", "Uw", "Uw2", "Uw'", "Dw", "Dw2", "Dw'", "Lw", "Lw2", "Lw'", "Bw", "Bw2", "Bw'"
    ];
    for (let i = 0; i < arr.length; i++) {
      if (validMoves.indexOf(arr[i]) > -1) operate(arr[i]);
    }
    return arra;
  }

  function track1(track1Str) {
    switch (track1Str) {
      case "A": return arra[1][8]; case "B": return arra[5][2]; case "C": return arra[1][4]; case "D": return arra[3][2];
      case "E": return arra[1][2]; case "F": return arra[6][2]; case "G": return arra[1][6]; case "H": return arra[4][2];
      case "I": return arra[2][2]; case "J": return arra[5][8]; case "K": return arra[2][4]; case "L": return arra[3][8];
      case "M": return arra[2][8]; case "N": return arra[6][8]; case "O": return arra[2][6]; case "P": return arra[4][8];
      case "Q": return arra[5][6]; case "R": return arra[4][4]; case "S": return arra[5][4]; case "T": return arra[3][6];
      case "W": return arra[6][6]; case "X": return arra[3][4]; case "Y": return arra[6][4]; case "Z": return arra[4][6];
      default: return 0;
    }
  }
  function track2(track2Str) {
    switch (track2Str) {
      case "A": return arra[1][7]; case "B": return arra[5][1]; case "C": return arra[3][3]; case "D": return arra[1][1];
      case "E": return arra[3][1]; case "F": return arra[6][3]; case "G": return arra[1][3]; case "H": return arra[6][1];
      case "I": return arra[4][3]; case "J": return arra[1][9]; case "K": return arra[4][1]; case "L": return arra[5][3];
      case "W": return arra[2][1]; case "M": return arra[3][9]; case "N": return arra[5][7]; case "O": return arra[2][7];
      case "P": return arra[6][9]; case "Q": return arra[3][7]; case "R": return arra[2][9]; case "S": return arra[4][9];
      case "T": return arra[6][7]; case "X": return arra[2][3]; case "Y": return arra[5][9]; case "Z": return arra[4][7];
      default: return 0;
    }
  }

  function nearedge(s1) {
    const edgeChtemp = " GHABCDEFOPKLQRSTYZIJWXMN";
    if (edgeChtemp.indexOf(s1) % 2 === 1) return edgeChtemp[edgeChtemp.indexOf(s1) + 1];
    return edgeChtemp[edgeChtemp.indexOf(s1) - 1];
  }
  function nearcorner(s1) {
    const cornerChtemp = " JKLGHIABCDEFXYZWMNRSTOPQ";
    if (cornerChtemp.indexOf(s1) % 3 === 0) return cornerChtemp[cornerChtemp.indexOf(s1) - 2];
    return cornerChtemp[cornerChtemp.indexOf(s1) + 1];
  }
  function groupRecog(input_code) {
    let div, indexNum;
    if (input_code.charCodeAt(0) >= 65 && input_code.charCodeAt(0) <= 90) { div = 3; indexNum = 0; }
    else if (input_code.charCodeAt(0) >= 97 && input_code.charCodeAt(0) <= 122) { div = 2; indexNum = 24; }
    else { div = 1; indexNum = 48; }
    return { div, indexNum };
  }
  function posChichu(input_code) {
    if (globalState.indexOf(input_code) === -1) return -1;
    if (input_code.charCodeAt(0) >= 65 && input_code.charCodeAt(0) <= 90) return ~~(globalState.indexOf(input_code) / 3);
    else if (input_code.charCodeAt(0) >= 97 && input_code.charCodeAt(0) <= 122) return ~~((globalState.indexOf(input_code) - 24) / 2);
    return -1;
  }
  function isAlphabet(char) {
    const code = char.charCodeAt(0);
    if (code === 85 || code === 86 || code === 117 || code === 118) return false;
    else if ((code >= 65 && code <= 90) || (code >= 97 && code <= 122)) return true;
    return false;
  }
  function count(str, substr) { return str.split(substr).length - 1; }
  function stm(s1) { return count(s1, " ") + 1; }
  function qtm(s1) { return count(s1, " ") + count(s1, "2") + 1; }
  function getParity(alg) { return ((stm(alg) * 2 - qtm(alg)) % 2 === 0) ? 0 : 1; }

  /* ---------- 校验（无弹窗，返回 true/false） ---------- */
  function edgeOrderCheck(opts) {
    const edgebuffer = String(opts.edgeBuffer || "").toLowerCase();
    const edgeorder = String(opts.edgeOrder || "").toLowerCase();
    if (edgeorder.length + edgebuffer.length === 12) {
      const allcodes = edgebuffer + edgeorder;
      const allpos = [];
      for (let i = 0; i < allcodes.length; i++) allpos.push(posChichu(allcodes[i]));
      if (new Set(allpos).size !== 12) return false;
    }
    return true;
  }
  function cornerOrderCheck(opts) {
    const cornerbuffer = String(opts.cornerBuffer || "").toUpperCase();
    const cornerorder = String(opts.cornerOrder || "").toUpperCase();
    if (cornerorder.length + cornerbuffer.length === 8) {
      const allcodes = cornerbuffer + cornerorder;
      const allpos = [];
      for (let i = 0; i < allcodes.length; i++) allpos.push(posChichu(allcodes[i]));
      if (new Set(allpos).size !== 8) return false;
    }
    return true;
  }

  /* ---------- 读码四件套（纯文本输出） ---------- */
  function stripHtml(s) { return s.replace(/<[^>]+>/g, ""); }

  /* 借位（borrow=蓝）/ 归还（return=绿）角色：直接从已渲染的 span 标记反推，
     与题纸答案区用的是同一份标记，读码串与角色天然逐字对齐、不会错位。 */
  function rolesFromMarkup(html) {
    const s = String(html == null ? "" : html);
    const roles = [];
    let color = "", i = 0;
    while (i < s.length) {
      if (s.slice(i, i + 6) === "<span ") {
        const end = s.indexOf(">", i);
        if (end < 0) break;
        const tag = s.slice(i, end + 1);
        color = tag.indexOf("color:blue") >= 0 ? "blue"
              : tag.indexOf("color:green") >= 0 ? "green" : "";
        i = end + 1;
        continue;
      }
      if (s.slice(i, i + 7) === "</span>") { i += 7; continue; }
      if (!/\s/.test(s[i])) roles.push(color === "blue" ? "borrow" : color === "green" ? "return" : "");
      i++;
    }
    return roles;
  }

  function edgeRead(s1, opts, meta) {
    operatealg(s1);
    const orientFlag = opts.edgeOrientFlag ? 1 : 0;
    const skipCycleNum = opts.edgeSkip ? 1 : 0;
    const edgebuffer = String(opts.edgeBuffer || "").toUpperCase();
    const edgeorder = String(opts.edgeOrder || "").toUpperCase();
    edgeCh = ` ${edgebuffer}${nearedge(edgebuffer)}`;
    for (let i = 0; i <= edgeorder.length - 1; i++) edgeCh = edgeCh + edgeorder[i] + nearedge(edgeorder[i]);

    let cycleList = [], cycleOrders = [], edgereadChar = "", edgereadpartChar = "", sumorient = 0;
    for (let i = 1; i <= 24; i = i + 2) {
      if (edgereadChar.indexOf(edgeCh[i]) === -1 && edgereadChar.indexOf(edgeCh[i + 1]) === -1) {
        edgereadpartChar = edgeCh[i];
        while (track1(edgereadpartChar[edgereadpartChar.length - 1]) !== edgereadpartChar[0]
            && nearedge(track1(edgereadpartChar[edgereadpartChar.length - 1])) !== edgereadpartChar[0]) {
          edgereadpartChar = edgereadpartChar + track1(edgereadpartChar[edgereadpartChar.length - 1]);
        }
        if (edgereadpartChar !== edgeCh[i] || i === 1) {
          edgereadpartChar = edgereadpartChar + track1(edgereadpartChar[edgereadpartChar.length - 1]);
          edgereadChar = edgereadChar + edgereadpartChar;
          cycleList.push(edgereadpartChar);
          cycleOrders.push(~~((i - 1) / 2));
        }
        sumorient += edgeCh.indexOf(edgereadpartChar[edgereadpartChar.length - 1]) - edgeCh.indexOf(edgereadpartChar[0]);
      }
    }
    if (meta) meta.cycles = cycleList.length;
    let orientLast = 0, edgereadOut = "", endList = "", codenum = 0;
    // 借位 / 归还角色：与 edgereadOut 一一对应（slice(1) 去掉的首字符角色为 ''，正好不编码）
    const edgeRoles = [];
    /* 浮动缓冲：启用时，最后一个非缓冲环（长度 ≥ 3）不再借用缓冲 ——
       省去借位首字母与归还末字母，直接浮点收尾，比标准读法少 2 字母（= 省 1 条提示）。
       为保证解法仍可解，仅当该环长度 ≥ 3（至少留 1 个内部字母）时才浮动；
       长度不足则不作处理，行为退化成标准读法，绝不会产出空环。 */
    const floatIdx = (opts.floatBuffer && cycleList.length > 1 && cycleList[cycleList.length - 1].length >= 3)
      ? cycleList.length - 1 : -1;
    for (let i = 0; i < cycleList.length; i++) {
      if (i > 0) orientLast += edgeCh.indexOf(cycleList[i - 1][cycleList[i - 1].length - 1]) - edgeCh.indexOf(cycleList[i - 1][0]);
      for (let j = 0; j < cycleList[i].length; j++) {
        let code = cycleList[i][j];
        if (i > 0 && (orientFlag === 1 || (orientFlag === 0 && cycleOrders[i] <= skipCycleNum))) {
          for (let k = 0; k < orientLast; k++) code = nearedge(code);
        }
        /* 浮动缓冲：跳过最后一个环的借位(首位)与归还(末位)字母 */
        if (i === floatIdx && (j === 0 || j === cycleList[i].length - 1)) continue;
        if (j === cycleList[i].length - 1 && cycleOrders[i] === 0) continue;
        if (j === cycleList[i].length - 1 && cycleOrders[i] <= skipCycleNum) {
          let lastcode = eglobalState[~~posChichu(code.toLowerCase()) * 2].toUpperCase();
          for (let k = 0; k < sumorient % 2; k++) lastcode = nearedge(lastcode);
          endList += lastcode;
        } else {
          // 小循环首字母 = 借位；小循环收尾字母 = 归还
          if (i > 0 && j === 0) edgereadOut += `<span style='color:blue'>${code}</span>`;
          else if (i > 0 && j === cycleList[i].length - 1) edgereadOut += `<span style='color:green'>${code}</span>`;
          else edgereadOut += code;
          edgeRoles.push(i > 0 ? (j === 0 ? 'borrow' : (j === cycleList[i].length - 1 ? 'return' : '')) : '');
          codenum += 1;
          if (codenum > 1 && codenum % 2 === 1) edgereadOut += " ";
        }
      }
    }
    if (skipCycleNum > 0) {
      const tail = endList.split("").reverse().join("");
      edgereadOut += `<span style='color:green'>${tail}</span>`;
      for (let k = 0; k < tail.length; k++) edgeRoles.push('return');
    }
    edgereadOut = edgereadOut.slice(1, edgereadOut.length);
    if (meta) { meta.cycles = cycleList.length; meta.edgeRoles = rolesFromMarkup(edgereadOut); }
    return stripHtml(edgereadOut);
  }

  function edgeOrientation(s1, opts) {
    operatealg(s1);
    const edgebuffer = String(opts.edgeBuffer || "").toUpperCase();
    const edgeorder = String(opts.edgeOrder || "").toUpperCase();
    edgeCh = ` ${edgebuffer}${nearedge(edgebuffer)}`;
    for (let i = 0; i <= edgeorder.length - 1; i++) edgeCh = edgeCh + edgeorder[i] + nearedge(edgeorder[i]);
    /* 每个棱位取「高色位」那一张贴纸：不是高级色字母 ⇒ 该棱翻色。
       与 bld-scramble-core.js 的 SPOON.readMoves().edge.flipPairs 同口径。 */
    let out = "";
    for (let i = 1; i <= 23; i = i + 2) {
      if (!ADV_EDGE.has(track1(edgeCh[i]))) out = `${out + edgeCh[i] + edgeCh[i + 1]} `;
    }
    out = out.slice(0, out.length - 1);
    return out;
  }

  function cornerRead(s1, opts, meta) {
    operatealg(s1);
    const orientFlag = opts.cornerOrientFlag ? 1 : 0;
    const skipCycleNum = opts.cornerSkip ? 1 : 0;
    const cornerbuffer = String(opts.cornerBuffer || "").toUpperCase();
    const cornerorder = String(opts.cornerOrder || "").toUpperCase();
    cornerCh = ` ${cornerbuffer}${nearcorner(cornerbuffer)}${nearcorner(nearcorner(cornerbuffer))}`;
    for (let i = 0; i <= cornerorder.length - 1; i++) {
      cornerCh = cornerCh + cornerorder[i] + nearcorner(cornerorder[i]) + nearcorner(nearcorner(cornerorder[i]));
    }
    let cycleList = [], cycleOrders = [], cornerreadChar = "", cornerreadpartChar = "", sumorient = 0;
    for (let i = 1; i <= 24; i = i + 3) {
      if (cornerreadChar.indexOf(cornerCh[i]) === -1 && cornerreadChar.indexOf(cornerCh[i + 1]) === -1 && cornerreadChar.indexOf(cornerCh[i + 2]) === -1) {
        cornerreadpartChar = cornerCh[i];
        while (track2(cornerreadpartChar[cornerreadpartChar.length - 1]) !== cornerreadpartChar[0]
            && nearcorner(track2(cornerreadpartChar[cornerreadpartChar.length - 1])) !== cornerreadpartChar[0]
            && track2(cornerreadpartChar[cornerreadpartChar.length - 1]) !== nearcorner(cornerreadpartChar[0])) {
          cornerreadpartChar = cornerreadpartChar + track2(cornerreadpartChar[cornerreadpartChar.length - 1]);
        }
        if (cornerreadpartChar !== cornerCh[i] || i === 1) {
          cornerreadpartChar = cornerreadpartChar + track2(cornerreadpartChar[cornerreadpartChar.length - 1]);
          cornerreadChar = cornerreadChar + cornerreadpartChar;
          cycleList.push(cornerreadpartChar);
          cycleOrders.push(~~((i - 1) / 3));
        }
        sumorient += cornerCh.indexOf(cornerreadpartChar[cornerreadpartChar.length - 1]) - cornerCh.indexOf(cornerreadpartChar[0]);
      }
    }
    if (meta) meta.cycles = cycleList.length;
    let orientLast = 0, cornerreadOut = "", endList = "", codenum = 0;
    // 借位 / 归还角色：与 cornerreadOut 一一对应（同上，slice(1) 的首字符角色为 ''）
    const cornerRoles = [];
    for (let i = 0; i < cycleList.length; i++) {
      if (i > 0) orientLast += cornerCh.indexOf(cycleList[i - 1][cycleList[i - 1].length - 1]) - cornerCh.indexOf(cycleList[i - 1][0]);
      for (let j = 0; j < cycleList[i].length; j++) {
        let code = cycleList[i][j];
        if (i > 0 && (orientFlag === 1 || (orientFlag === 0 && cycleOrders[i] <= skipCycleNum))) {
          for (let k = 0; k < orientLast; k++) code = nearcorner(code);
        }
        if (j === cycleList[i].length - 1 && cycleOrders[i] === 0) continue;
        if (j === cycleList[i].length - 1 && cycleOrders[i] <= skipCycleNum) {
          let lastcode = cglobalState[~~posChichu(code) * 3];
          for (let k = 0; k < sumorient % 3; k++) lastcode = nearcorner(lastcode);
          endList += lastcode;
        } else {
          if (i > 0 && j === 0) cornerreadOut += `<span style='color:blue'>${code}</span>`;
          else if (i > 0 && j === cycleList[i].length - 1) cornerreadOut += `<span style='color:green'>${code}</span>`;
          else cornerreadOut += code;
          cornerRoles.push(i > 0 ? (j === 0 ? 'borrow' : (j === cycleList[i].length - 1 ? 'return' : '')) : '');
          codenum += 1;
          if (codenum > 1 && codenum % 2 === 1) cornerreadOut += " ";
        }
      }
    }
    if (skipCycleNum > 0) {
      const tail = endList.split("").reverse().join("");
      cornerreadOut += `<span style='color:green'>${tail}</span>`;
      for (let k = 0; k < tail.length; k++) cornerRoles.push('return');
    }
    cornerreadOut = cornerreadOut.slice(1, cornerreadOut.length);
    if (meta) { meta.cycles = cycleList.length; meta.cornerRoles = rolesFromMarkup(cornerreadOut); }
    return stripHtml(cornerreadOut);
  }

  function cornerOrientation(s1, opts) {
    operatealg(s1);
    const cornerbuffer = String(opts.cornerBuffer || "").toUpperCase();
    const cornerorder = String(opts.cornerOrder || "").toUpperCase();
    cornerCh = ` ${cornerbuffer}${nearcorner(cornerbuffer)}${nearcorner(nearcorner(cornerbuffer))}`;
    for (let i = 0; i <= cornerorder.length - 1; i++) {
      cornerCh = cornerCh + cornerorder[i] + nearcorner(cornerorder[i]) + nearcorner(nearcorner(cornerorder[i]));
    }
    /* 同棱翻色口径：高级色位上不是高级色贴纸 ⇒ 角扭色。
       朝向字母取实际落在高色位上的那一张，与 SPOON 的角 flipPairs 一致。 */
    let out = "";
    for (let i = 1; i <= 22; i = i + 3) {
      const t = track2(cornerCh[i]);
      if (!ADV_CORNER.has(t)) out = `${out + cornerCh[i] + (t === cornerCh[i + 2] ? cornerCh[i + 2] : cornerCh[i + 1])} `;
    }
    out = out.slice(0, out.length - 1);
    return out;
  }

  function fixorientation(scr) {
    operatealg(scr);
    const cubeorientation = arra[1][5] + arra[5][5];
    switch (cubeorientation) {
      case "UF": return ""; case "UR": return "y'"; case "UB": return "y2"; case "UL": return "y";
      case "DB": return "x2"; case "DR": return "y' x2"; case "DF": return "y2 x2"; case "DL": return "y x2";
      case "FD": return "x'"; case "FR": return "y' x'"; case "FU": return "y2 x'"; case "FL": return "y x'";
      case "BU": return "x"; case "BR": return "y' x"; case "BD": return "y2 x"; case "BL": return "y x";
      case "RF": return "z"; case "RD": return "y' z"; case "RB": return "y2 z"; case "RU": return "y z";
      case "LF": return "z'"; case "LU": return "y' z'"; case "LB": return "y2 z'"; case "LD": return "y z'";
      default: return "";
    }
  }

  /* ---------- 坐标朝向（24 种） ---------- */
  const CUBE_ORIENTATIONS = [
    { label: "白顶绿前", prefix: "" }, { label: "白顶红前", prefix: "y " }, { label: "白顶蓝前", prefix: "y2 " }, { label: "白顶橙前", prefix: "y' " },
    { label: "黄顶蓝前", prefix: "x2 " }, { label: "黄顶红前", prefix: "x2 y " }, { label: "黄顶绿前", prefix: "x2 y2 " }, { label: "黄顶橙前", prefix: "x2 y' " },
    { label: "绿顶黄前", prefix: "x " }, { label: "绿顶红前", prefix: "x y " }, { label: "绿顶白前", prefix: "x y2 " }, { label: "绿顶橙前", prefix: "x y' " },
    { label: "蓝顶白前", prefix: "x' " }, { label: "蓝顶红前", prefix: "x' y " }, { label: "蓝顶黄前", prefix: "x' y2 " }, { label: "蓝顶橙前", prefix: "x' y' " },
    { label: "红顶绿前", prefix: "z' " }, { label: "红顶黄前", prefix: "z' y " }, { label: "红顶蓝前", prefix: "z' y2 " }, { label: "红顶白前", prefix: "z' y' " },
    { label: "橙顶绿前", prefix: "z " }, { label: "橙顶白前", prefix: "z y " }, { label: "橙顶蓝前", prefix: "z y2 " }, { label: "橙顶黄前", prefix: "z y' " }
  ];

  /* ---------- 随机打乱（WCA 风格 20 步） ---------- */
  const TEMPLATE = ["R", "L", "F", "B", "U", "D", "R2", "L2", "F2", "B2", "U2", "D2", "R'", "L'", "F'", "B'", "U'", "D'"];
  function getScramble(n) {
    n = n > 0 ? n : 20;
    const moveList = [];
    let guard = 0;
    while (moveList.length < n && guard < 1000) {
      guard++;
      const c = TEMPLATE[(Math.random() * TEMPLATE.length) | 0];
      if (moveList.length === 0) { moveList.push(c); continue; }
      const prev = moveList[moveList.length - 1][0];
      const prev2 = moveList.length > 1 ? moveList[moveList.length - 2][0] : "";
      if (c[0] !== prev && c[0] !== prev2) moveList.push(c);
    }
    return moveList.join(" ");
  }

  /* 高级色贴纸集合（组首字母 = U/D 面贴纸），与 bld-scramble-core.js 的
     ADV_EDGE / ADV_CORNER 同源。翻色判定的唯一正确口径是「高级色位上是否
     放着高级色贴纸」——旧实现只认「块留在原位且原地翻转」，翻色块一旦
     换到别的位置就漏检，导致定向出题明明产出了翻色、卷面翻色行却是空的。 */
  const ADV_EDGE = new Set(['G', 'A', 'C', 'E', 'O', 'K', 'Q', 'S', 'Y', 'I', 'W', 'M']);
  const ADV_CORNER = new Set(['J', 'G', 'A', 'D', 'X', 'W', 'R', 'O']);

  /* ---------- 默认参数（与 bldtrainer 原默认值一致） ---------- */
  const DEFAULTS = {
    orientation: 0,
    edgeBuffer: "A", edgeOrder: "GECIKMOQSWY",
    edgeOrientFlag: false, edgeSkip: false,
    cornerBuffer: "J", cornerOrder: "GADXWRO",
    cornerOrientFlag: false, cornerSkip: false,
    floatBuffer: false
  };

  function normalize(opts) {
    const o = Object.assign({}, DEFAULTS, opts || {});
    o.edgeBuffer = String(o.edgeBuffer || "").toUpperCase();
    o.edgeOrder = String(o.edgeOrder || "").toUpperCase();
    o.cornerBuffer = String(o.cornerBuffer || "").toUpperCase();
    o.cornerOrder = String(o.cornerOrder || "").toUpperCase();
    o.orientation = (typeof o.orientation === "number") ? o.orientation : 0;
    o.floatBuffer = !!(opts && opts.floatBuffer);
    return o;
  }

  function letterCount(s) { return (s || "").replace(/[^A-Za-z]/g, "").length; }

  /* ---------- 主入口 ---------- */
  /* ---------- 难度量化 ----------
     规则（与圈内习惯一致）：一条公式处理 2 个编码（块）
       - 棱/角读码：每个字母 = 1 个块，公式数 = ceil(字母数/2)
       - 翻色/扭角：每个块在角色行里占 2 个字母（一对，块间空格分隔），
         公式数按「块数」计 = ceil(块数/2)。故 2 翻色 = 1 条；
         三角翻（3 个角）= ceil(3/2) = 2 条；4 翻 = 2 条、5 翻 = 3 条，依此类推。
       - 奇偶：+1 条
     奇偶合并（重要）：奇偶=1 时，棱缓冲单步与角缓冲单步由同一条奇偶公式一并解决，
       不应各自单列。故当对应缓冲确实出单（字母数为奇）时，棱/角公式数各减 1，
       该合并步计入上面的「奇偶 +1」。例：棱 13 字母(含单步)→棱 7→6、角 9 字母(含单步)→角 5→4。
     借位次数 = 循环数 - 1（第一个循环无需借位），作为记忆难度参考指标 */
  function formulasOfLetters(n) { return Math.ceil((n || 0) / 2); }
  /* 翻色/扭角色行：块与块之间以空格分隔，每块 2 个字母。
     公式条数按「块数」计：一条公式处理 2 个块 → ceil(块数/2)。
     （曾按字母数计，恰好等于块数，把三角翻 3 块算成 3 条、2 翻色算成 2 条，2026-10-21 修） */
  function pairCount(s) {
    return String(s || "").trim().split(/\s+/).filter(Boolean).length;
  }
  function formulasOfPieces(s) { return Math.ceil(pairCount(s) / 2); }
  /* 由「翻色/扭角色母数」反推公式条数（每块 2 字母 → 块数 = 字母数/2 → ceil(块数/2)）。
     历史成绩重算用：旧记录只存字母数时，按当前口径换算。 */
  function formulasOfPieceLetters(n) { return Math.ceil((n || 0) / 4); }

  /* 三盲难度等级（由易到难，共五档）。复盘页分组 / 趋势图共用，保证口径一致。 */
  const BLD_LEVELS = ["入门", "初级", "中级", "高级", "专家"];
  const BLD_LEVEL_CODES = ["L1", "L2", "L3", "L4", "L5"];
  /* 每档的难度分下界（含），与 BLD_LEVELS 一一对应 */
  const BLD_LEVEL_MIN = [0, 20, 40, 60, 80];

  function levelOfScore(score) {
    var s = Number(score) || 0;
    for (var i = BLD_LEVEL_MIN.length - 1; i >= 0; i--) if (s >= BLD_LEVEL_MIN[i]) return BLD_LEVELS[i];
    return BLD_LEVELS[0];
  }
  function levelIndexOf(level) { return BLD_LEVELS.indexOf(String(level || "")); }
  function levelCodeOf(level) {
    var i = levelIndexOf(level);
    return i < 0 ? "" : BLD_LEVEL_CODES[i];
  }
  /* 旧口径兼容：历史数据只有「记忆分」（等价于现在 mem 字段）时，
     用同一套锚点把它映射成难度分再分档，保证新旧记录落在同一把尺子上。 */
  function levelOfMem(mem) { return levelOfScore(scoreOfRaw(mem)); }

  /* 难度权重（2026-09-30 按用户实战口径重标定）
     上一版（09-23）奇偶 4.0 远高于翻色 1.5；实测复盘发现：
     「无奇偶但带翻色编码」的打乱实际执行负担高于「带奇偶」——
     奇偶只是末尾多一条固定公式，翻色则要 setup + 额外记忆点且打断节奏。
     故权重对调力度，翻色首次压过奇偶：
       · 公式条数      每条 1.0（第一权重：要背多少条）
       · 翻色 / 扭角   每条额外 +3.0（setup 与额外记忆点，打断编码节奏）
       · 奇偶          额外 +2.5（一条固定公式，判断负担为主）
       · 借位          每处 +0.5（循环切换带来的记忆负担）
     例（3000 打乱重采样标定）：11 条 + 奇偶 + 1 翻 → raw 17.5（专家）；
     11 条 + 无奇偶 + 2 翻 → raw 18（专家，略高于前者）——与实战体感一致。 */
  var DIFF_WEIGHTS = { flip: 3.0, parity: 2.5, borrow: 0.5 };

  /* 加权分 → 难度分（0~100）的分段线性映射锚点。
     锚点取自实测分位（同权重下 3000 打乱重采样：p20/p40/p60/p80 取整），
     使五档各占约 20%。
     2026-10-21 随翻色/扭角改按「块数」计数（三角翻 3 块=2 条）重取：
     新分布 raw 的 p20/p40/p60/p80 = 12/14/15.5/17（p99=21、max=24.5），
     实测占比 入门19/初级21/中级18/高级22/专家21。 */
  var SCORE_ANCHORS = [
    { raw: 7,    score: 0 },
    { raw: 12,   score: 20 },
    { raw: 14,   score: 40 },
    { raw: 15.5, score: 60 },
    { raw: 17,   score: 80 },
    { raw: 22,   score: 100 }
  ];

  /* 由难度明细算「加权分」（量纲≈条数，范围约 7~26） */
  function rawOfDiff(d) {
    if (!d) return 0;
    var total = Number(d.total);
    if (!isFinite(total)) {
      total = (+d.edgeF || 0) + (+d.flipF || 0) + (+d.cornerF || 0) +
              (+d.twistF || 0) + (+d.parityF || 0);
    }
    var borrow = Number(d.borrow);
    if (!isFinite(borrow)) borrow = (+d.borrowEdge || 0) + (+d.borrowCorner || 0);
    return Math.round((total
      + DIFF_WEIGHTS.flip * ((+d.flipF || 0) + (+d.twistF || 0))
      + DIFF_WEIGHTS.parity * (+d.parityF || 0)
      + DIFF_WEIGHTS.borrow * borrow) * 10) / 10;
  }

  /* 加权分 → 难度分 0~100（锚点间线性插值，端点截断） */
  function scoreOfRaw(raw) {
    var v = Number(raw) || 0;
    if (v <= SCORE_ANCHORS[0].raw) return 0;
    for (var i = 0; i < SCORE_ANCHORS.length - 1; i++) {
      var a = SCORE_ANCHORS[i], b = SCORE_ANCHORS[i + 1];
      if (v <= b.raw) {
        var t = (v - a.raw) / (b.raw - a.raw);
        return Math.round(a.score + t * (b.score - a.score));
      }
    }
    return 100;
  }

  /* 旧数据（或外部导入）按同一口径重算难度分与等级：
     只要还留着 edgeF/flipF/cornerF/twistF/parityF/borrow 这些分量，
     就能换算成新尺子上的分数与档位，避免同一份历史成绩出现新旧两套等级名。
     翻色/扭角条数按「块数」计（一条公式处理 2 个块）：旧成绩里的 flipF/twistF
     可能是旧口径（按字母数=块数直接计数）存的。只要记录带着 flipLetters/twistLetters
     （每块 2 字母），就按当前口径重算这两项与总条数，新旧成绩落在同一把尺子上；
     新口径成绩重算结果与原件一致（幂等）。 */
  function recalcDifficulty(d) {
    if (!d || typeof d !== "object") return null;
    var n = Object.assign({}, d);
    var fL = +n.flipLetters || 0, tL = +n.twistLetters || 0;
    if (fL > 0) {
      n.flipF = formulasOfPieceLetters(fL);
      n.total = (+n.edgeF || 0) + n.flipF + (+n.cornerF || 0) +
                (+n.twistF || 0) + (+n.parityF || 0);
    }
    if (tL > 0) {
      n.twistF = formulasOfPieceLetters(tL);
      n.total = (+n.edgeF || 0) + (+n.flipF || 0) + (+n.cornerF || 0) +
                n.twistF + (+n.parityF || 0);
    }
    var raw = rawOfDiff(n);
    var score = scoreOfRaw(raw);
    return Object.assign({}, n, {
      raw: raw, mem: raw, score: score, level: levelOfScore(score)
    });
  }

  /* 主记法（2026-09-25 口径统一）：翻色并入棱、角翻并入角 —— 大字分解 = 总条数分解。
     例：棱5 + 翻色1 + 角2 + 两角翻1 + 奇偶1 → 「棱6+角3+1」，与 total=10 对得上；
     旧口径「棱5+角2+1」把翻色 / 角翻藏在外面，看起来像只有 8 条，容易误读。
     分量缺失（旧数据只存了字符串）时退回存储的 notation 原文。 */
  function notationOf(d) {
    if (!d || typeof d !== "object") return String((d && d.notation) || "");
    if (!isFinite(+d.edgeF) || !isFinite(+d.cornerF)) return String(d.notation || "");
    return "棱" + ((+d.edgeF || 0) + (+d.flipF || 0)) +
           "+角" + ((+d.cornerF || 0) + (+d.twistF || 0)) +
           (+d.parityF ? "+1" : "");
  }

  function buildDifficulty(edge, flip, corner, twist, parity, eCycles, cCycles) {
    const eL = letterCount(edge), fL = letterCount(flip);
    const cL = letterCount(corner), tL = letterCount(twist);
    const parityF = parity === 1 ? 1 : 0;
    /* 奇偶（parity=1）时，棱缓冲单步与角缓冲单步由同一条奇偶公式一并解决，
       不再各自单列。故仅当对应缓冲确实出单（字母数为奇）时，棱/角公式数各减 1。
       例：棱 GT…G 共 13 字母（含单步 G）→ 棱 7→6 条；角 ZH…G 共 9 字母（含单步 G）
       → 角 5→4 条；奇偶 +1 即那条合并公式，总条数 7+5+1=13 → 6+4+1=11。 */
    const hasEdgeSingle = (eL % 2) === 1;
    const hasCornerSingle = (cL % 2) === 1;
    const edgeF = formulasOfLetters(eL) - (parityF && hasEdgeSingle ? 1 : 0);
    const flipF = formulasOfPieces(flip);
    const cornerF = formulasOfLetters(cL) - (parityF && hasCornerSingle ? 1 : 0);
    const twistF = formulasOfPieces(twist);
    const borrowEdge = Math.max(0, (eCycles || 1) - 1);
    const borrowCorner = Math.max(0, (cCycles || 1) - 1);
    const borrow = borrowEdge + borrowCorner;
    /* 总公式条数（翻色 / 扭角 / 奇偶都算一条公式，口径不变）—— 难度第一权重 */
    const total = edgeF + flipF + cornerF + twistF + parityF;
    /* 加权分：在总条数基础上叠加记忆负担权重；再映射成 0~100 的难度分。
       详见 DIFF_WEIGHTS / SCORE_ANCHORS 注释。 */
    const raw = Math.round((total
      + DIFF_WEIGHTS.flip * (flipF + twistF)
      + DIFF_WEIGHTS.parity * parityF
      + DIFF_WEIGHTS.borrow * borrow) * 10) / 10;
    const score = scoreOfRaw(raw);
    const level = levelOfScore(score);
    return {
      edgeLetters: eL, flipLetters: fL, cornerLetters: cL, twistLetters: tL,
      edgeF: edgeF, flipF: flipF, cornerF: cornerF, twistF: twistF, parityF: parityF,
      borrowEdge: borrowEdge, borrowCorner: borrowCorner, borrow: borrow,
      edgeCycles: eCycles || 0, cornerCycles: cCycles || 0,
      total: total, raw: raw, mem: raw, score: score, level: level,
      levelCode: levelCodeOf(level),
      notation: "棱" + (edgeF + flipF) + "+角" + (cornerF + twistF) + (parityF ? "+1" : "")
    };
  }

  /* 估算步数：盲拧执行的是固定公式库（3-style 等），实际步数由「公式条数」决定，
     与最优解无关，因此按「各类公式条数 × 该类平均步数」估算，用于计算 TPS。
     默认值取自常见公式库经验值，可在计时器三盲参数里按个人习惯调整。 */
  var STEP_DEFAULTS = { edge: 9, corner: 10, flip: 8, twist: 11, parity: 15 };

  function estimateSteps(diff, cfg) {
    var c = {}, k;
    for (k in STEP_DEFAULTS) if (Object.prototype.hasOwnProperty.call(STEP_DEFAULTS, k)) c[k] = STEP_DEFAULTS[k];
    if (cfg && typeof cfg === "object") {
      for (k in c) if (Object.prototype.hasOwnProperty.call(c, k)) {
        var v = Number(cfg[k]);
        if (isFinite(v) && v > 0) c[k] = v;
      }
    }
    var d = diff || {};
    var e = (d.edgeF || 0) * c.edge,
        f = (d.flipF || 0) * c.flip,
        co = (d.cornerF || 0) * c.corner,
        t = (d.twistF || 0) * c.twist,
        p = (d.parityF || 0) * c.parity;
    return {
      edge: e, flip: f, corner: co, twist: t, parity: p,
      total: Math.round(e + f + co + t + p), cfg: c
    };
  }

  /* 一把成绩的派生指标：分段（memo/exec）→ 记忆速度、TPS、每公式秒数
     memoMs 为 0 表示未分段，此时执行时间按总时间计（执行 TPS 会被记忆时间稀释，UI 需标注） */
  function bldMetrics(diff, memoMs, totalMs, cfg) {
    var d = diff || {};
    var st = estimateSteps(d, cfg);
    var totalSec = Math.max(0, (Number(totalMs) || 0)) / 1000;
    var memoSec = Math.max(0, (Number(memoMs) || 0)) / 1000;
    var split = memoSec > 0 && memoSec < totalSec;
    var execSec = split ? totalSec - memoSec : totalSec;
    var letters = (d.edgeLetters || 0) + (d.flipLetters || 0) + (d.cornerLetters || 0) + (d.twistLetters || 0);
    var totalF = d.total || 0;
    return {
      steps: st.total,
      stepsDetail: st,
      split: split,
      memoMs: Math.round(memoSec * 1000),
      execMs: Math.round(execSec * 1000),
      totalMs: Math.round(totalSec * 1000),
      memoRatio: totalSec > 0 ? memoSec / totalSec : 0,
      /* 记忆速度：每编码平均耗时（秒）；未分段时用总时间粗估 */
      secPerLetter: letters > 0 ? (split ? memoSec : totalSec) / letters : 0,
      lettersPerMin: (split ? memoSec : totalSec) > 0 ? letters / (split ? memoSec : totalSec) * 60 : 0,
      /* TPS：执行 TPS = 步数 ÷ 执行时间（真手速）；整体 TPS = 步数 ÷ 总时间（综合效率） */
      tpsExec: execSec > 0 ? st.total / execSec : 0,
      tpsAll: totalSec > 0 ? st.total / totalSec : 0,
      secPerAlg: totalF > 0 ? execSec / totalF : 0
    };
  }

  function readCodes(scramble, opts) {
    const o = normalize(opts);
    const orient = CUBE_ORIENTATIONS[o.orientation] || CUBE_ORIENTATIONS[0];
    /* 编码与朝向解耦：一律按「原始打乱」在标准朝向下读码，
       因此同一个打乱公式，所有人（无论选什么拿法）得到的编码完全一致，便于交流。
       坐标朝向只喂给展开图 orientedScramble，不影响编码。 */
    const canonical = String(scramble || "").trim().replace(/\s+/g, " ");
    const oriented = (orient.prefix + canonical).trim().replace(/\s+/g, " ");
    const eMeta = {}, cMeta = {};
    const edge = edgeRead(canonical, o, eMeta);
    const flip = edgeOrientation(canonical, o);
    const corner = cornerRead(canonical, o, cMeta);
    const twist = cornerOrientation(canonical, o);
    const parity = getParity(canonical);
    const complexity = letterCount(edge) + letterCount(flip) + letterCount(corner) + letterCount(twist);
    const difficulty = buildDifficulty(edge, flip, corner, twist, parity, eMeta.cycles, cMeta.cycles);
    return {
      scramble: canonical,
      orientedScramble: oriented,
      orientationLabel: orient.label,
      orientationIndex: o.orientation,
      edge: edge, flip: flip, corner: corner, twist: twist,
      /* 读码的借位 / 归还角色（长度与 edge / corner 一致）：
         供界面给「起新循环借的那个字母」上色、「还回去的那个字母」标红下划线，
         口径与题纸生成器一致。 */
      edgeRoles: eMeta.edgeRoles || null, cornerRoles: cMeta.cornerRoles || null,
      parity: parity,
      complexity: complexity,
      difficulty: difficulty
    };
  }

  function validate(opts) {
    const o = normalize(opts);
    return { edge: edgeOrderCheck(o), corner: cornerOrderCheck(o) };
  }

  return {
    readCodes: readCodes,
    edgeRead: edgeRead,
    edgeOrientation: edgeOrientation,
    cornerRead: cornerRead,
    cornerOrientation: cornerOrientation,
    getScramble: getScramble,
    fixorientation: fixorientation,
    validate: validate,
    buildDifficulty: buildDifficulty,
    notationOf: notationOf,
    BLD_LEVELS: BLD_LEVELS,
    BLD_LEVEL_CODES: BLD_LEVEL_CODES,
    BLD_LEVEL_MIN: BLD_LEVEL_MIN,
    levelOfScore: levelOfScore,
    levelCodeOf: levelCodeOf,
    levelIndexOf: levelIndexOf,
    levelOfMem: levelOfMem,
    DIFF_WEIGHTS: DIFF_WEIGHTS,
    SCORE_ANCHORS: SCORE_ANCHORS,
    rawOfDiff: rawOfDiff,
    scoreOfRaw: scoreOfRaw,
    recalcDifficulty: recalcDifficulty,
    estimateSteps: estimateSteps,
    bldMetrics: bldMetrics,
    CUBE_ORIENTATIONS: CUBE_ORIENTATIONS,
    DEFAULTS: DEFAULTS,
    STEP_DEFAULTS: STEP_DEFAULTS,
    getParity: getParity
  };
});
