/*
 * SITE — header, menu, hero THE STAGE, nossa história, soluções,
 * produções (galeria horizontal), visualização de produção, vídeos,
 * motions, contato, links diretos e modo revisão.
 */
(function () {
  'use strict';
  var M = window.TCM, TC = window.TC, el = M.el, $ = M.$, $$ = M.$$;
  var revisao = /[?&]revisao/.test(location.search);
  var desktop = matchMedia('(min-width: 861px)');

  /* =================== HEADER =================== */
  var hd = $('#hd'), dot = $('.hd__dot'), navLinks = $$('.hd__nav a');
  var lastY = scrollY, menuAberto = false;
  function onScroll() {
    var y = scrollY, dy = y - lastY;
    hd.classList.toggle('is-solid', y > 40);
    if (!menuAberto && !hd.contains(document.activeElement)) {
      if (y > 700 && dy > 8) hd.classList.add('is-hidden');
      else if (dy < -8 || y < 700) hd.classList.remove('is-hidden');
    }
    lastY = y;
  }
  addEventListener('scroll', onScroll, { passive: true });
  hd.addEventListener('focusin', function () { hd.classList.remove('is-hidden'); });
  onScroll();

  var secAtual = 'inicio';
  function marcar(id) {
    var a = null;
    $$('[data-nav]', hd).forEach(function (l) {
      var on = l.dataset.nav === id;
      l.classList.toggle('is-on', on);
      if (on) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current');
      if (on && l.parentNode.classList.contains('hd__nav')) a = l;
    });
    if (!dot) return;
    if (!a) { dot.style.setProperty('--o', 0); return; }
    var nav = dot.parentNode.getBoundingClientRect(), r = a.getBoundingClientRect();
    dot.style.setProperty('--x', (r.left - nav.left + r.width / 2 - 2) + 'px');
    dot.style.setProperty('--o', 1);
  }
  if ('IntersectionObserver' in window) {
    var sio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { secAtual = e.target.dataset.sec; marcar(secAtual); } });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('[data-sec]').forEach(function (s) { sio.observe(s); });
  }
  addEventListener('resize', function () { marcar(secAtual); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { marcar(secAtual); });

  /* =================== MENU MOBILE =================== */
  var menu = $('#menu'), bMenu = $('.hd__menu'), bFechar = $('.menu__close');
  function abrirMenu() {
    menuAberto = true; menu.hidden = false;
    requestAnimationFrame(function () { requestAnimationFrame(function () { menu.classList.add('is-open'); }); });
    bMenu.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    setTimeout(function () { bFechar.focus(); }, 80);
  }
  function fecharMenu(semFoco) {
    if (!menuAberto) return;
    menuAberto = false; menu.classList.remove('is-open');
    bMenu.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    setTimeout(function () { if (!menuAberto) menu.hidden = true; }, 600);
    if (!semFoco) bMenu.focus();
  }
  bMenu.addEventListener('click', abrirMenu);
  bFechar.addEventListener('click', function () { fecharMenu(); });
  menu.addEventListener('keydown', function (e) { if (e.key === 'Escape') fecharMenu(); M.prenderFoco(menu, e); });
  $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { fecharMenu(true); }); });

  /* =================== HERO · THE STAGE =================== */
  var H = TC.hero || {};
  var mk = (TC.hero || {}).marco || {};
  $$('[data-mk]').forEach(function (n) { if (mk[n.dataset.mk]) n.textContent = mk[n.dataset.mk]; });
  /* O BOOM: entrada do 20.000 a cada carregamento (não com movimento reduzido).
     Sem JS, a composição final já está visível. */
  var html = document.documentElement;
  function boom() {
    if (!html.classList.contains('boom')) return;
    requestAnimationFrame(function () {
      html.classList.add('boom-go');
      setTimeout(function () { html.classList.remove('boom', 'boom-go'); }, 1700);
    });
  }
  boom();
  $$('[data-txt]').forEach(function (n) {
    var v = n.dataset.txt.split('.').reduce(function (o, k) { return o && o[k]; }, TC);
    if (!v) return;
    n.textContent = '';
    String(v).split('\n').forEach(function (t, i) { if (i) n.appendChild(el('br')); n.appendChild(document.createTextNode(t)); });
  });
  var heroFotos = TC.porUso('hero'), hf = heroFotos[0];
  function creditoDe(f) {
    if (!f || !f.evento) return '';
    var e = TC.eventos[f.evento] || {};
    return M.nomeEvento(f.evento) + (e.complemento ? ' · ' + e.complemento : '');
  }
  function enquadrar(img, f) {
    if (f.posicao) img.style.setProperty('--op', f.posicao);
    if (f.posicaoMobile) img.style.setProperty('--opm', f.posicaoMobile);
  }
  /* A primeira imagem do Hero é a sala renderizada (#stage-photo, no HTML). As fotos com uso "hero"
     passam no telão da cena 3D; sem 3D, entram no carrossel de fundo logo depois dela. */
  var stage = $('.stage'), frame = $('#stage-frame');
  var credito = $('#stage-credit');
  var com3d = function () { return html.classList.contains('h3d'); };
  // crédito do evento da foto exibida (telão 3D ou carrossel), com fade
  M.heroCredito = function (f) {
    credito.classList.add('is-troca');
    setTimeout(function () { credito.textContent = creditoDe(f); credito.classList.remove('is-troca'); }, 260);
  };

  /* ---- CARROSSEL DE FUNDO: crossfade automático, em loop ----
     O slide 1 é o <img> do HTML (aparece na hora, sem JS também). Os demais são criados
     um de cada vez e só entram depois de baixados e decodificados (sem flash nem tela vazia).
     Para quando o Hero sai da tela ou a aba fica oculta. Com movimento reduzido, fica no slide 1. */
  (function carrossel() {
    var img0 = $('#stage-photo');
    heroFotos = [null].concat(heroFotos);        // slide 0 = a sala renderizada
    if (!hf || M.reduz) return;
    var TEMPO = 6000, FADE = 1600;
    var slides = [img0], atual = 0, timer = 0, visivel = true, iniciado = false, trocando = false;
    var sombra = $('.stage__shade', frame);
    function preparar() {
      img0.classList.add('is-on');
      frame.classList.add('stage__frame--slides');
    }

    function slide(i) {
      if (slides[i]) return slides[i];
      var f = heroFotos[i], u = M.srcset(f);
      var img = el('img', { class: 'stage__photo', src: u.src, srcset: u.srcset, sizes: '100vw', alt: '',
        'aria-hidden': 'true', width: f.w, height: f.h, decoding: 'async' });
      enquadrar(img, f);
      frame.insertBefore(img, sombra);
      return (slides[i] = img);
    }
    function pronto(img) {
      if (img.complete && img.naturalWidth) return img.decode ? img.decode().catch(function () {}) : Promise.resolve();
      return new Promise(function (ok) {
        img.addEventListener('load', function () { (img.decode ? img.decode() : Promise.resolve()).catch(function () {}).then(ok); }, { once: true });
        img.addEventListener('error', function () { ok(); }, { once: true });
      });
    }
    function agendar() { clearTimeout(timer); if (visivel && !document.hidden) timer = setTimeout(avancar, TEMPO); }
    function avancar() {
      if (trocando) return;
      var prox = (atual + 1) % heroFotos.length, img = slide(prox);
      trocando = true;
      pronto(img).then(function () {
        if (!img.naturalWidth) { trocando = false; heroFotos.splice(prox, 1); slides.splice(prox, 1); img.remove(); agendar(); return; }
        var velho = slides[atual];
        velho.classList.remove('is-on'); velho.classList.add('is-prev');
        img.classList.add('is-on');
        M.heroCredito(heroFotos[prox]);
        setTimeout(function () { velho.classList.remove('is-prev'); trocando = false; }, FADE + 50);
        atual = prox;
        slide((prox + 1) % heroFotos.length); // pré-carrega o seguinte
        agendar();
      });
    }
    function iniciar() {
      if (iniciado || com3d()) return; iniciado = true;
      preparar(); slide(1); agendar();
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        visivel = es[0].isIntersecting;
        if (visivel) { if (iniciado) agendar(); } else clearTimeout(timer);
      }).observe(frame);
    }
    document.addEventListener('visibilitychange', function () { if (document.hidden) clearTimeout(timer); else if (iniciado) agendar(); });
    // carrossel (só sem 3D): começa depois do carregamento, para não competir com o primeiro quadro
    function depoisDaAbertura() { setTimeout(iniciar, 600); }
    if (document.readyState === 'complete') depoisDaAbertura(); else addEventListener('load', depoisDaAbertura, { once: true });
    // se a cena 3D não puder rodar, o Hero volta para a imagem + carrossel de fotos
    document.addEventListener('tc:hero3d-falhou', function () { html.classList.remove('h3d', 'h3d-on'); ultimaAssinatura = ''; rolagemHero(); render(); depoisDaAbertura(); });
  })();

  /* ---- HERO 3D: carregado depois da primeira imagem (assets/js/hero3d.min.js; fonte em assets/js/hero3d/) ---- */
  /* O arquivo já começa a baixar no <head> (preload). Aqui ele só é EXECUTADO depois da primeira pintura:
     a página (marco 20.000+, botões, foto da sala) aparece e rola na hora; a cena entra por cima quando fica pronta. */
  if (com3d()) {
    var iniciar3d = function () {
      var s3d = document.createElement('script');
      s3d.src = 'assets/js/hero3d.min.js'; s3d.async = true;
      s3d.onerror = function () { document.dispatchEvent(new CustomEvent('tc:hero3d-falhou', { detail: 'script' })); };
      document.body.appendChild(s3d);
    };
    requestAnimationFrame(function () { setTimeout(iniciar3d, 0); });
  }

  // interação de revelação (cursor) + transição de rolagem
  var st = { r: 0.3, rT: 0.3, a: 0, b: 0, c: 0, ativo: false };
  var interativo = !M.reduz && !M.toque, ultimaAssinatura = '', copyEl = $('.stage__copy');
  function render() {
    var s = frame.style, d = desktop.matches && !M.reduz;
    var a = d ? st.a : 0, b = d ? st.b : 0, r = interativo && d ? st.r : 0.3;
    // nada mudou desde o último quadro: não toca no estilo (evita recálculo e repintura)
    var assinatura = a.toFixed(3) + '|' + b.toFixed(3) + '|' + r.toFixed(3) + '|' + (d ? st.c : 0).toFixed(3);
    if (assinatura === ultimaAssinatura) return;
    ultimaAssinatura = assinatura;
    s.setProperty('--it', M.lerp(76, 0, a).toFixed(1) + 'px');
    s.setProperty('--is', M.lerp(16, 0, a).toFixed(1) + 'px');
    s.setProperty('--ib', M.lerp(16, 0, a).toFixed(1) + 'px');
    s.setProperty('--rr', M.lerp(24, 0, a).toFixed(1) + 'px');
    // parallax da foto do Hero: com a cena 3D a foto fica oculta — não há o que mover (evita recálculo de estilo a cada movimento do mouse)
    if (!com3d()) {
      s.setProperty('--ps', (M.lerp(1.06, 1, a) + 0.015 * r).toFixed(4));
      s.setProperty('--px', (-r * 14).toFixed(1) + 'px');
    }
    s.setProperty('--so', (0.85 + 0.15 * (1 - r) - a * 0.4).toFixed(3));
    s.setProperty('--fs', M.lerp(1, 0.93, b).toFixed(4));
    s.opacity = (1 - b * 0.55).toFixed(3);
    var copy = copyEl.style;
    var c = d ? st.c : 0;
    copy.setProperty('--co', d ? (1 - c * 1.5).toFixed(3) : 1);
    copy.setProperty('--cy', d ? (-c * 34).toFixed(1) + 'px' : 0);
  }
  var raf = 0;
  function loop() {
    raf = 0;
    st.r = M.lerp(st.r, st.rT, 0.09);
    render();
    if (Math.abs(st.r - st.rT) > 0.002) raf = requestAnimationFrame(loop);
  }
  function pedir() { if (!raf) raf = requestAnimationFrame(loop); }
  if (interativo) {
    stage.addEventListener('pointermove', function (e) {
      if (!desktop.matches) return;
      st.rT = M.clamp((e.clientX / innerWidth - 0.35) / 0.55, 0, 1);
      pedir();
    });
    stage.addEventListener('pointerleave', function () { st.rT = 0.3; pedir(); });
  }
  /* Progresso da rolagem dentro do Hero (0–1). Com a cena 3D, ele conduz a câmera (TCM.heroP):
     a moldura se abre logo no início, a câmera percorre a sala e, no fim, o Hero recua para
     revelar Nossa História. Sem 3D, mantém a transição original. */
  function rolagemHero() {
    var h = stage.offsetHeight - innerHeight;
    var p = M.clamp(-stage.getBoundingClientRect().top / Math.max(1, h), 0, 1);
    M.heroP = p;
    if (!desktop.matches || M.reduz) { M.heroCobre = false; return; }
    if (com3d()) {
      st.a = M.clamp(p / 0.1, 0, 1);
      st.c = M.clamp(p / 0.16, 0, 1);
      st.b = M.clamp((p - 0.9) / 0.1, 0, 1);
      // moldura aberta cobrindo a tela inteira: o fundo animado (fundo.js) fica invisível e pode parar
      M.heroCobre = st.a >= 1 && st.b <= 0 && p < 1;
    } else {
      M.heroCobre = false;
      st.a = M.clamp(p / 0.45, 0, 1);
      st.c = st.a;
      st.b = M.clamp((p - 0.5) / 0.5, 0, 1);
    }
    pedir();
  }
  var pedidoHero = 0;
  addEventListener('scroll', function () {
    if (!pedidoHero) pedidoHero = requestAnimationFrame(function () { pedidoHero = 0; rolagemHero(); });
  }, { passive: true });
  addEventListener('resize', function () { ultimaAssinatura = ''; rolagemHero(); render(); });
  rolagemHero(); render();

  /* =================== NOSSA HISTÓRIA =================== */
  var corpo = $('[data-slot="historia"]');
  (TC.empresa.historia || []).forEach(function (p) { corpo.appendChild(el('p', { text: p })); });
  if (revisao && !(TC.empresa.historia || []).length) corpo.appendChild(el('p', { class: 'pend', text: '[Texto institucional da T&C — aguardando envio]' }));
  /* imagem de uma posição fixa (foto ou arte), sem nome de evento */
  function imagemDe(m, sizes, extra) {
    var u = M.srcset(m);
    var a = { src: u.src, alt: m.alt || '', width: m.w, height: m.h, loading: 'lazy', decoding: 'async' };
    if (u.srcset) { a.srcset = u.srcset; a.sizes = sizes; }
    for (var k in extra || {}) a[k] = extra[k];
    return el('img', a);
  }
  var hs = TC.porUso('historia'), media = $('#about-media');
  media.dataset.n = hs.length;
  hs.forEach(function (m) {
    media.appendChild(el('figure', { class: 'about__ph', 'data-r': 'mask', style: '--ar:' + m.w + '/' + m.h }, [imagemDe(m, '(max-width: 860px) 92vw, 50vw')]));
  });
  if (!hs.length) media.hidden = true;

  /* =================== SÓCIOS =================== */
  (function () {
    var row = $('#socios'), lista = (TC.socios || []).filter(function (s) { return TC.imagemPorId(s.foto) && TC.imagemPorId(s.foto).uso === 'socio'; });
    if (!lista.length) { $('#socios-bloco').hidden = true; return; }
    lista.forEach(function (s, k) {
      var f = TC.imagemPorId(s.foto), u = M.srcset(f);
      var nome = s.nome || 'Nome a confirmar', cargo = s.cargo || 'Cargo a confirmar';
      var id = 'socio-cargo-' + k;
      var b = el('button', { class: 'socio', type: 'button', 'aria-expanded': 'false', 'aria-controls': id, style: '--z:' + (f.zoom || 1) + ';--c:' + (f.cor || '') }, [
        el('img', { src: u.src, srcset: u.srcset, sizes: '(max-width: 760px) 62vw, 190px', alt: f.alt || '', width: f.w, height: f.h, loading: 'lazy', decoding: 'async', style: 'object-position:' + (f.posicao || '50% 35%') }),
        el('span', { class: 'socio__info' }, [
          el('span', { class: 'socio__nome', text: nome }),
          el('span', { class: 'socio__cargo', id: id, text: cargo })
        ])
      ]);
      // toque/clique alterna a revelação do cargo; um deslize do carrossel (dedo que andou) é ignorado
      var px = 0, py = 0, andou = false;
      b.addEventListener('pointerdown', function (e) { px = e.clientX; py = e.clientY; andou = false; });
      b.addEventListener('pointermove', function (e) { if (Math.abs(e.clientX - px) > 8 || Math.abs(e.clientY - py) > 8) andou = true; });
      b.addEventListener('pointercancel', function () { andou = true; });
      b.addEventListener('click', function (e) {
        if (andou && e.detail) { andou = false; return; }
        var aberto = b.classList.toggle('is-open');
        b.setAttribute('aria-expanded', aberto ? 'true' : 'false');
      });
      row.appendChild(b);
    });
  })();

  /* =================== SOLUÇÕES =================== */
  var svcList = $('#svc-list'), svcMedia = $('#svc-media'), svcGrid = svcMedia.parentNode, svcAtual = -1;
  /* mobile: a imagem fica logo depois das informações da solução ativa (mesmo elemento, só muda de lugar) */
  function posicionarSvc() {
    var alvo = desktop.matches || svcAtual < 0 ? svcGrid : svcList.children[svcAtual].querySelector('.svc__det > div');
    if (svcMedia.parentNode !== alvo) alvo.appendChild(svcMedia);
  }
  if (desktop.addEventListener) desktop.addEventListener('change', posicionarSvc); else desktop.addListener(posicionarSvc);
  function verSol(i, focar) {
    if (i === svcAtual) return;
    svcAtual = i;
    $$('.svc__it', svcList).forEach(function (li, k) {
      li.classList.toggle('is-on', k === i);
      var b = li.firstChild; b.setAttribute('aria-expanded', k === i ? 'true' : 'false');
      li.querySelector('.svc__det').setAttribute('aria-hidden', k === i ? 'false' : 'true');
      $$('a', li).forEach(function (a) { a.tabIndex = k === i ? 0 : -1; });
    });
    if (focar) svcList.children[i].firstChild.focus();
    posicionarSvc();
    var sol = TC.solucoes[i], f = TC.porUso('solucao:' + sol.id)[0];
    var img, antigos = Array.prototype.slice.call(svcMedia.children);
    if (f) {
      var u = M.srcset(f);
      img = el('img', { src: u.src, srcset: u.srcset, sizes: '(min-width: 861px) 54vw, 92vw', alt: '', decoding: 'async' });
      if (f.posicao) img.style.objectPosition = f.posicao;
    } else {
      // sem imagem própria: composição tipográfica com os serviços do grupo (nenhuma foto emprestada)
      img = el('div', { class: 'svc__type' }, [
        el('img', { src: 'assets/identidade/tc-assinatura-branca.png', alt: '', class: 'svc__type-logo' }),
        el('ul', null, (sol.itens || [sol.nome]).map(function (t) { return el('li', { text: t }); }))
      ]);
      img.classList.add('is-in');
      setTimeout(function () { antigos.forEach(function (o) { o.remove(); }); }, 30);
      svcMedia.appendChild(img);
      return;
    }
    var pronto = function () {
      if (antigos.length && !M.reduz) img.classList.add('is-in');
      setTimeout(function () { antigos.forEach(function (o) { o.remove(); }); }, antigos.length ? 840 : 0);
    };
    img.addEventListener('load', pronto); img.addEventListener('error', pronto);
    svcMedia.appendChild(img);
  }
  TC.solucoes.forEach(function (s, i) {
    var b = el('button', { class: 'svc__btn', type: 'button', id: 'svc-' + i, 'aria-controls': 'svc-det-' + i, 'aria-expanded': 'false', text: s.nome });
    // abre o formulário de orçamento com o serviço do grupo já marcado (sem JS do formulário: vai ao Contato)
    var cta = el('a', { href: '#contato', 'data-orcamento': '', 'data-orc-solucao': s.id }, [el('span', { text: 'Solicitar orçamento' }), el('i', { class: 'arw', 'aria-hidden': 'true' })]);
    cta.addEventListener('click', function () { if (!window.TCOrcamento) definirAssunto(s.nome); });
    var det = el('div', { class: 'svc__det', id: 'svc-det-' + i, role: 'region', 'aria-labelledby': 'svc-' + i }, [el('div', null, [
      s.itens ? el('ul', { class: 'svc__itens' }, s.itens.map(function (t) { return el('li', { text: t }); })) : null,
      s.citacao ? el('p', { class: 'svc__cit', text: '“' + s.citacao + '”' }) : null,
      el('p', { text: s.texto }), cta])]);
    b.addEventListener('click', function () { verSol(i); });
    if (!M.toque) b.addEventListener('pointerenter', function () { verSol(i); });
    b.addEventListener('keydown', function (e) {
      var n = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
      if (n) { e.preventDefault(); verSol((i + n + TC.solucoes.length) % TC.solucoes.length, true); }
    });
    svcList.appendChild(el('div', { class: 'svc__it' }, [b, det]));
  });
  verSol(0);

  /* =================== PRODUÇÕES — galeria horizontal =================== */
  var eventosFoto = [], porEv = {};
  TC.galeria.forEach(function (f) {
    if (!porEv[f.evento]) { porEv[f.evento] = []; eventosFoto.push(f.evento); }
    porEv[f.evento].push(f);
  });
  var works = $('#producoes'), track = $('#works-track'), view = $('#works-view');
  eventosFoto.forEach(function (slug, ei) {
    var fotos = porEv[slug], ev = TC.eventos[slug] || {};
    var abrir = el('button', { class: 'wk__open', type: 'button', 'aria-label': 'Ver produção — ' + M.nomeEvento(slug) }, [el('span', { text: 'Ver produção' })]);
    abrir.addEventListener('click', function () { if (desktop.matches) Viewer.abrir(ei, 0, null, abrir); });
    var intro = el('div', { class: 'wk__cap' }, [
      el('h3', { class: 'wk__nm', text: M.nomeEvento(slug) }),
      ev.complemento ? el('p', { class: 'wk__cp', text: ev.complemento }) : null,
      abrir
    ]);
    var row = el('div', { class: 'wk__row' });
    fotos.forEach(function (f, fi) {
      var u = M.srcset(f);
      var img = el('img', { src: u.src, srcset: u.srcset, sizes: '(max-width: 860px) 80vw, 60vh', alt: f.alt || '', width: f.w, height: f.h, loading: 'lazy', fetchpriority: 'low', decoding: 'async', class: 'is-loading' });  // abaixo do Hero: não disputa banda com a cena 3D
      img.addEventListener('load', function () { img.classList.remove('is-loading'); });
      img.addEventListener('error', function () { img.classList.remove('is-loading'); img.style.visibility = 'hidden'; });
      if (img.complete && img.naturalWidth) img.classList.remove('is-loading');
      var b = el('button', { class: 'wk__ph', type: 'button', style: '--ar:' + f.w + '/' + f.h + ';--c:' + f.cor,
        'aria-label': 'Abrir fotografia ' + (fi + 1) + ' de ' + fotos.length + ' — ' + M.nomeEvento(slug) }, [img]);
      // mobile: fotografia apenas expositiva (sem lightbox); desktop mantém a visualização
      b.addEventListener('click', function () { if (desktop.matches) Viewer.abrir(ei, fi, b.getBoundingClientRect(), b); });
      row.appendChild(b);
    });
    track.appendChild(el('article', { class: 'wk', 'aria-label': M.nomeEvento(slug), 'data-ev': ei }, [intro, row]));
  });

  var hz = { dist: 0, ativo: false, inicio: 0, pad: 0, pedido: 0, tx: '' };
  function horizontalAtivo() { return desktop.matches && !M.reduz && !M.leve; }
  function medirHz() {
    hz.ativo = horizontalAtivo();
    if (!hz.ativo) { works.style.height = ''; track.style.setProperty('--tx', '0px'); return; }
    hz.dist = Math.max(0, track.scrollWidth - innerWidth);
    var pad = hz.pad = parseFloat(getComputedStyle(works).paddingTop) || 0;
    works.style.height = (pad + innerHeight + hz.dist) + 'px';
    hz.inicio = works.offsetTop + pad;
    rolarHz();
  }
  function rolarHz() {
    if (!hz.ativo) return;
    hz.inicio = works.getBoundingClientRect().top + scrollY + hz.pad;
    var bruto = (scrollY - hz.inicio) / Math.max(1, hz.dist), p = M.clamp(bruto, 0, 1);
    var tx = (-p * hz.dist).toFixed(1) + 'px';
    if (tx !== hz.tx) { hz.tx = tx; track.style.setProperty('--tx', tx); }
  }
  addEventListener('scroll', function () {
    if (hz.ativo && !hz.pedido) hz.pedido = requestAnimationFrame(function () { hz.pedido = 0; rolarHz(); });
  }, { passive: true });
  addEventListener('resize', medirHz);
  addEventListener('load', medirHz);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(medirHz);
  medirHz();

  /* =================== VISUALIZAÇÃO DE PRODUÇÃO =================== */
  var Viewer = (function () {
    var box = $('#viewer'), fig = $('#vw-fig'), strip = $('#vw-strip');
    var ev = 0, i = 0, origem = null;
    function fotosEv() { return porEv[eventosFoto[ev]]; }
    function render(dir) {
      var fs = fotosEv(), f = fs[i], slug = eventosFoto[ev], e = TC.eventos[slug] || {};
      $('#vw-i').textContent = 'Produção ' + String(ev + 1).padStart(2, '0') + ' de ' + String(eventosFoto.length).padStart(2, '0');
      $('#vw-ev').textContent = M.nomeEvento(slug);
      $('#vw-cp').textContent = e.complemento || '';
      $('#vw-n').textContent = 'Fotografia ' + (i + 1) + ' de ' + fs.length;
      var u = M.srcset(f);
      var novo = el('img', { src: u.max, srcset: u.srcset, sizes: '80vw', alt: f.alt || '' });
      var velhos = $$('img', fig);
      if (dir && !M.reduz) { novo.className = 'is-new'; novo.style.setProperty('--dx', (dir > 0 ? 18 : -18) + 'px'); }
      fig.appendChild(novo);
      setTimeout(function () { velhos.forEach(function (o) { o.remove(); }); }, dir && !M.reduz ? 500 : 0);
      if (strip.__ev !== ev) {
        strip.__ev = ev; strip.innerHTML = '';
        fs.forEach(function (ff, k) {
          var b = el('button', { type: 'button', 'aria-label': 'Fotografia ' + (k + 1) }, [el('img', { src: M.srcset(ff).mini, alt: '', loading: 'lazy' })]);
          b.addEventListener('click', function () { ir(k - i); });
          strip.appendChild(b);
        });
      }
      Array.prototype.forEach.call(strip.children, function (b, k) { b.setAttribute('aria-current', k === i ? 'true' : 'false'); });
      var n = eventosFoto.length, pe = (ev - 1 + n) % n, ne = (ev + 1) % n;
      var bp = $('#vw-prev-ev'), bn = $('#vw-next-ev');
      bp.innerHTML = ''; bn.innerHTML = '';
      bp.append(M.nomeEvento(eventosFoto[pe]), el('small', { text: '← anterior' }));
      bn.append(M.nomeEvento(eventosFoto[ne]), el('small', { text: 'próxima →' }));
      bp.hidden = bn.hidden = n < 2;
      var prox = fs[i + 1]; if (prox) { var pi = new Image(); pi.src = M.srcset(prox).max; }
    }
    function ir(d) {
      if (!d) return;
      var fs = fotosEv(); i += d;
      if (i >= fs.length) { ev = (ev + 1) % eventosFoto.length; i = 0; }
      else if (i < 0) { ev = (ev - 1 + eventosFoto.length) % eventosFoto.length; i = porEv[eventosFoto[ev]].length - 1; }
      render(d);
    }
    function trocarEvento(d) { M.transicao(function () { ev = (ev + d + eventosFoto.length) % eventosFoto.length; i = 0; render(0); }); }
    function abrir(e, k, rect, de) {
      ev = e; i = k; origem = de || document.activeElement;
      strip.__ev = -1; fig.innerHTML = '';
      render(0);
      box.hidden = false;
      box.style.setProperty('--from', rect && !M.reduz
        ? 'inset(' + rect.top + 'px ' + (innerWidth - rect.right) + 'px ' + (innerHeight - rect.bottom) + 'px ' + rect.left + 'px round 20px)'
        : 'inset(6% round 24px)');
      box.classList.remove('is-closing'); box.classList.add('is-opening');
      document.body.style.overflow = 'hidden';
      window.TCFlow && TCFlow.pausar(true);
      window.TCPlayer && TCPlayer.pausarTodos();
      setTimeout(function () { $('.vw__x', box).focus(); }, 50);
    }
    function fechar() {
      if (box.hidden) return;
      var fim = function () { box.hidden = true; box.classList.remove('is-closing'); };
      box.classList.remove('is-opening');
      if (M.reduz) fim(); else { box.classList.add('is-closing'); setTimeout(fim, 320); }
      document.body.style.overflow = '';
      window.TCFlow && TCFlow.pausar(false);
      if (origem && origem.focus) origem.focus({ preventScroll: true });
    }
    $('.vw__x', box).addEventListener('click', fechar);
    $('#vw-p').addEventListener('click', function () { ir(-1); });
    $('#vw-nx').addEventListener('click', function () { ir(1); });
    $('#vw-prev-ev').addEventListener('click', function () { trocarEvento(-1); });
    $('#vw-next-ev').addEventListener('click', function () { trocarEvento(1); });
    box.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') fechar();
      else if (e.key === 'ArrowRight') ir(1);
      else if (e.key === 'ArrowLeft') ir(-1);
      else if (e.key === 'PageDown') trocarEvento(1);
      else if (e.key === 'PageUp') trocarEvento(-1);
      M.prenderFoco(box, e);
    });
    var sx = null, sy0 = null, stg = $('#vw-stage');
    stg.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy0 = e.touches[0].clientY; }, { passive: true });
    stg.addEventListener('touchend', function (e) {
      if (sx == null) return;
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy0;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) ir(dx < 0 ? 1 : -1);
      sx = null;
    });
    return { abrir: abrir, fechar: fechar };
  })();
  window.TCViewer = Viewer;

  /* =================== VÍDEOS E MOTIONS =================== */
  var vitVideos = new window.TCVideos($('#reel'));
  var vitMotions = new window.TCMotions($('#mot-gal'));
  window.TCVitrines = { videos: vitVideos, motions: vitMotions };

  /* =================== CONTATO =================== */
  var ct = TC.contato, acts = $('#ct-acts'), assunto = '';
  var WA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.4-.3z"/></svg>';
  var principal;
  function linkWA() {
    var msg = ct.whatsappMensagem || '';
    if (assunto) msg += (msg ? ' ' : '') + 'Assunto: ' + assunto + '.';
    return 'https://wa.me/' + ct.whatsapp + (msg ? '?text=' + encodeURIComponent(msg) : '');
  }
  if (ct.whatsapp) {
    // botão de orçamento da seção: abre o formulário (o link direto do WhatsApp fica como alternativa sem JS)
    principal = el('a', { class: 'cta', href: linkWA(), target: '_blank', rel: 'noopener', 'data-orcamento': '' }, [
      el('span', { html: WA, style: 'display:contents' }),
      el('span', { class: 'cta__t' }, [el('small', { text: 'WhatsApp' }), el('b', { text: ct.whatsappExibicao || ct.whatsapp })]),
      el('span', { class: 'cta__a' }, [el('i', { class: 'arw', 'aria-hidden': 'true' })])
    ]);
  } else if (ct.instagram) {
    principal = el('a', { class: 'cta', href: 'https://www.instagram.com/' + ct.instagram + '/', target: '_blank', rel: 'noopener' }, [
      el('span', { class: 'cta__t' }, [el('small', { text: 'Instagram' }), el('b', { text: '@' + ct.instagram })]),
      el('span', { class: 'cta__a' }, [el('i', { class: 'arw', 'aria-hidden': 'true' })])
    ]);
  }
  // ordem: botão principal (WhatsApp) → e-mail → canais (Instagram, site). Cada dado aparece uma vez.
  if (principal) acts.appendChild(principal);
  if (ct.email) acts.appendChild(el('a', { class: 'ct__mail', href: 'mailto:' + ct.email + '?subject=' + encodeURIComponent('Solicitação de orçamento') }, [
    el('small', { text: 'E-mail' }), el('span', { class: 'lnk', text: ct.email })]));
  var canais = el('p', { class: 'ct__canais' });
  if (ct.whatsapp && ct.instagram) canais.appendChild(el('a', { class: 'lnk', href: 'https://www.instagram.com/' + ct.instagram + '/', target: '_blank', rel: 'noopener', text: '@' + ct.instagram }));
  if (ct.site) canais.appendChild(el('a', { class: 'lnk', href: 'https://' + ct.site.replace(/^https?:\/\//, '') + '/', target: '_blank', rel: 'noopener', text: ct.site }));
  if (canais.children.length) acts.appendChild(canais);
  if (ct.texto) $('#ct-txt').textContent = ct.texto; else $('#ct-txt').hidden = true;
  var cf = TC.porUso('contato')[0], ctFoto = $('#ct-foto');
  if (cf) ctFoto.appendChild(imagemDe(cf, '(max-width: 860px) 92vw, 42vw', cf.posicao ? { style: 'object-position:' + cf.posicao } : null)); else ctFoto.hidden = true;
  if (revisao && !ct.whatsapp) acts.appendChild(el('p', { class: 'pend', text: '[WhatsApp e e-mail a configurar em assets/js/dados.js]' }));
  function definirAssunto(nome) {
    assunto = nome;
    var p = $('#ct-svc'); p.hidden = false; p.textContent = 'Assunto: ' + nome;
    if (ct.whatsapp && principal) principal.href = linkWA();
  }
  $('#ano').textContent = Math.max(2026, new Date().getFullYear());
  var ftl = $('#ft-links');
  if (ct.instagram) ftl.appendChild(el('a', { href: 'https://www.instagram.com/' + ct.instagram + '/', target: '_blank', rel: 'noopener', text: '@' + ct.instagram }));
  if (ct.email) ftl.appendChild(el('a', { href: 'mailto:' + ct.email, text: ct.email }));
  if (!ftl.children.length) ftl.hidden = true;

  /* =================== ÁLBUM DE FOTOS (card) =================== */
  (function () {
    var A = window.TC_ALBUM, capa = $('#alb-capa'), card = $('.alb__card');
    if (!capa || !card) return;
    if (A && A.capa && A.capa.src) {
      capa.classList.add('tem-foto');
      capa.appendChild(el('img', { src: A.capa.src, srcset: A.capa.srcset || '', sizes: '(max-width: 640px) calc(100vw - 40px), 58vw',
        alt: A.capa.alt || '', loading: 'lazy', decoding: 'async', width: 1440, height: 1440 }));
    }
    // a página do álbum só é buscada quando o visitante demonstra intenção (passar o mouse / focar)
    var pre = false;
    function prefetch() {
      if (pre) return; pre = true;
      var l = document.createElement('link'); l.rel = 'prefetch'; l.href = 'album.html'; document.head.appendChild(l);
    }
    card.addEventListener('pointerenter', prefetch, { once: true });
    card.addEventListener('focus', prefetch, { once: true });
    card.addEventListener('touchstart', prefetch, { once: true, passive: true });
  })();

  /* =================== LINKS DIRETOS =================== */
  function rota() {
    var m = /^#(video|motion)\/(.+)$/.exec(location.hash);
    if (!m) return;
    var v = m[1] === 'video' ? vitVideos : vitMotions;
    if (v && v.abrir && v.abrir(decodeURIComponent(m[2])) && m[1] === 'video') {
      setTimeout(function () { $('#videos').scrollIntoView({ behavior: M.reduz ? 'auto' : 'smooth' }); }, 60);
    }
  }
  addEventListener('hashchange', rota);
  rota();

  /* =================== REVISÃO =================== */
  if (revisao) {
    var falta = [];
    if (!(TC.empresa.historia || []).length) falta.push('Texto institucional (Nossa História).');
    if (!ct.whatsapp) falta.push('WhatsApp — o botão de contato usa o Instagram até lá.');
    if (!ct.email) falta.push('E-mail comercial.');
    (TC.socios || []).forEach(function (s, k) { if (!s.nome || !s.cargo) falta.push('Sócio ' + (k + 1) + ': nome e cargo oficiais.'); });
    Object.keys(TC.eventos).forEach(function (k) { if (!TC.eventos[k].nome) falta.push('Nome oficial do evento "' + k + '".'); });
    if (!(TC.motions || []).length) falta.push('Arquivos de motion (a seção fica oculta até haver arquivos).');
    if (!TC.siteUrl) falta.push('Endereço público do site (links do PDF).');
    falta.push('Fotos de montagem/operação (estrutura em execução).');
    (TC.verificacao.erros || []).forEach(function (e) { falta.push('Mídia: ' + e); });
    (TC.verificacao.avisos || []).forEach(function (e) { falta.push('Mídia: ' + e); });
    TC.solucoes.forEach(function (x) {
      var m = x.foto && TC.imagemPorId(x.foto);
      if (!m) falta.push('Soluções: grupo "' + x.nome + '" sem fotografia (composição neutra).');
      else if (m.apoio) falta.push('Soluções: grupo "' + x.nome + '" usa imagem institucional de apoio — enviar foto própria.');
    });
    falta.push('Confirmar a lista de Soluções e os nomes de eventos transcritos.');
    document.body.appendChild(el('aside', { class: 'rev', 'aria-label': 'Pendências' }, [
      el('h4', { text: 'Modo revisão · conteúdo pendente' }), el('ul', null, falta.map(function (t) { return el('li', { text: t }); }))
    ]));
  }

  /* =================== REVELAÇÕES =================== */
  M.revelar();
})();
