/*
 * SISTEMA DE MOVIMENTO — T&C
 * Sem bibliotecas: IntersectionObserver + transições CSS + requestAnimationFrame.
 * GSAP/ScrollTrigger não foram necessários: a galeria horizontal é um único
 * transform calculado a partir da rolagem, sem interpolação que atrase o gesto.
 */
(function () {
  'use strict';
  var html = document.documentElement;
  var M = window.TCM = {};

  M.reduz = html.classList.contains('rm');
  M.leve = html.classList.contains('lite');
  M.toque = matchMedia('(hover: none), (pointer: coarse)').matches;
  M.$ = function (s, c) { return (c || document).querySelector(s); };
  M.$$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  M.el = function (tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (attrs[k] == null || attrs[k] === false) continue;
      if (k === 'class') e.className = attrs[k];
      else if (k === 'text') e.textContent = attrs[k];
      else if (k === 'html') e.innerHTML = attrs[k];
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]);
      else if (k === 'style') e.style.cssText = attrs[k];
      else e.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c != null) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  };
  M.lerp = function (a, b, t) { return a + (b - a) * t; };
  M.clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

  /* ---------- revelação na rolagem ----------
     data-r="up" | "title" | "mask" | "stagger" (filhos entram em sequência) */
  var io = null;
  if ('IntersectionObserver' in window && !M.reduz) {
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.1 });
  }
  M.observar = function (n) {
    if (n.classList.contains('is-in')) return;
    if (n.dataset.r === 'stagger') Array.prototype.forEach.call(n.children, function (c, i) { c.style.setProperty('--i', i); });
    if (io) io.observe(n); else n.classList.add('is-in');
  };
  M.revelar = function (root, filtro) {
    M.$$('[data-r]', root || document).filter(filtro || Boolean).forEach(M.observar);
  };

  /* ---------- visibilidade (para pausar o que está fora da tela) ---------- */
  M.aoVer = function (node, cb, margem) {
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    new IntersectionObserver(function (es) { es.forEach(function (e) { cb(e.isIntersecting); }); }, { rootMargin: margem || '0px' }).observe(node);
  };

  /* ---------- transição entre visualizações ---------- */
  var wipe = null, emCurso = false;
  M.transicao = function (troca) {
    wipe = wipe || document.getElementById('wipe');
    if (M.reduz || !wipe || emCurso) { troca(); return; }
    emCurso = true;
    wipe.className = 'wipe is-in';
    setTimeout(function () {
      try { troca(); } finally {
        wipe.className = 'wipe is-out';
        setTimeout(function () { wipe.className = 'wipe'; emCurso = false; }, 340);
      }
    }, 260);
  };

  /* ---------- foco preso em diálogos ---------- */
  M.prenderFoco = function (box, ev) {
    if (ev.key !== 'Tab') return;
    var f = M.$$('a[href],button:not([disabled]),input,[tabindex]:not([tabindex="-1"])', box)
      .filter(function (n) { return n.offsetParent !== null; });
    if (!f.length) return;
    var a = f[0], z = f[f.length - 1];
    if (ev.shiftKey && document.activeElement === a) { z.focus(); ev.preventDefault(); }
    else if (!ev.shiftKey && document.activeElement === z) { a.focus(); ev.preventDefault(); }
  };

  M.tempo = function (s) {
    s = Math.max(0, Math.round(s || 0));
    return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
  };
  M.nomeEvento = function (slug) {
    var e = (window.TC.eventos || {})[slug];
    return e && e.nome ? e.nome : 'Nome a confirmar';
  };
  M.srcset = function (f) {
    if (f.tipo === 'arte') return { src: f.arquivo, srcset: '', max: f.arquivo, mini: f.arquivo };
    var base = (f.pasta || 'assets/fotos/' + f.evento) + '/' + f.arquivo + '-';
    return {
      src: base + f.larguras[Math.min(1, f.larguras.length - 1)] + '.jpg',
      srcset: f.larguras.map(function (w) { return base + w + '.jpg ' + w + 'w'; }).join(', '),
      max: base + f.larguras[f.larguras.length - 1] + '.jpg',
      mini: base + f.larguras[0] + '.jpg'
    };
  };
})();
