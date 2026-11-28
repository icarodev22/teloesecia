/*
 * FUNDO CONTÍNUO — assinatura discreta
 * Poucas linhas finas que seguem o traço longo da assinatura T&C, com
 * iluminação azul suave e um sinal de luz lento em cada linha.
 * Sem quadrados (reservados à abertura), sem partículas soltas.
 * A luminosidade e a profundidade variam levemente com a rolagem.
 * Mobile/aparelhos leves: 3 linhas a 15 fps. Movimento reduzido: quadro estático.
 */
(function () {
  'use strict';
  var cv = document.getElementById('flow');
  if (!cv || !cv.getContext) return;
  var ctx = cv.getContext('2d'), M = window.TCM;
  var W, H, mobile, curvas, ult = 0, sy = scrollY, pausado = false;

  function medir() {
    mobile = innerWidth < 760;
    var dpr = Math.min(devicePixelRatio || 1, mobile ? 1 : 1.5);
    W = innerWidth; H = innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var base = [
      { y0: 0.96, y1: 0.16, a: 0.08, f: 0.8, ph: 0.0, z: 1.0 },
      { y0: 1.08, y1: 0.40, a: 0.06, f: 1.1, ph: 1.7, z: 0.6 },
      { y0: 0.74, y1: 0.02, a: 0.05, f: 0.6, ph: 3.1, z: 0.8 },
      { y0: 1.12, y1: 0.62, a: 0.04, f: 1.3, ph: 4.4, z: 0.4 }
    ];
    curvas = mobile || M.leve ? base.slice(0, 3) : base;
  }
  function ponto(c, u, t, off) {
    return [-0.06 * W + u * 1.12 * W,
      (c.y0 + (c.y1 - c.y0) * u) * H + Math.sin(u * Math.PI * c.f + c.ph + t * 0.00004) * H * c.a + off * c.z];
  }
  function desenhar(t) {
    var maxS = Math.max(1, document.documentElement.scrollHeight - H);
    var p = Math.min(1, sy / maxS), luz = 0.7 + 0.35 * Math.sin(p * Math.PI);
    ctx.clearRect(0, 0, W, H);
    var seg = mobile ? 36 : 64;
    curvas.forEach(function (c, i) {
      var off = -sy * 0.05;
      var al = (0.07 + 0.08 * c.z) * luz;
      var g = ctx.createLinearGradient(0, 0, W, 0);
      g.addColorStop(0, 'rgba(29,78,208,0)');
      g.addColorStop(0.4, 'rgba(59,108,242,' + al.toFixed(3) + ')');
      g.addColorStop(0.8, 'rgba(159,192,255,' + (al * 0.8).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(159,192,255,0)');
      ctx.strokeStyle = g; ctx.lineWidth = c.z > 0.7 ? 1 : 0.7;
      ctx.beginPath();
      for (var k = 0; k <= seg; k++) { var q = ponto(c, k / seg, t, off); k ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }
      ctx.stroke();
      // um sinal por linha, curto e lento
      var u = ((t * 0.000022 * (0.6 + c.z * 0.4)) + i * 0.29) % 1, fade = Math.sin(u * Math.PI);
      var a0 = ponto(c, Math.max(0, u - 0.035), t, off), b0 = ponto(c, u, t, off);
      var sg = ctx.createLinearGradient(a0[0], a0[1], b0[0], b0[1]);
      sg.addColorStop(0, 'rgba(159,192,255,0)');
      sg.addColorStop(1, 'rgba(200,220,255,' + (0.5 * fade * luz).toFixed(3) + ')');
      ctx.strokeStyle = sg; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(a0[0], a0[1]);
      for (var s = 1; s <= 6; s++) { var q2 = ponto(c, Math.max(0, u - 0.035) + 0.035 * s / 6, t, off); ctx.lineTo(q2[0], q2[1]); }
      ctx.stroke();
    });
  }
  /* Desempenho: celular, toque e aparelhos leves recebem um quadro estático (redesenhado só no resize).
     No desktop anima a ~20 fps e para enquanto o Hero (que cobre a tela) está visível ou a aba está oculta. */
  var estatico = M.reduz || M.leve || M.toque || innerWidth < 1024, raf = 0, heroVisivel = false;
  function loop(t) {
    raf = 0;
    if (pausado || heroVisivel) return;
    raf = requestAnimationFrame(loop);
    if (t - ult < 50) return;
    ult = t; desenhar(t);
  }
  function ligar() { if (!estatico && !raf && !pausado && !heroVisivel) raf = requestAnimationFrame(loop); }
  medir();
  addEventListener('resize', function () {
    medir(); estatico = M.reduz || M.leve || M.toque || innerWidth < 1024;
    desenhar(performance.now()); ligar();
  });
  addEventListener('scroll', function () { sy = scrollY; }, { passive: true });
  document.addEventListener('visibilitychange', function () { pausado = document.hidden; ligar(); });
  var palco = document.getElementById('stage-frame');
  if (palco && M.aoVer) M.aoVer(palco, function (v) { heroVisivel = v; ligar(); });
  window.TCFlow = { pausar: function (v) { pausado = v; ligar(); } };
  desenhar(performance.now()); ligar();
})();
