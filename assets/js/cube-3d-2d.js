/* assets/js/cube-3d-2d.js — 静态 2D 伪 3D 魔方展示图
 *
 * 从 tools/scramble-trainer/index.html 的 drawScramble3D 抽出，供计时器页
 * 在展开图旁提供「3D 图」切换。纯 Canvas 2D 透视投影，无 WebGL、无外部依赖。
 * 依赖：/assets/js/cube-net.js（提供 Cube 类与 NET_COLORS），必须先加载本文件。
 */
(function () {
  'use strict';
  if (typeof Cube === 'undefined' || typeof NET_COLORS === 'undefined') {
    try { console.warn('[cube-3d-2d] 需先加载 /assets/js/cube-net.js'); } catch (e) {}
    return;
  }

  /* 相机绕竖轴 40°、俯视 30°，距离 12（透视但不过分）。 */
  var CUBE_YAW = -40 * Math.PI / 180;
  var CUBE_COS_Y = Math.cos(CUBE_YAW);
  var CUBE_SIN_Y = Math.sin(CUBE_YAW);
  var CUBE_PITCH = 30 * Math.PI / 180;
  var CUBE_SIN_P = Math.sin(CUBE_PITCH);
  var CUBE_COS_P = Math.cos(CUBE_PITCH);
  var CUBE_CAM_D = 12;

  function cubeCam(x, y, z) {
    var X = x * CUBE_COS_Y + z * CUBE_SIN_Y;
    var Z1 = -x * CUBE_SIN_Y + z * CUBE_COS_Y;
    return [X,
      Z1 * CUBE_SIN_P - y * CUBE_COS_P,
      y * CUBE_SIN_P + Z1 * CUBE_COS_P];
  }
  function cubeRawProj(x, y, z) {
    var c = cubeCam(x, y, z);
    var k = CUBE_CAM_D / Math.max(CUBE_CAM_D - c[2], 0.25);
    return [c[0] * k, c[1] * k];
  }
  /* 凸多面体投影极值在顶点上：按真实外框 ±1.5 量包围盒再居中归一。 */
  var CUBE_BOX = (function () {
    var xs = [], ys = [];
    for (var x = -1.5; x <= 1.5; x += 3) {
      for (var y = -1.5; y <= 1.5; y += 3) {
        for (var z = -1.5; z <= 1.5; z += 3) {
          var p = cubeRawProj(x, y, z);
          xs.push(p[0]); ys.push(p[1]);
        }
      }
    }
    var minX = Math.min.apply(null, xs), maxX = Math.max.apply(null, xs);
    var minY = Math.min.apply(null, ys), maxY = Math.max.apply(null, ys);
    return { cx: (minX + maxX) / 2, cy: (minY + maxY) / 2, w: maxX - minX, h: maxY - minY };
  })();
  var CUBE_VIEW_K = 6 / CUBE_BOX.h;
  var CUBE_HALF_W = CUBE_BOX.w / 2 * CUBE_VIEW_K;
  var CUBE_HALF_H = 3;

  function cubeProj(x, y, z) {
    var p = cubeRawProj(x, y, z);
    return [(p[0] - CUBE_BOX.cx) * CUBE_VIEW_K, (p[1] - CUBE_BOX.cy) * CUBE_VIEW_K];
  }

  /* alg: 打乱公式；canvasId: canvas 元素或 id；size: 2 或 3。 */
  function drawScramble3D(alg, canvasId, size) {
    size = size || 3;
    var canvas = (typeof canvasId === 'string') ? document.getElementById(canvasId) : canvasId;
    if (!canvas) return;
    var cube = new Cube(size);
    cube.applyAlg(alg || '');
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var rect = canvas.parentElement.getBoundingClientRect();
    var availW = Math.max(Math.floor(rect.width) - 2, 60);
    var availH = Math.max(Math.floor(rect.height) - 2, 60);
    var dpr = Math.min(window.devicePixelRatio || 1, 3);
    var pad = 8;
    var baseS = Math.max(4, Math.min((availW - pad * 2) / (2 * CUBE_HALF_W),
                                     (availH - pad * 2) / (2 * CUBE_HALF_H)));
    var s = baseS * (size === 2 ? 3 / 4 : 1);
    var W = 2 * CUBE_HALF_W * baseS, H = 2 * CUBE_HALF_H * baseS;
    /* 透明底 + 跟随主题重写骨架色；签名相同则跳过重绘。 */
    var dk = (function () {
      try {
        var m = getComputedStyle(document.body).backgroundColor.match(/\d+/g);
        if (!m) return false;
        return (0.299 * +m[0] + 0.587 * +m[1] + 0.114 * +m[2]) < 128;
      } catch (e) { return false; }
    })();
    var sig = Math.round(W) + 'x' + Math.round(H) + '@' + dpr + '#' + size + (dk ? 'D' : 'L') +
      CUBE_YAW.toFixed(3) + '/' + CUBE_CAM_D + '|' + (alg || '');
    if (canvas._sig3d === sig) return;
    canvas._sig3d = sig;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    var cx = W / 2, cy = H / 2;
    var FRAME = dk ? '#cbd5e1' : '#1f2937';
    var EDGE3 = dk ? '#f1f5f9' : '#111827';
    function P(x, y, z) {
      var q = cubeProj(x, y, z);
      return [cx + q[0] * s, cy + q[1] * s];
    }
    var n = size;
    var step = 2 / (n - 1);
    var B = 1 + step / 2;
    var base = -B;
    var quadOf = {
      U: function (r, c) {
        var x0 = base + c * step, z0 = base + r * step;
        return [[x0, B, z0], [x0 + step, B, z0], [x0 + step, B, z0 + step], [x0, B, z0 + step]];
      },
      F: function (r, c) {
        var x0 = base + c * step, y0 = B - r * step;
        return [[x0, y0, B], [x0 + step, y0, B], [x0 + step, y0 - step, B], [x0, y0 - step, B]];
      },
      R: function (r, c) {
        var z0 = B - c * step, y0 = B - r * step;
        return [[B, y0, z0], [B, y0, z0 - step], [B, y0 - step, z0 - step], [B, y0 - step, z0]];
      }
    };
    var outlineOf = {
      U: [[-B, B, -B], [B, B, -B], [B, B, B], [-B, B, B]],
      F: [[-B, B, B], [B, B, B], [B, -B, B], [-B, -B, B]],
      R: [[B, B, B], [B, B, -B], [B, -B, -B], [B, -B, B]]
    };
    var faces = ['U', 'F', 'R'];

    /* ① 骨架 */
    ctx.fillStyle = FRAME;
    faces.forEach(function (f) {
      var pts = outlineOf[f].map(function (p) { return P(p[0], p[1], p[2]); });
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
      for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.closePath(); ctx.fill();
    });
    /* ② 贴纸：在 3D 空间向各自中心收缩 10% 再投影，缝隙才均匀。 */
    var k = 0.9;
    faces.forEach(function (f) {
      var data = cube.getFace(f);
      for (var r = 0; r < n; r++) {
        for (var c = 0; c < n; c++) {
          var q3 = quadOf[f](r, c);
          var c3 = [0, 0, 0];
          q3.forEach(function (p) { c3[0] += p[0]; c3[1] += p[1]; c3[2] += p[2]; });
          c3 = [c3[0] / 4, c3[1] / 4, c3[2] / 4];
          var pts = q3.map(function (p) {
            return P(c3[0] + (p[0] - c3[0]) * k,
                     c3[1] + (p[1] - c3[1]) * k,
                     c3[2] + (p[2] - c3[2]) * k);
          });
          ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
          for (var i = 1; i < 4; i++) ctx.lineTo(pts[i][0], pts[i][1]);
          ctx.closePath();
          var col = NET_COLORS[data[r][c]] || '#e5e7eb';
          ctx.fillStyle = col; ctx.fill();
          if (col === '#FFFFFF') {
            ctx.lineWidth = 1; ctx.strokeStyle = '#9ca3af'; ctx.stroke();
          }
        }
      }
    });
    /* ③ 外轮廓与三条主棱 */
    ctx.strokeStyle = EDGE3;
    ctx.lineWidth = Math.max(2, W * 0.013);
    ctx.lineJoin = 'round';
    var sil = [[-B, B, -B], [B, B, -B], [B, -B, -B], [B, -B, B], [-B, -B, B], [-B, B, B]];
    ctx.beginPath();
    sil.forEach(function (p, i) {
      var q = P(p[0], p[1], p[2]);
      i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]);
    });
    ctx.stroke();
    [[[-B, B, B], [B, B, B]], [[B, B, B], [B, -B, B]], [[B, B, B], [B, B, -B]]].forEach(function (seg) {
      var a = P(seg[0][0], seg[0][1], seg[0][2]);
      var b = P(seg[1][0], seg[1][1], seg[1][2]);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    });
  }

  window.drawScramble3D = drawScramble3D;
})();
