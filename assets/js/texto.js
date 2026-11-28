/*
 * REVELAÇÃO DE TEXTO NA ROLAGEM — T&C
 * Marque o elemento com data-rv. As palavras começam discretas e ganham opacidade conforme a
 * posição REAL da rolagem (não é uma animação disparada): ao subir a página, voltam ao estado inicial.
 *
 * - Sem dependências: um único valor (--p, 0–1) por elemento, atualizado por requestAnimationFrame
 *   só para os elementos visíveis; cada palavra calcula a própria opacidade no CSS (--i = posição).
 * - Mantém a tipografia e a cor de cada elemento (a palavra vai do tom apagado até a cor original).
 * - Movimento reduzido (html.rm) ou sem JS: texto completo e estático.
 * - Conteúdo preenchido depois (dados.js/site.js) é dividido de novo quando muda.
 */
(function () {
  'use strict';
  var html = document.documentElement;
  if (html.classList.contains('rm') || !('requestAnimationFrame' in window)) return;

  var alvos = [], visiveis = new Set(), pedido = 0;

  // envolve cada palavra num <span class="rv-w">, preservando elementos internos (em, strong, a, br)
  function dividir(el) {
    var n = 0, nos = [];
    (function andar(no) {
      for (var c = no.firstChild; c; c = c.nextSibling) {
        if (c.nodeType === 3) nos.push(c);
        else if (c.nodeType === 1 && !c.classList.contains('rv-w')) andar(c);
      }
    })(el);
    nos.forEach(function (t) {
      var partes = t.nodeValue.split(/(\s+)/);
      if (partes.length === 1 && !partes[0].trim()) return;
      var frag = document.createDocumentFragment();
      partes.forEach(function (p) {
        if (!p) return;
        if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
        var s = document.createElement('span');
        s.className = 'rv-w'; s.textContent = p; s.style.setProperty('--i', n++);
        frag.appendChild(s);
      });
      t.parentNode.replaceChild(frag, t);
    });
    el.style.setProperty('--n', n);
    el.classList.add('rv-on');
  }

  function preparar(el) {
    if (!el.textContent.trim()) return;
    dividir(el);
  }

  // progresso: começa quando o topo do texto entra a 90% da tela e termina quando a base chega a 55%
  function medir(el) {
    var r = el.getBoundingClientRect(), vh = innerHeight;
    var p = (vh * 0.9 - r.top) / (vh * 0.35 + r.height);
    p = p < 0 ? 0 : p > 1 ? 1 : p;
    if (Math.abs(p - (el._rvp || -1)) > 0.002) { el._rvp = p; el.style.setProperty('--p', p.toFixed(4)); }
  }
  function quadro() { pedido = 0; visiveis.forEach(medir); }
  function agendar() { if (!pedido) pedido = requestAnimationFrame(quadro); }

  function iniciar() {
    alvos = Array.prototype.slice.call(document.querySelectorAll('[data-rv]'));
    if (!alvos.length) return;
    alvos.forEach(function (el) {
      preparar(el);
      // texto preenchido ou trocado depois: divide de novo
      new MutationObserver(function () {
        if (el.querySelector('.rv-w') && !el._rvMudou) return;
        el._rvMudou = false; preparar(el); medir(el);
      }).observe(el, { childList: true, subtree: false });
    });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) visiveis.add(e.target); else { medir(e.target); visiveis.delete(e.target); } });
      agendar();
    }, { rootMargin: '10% 0px 10% 0px' });
    alvos.forEach(function (el) { io.observe(el); medir(el); });
    addEventListener('scroll', agendar, { passive: true });
    addEventListener('resize', agendar, { passive: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
