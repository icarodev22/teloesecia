/*
 * ÁLBUM DE FOTOS — página interna.
 * Lê window.TC_ALBUM (assets/js/album-dados.js): categorias + fotos. Sem dependências.
 * Filtro sem recarregar (?categoria=id no endereço), grade em colunas equilibradas pela proporção
 * real de cada foto, carregamento sob demanda e entrada discreta à medida que as fotos aparecem.
 */
(function () {
  'use strict';
  var A = window.TC_ALBUM || { categorias: [], fotos: [], pasta: '' };
  var cats = [{ id: 'todas', nome: 'Todas' }].concat(A.categorias || []);
  var fotos = (A.fotos || []).filter(function (f) { return f && f.arquivo; });
  var $ = function (s) { return document.querySelector(s); };
  var gal = $('#galeria'), barra = $('#ab-cats'), vazio = $('#ab-vazio'), contador = $('#ab-n');
  var reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var atual = 'todas', lista = [], colunas = 0;

  document.getElementById('ano').textContent = Math.max(2026, new Date().getFullYear());

  /* ---------- categorias ---------- */
  cats.forEach(function (c) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'ab__cat'; b.id = 'ab-cat-' + c.id; b.textContent = c.nome;
    b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'galeria'); b.dataset.cat = c.id;
    b.addEventListener('click', function () { escolher(c.id, true); });
    barra.appendChild(b);
  });
  barra.addEventListener('keydown', function (e) {
    var n = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!n) return;
    var i = cats.findIndex(function (c) { return c.id === atual; });
    var prox = cats[(i + n + cats.length) % cats.length];
    escolher(prox.id, true); document.getElementById('ab-cat-' + prox.id).focus();
    e.preventDefault();
  });

  function daCategoria(id) {
    return id === 'todas' ? fotos : fotos.filter(function (f) { return (f.categorias || []).indexOf(id) >= 0; });
  }
  function nomeCat(id) { var c = cats.find(function (x) { return x.id === id; }); return c ? c.nome : ''; }

  function escolher(id, doUsuario) {
    if (!cats.some(function (c) { return c.id === id; })) id = 'todas';
    var mudou = id !== atual || !lista.length;
    atual = id;
    barra.querySelectorAll('.ab__cat').forEach(function (b) {
      var on = b.dataset.cat === id;
      b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1;
      b.classList.toggle('is-on', on);
      if (on && doUsuario) b.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: reduz ? 'auto' : 'smooth' });
    });
    gal.setAttribute('aria-labelledby', 'ab-cat-' + id);
    if (doUsuario) {
      var u = new URL(location.href);
      if (id === 'todas') u.searchParams.delete('categoria'); else u.searchParams.set('categoria', id);
      history.replaceState(null, '', u.pathname + u.search + u.hash);
    }
    if (!mudou && doUsuario) return;
    // transição: a grade some rapidamente, troca o conteúdo e volta
    if (doUsuario && !reduz && gal.children.length) {
      gal.classList.add('is-saindo');
      setTimeout(function () { render(); gal.classList.remove('is-saindo'); }, 180);
    } else render();
  }

  /* ---------- grade em colunas equilibradas ---------- */
  function nColunas() {
    var w = gal.clientWidth || window.innerWidth;
    return w >= 1280 ? 4 : w >= 860 ? 3 : w >= 340 ? 2 : 1;
  }
  function render() {
    lista = daCategoria(atual);
    colunas = nColunas();
    gal.textContent = '';
    contador.textContent = fotos.length ? lista.length + (lista.length === 1 ? ' fotografia' : ' fotografias') : '';
    if (!lista.length) {
      gal.hidden = true; vazio.hidden = false;
      $('#ab-vazio-t').textContent = !fotos.length
        ? 'As fotografias do álbum estão sendo preparadas.'
        : 'Ainda não há fotografias em ' + nomeCat(atual) + '.';
      return;
    }
    gal.hidden = false; vazio.hidden = true;
    var cols = [], alt = [];
    for (var c = 0; c < colunas; c++) {
      var col = document.createElement('div'); col.className = 'ab__col';
      gal.appendChild(col); cols.push(col); alt.push(0);
    }
    lista.forEach(function (f, i) {
      var k = alt.indexOf(Math.min.apply(null, alt));      // coluna mais baixa recebe a próxima foto
      var prop = (f.altura && f.largura) ? f.altura / f.largura : 0.75;
      alt[k] += prop;
      cols[k].appendChild(item(f, i, prop));
    });
    observar();
  }
  function item(f, i, prop) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'ab__it';
    b.setAttribute('aria-label', 'Ampliar: ' + (f.alt || 'fotografia'));
    b.style.setProperty('--r', (prop * 100).toFixed(3) + '%');
    var img = document.createElement('img');
    img.src = A.pasta + (f.miniatura || f.arquivo);
    img.alt = f.alt || ''; img.loading = 'lazy'; img.decoding = 'async';
    if (f.largura && f.altura) { img.width = f.largura; img.height = f.altura; }
    img.addEventListener('load', function () { b.classList.add('is-ok'); });
    if (img.complete && img.naturalWidth) b.classList.add('is-ok');
    b.appendChild(img);
    b.addEventListener('click', function () { ver(i); });
    return b;
  }

  /* ---------- entrada discreta ao aparecer ---------- */
  var io = 'IntersectionObserver' in window && !reduz ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -6% 0px' }) : null;
  function observar() {
    gal.querySelectorAll('.ab__it').forEach(function (it, k) {
      it.style.setProperty('--d', (k % 8) * 45 + 'ms');
      if (io) io.observe(it); else it.classList.add('is-in');
    });
  }

  var tR = 0;
  addEventListener('resize', function () {
    clearTimeout(tR);
    tR = setTimeout(function () { if (lista.length && nColunas() !== colunas) render(); }, 150);
  });

  /* ---------- visualizador ---------- */
  var dlg = $('#ab-viewer'), vImg = dlg.querySelector('img'), vCap = dlg.querySelector('.abv__cap'), vi = 0;
  function ver(i) {
    vi = i; mostrar();
    if (!dlg.open) dlg.showModal();
  }
  function mostrar() {
    var f = lista[vi];
    vImg.src = A.pasta + f.arquivo; vImg.alt = f.alt || '';
    vCap.textContent = f.legenda || ''; vCap.hidden = !f.legenda;
    var um = lista.length < 2;
    dlg.querySelector('.abv__nav--p').hidden = um; dlg.querySelector('.abv__nav--n').hidden = um;
    // pré-carrega a próxima
    if (!um) { var p = new Image(); p.src = A.pasta + lista[(vi + 1) % lista.length].arquivo; }
  }
  function passo(n) { vi = (vi + n + lista.length) % lista.length; mostrar(); }
  dlg.querySelector('.abv__x').addEventListener('click', function () { dlg.close(); });
  dlg.querySelector('.abv__nav--p').addEventListener('click', function () { passo(-1); });
  dlg.querySelector('.abv__nav--n').addEventListener('click', function () { passo(1); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') passo(1); else if (e.key === 'ArrowLeft') passo(-1);
  });
  var x0 = null;
  dlg.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  dlg.addEventListener('touchend', function (e) {
    if (x0 == null) return;
    var dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 50 && lista.length > 1) passo(dx < 0 ? 1 : -1);
  }, { passive: true });

  /* ---------- início ---------- */
  var q = new URLSearchParams(location.search).get('categoria');
  escolher(q || 'todas', false);
  window.TCAlbum = { escolher: escolher, total: function () { return lista.length; } };
})();
