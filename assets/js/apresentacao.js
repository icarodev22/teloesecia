/*
 * 10 · MODO APRESENTAÇÃO COMERCIAL
 * Visualização independente (#apresentacao), palco 1600×900 escalado.
 * Transição entre slides: módulos de painel que acendem e apagam em diagonal.
 * Teclado (← → espaço PgUp PgDn Home End F Esc), toque, progresso,
 * tela cheia, retorno ao site e exportação para PDF (impressão do navegador).
 * Fotografias, vídeos e motions ficam em slides separados.
 */
(function () {
  'use strict';
  var M = window.TCM, TC = window.TC, $ = M.$, $$ = M.$$;
  var view = $('#apresentacao-view'), deck = $('#deck'), fx = $('#deck-fx');
  var ctx = fx.getContext && fx.getContext('2d');
  var cur = 0, slides = [], aberto = false, animando = false, origemFoco = null;
  var IG = 'https://www.instagram.com/' + TC.contato.instagram + '/';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function box(x, y, w, h, extra) { return 'position:absolute;left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;' + (h ? 'height:' + h + 'px;' : '') + (extra || ''); }
  function foto(f, x, y, w, h, raio) {
    if (!f) return '';
    var u = M.srcset(f);
    return '<img src="' + u.max + '" alt="' + esc(f.alt) + '" style="' + box(x, y, w, h, 'object-fit:cover;background:' + f.cor + (raio != null ? ';border-radius:' + raio + 'px' : '')) + '" loading="lazy">';
  }
  function img(src, alt, x, y, w, h, extra) { return '<img src="' + src + '" alt="' + esc(alt) + '" style="' + box(x, y, w, h, 'object-fit:cover;' + (extra || '')) + '" loading="lazy">'; }
  function nome(slug) { return esc(M.nomeEvento(slug)); }
  function comp(slug) { var e = TC.eventos[slug] || {}; return e.complemento ? esc(e.complemento) : ''; }
  var LOGO = 'assets/identidade/tc-assinatura-branca.png';
  function rodape(n) {
    return '<div class="sl__foot"><span style="display:flex;align-items:center;gap:16px"><img src="' + LOGO + '" alt="">Grupo Telões &amp; Cia</span><span>' + String(n).padStart(2, '0') + '</span></div>';
  }
  function linkVideo(tipo, id) { return TC.siteUrl ? TC.siteUrl.replace(/\/$/, '') + '/#' + tipo + '/' + id : IG; }

  /* ---------------- composição dos slides ---------------- */
  function montar() {
    var html = [], n = 1, fotoPor = {}, evs = [], porId = {};
    // mesma distribuição do site: cada imagem em uma única posição
    TC.imagens.forEach(function (f) { porId[f.id] = f; });
    TC.galeria.forEach(function (f) { if (!fotoPor[f.evento]) { fotoPor[f.evento] = []; evs.push(f.evento); } fotoPor[f.evento].push(f); });
    var data = new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
    var cliente = ''; try { cliente = localStorage.getItem('tc-apres-cliente') || ''; } catch (e) {}
    var H = TC.hero || {}, mk = H.marco || {};

    // 1 · capa — fotografia real + marco institucional
    html.push('<section class="sl" aria-label="Capa">' +
      foto(TC.porUso('hero')[0], 40, 40, 1520, 820, 28) +
      '<div style="' + box(40, 40, 1520, 820, 'border-radius:28px;background:linear-gradient(90deg,rgba(6,9,15,.86) 0%,rgba(6,9,15,.5) 38%,rgba(6,9,15,0) 62%),linear-gradient(0deg,rgba(6,9,15,.6),rgba(6,9,15,0) 45%)') + '"></div>' +
      '<img src="' + LOGO + '" alt="T&amp;C" style="' + box(110, 110, 150, 0, 'height:auto;border-radius:0') + '">' +
      '<p class="sl__k" style="' + box(110, 300, 700) + '">Apresentação comercial</p>' +
      (mk.numero ? '<h2 style="' + box(110, 400, 1000) + 'font-family:var(--display);color:#fff;margin:0">' +
        '<span style="display:block;font-size:26px;font-weight:500;letter-spacing:.02em;text-transform:uppercase">' + esc(mk.antes) + '</span>' +
        '<span style="display:block;font-size:190px;font-weight:800;line-height:.95;letter-spacing:-.055em;margin:6px 0 8px -8px">' + esc(mk.numero) + '<span style="color:#3b6cf2">+</span></span>' +
        '<span style="display:block;font-size:36px;font-weight:500;letter-spacing:.01em;text-transform:uppercase">' + esc(mk.depois) + ' <span style="color:#5b87ff">' + esc(mk.destaque) + '</span>.</span></h2>'
        : '<h2 class="sl__h" style="' + box(110, 556, 760) + '">Grupo Telões &amp; Cia</h2>') +
      '<p class="sl__s" style="' + box(110, 748, 700) + '">Preparado para <span class="sl__edit" contenteditable="true" spellcheck="false" data-ph="nome do cliente" id="sl-cliente">' + esc(cliente) + '</span></p>' +
      '<p class="sl__s" style="' + box(110, 784, 700) + '">Grupo Telões &amp; Cia · ' + esc(data) + '</p>' +
      '</section>');

    // 2 · nossa história — fotografias dos espaços fixos (imagens.historia)
    var q = TC.porUso('historia').map(function (f) { return { arquivo: M.srcset(f).max, alt: f.alt, pos: '50% 50%' }; });
    var hist = (TC.empresa.historia || [])[0] || 'Antes de cada produção, a equipe Telões & Cia se reúne para alinhar o trabalho.';
    html.push('<section class="sl" aria-label="Nossa história">' +
      '<h2 class="sl__h sl__h--s" style="' + box(80, 120, 600) + '">Planejamento é<br>trabalho de equipe.</h2>' +
      '<p class="sl__p" style="' + box(80, 300, 560) + '">' + esc(hist) + '</p>' +
      (q[0] ? (q.length === 1 ? img(q[0].arquivo, q[0].alt, 760, 80, 760, 620, 'border-radius:24px') : img(q[0].arquivo, q[0].alt, 760, 80, 420, 525, 'border-radius:22px;object-position:' + (q[0].pos || '50% 50%'))) : '') +
      (q[1] ? img(q[1].arquivo, q[1].alt, 1200, 80, 320, 400, 'border-radius:22px;object-position:' + (q[1].pos || '50% 50%')) : '') +
      (q[2] ? img(q[2].arquivo, q[2].alt, 1200, 500, 320, 300, 'border-radius:22px;object-position:' + (q[2].pos || '50% 50%')) : '') +
      rodape(++n) + '</section>');

    // 3 · soluções
    var fs = porId[TC.solucoes[0].foto];
    html.push('<section class="sl" aria-label="Soluções">' +
      foto(fs, 80, 80, 620, 720, 24) +
      '<h2 class="sl__h sl__h--s" style="' + box(780, 84, 600, 0, 'font-size:34px') + '">Soluções</h2>' +
      '<ol style="' + box(780, 150, 740) + '">' + TC.solucoes.map(function (s) {
        return '<li style="padding:15px 0;border-top:1px solid rgba(170,188,225,.16)">' +
          '<b style="display:block;font-family:var(--display);font-weight:600;font-size:26px;letter-spacing:-.03em;line-height:1.15;color:#fff">' + esc(s.nome) + '</b>' +
          '<span style="display:block;margin-top:5px;font-size:18px;color:#a3acbd">' + esc((s.itens || []).join(' · ') || s.texto) + '</span></li>';
      }).join('') + '</ol>' + rodape(++n) + '</section>');

    // produções (somente fotos) — composição própria por evento
    evs.forEach(function (slug) {
      // fotos do evento numa linha de altura única, sem cortar (largura pela proporção)
      var f = fotoPor[slug].slice(0, 4), gap = 24, W = 1440, H = 560;
      var somaAr = f.reduce(function (t, x) { return t + x.w / x.h; }, 0);
      H = Math.min(H, Math.floor((W - gap * (f.length - 1)) / somaAr));
      var larg = f.map(function (x) { return Math.round(H * x.w / x.h); });
      var total = larg.reduce(function (t, x) { return t + x; }, 0) + gap * (f.length - 1);
      var x = 80, fotos = '';
      f.forEach(function (ph, k) { fotos += foto(ph, x, 790 - H, larg[k], H, 22); x += larg[k] + gap; });
      var s = '<h2 class="sl__h sl__h--s" style="' + box(80, 84, 1100) + '">' + nome(slug) + '</h2>' +
        (comp(slug) ? '<p class="sl__p" style="' + box(80, 146, 1100, 0, 'font-size:22px') + '">' + comp(slug) + '</p>' : '') + fotos;
      html.push('<section class="sl" aria-label="' + nome(slug) + '">' + s + rodape(++n) + '</section>');
    });

    // vídeos / motions — lista editorial com link de reprodução (sem imagens extraídas dos vídeos)
    function slideMidia(tipo, itens, titulo, frase) {
      if (!itens.length) return;
      var grupos = [], idx = {};
      itens.forEach(function (it) { if (!(it.evento in idx)) { idx[it.evento] = grupos.length; grupos.push({ slug: it.evento, itens: [] }); } grupos[idx[it.evento]].itens.push(it); });
      var POR = 5; // linhas por slide: paginação sem repetir eventos
      for (var p = 0; p < grupos.length; p += POR) {
        var gs = grupos.slice(p, p + POR);
        var rota = tipo === 'motions' ? 'motion' : 'video';
        var cols = '<ol style="' + box(80, 270, 1120) + '">' + gs.map(function (g, k) {
          var it = g.itens[0];
          return '<li style="display:grid;grid-template-columns:70px 1fr 160px 200px;align-items:baseline;gap:20px;padding:24px 0;border-top:1px solid rgba(170,188,225,.16)">' +
            '<span style="font-size:18px;color:#6f788c;font-variant-numeric:tabular-nums">' + String(p + k + 1).padStart(2, '0') + '</span>' +
            '<span style="font-family:var(--display);font-weight:600;font-size:30px;letter-spacing:-.03em;line-height:1.2;color:#fff">' + nome(g.slug) + (comp(g.slug) ? '<span style="display:block;font-family:var(--sans);font-weight:400;font-size:18px;letter-spacing:0;color:#a3acbd;margin-top:4px">' + comp(g.slug) + '</span>' : '') + '</span>' +
            '<span style="font-size:18px;color:#a3acbd;font-variant-numeric:tabular-nums">' + (g.itens.length > 1 ? g.itens.length + ' vídeos' : M.tempo(it.duracao)) + '</span>' +
            '<a href="#' + rota + '/' + it.id + '" data-print-href="' + esc(linkVideo(rota, it.id)) + '" style="font-size:18px;font-weight:500;color:#fff;text-decoration:underline;text-underline-offset:6px">Assistir →</a></li>';
        }).join('') + '</ol>';
        var canal = TC.siteUrl ? '' :
          '<div class="sl__so-pdf" style="' + box(1320, 90, 200) + 'text-align:right"><div class="sl__qr" style="margin-left:auto"><img src="assets/qr/instagram.svg" alt="QR code do Instagram"></div>' +
          '<p style="margin-top:10px;font-size:15px;color:#a3acbd">Instagram @' + esc(TC.contato.instagram) + '</p></div>';
        html.push('<section class="sl" aria-label="' + titulo + '">' +
          '<h2 class="sl__h sl__h--s" style="' + box(80, 100, 1000) + '">' + titulo + '</h2>' +
          '<p class="sl__p" style="' + box(80, 160, 900, 0, 'font-size:20px') + '">' + frase + '</p>' +
          canal + cols + rodape(++n) + '</section>');
      }
    }
    slideMidia('videos', TC.videos || [], 'Vídeos', 'Organizados por evento.');
    slideMidia('motions', TC.motions || [], 'Motions', 'Peças produzidas para eventos, na proporção original.');

    // contato — informações à esquerda, fotografia à direita (sem texto sobre a foto)
    var c = TC.contato;
    var linhas = '';
    var y = 470;
    if (c.whatsapp) { linhas += '<p class="sl__k" style="' + box(80, y, 700, 0, 'color:rgba(255,255,255,.72)') + '">WhatsApp</p><p style="' + box(80, y + 28, 860, 0, 'font-family:var(--display);font-size:52px;font-weight:600;letter-spacing:-.02em;color:#fff') + '">' + esc(c.whatsappExibicao || c.whatsapp) + '</p>'; y += 120; }
    if (c.email) { linhas += '<p class="sl__k" style="' + box(80, y, 700, 0, 'color:rgba(255,255,255,.72)') + '">E-mail</p><p style="' + box(80, y + 28, 860, 0, 'font-size:30px;font-weight:500;color:#fff') + '">' + esc(c.email) + '</p>'; y += 100; }
    var canaisPdf = [c.instagram ? '@' + c.instagram : '', c.site || ''].filter(Boolean).join('   ·   ');
    if (canaisPdf) linhas += '<p class="sl__s" style="' + box(80, y + 10, 860, 0, 'color:rgba(255,255,255,.85)') + '">' + esc(canaisPdf) + '</p>';
    var qrc = c.whatsapp ? 'whatsapp' : 'instagram';
    html.push('<section class="sl" aria-label="Contato" style="background:linear-gradient(170deg,#06090f 0%,#081436 35%,#0c2a7a 70%,#1d4ed0 100%)">' +
      '<img src="' + LOGO + '" alt="T&amp;C" style="' + box(80, 100, 170, 0, 'height:auto;border-radius:0') + '">' +
      '<h2 class="sl__h" style="' + box(80, 290, 860, 0, 'font-size:72px') + '">' + esc(c.chamada || 'Solicite seu orçamento') + '</h2>' + linhas +
      foto(TC.porUso('contato')[0], 1010, 80, 510, 560, 24).replace('<img ', '<img class="sl__ct-foto" ') +
      // QR codes: somente no PDF (classe sl__so-pdf). Na tela, a foto ocupa a altura toda.
      '<div class="sl__qr sl__so-pdf" style="' + box(1010, 680, 130, 130) + '"><img src="assets/qr/' + qrc + '.svg" alt="QR code de contato"></div>' +
      '<p class="sl__s sl__so-pdf" style="' + box(1160, 720, 360, 0, 'font-size:17px;color:rgba(255,255,255,.8)') + '">' + (c.whatsapp ? 'Aponte a câmera para abrir o WhatsApp.' : 'Aponte a câmera para abrir o Instagram.') + '</p>' +
      '</section>');

    deck.innerHTML = html.join('');
    slides = $$('.sl', deck);
    var ed = $('#sl-cliente');
    if (ed) ed.addEventListener('input', function () { try { localStorage.setItem('tc-apres-cliente', ed.textContent.trim()); } catch (e) {} });
    $$('a[href^="#video/"],a[href^="#motion/"]', deck).forEach(function (a) { a.addEventListener('click', function () { fechar(true); }); });
  }

  /* ---------------- escala / navegação ---------------- */
  function escala() {
    var s = Math.min(innerWidth / 1600, (innerHeight - (innerWidth < 760 ? 90 : 0)) / 900);
    view.style.setProperty('--s', s.toFixed(4));
    deck.style.setProperty('--s', s.toFixed(4)); fx.style.setProperty('--s', s.toFixed(4));
  }
  function mostrar(i) {
    slides.forEach(function (s, k) { s.classList.toggle('is-cur', k === i); s.setAttribute('aria-hidden', k === i ? 'false' : 'true'); });
    cur = i;
    $('#pr-n').textContent = String(i + 1).padStart(2, '0') + ' / ' + String(slides.length).padStart(2, '0');
    $('#pr-bar').parentNode.style.setProperty('--p', ((i + 1) / slides.length).toFixed(3));
    $('#pr-bar').style.setProperty('--p', ((i + 1) / slides.length).toFixed(3));
  }
  function ir(i) {
    if (i < 0 || i >= slides.length || i === cur || animando) return;
    if (M.reduz || !ctx) { mostrar(i); return; }
    painel(i > cur ? 1 : -1, function () { mostrar(i); });
  }

  // transição em módulos de LED (16×9 módulos de 100px)
  function painel(dir, troca) {
    animando = true;
    fx.width = 1600; fx.height = 900;
    var t0 = performance.now(), trocou = false, D_IN = 240, D_OUT = 300, SPREAD = 160, TILE = 100;
    function prog(t, i, j, dur) {
      var ord = dir > 0 ? (i + j) / 23 : (15 - i + 8 - j) / 23;
      return Math.max(0, Math.min(1, (t - ord * SPREAD) / (dur - SPREAD)));
    }
    function f(now) {
      var t = now - t0;
      ctx.clearRect(0, 0, 1600, 900);
      var fase = t < D_IN ? 0 : 1, tt = fase ? t - D_IN : t;
      if (fase && !trocou) { trocou = true; troca(); }
      for (var j = 0; j < 9; j++) for (var i = 0; i < 16; i++) {
        var p = prog(tt, i, j, fase ? D_OUT : D_IN);
        var a = fase ? 1 - p : p;
        if (a <= 0) continue;
        var x = i * TILE, y = j * TILE;
        ctx.fillStyle = 'rgba(6,9,15,' + a.toFixed(3) + ')';
        ctx.fillRect(x, y, TILE, TILE);
        var edge = Math.sin(p * Math.PI) * 0.5;
        if (edge > 0.02) {
          ctx.strokeStyle = 'rgba(159,192,255,' + (edge * 0.6).toFixed(3) + ')';
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 4.5, y + 4.5, TILE - 9, TILE - 9);
        }
      }
      if (t < D_IN + D_OUT) requestAnimationFrame(f);
      else { ctx.clearRect(0, 0, 1600, 900); animando = false; }
    }
    requestAnimationFrame(f);
  }

  /* ---------------- abrir / fechar ---------------- */
  function abrir() {
    if (aberto) return;
    aberto = true;
    origemFoco = document.activeElement;
    M.transicao(function () {
      if (!slides.length) montar();
      escala();
      view.hidden = false;
      mostrar(cur || 0);
      document.body.style.overflow = 'hidden';
      window.TCFlow && TCFlow.pausar(true);
      window.TCPlayer && TCPlayer.pausarTodos();
      $('#pr-next').focus();
    });
    ocioso();
  }
  function fechar(manterHash) {
    if (!aberto) return;
    aberto = false;
    M.transicao(function () {
      view.hidden = true;
      document.body.style.overflow = '';
      window.TCFlow && TCFlow.pausar(false);
      if (document.fullscreenElement) document.exitFullscreen().catch(function () {});
    });
    if (!manterHash && location.hash === '#apresentacao') history.replaceState(null, '', location.pathname + location.search);
    if (origemFoco && origemFoco.focus) setTimeout(function () { origemFoco.focus({ preventScroll: true }); }, 400);
  }
  function rota() { location.hash === '#apresentacao' ? abrir() : fechar(true); }
  addEventListener('hashchange', rota);
  addEventListener('resize', function () { if (aberto) escala(); });

  $('#pr-back').addEventListener('click', function () { fechar(); });
  $('#pr-prev').addEventListener('click', function () { ir(cur - 1); });
  $('#pr-next').addEventListener('click', function () { ir(cur + 1); });
  $('#pr-fs').addEventListener('click', function () {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (view.requestFullscreen) view.requestFullscreen().catch(function () {});
  });
  $('#pr-pdf').addEventListener('click', function () { imprimir(); });

  view.addEventListener('keydown', function (e) {
    if (e.target.isContentEditable) { if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); e.target.blur(); } return; }
    var k = e.key;
    if (k === 'ArrowRight' || k === 'PageDown' || (k === ' ' && e.target.tagName !== 'BUTTON')) { e.preventDefault(); ir(cur + 1); }
    else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); ir(cur - 1); }
    else if (k === 'Home') ir(0);
    else if (k === 'End') ir(slides.length - 1);
    else if (k === 'Escape' && !document.fullscreenElement) fechar();
    else if (k === 'f' || k === 'F') $('#pr-fs').click();
    M.prenderFoco(view, e);
  });
  var tx = null, ty = null;
  view.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  view.addEventListener('touchend', function (e) {
    if (tx == null) return;
    var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) ir(cur + (dx < 0 ? 1 : -1));
    tx = null;
  });

  // interface some após inatividade (só com mouse)
  var tIdle = 0;
  function ocioso() {
    view.classList.remove('is-idle');
    clearTimeout(tIdle);
    if (!M.toque) tIdle = setTimeout(function () { if (!view.contains(document.activeElement) || document.activeElement === document.body || document.activeElement.closest('.sl')) view.classList.add('is-idle'); }, 2600);
  }
  view.addEventListener('mousemove', ocioso);
  view.addEventListener('keydown', ocioso);

  /* ---------------- PDF ---------------- */
  function prepararImpressao() {
    if (!slides.length) montar();
    $$('a[data-print-href]', deck).forEach(function (a) { a.__h = a.getAttribute('href'); a.setAttribute('href', a.dataset.printHref); });
    document.documentElement.classList.add('printing-deck');
    view.hidden = false;
  }
  function restaurar() {
    $$('a[data-print-href]', deck).forEach(function (a) { if (a.__h) a.setAttribute('href', a.__h); });
    document.documentElement.classList.remove('printing-deck');
    if (!aberto) view.hidden = true;
  }
  function imprimir() {
    prepararImpressao();
    // garante que todas as imagens dos slides estejam carregadas antes de imprimir
    var imgs = $$('img', deck);
    imgs.forEach(function (i) { i.loading = 'eager'; });
    Promise.all(imgs.map(function (i) { return i.complete ? 0 : new Promise(function (r) { i.onload = i.onerror = r; }); }))
      .then(function () { window.print(); });
  }
  addEventListener('afterprint', restaurar);
  window.TCDeck = { abrir: abrir, fechar: fechar, ir: ir, prepararImpressao: prepararImpressao, total: function () { return slides.length; } };

  if (location.hash === '#apresentacao') setTimeout(abrir, 0);
})();
