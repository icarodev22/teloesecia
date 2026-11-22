/*
 * PLAYER, VÍDEOS e MOTIONS
 * - Um único vídeo com som/ação do visitante toca por vez.
 * - Sem capas geradas: antes do play o player carrega só os metadados e mostra o próprio vídeo parado.
 * - Proporção original sempre preservada.
 * - Controles discretos sobre o rodapé do player, que se recolhem durante a reprodução.
 */
(function () {
  'use strict';
  var M = window.TCM, el = M.el, TC = window.TC;
  var todos = new Set();
  var IC = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 4.5h4v15h-4zM13.5 4.5h4v15h-4z"/></svg>',
    som: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4.5v15L8 15H4z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="#fff" stroke-width="1.6"/></svg>',
    mudo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4.5v15L8 15H4z"/><path d="M16.5 9.5l5 5m0-5l-5 5" fill="none" stroke="#fff" stroke-width="1.6"/></svg>',
    tela: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5v1.6H5.6V9zm11-5h5v5h-1.6V5.6H15zM4 15h1.6v3.4H9V20H4zm14.4 0H20v5h-5v-1.6h3.4z"/></svg>'
  };
  window.TCIcones = IC;

  function Player(item, opts) {
    opts = opts || {};
    var self = this;
    var src = item.src || (item.pasta + '/' + (item.arquivo || item.id + '.mp4'));
    var nome = opts.rotulo || 'vídeo';
    // sem poster: nenhuma imagem é gerada a partir do vídeo. Quando o player entra
    // na tela, o navegador carrega só os metadados e exibe o próprio vídeo parado.
    var v = el('video', { playsinline: true, preload: 'none', 'aria-label': nome, tabindex: '-1' });
    if (item.loop) v.loop = true;
    var big = el('button', { class: 'pl__big', type: 'button', 'aria-label': 'Reproduzir ' + nome });
    var spin = el('span', { class: 'pl__spin', 'aria-hidden': 'true' });
    var retry = el('button', { class: 'pill pill--sm', type: 'button', text: 'Tentar novamente' });
    var msg = el('div', { class: 'pl__msg', role: 'alert' }, [el('p', { text: 'Não foi possível carregar este vídeo.' }), retry]);
    var bPlay = el('button', { class: 'pl__b', type: 'button', 'aria-label': 'Reproduzir', html: IC.play });
    var tempo = el('span', { class: 'pl__t', text: M.tempo(item.duracao) });
    var seek = el('input', { class: 'pl__seek', type: 'range', min: 0, max: 1000, value: 0, step: 1, 'aria-label': 'Posição' });
    var bSom = el('button', { class: 'pl__b', type: 'button', 'aria-label': 'Desativar som', html: IC.som });
    var bTela = el('button', { class: 'pl__b', type: 'button', 'aria-label': 'Tela cheia', html: IC.tela });
    if (item.audio === false) { v.muted = true; bSom.hidden = true; }
    var bar = el('div', { class: 'pl__bar' }, [bPlay, tempo, seek, bSom, bTela]);
    var root = el('div', { class: 'pl', style: '--r:' + item.w + '/' + item.h }, [v, big, spin, bar, msg]);
    this.el = root; this.video = v; this.item = item;
    todos.add(this);

    function carregar() { if (!v.getAttribute('src')) v.src = src; v.preload = 'auto'; }
    M.aoVer(root, function (vis) { if (vis && !v.getAttribute('src')) { v.preload = 'metadata'; v.src = src + '#t=0.1'; } }, '200px');
    function tocar() {
      carregar();
      root.classList.remove('is-err');
      var p = v.play();
      if (p && p.catch) p.catch(function () { root.classList.remove('is-wait'); });
    }
    this.tocar = tocar;
    this.pausar = function () { if (!v.paused) v.pause(); };
    function alternar() { v.paused || v.ended ? tocar() : v.pause(); }

    var tIdle = 0;
    function ativo() {
      root.classList.remove('is-idle'); clearTimeout(tIdle);
      tIdle = setTimeout(function () { if (!root.contains(document.activeElement) || document.activeElement === v) root.classList.add('is-idle'); }, 2200);
    }
    root.addEventListener('pointermove', ativo);
    root.addEventListener('focusin', ativo);

    big.addEventListener('click', tocar);
    bPlay.addEventListener('click', alternar);
    v.addEventListener('click', alternar);
    retry.addEventListener('click', function () { v.removeAttribute('src'); v.load(); tocar(); });
    v.addEventListener('play', function () {
      todos.forEach(function (o) { if (o !== self) o.pausar(); });
      if (window.TCHero) window.TCHero.silenciar();
      root.classList.add('is-started', 'is-playing'); ativo();
      bPlay.innerHTML = IC.pause; bPlay.setAttribute('aria-label', 'Pausar');
    });
    v.addEventListener('pause', function () { root.classList.remove('is-playing', 'is-idle'); bPlay.innerHTML = IC.play; bPlay.setAttribute('aria-label', 'Reproduzir'); });
    v.addEventListener('waiting', function () { root.classList.add('is-wait'); });
    v.addEventListener('playing', function () { root.classList.remove('is-wait'); });
    v.addEventListener('canplay', function () { root.classList.remove('is-wait'); });
    v.addEventListener('error', function () { if (v.getAttribute('src')) { root.classList.add('is-err'); root.classList.remove('is-wait'); } });
    v.addEventListener('timeupdate', function () {
      var d = v.duration || item.duracao || 1, p = v.currentTime / d;
      if (!seek.__arr) { seek.value = Math.round(p * 1000); seek.style.setProperty('--p', (p * 100).toFixed(2) + '%'); }
      tempo.textContent = M.tempo(v.currentTime) + ' / ' + M.tempo(d);
    });
    seek.addEventListener('input', function () {
      seek.__arr = true; seek.style.setProperty('--p', (seek.value / 10) + '%'); carregar();
      var d = v.duration || item.duracao; if (d) v.currentTime = seek.value / 1000 * d;
    });
    seek.addEventListener('change', function () { seek.__arr = false; });
    bSom.addEventListener('click', function () {
      v.muted = !v.muted;
      bSom.innerHTML = v.muted ? IC.mudo : IC.som;
      bSom.setAttribute('aria-label', v.muted ? 'Ativar som' : 'Desativar som');
    });
    bTela.addEventListener('click', function () {
      if (document.fullscreenElement || document.webkitFullscreenElement) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
      if (root.requestFullscreen) root.requestFullscreen().catch(function () {});
      else if (root.webkitRequestFullscreen) root.webkitRequestFullscreen();
      else if (v.webkitEnterFullscreen) { carregar(); v.webkitEnterFullscreen(); }
    });
    root.addEventListener('keydown', function (e) {
      if (e.target === seek) return;
      if (e.key === 'k') { e.preventDefault(); alternar(); }
      if (e.key === 'm') bSom.click();
      if (e.key === 'f') bTela.click();
    });
  }
  Player.prototype.destruir = function () { this.pausar(); this.video.removeAttribute('src'); this.video.load(); todos.delete(this); };
  Player.pausarTodos = function () { todos.forEach(function (o) { o.pausar(); }); };
  window.TCPlayer = Player;

  function agrupar(itens) {
    var grupos = [], idx = {};
    itens.forEach(function (it) {
      if (!(it.evento in idx)) { idx[it.evento] = grupos.length; grupos.push({ slug: it.evento, itens: [] }); }
      grupos[idx[it.evento]].itens.push(it);
    });
    return grupos;
  }

  /* ================= VÍDEOS ================= */
  function Videos(host) {
    var grupos = agrupar(TC.videos || []);
    var self = this, gi = -1, atual = null;
    if (!grupos.length) { host.closest('section').hidden = true; this.vazio = true; return; }
    var tabs = el('div', { class: 'evs', role: 'tablist', 'aria-label': 'Eventos' });
    var box = el('div', { class: 'rv', role: 'tabpanel', id: 'rv-painel' });
    var lugar = document.getElementById('reel-tabs');
    if (lugar) { lugar.className = 'evs-wrap'; lugar.appendChild(tabs); host.appendChild(box); } else host.append(tabs, box);
    grupos.forEach(function (g, k) {
      var b = el('button', { type: 'button', role: 'tab', id: 'rv-tab-' + k, 'aria-controls': 'rv-painel', 'aria-selected': 'false', tabindex: '-1', text: M.nomeEvento(g.slug) });
      b.addEventListener('click', function () { self.evento(k); });
      b.addEventListener('keydown', function (e) {
        var n = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!n) return; e.preventDefault();
        var j = (k + n + grupos.length) % grupos.length; tabs.children[j].focus(); self.evento(j);
      });
      tabs.appendChild(b);
    });

    function montar(vi, tocar) {
      var g = grupos[gi], it = g.itens[vi], ev = TC.eventos[g.slug] || {};
      var vertical = it.h > it.w;
      if (atual) atual.destruir();
      var p = new Player(it, { rotulo: M.nomeEvento(g.slug) });
      atual = p;
      var main = el('div', { class: 'rv__main' }, [p.el]);
      var thumbs = null;
      if (g.itens.length > 1) {
        thumbs = el('div', { class: 'rv__thumbs', role: 'list' });
        g.itens.forEach(function (x, k) {
          var t = el('button', { class: 'rv__th', type: 'button', role: 'listitem', 'aria-current': k === vi ? 'true' : 'false', 'aria-label': 'Vídeo ' + (k + 1) + ', ' + M.tempo(x.duracao) },
            [el('b', { text: String(k + 1) }), el('span', { text: M.tempo(x.duracao) })]);
          t.addEventListener('click', function () { trocar(k, true); });
          thumbs.appendChild(t);
        });
      }
      var outros = null;
      if (grupos.length > 1) {
        var lista = el('div', { class: 'rv__more-row' });
        grupos.forEach(function (o, k) {
          if (k === gi) return;
          var ov = o.itens[0];
          var c = el('button', { class: 'rv__card', type: 'button', 'aria-label': 'Ver vídeos de ' + M.nomeEvento(o.slug) }, [
            el('span', { text: M.nomeEvento(o.slug) }),
            el('small', { text: (o.itens.length > 1 ? o.itens.length + ' vídeos' : M.tempo(ov.duracao)) }),
            el('i', { class: 'arw', 'aria-hidden': 'true' })]);
          c.addEventListener('click', function () { self.evento(k, 0, false, true); });
          lista.appendChild(c);
        });
        outros = el('div', { class: 'rv__more' }, [el('p', { class: 'rv__lbl', text: 'Outros eventos' }), lista]);
      }
      var next = outros;
      var side = el('div', { class: 'rv__side' }, [
        el('h3', { class: 'rv__nm', text: M.nomeEvento(g.slug) }),
        ev.complemento ? el('p', { class: 'rv__cp', text: ev.complemento }) : null,
        thumbs, next]);
      box.className = 'rv ' + (vertical ? 'rv--v' : 'rv--h');
      box.innerHTML = '';
      box.append(main, side);
      if (tocar) p.tocar();
    }
    function trocar(vi, tocar, focar) {
      var main = box.querySelector('.rv__main');
      if (!main || M.reduz) { montar(vi, tocar); return; }
      main.classList.add('is-swap');
      setTimeout(function () { montar(vi, tocar); if (focar) tabs.children[gi].focus({ preventScroll: true }); }, 240);
    }
    this.evento = function (k, vi, tocar, focar) {
      if (k === gi && vi == null) return;
      gi = k;
      Array.prototype.forEach.call(tabs.children, function (b, j) { b.setAttribute('aria-selected', j === k ? 'true' : 'false'); b.tabIndex = j === k ? 0 : -1; });
      box.setAttribute('aria-labelledby', 'rv-tab-' + k);
      var t = tabs.children[k]; if (t.scrollIntoView && tabs.scrollWidth > tabs.clientWidth) tabs.scrollTo({ left: t.offsetLeft - 20, behavior: M.reduz ? 'auto' : 'smooth' });
      trocar(vi || 0, !!tocar, focar);
    };
    this.abrir = function (id) {
      for (var a = 0; a < grupos.length; a++) for (var b = 0; b < grupos[a].itens.length; b++)
        if (grupos[a].itens[b].id === id) { gi = -1; self.evento(a, b); return true; }
      return false;
    };
    // primeira montagem sem transição
    gi = 0;
    tabs.children[0].setAttribute('aria-selected', 'true'); tabs.children[0].tabIndex = 0;
    montar(0, false);
  }
  window.TCVideos = Videos;

  /* ================= MOTIONS ================= */
  function Motions(host) {
    var grupos = agrupar(TC.motions || []);
    this.vazio = !grupos.length;
    if (this.vazio) return; // seção permanece oculta
    host.closest('section').hidden = false;
    M.$$('[data-se-motions]').forEach(function (n) { n.hidden = false; });
    var view = document.getElementById('mot-view'), stage = document.getElementById('mv-stage'), evEl = document.getElementById('mv-ev');
    var atual = null, origem = null;
    function abrirItem(it, de) {
      origem = de || document.activeElement;
      if (atual) atual.destruir();
      atual = new Player(it, { rotulo: 'Motion — ' + M.nomeEvento(it.evento) });
      // pausa as prévias enquanto a peça ampliada toca
      M.$$('.mg__it video').forEach(function (v) { v.pause(); });
      stage.innerHTML = '';
      // tamanho máximo preservando a proporção
      var W = innerWidth - 48, H = innerHeight - 120, r = it.w / it.h;
      var w = Math.min(W, H * r);
      atual.el.style.width = Math.round(w) + 'px';
      stage.appendChild(atual.el);
      evEl.textContent = M.nomeEvento(it.evento);
      view.hidden = false;
      document.body.style.overflow = 'hidden';
      window.TCFlow && TCFlow.pausar(true);
      atual.tocar();
      setTimeout(function () { view.querySelector('.vw__x').focus(); }, 50);
    }
    function fechar() {
      if (view.hidden) return;
      if (atual) { atual.destruir(); atual = null; }
      view.hidden = true; document.body.style.overflow = '';
      window.TCFlow && TCFlow.pausar(false);
      if (origem && origem.focus) origem.focus({ preventScroll: true });
    }
    view.querySelector('.vw__x').addEventListener('click', fechar);
    view.addEventListener('keydown', function (e) { if (e.key === 'Escape') fechar(); M.prenderFoco(view, e); });
    // arraste horizontal com o mouse (no toque o carrossel já é nativo)
    function arrastavel(row) {
      var x0 = 0, s0 = 0, ativo = false, moveu = false;
      row.addEventListener('pointerdown', function (e) {
        if (e.pointerType !== 'mouse') return;
        ativo = true; moveu = false; x0 = e.clientX; s0 = row.scrollLeft; row.classList.add('is-drag');
      });
      addEventListener('pointermove', function (e) {
        if (!ativo) return;
        var dx = e.clientX - x0; if (Math.abs(dx) > 4) moveu = true;
        row.scrollLeft = s0 - dx;
      });
      addEventListener('pointerup', function () { if (ativo) { ativo = false; row.classList.remove('is-drag'); } });
      row.addEventListener('click', function (e) { if (moveu) { e.stopPropagation(); e.preventDefault(); moveu = false; } }, true);
    }
    grupos.forEach(function (g) {
      // o nome do evento aparece uma vez, no agrupamento; as peças não têm legenda
      var row = el('div', { class: 'mg__row', role: 'list', 'aria-label': 'Motions — ' + M.nomeEvento(g.slug) });
      g.itens.forEach(function (it, k) {
        var b = el('button', { class: 'mg__it', type: 'button', role: 'listitem', style: '--ar:' + it.w + '/' + it.h,
          'aria-label': 'Ampliar motion ' + (k + 1) + ' de ' + g.itens.length + ' — ' + M.nomeEvento(g.slug) },
          [el('video', { muted: true, playsinline: true, loop: true, preload: 'none', tabindex: '-1', 'aria-hidden': 'true' })]);
        var pv = b.firstChild; pv.muted = true;
        // a prévia é o próprio motion: em loop e sem som enquanto visível; pausa fora da tela
        M.aoVer(b, function (vis) {
          if (vis) {
            if (!pv.getAttribute('src')) { pv.preload = 'auto'; pv.src = it.src; }
            if (!M.reduz) { var q = pv.play(); if (q && q.catch) q.catch(function () {}); }
          } else if (!pv.paused) pv.pause();
        }, '0px');
        b.addEventListener('click', function () { abrirItem(it, b); });
        row.appendChild(b);
      });
      arrastavel(row);
      host.appendChild(el('div', { class: 'mg', 'data-r': 'up' }, [el('h3', { class: 'mg__nm', text: M.nomeEvento(g.slug) }), row]));
    });
    this.abrir = function (id) {
      var it = (TC.motions || []).filter(function (m) { return m.id === id; })[0];
      if (it) { abrirItem(it); return true; } return false;
    };
  }
  window.TCMotions = Motions;
})();
