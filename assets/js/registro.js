/*
 * REGISTRO E VERIFICAÇÃO DE MÍDIAS
 * Roda logo após dados.js. Normaliza o cadastro e aplica as regras:
 *  - ids únicos em todas as mídias;
 *  - cada fotografia/arte em UMA posição pública (campo "uso"), sem repetição;
 *  - posições com capacidade limitada (hero, contato, cada grupo de soluções);
 *  - nenhuma imagem vinda de vídeo/motion (capas, frames, miniaturas);
 *  - vídeo e motion apenas como arquivos de vídeo;
 *  - evento informado precisa existir no bloco "eventos".
 * Problemas não quebram o site: a mídia problemática é retirada da área pública
 * e o aviso aparece no console e no modo ?revisao.
 */
(function () {
  'use strict';
  var TC = window.TC;
  var erros = [], avisos = [];
  // hero: carrossel de fundo (até 8 slides, na ordem do campo "ordem")
  var CAPACIDADE = { hero: 8, contato: 1, historia: 3, socio: 4 };
  var IMG_OK = /\.(jpe?g|png|webp|avif)$/i, VID_OK = /\.(mp4|webm|mov)$/i;
  var SUSPEITO = /(-capa|-mini|frame|poster|thumb|screenshot|print)/i;

  var ids = {}, arquivos = {}, ocupacao = {};
  function idUnico(m, onde) {
    if (!m.id) { erros.push(onde + ': mídia sem id.'); return false; }
    if (ids[m.id]) { erros.push('id repetido "' + m.id + '" (' + onde + ' e ' + ids[m.id] + ').'); return false; }
    ids[m.id] = onde; return true;
  }
  function eventoOk(m, onde) {
    if (m.evento && !(TC.eventos || {})[m.evento]) avisos.push(onde + ' "' + m.id + '": evento "' + m.evento + '" não cadastrado — identificar antes de publicar.');
  }

  /* ---- imagens (fotografias e artes) ---- */
  var imagens = [];
  (TC.fotos || []).forEach(function (f) {
    f.tipo = f.tipo || 'fotografia'; f.arquivo = f.arquivo || f.id; f.uso = f.uso || 'galeria';
    f.caminho = (f.pasta || 'assets/fotos/' + f.evento) + '/' + f.arquivo;
    imagens.push(f);
  });
  (TC.artes || []).forEach(function (a) { a.tipo = 'arte'; a.uso = a.uso || 'reserva'; a.caminho = a.arquivo; imagens.push(a); });

  imagens.forEach(function (m) {
    var onde = m.tipo === 'arte' ? 'arte' : 'fotografia';
    if (!idUnico(m, onde)) { m.uso = 'reserva'; return; }
    eventoOk(m, onde);
    if (m.tipo === 'arte' && !IMG_OK.test(m.arquivo || '')) { erros.push('arte "' + m.id + '" não é um arquivo de imagem.'); m.uso = 'reserva'; return; }
    if (SUSPEITO.test(m.caminho) || /assets\/(videos|motions)\//.test(m.caminho)) {
      erros.push('"' + m.id + '" parece imagem extraída de vídeo/motion — bloqueada.'); m.uso = 'reserva'; return;
    }
    if (arquivos[m.caminho]) { erros.push('arquivo cadastrado duas vezes: ' + m.caminho + ' (' + arquivos[m.caminho] + ' e ' + m.id + ').'); m.uso = 'reserva'; return; }
    arquivos[m.caminho] = m.id;
    // capacidade de cada posição pública
    var u = m.uso, cap = /^solucao:/.test(u) ? 1 : CAPACIDADE[u];
    if (/^solucao:/.test(u) && !(TC.solucoes || []).some(function (s) { return 'solucao:' + s.id === u; })) {
      erros.push('"' + m.id + '": grupo de soluções inexistente em uso "' + u + '".'); m.uso = 'reserva'; return;
    }
    if (u !== 'galeria' && u !== 'reserva' && cap == null) { erros.push('"' + m.id + '": uso desconhecido "' + u + '".'); m.uso = 'reserva'; return; }
    ocupacao[u] = (ocupacao[u] || 0) + 1;
    if (cap && ocupacao[u] > cap) { erros.push('posição "' + u + '" recebe só ' + cap + ' imagem(ns); "' + m.id + '" ficou fora.'); m.uso = 'reserva'; }
  });

  /* ---- vídeos e motions ---- */
  [['videos', 'video'], ['motions', 'motion']].forEach(function (par) {
    (TC[par[0]] || []).forEach(function (v) {
      v.tipo = par[1];
      if (!idUnico(v, par[1])) { v.__fora = true; return; }
      if (v.pendente || !v.evento) {
        avisos.push(par[1] + ' "' + v.id + '" aguardando identificação do evento — fora do site público' + (v.nota ? ' (' + v.nota + ')' : '') + '.');
        v.__fora = true; TC.pendentes = (TC.pendentes || []).concat(v); return;
      }
      eventoOk(v, par[1]);
      v.src = v.pasta + '/' + (v.arquivo || (v.id + '.mp4'));
      var arq = v.src;
      if (!VID_OK.test(arq)) { erros.push(par[1] + ' "' + v.id + '" não é arquivo de vídeo.'); v.__fora = true; }
    });
    TC[par[0]] = (TC[par[0]] || []).filter(function (v) { return !v.__fora; });
  });

  /* ---- acesso ---- */
  var ordemEv = Object.keys(TC.eventos || {});
  function ordenar(a, b) {
    var ea = ordemEv.indexOf(a.evento), eb = ordemEv.indexOf(b.evento);
    return ea !== eb ? ea - eb : (a.ordem || 0) - (b.ordem || 0);
  }
  TC.imagens = imagens;
  TC.porUso = function (uso) {
    return imagens.filter(function (m) { return m.uso === uso; })
      // os slides do Hero seguem só o campo "ordem" (fotos de eventos diferentes e sem evento)
      .sort(uso === 'hero' ? function (a, b) { return (a.ordem || 0) - (b.ordem || 0); } : ordenar);
  };
  TC.galeria = TC.porUso('galeria').filter(function (m) { return m.tipo === 'fotografia'; });
  TC.videos.sort(ordenar); TC.motions.sort(ordenar);
  (TC.solucoes || []).forEach(function (s) { var m = TC.porUso('solucao:' + s.id)[0]; s.foto = m ? m.id : null; });
  TC.imagemPorId = function (id) { return imagens.filter(function (m) { return m.id === id; })[0]; };
  TC.verificacao = { erros: erros, avisos: avisos };
  if (erros.length && window.console) console.error('[T&C mídias] ' + erros.join(' | '));
  if (avisos.length && window.console) console.warn('[T&C mídias] ' + avisos.join(' | '));
})();
