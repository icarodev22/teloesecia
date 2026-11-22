/*
 * ABERTURA LED — 1x por sessão, ~1,8 s, com "Pular abertura" (ou Esc).
 * Módulos de tamanho e espaçamento fixos (como um gabinete de LED) acendem
 * progressivamente formando faixas diagonais discretas; a assinatura T&C
 * aparece nítida e os módulos se apagam em onda, revelando o Hero.
 * Brilho contido: nenhum módulo passa de ~55% de intensidade.
 * Se o script falhar, o CSS remove a camada sozinho em 3 s.
 */
(function () {
  'use strict';
  var html = document.documentElement;
  var fim = function () { document.dispatchEvent(new CustomEvent('tc:abertura-fim')); };
  if (!html.classList.contains('com-abertura')) { window.TC_ABERTURA = false; return; }
  window.TC_ABERTURA = true;

  var box = document.getElementById('intro');
  var cv = box && box.querySelector('canvas');
  var logo = box && box.querySelector('.intro__logo');
  var ctx = cv && cv.getContext && cv.getContext('2d');
  var encerrado = false, DUR = 1800;

  function encerrar(rapido) {
    if (encerrado) return;
    encerrado = true;
    try { sessionStorage.setItem('tc-abertura', '1'); } catch (e) {}
    var concluir = function () { html.classList.remove('com-abertura'); box.style.display = 'none'; fim(); };
    if (rapido && box.animate) box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: 'ease-out', fill: 'forwards' }).onfinish = concluir;
    else concluir();
  }
  if (!ctx) { encerrar(); return; }
  box.querySelector('.intro__skip').addEventListener('click', function () { encerrar(true); });
  addEventListener('keydown', function k(e) { if (e.key === 'Escape') { removeEventListener('keydown', k); encerrar(true); } });

  var dpr = Math.min(devicePixelRatio || 1, 2);
  var W = innerWidth, H = innerHeight;
  cv.width = W * dpr; cv.height = H * dpr; ctx.scale(dpr, dpr);
  var PASSO = W < 760 ? 16 : 20, GAP = 3, LADO = PASSO - GAP, RAIO = 2;
  var cols = Math.ceil(W / PASSO) + 1, rows = Math.ceil(H / PASSO) + 1;
  var ox = Math.round((W - cols * PASSO) / 2), oy = Math.round((H - rows * PASSO) / 2);
  var cx = W / 2, cy = H / 2, maxD = Math.hypot(cx, cy);

  function hash(i, j) { var n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return n - Math.floor(n); }
  function faixa(x, y, ax, ay, bx, by, w) {
    var dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
    var t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L));
    var px = ax + t * dx - x, py = ay + t * dy - y;
    return { v: Math.exp(-(px * px + py * py) / (2 * w * w)), t: t };
  }
  var cells = [];
  for (var j = 0; j < rows; j++) for (var i = 0; i < cols; i++) {
    var x = ox + i * PASSO, y = oy + j * PASSO, nx = (x + LADO / 2) / W, ny = (y + LADO / 2) / H;
    var a = faixa(nx, ny, -0.1, 0.92, 0.7, 0.12, 0.06), b = faixa(nx, ny, 0.35, 1.08, 1.1, 0.38, 0.05);
    var m = a.v > b.v ? a : b, r = hash(i, j);
    var I = m.v > 0.22 ? m.v * (0.3 + r * 0.25) : 0;
    var d = Math.hypot(x - cx, y - cy) / maxD;
    cells.push({
      x: x, y: y, I: I, tom: a.v > b.v ? 0.25 + r * 0.2 : 0.55 + r * 0.25,
      on: 120 + m.t * 520 + r * 120,
      dim: Math.max(0, 1 - Math.hypot((x - cx) / (W * 0.22), (y - cy) / (H * 0.2))),
      off: 1180 + d * 420 + r * 50
    });
  }
  function rr(x, y, s) { ctx.beginPath(); ctx.moveTo(x + RAIO, y); ctx.arcTo(x + s, y, x + s, y + s, RAIO); ctx.arcTo(x + s, y + s, x, y + s, RAIO); ctx.arcTo(x, y + s, x, y, RAIO); ctx.arcTo(x, y, x + s, y, RAIO); ctx.fill(); }

  if (logo.animate) {
    logo.animate([
      { opacity: 0, transform: 'translate(-50%,-50%) scale(.98)' },
      { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: 0.35 },
      { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: 0.7 },
      { opacity: 0, transform: 'translate(-50%,-50%) scale(1)' }
    ], { duration: 1050, delay: 640, easing: 'cubic-bezier(.22,.61,.36,1)', fill: 'both' });
  } else logo.style.opacity = 1;

  var A = [29, 78, 208], B = [159, 192, 255];
  var t0 = performance.now();
  box.style.background = 'transparent';
  function frame(now) {
    if (encerrado) return;
    var t = now - t0, bg = t < 1250 ? 1 : Math.max(0, 1 - (t - 1250) / 550);
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(6,9,15,' + bg + ')';
    ctx.fillRect(0, 0, W, H);
    for (var k = 0; k < cells.length; k++) {
      var c = cells[k], al;
      if (t < c.off) {
        al = c.I * Math.min(1, Math.max(0, (t - c.on) / 260));
        if (t > 640) al *= 1 - c.dim * 0.85 * Math.min(1, (t - 640) / 280);
        al = Math.max(al, 0.035 * bg); // módulo apagado: a grade aparece de leve
      } else {
        al = Math.max(c.I * (1 - c.dim * 0.85), 0.035) * (1 - Math.min(1, (t - c.off) / 260)) * bg;
      }
      if (al <= 0.004) continue;
      ctx.fillStyle = 'rgba(' + Math.round(A[0] + (B[0] - A[0]) * c.tom) + ',' + Math.round(A[1] + (B[1] - A[1]) * c.tom) + ',' + Math.round(A[2] + (B[2] - A[2]) * c.tom) + ',' + al.toFixed(3) + ')';
      rr(c.x, c.y, LADO);
    }
    if (t < DUR) requestAnimationFrame(frame); else encerrar();
  }
  requestAnimationFrame(frame);
  setTimeout(function () { encerrar(); }, 2500);
})();
