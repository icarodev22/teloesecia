/*
 * BOX DE ORÇAMENTO → WhatsApp (compacto: nome, serviços, quando, onde, mais informações)
 * Todo elemento com [data-orcamento] abre o box (modal centralizado; no celular, proporcional à tela e acima do teclado).
 * [data-orc-solucao="id"] já marca o serviço correspondente (mapa em TC.orcamento.deSolucao).
 * Nada é armazenado: ao enviar, monta a mensagem e abre o WhatsApp oficial (TC.contato.whatsapp).
 * O formulário só é montado no primeiro uso — não pesa no carregamento da página.
 */
(function () {
  'use strict';
  var TC = window.TC || {}, CT = TC.contato || {}, CFG = TC.orcamento || {};
  if (!CT.whatsapp) return;   // sem número configurado: os botões seguem para a seção Contato

  var SERVICOS = CFG.servicos || [];
  var DE_SOL = CFG.deSolucao || {};
  var WA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.4-.3z"/></svg>';
  var dlg = null, form = null, gatilho = null, toque = matchMedia('(hover: none), (pointer: coarse)').matches;

  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function chips(nome, lista, tipo) {
    return lista.map(function (v, i) {
      var id = 'orc-' + nome + '-' + i;
      return '<span class="orc__chip"><input type="' + tipo + '" id="' + id + '" name="' + nome + '" value="' + esc(v) + '">' +
        '<label for="' + id + '">' + esc(v) + '</label></span>';
    }).join('');
  }
  function hoje() {
    var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
  }

  function montar() {
    dlg = document.createElement('dialog');
    dlg.className = 'orc'; dlg.id = 'orcamento'; dlg.setAttribute('aria-labelledby', 'orc-t');
    dlg.innerHTML =
      '<form class="orc__box" novalidate>' +
        '<div class="orc__hd">' +
          '<span class="orc__grab" aria-hidden="true"></span>' +
          '<h2 class="orc__t" id="orc-t" tabindex="-1">Solicitar orçamento</h2>' +
          '<button class="orc__x" type="button" aria-label="Fechar"><i></i><i></i></button>' +
        '</div>' +
        '<div class="orc__body">' +
          '<div class="orc__f" data-campo="nome">' +
            '<label class="orc__l" for="orc-nome">Seu nome</label>' +
            '<input class="orc__in" id="orc-nome" name="nome" type="text" autocomplete="name" autocapitalize="words" enterkeyhint="next" maxlength="80" required>' +
            '<p class="orc__err" aria-live="polite"></p>' +
          '</div>' +
          '<fieldset class="orc__f" data-campo="servicos">' +
            '<legend class="orc__l">O que você precisa?</legend>' +
            '<div class="orc__chips">' + chips('servicos', SERVICOS, 'checkbox') + '</div>' +
            '<p class="orc__err" aria-live="polite"></p>' +
          '</fieldset>' +
          '<div class="orc__f" data-campo="data">' +
            '<label class="orc__l" for="orc-data">Quando?</label>' +
            '<div class="orc__row">' +
              '<input class="orc__in orc__in--data" id="orc-data" name="data" type="date" min="' + hoje() + '">' +
              '<span class="orc__chip orc__chip--sw"><input type="checkbox" id="orc-adefinir" name="adefinir"><label for="orc-adefinir">A definir</label></span>' +
            '</div>' +
            '<p class="orc__err" aria-live="polite"></p>' +
          '</div>' +
          '<div class="orc__f" data-campo="local">' +
            '<label class="orc__l" for="orc-local">Onde?</label>' +
            '<input class="orc__in" id="orc-local" name="local" type="text" autocomplete="off" enterkeyhint="next" maxlength="140" placeholder="Cidade e local do evento" required>' +
            '<p class="orc__err" aria-live="polite"></p>' +
          '</div>' +
          '<div class="orc__f">' +
            '<label class="orc__l" for="orc-info">Mais informações</label>' +
            '<textarea class="orc__in orc__in--txt" id="orc-info" name="info" rows="3" maxlength="1200" placeholder="Opcional"></textarea>' +
          '</div>' +
        '</div>' +
        '<div class="orc__ft">' +
          '<button class="orc__send" type="submit">' + WA + '<span>Solicitar via WhatsApp</span></button>' +
        '</div>' +
      '</form>';
    document.body.appendChild(dlg);
    form = dlg.querySelector('form');

    var data = form.querySelector('#orc-data'), adef = form.querySelector('#orc-adefinir');
    adef.addEventListener('change', function () {
      data.disabled = adef.checked;
      if (adef.checked) data.value = '';
      limparErro('data');
    });
    data.addEventListener('input', function () { if (data.value) { adef.checked = false; } limparErro('data'); });
    form.addEventListener('input', function (e) {
      var f = e.target.closest('[data-campo]');
      if (f) limparErro(f.getAttribute('data-campo'));
    });
    form.querySelector('.orc__x').addEventListener('click', fechar);
    form.addEventListener('submit', enviar);
    // clique no fundo (fora do painel) fecha
    dlg.addEventListener('click', function (e) { if (e.target === dlg) fechar(); });
    dlg.addEventListener('close', aoFechar);
    dlg.addEventListener('cancel', function (e) { e.preventDefault(); fechar(); });
    // teclado virtual (iOS/Android): o painel sobe junto e o campo focado fica visível
    form.addEventListener('focusin', function (e) {
      if (!toque || !/INPUT|TEXTAREA/.test(e.target.tagName)) return;
      setTimeout(function () { e.target.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 320);
    });
  }

  /* teclado virtual: altura ocupada vira --kb (o painel inferior fica acima do teclado) */
  var vv = window.visualViewport;
  function ajustarTeclado() {
    if (!dlg || !vv) return;
    var kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
    dlg.style.setProperty('--kb', (kb > 60 ? kb : 0) + 'px');
    dlg.style.setProperty('--vh', vv.height + 'px');
  }

  function erro(campo, msg) {
    var f = form.querySelector('[data-campo="' + campo + '"]');
    f.classList.add('tem-erro');
    f.querySelector('.orc__err').textContent = msg;
    var alvo = f.querySelector('input:not([type=checkbox]):not([type=radio]), textarea');
    if (alvo) alvo.setAttribute('aria-invalid', 'true');
    return f;
  }
  function limparErro(campo) {
    var f = form.querySelector('[data-campo="' + campo + '"]');
    if (!f || !f.classList.contains('tem-erro')) return;
    f.classList.remove('tem-erro');
    f.querySelector('.orc__err').textContent = '';
    var alvo = f.querySelector('[aria-invalid]');
    if (alvo) alvo.removeAttribute('aria-invalid');
  }

  function valores() {
    var fd = new FormData(form);
    return {
      nome: (fd.get('nome') || '').trim(),
      servicos: fd.getAll('servicos'),
      data: fd.get('data') || '',
      adefinir: !!fd.get('adefinir'),
      local: (fd.get('local') || '').trim(),
      info: (fd.get('info') || '').trim()
    };
  }

  function mensagem(v) {
    var data = v.adefinir ? 'A definir' : v.data.split('-').reverse().join('/');
    var linhas = ['Olá! Gostaria de solicitar um orçamento com a Telões & Cia.', '',
      'Nome: ' + v.nome, '',
      'Serviços: ' + v.servicos.join(', '), '',
      'Data: ' + data, '',
      'Local: ' + v.local];
    if (v.info) linhas.push('', 'Informações adicionais: ' + v.info);
    linhas.push('', 'Aguardo retorno. Obrigado!');
    return linhas.join('\n');
  }

  function enviar(e) {
    e.preventDefault();
    var v = valores(), primeiro = null;
    ['nome', 'servicos', 'data', 'local'].forEach(limparErro);
    function marca(c, m) { var f = erro(c, m); if (!primeiro) primeiro = f; }
    if (!v.nome) marca('nome', 'Informe seu nome.');
    if (!v.servicos.length) marca('servicos', 'Escolha pelo menos um serviço.');
    if (!v.adefinir && !v.data) marca('data', 'Informe a data ou marque “A definir”.');
    if (!v.local) marca('local', 'Informe o local do evento.');
    if (primeiro) {
      primeiro.scrollIntoView({ block: 'center', behavior: 'smooth' });
      var foco = primeiro.querySelector('input, textarea');
      if (foco) foco.focus({ preventScroll: true });
      return;
    }
    var url = 'https://wa.me/' + CT.whatsapp + '?text=' + encodeURIComponent(mensagem(v));
    window.TCOrcamento.ultimaUrl = url;   // leitura em testes
    var w = window.open(url, '_blank', 'noopener');
    if (!w) location.href = url;          // bloqueador de janelas: abre na mesma aba
    form.reset(); form.querySelector('#orc-data').disabled = false;   // próximo pedido começa limpo
    fechar();
  }

  function abrir(opts) {
    if (!dlg) montar();
    opts = opts || {};
    var marcar = opts.servico || (opts.solucao && DE_SOL[opts.solucao]);
    if (marcar) form.querySelectorAll('input[name="servicos"]').forEach(function (c) { if (c.value === marcar) c.checked = true; });
    form.querySelector('#orc-data').min = hoje();
    document.documentElement.classList.add('orc-aberto');
    ajustarTeclado();
    if (vv) { vv.addEventListener('resize', ajustarTeclado); vv.addEventListener('scroll', ajustarTeclado); }
    dlg.showModal();
    dlg.classList.remove('saindo');
    requestAnimationFrame(function () { dlg.classList.add('is-on'); });
    // no toque, não abre o teclado sozinho; no desktop, o cursor já vai para o nome
    if (toque) form.querySelector('#orc-t').focus({ preventScroll: true });
    else form.querySelector('#orc-nome').focus({ preventScroll: true });
    form.querySelector('.orc__body').scrollTop = 0;
  }
  function fechar() {
    if (!dlg || !dlg.open) return;
    var rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    dlg.classList.remove('is-on'); dlg.classList.add('saindo');
    setTimeout(function () { dlg.classList.remove('saindo'); if (dlg.open) dlg.close(); }, rm ? 0 : 260);
  }
  function aoFechar() {
    document.documentElement.classList.remove('orc-aberto');
    if (vv) { vv.removeEventListener('resize', ajustarTeclado); vv.removeEventListener('scroll', ajustarTeclado); }
    if (gatilho && document.contains(gatilho)) gatilho.focus({ preventScroll: true });
    gatilho = null;
  }

  // todos os botões de orçamento do site
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-orcamento], a[href="#orcamento"]');
    if (!a || e.defaultPrevented || e.button > 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    gatilho = a;
    abrir({ solucao: a.getAttribute('data-orc-solucao') });
  });
  // link direto: …/#orcamento abre o formulário
  if (location.hash === '#orcamento') setTimeout(function () { abrir(); }, 600);

  window.TCOrcamento = { abrir: abrir, fechar: fechar, mensagem: mensagem };
})();
