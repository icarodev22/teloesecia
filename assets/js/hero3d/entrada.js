/*
 * Inicialização do Hero 3D. Só roda quando o <head> marcou html.h3d
 * (WebGL 2 disponível, sem movimento reduzido e sem modo leve).
 */
import { iniciar } from './main.js';

(function () {
  const html = document.documentElement;
  if (!html.classList.contains('h3d')) return;
  const moldura = document.getElementById('stage-frame');
  const TC = window.TC, M = window.TCM;
  if (!moldura || !TC || !M) return;

  // ?cena-estatica[=p] — quadro fixo (sem animação) na posição p do percurso; usado para gerar a imagem inicial
  const mEst = location.search.match(/[?&]cena-estatica(?:=([\d.]+))?/);
  const estatico = mEst ? { p: parseFloat(mEst[1] || '0') || 0 } : null;
  // aberto direto do computador (file://), o navegador não deixa a cena ler as fotos: o painel lateral fica só com gráficos
  const fotos = (location.protocol === 'file:' || !TC.porUso ? [] : TC.porUso('hero')).map((f) => {
    const u = M.srcset(f);
    // 960 px bastam para o painel lateral (o 1440 custava 2,25× mais para decodificar e enviar à GPU)
    return { id: f.id, src: u.src, w: f.w, h: f.h, cor: f.cor, evento: f.evento };
  });

  let hero;
  try {
    hero = iniciar({ moldura, fotos, estatico });
  } catch (e) {
    if (window.console) console.warn('[T&C hero 3D] indisponível, usando a imagem do Hero:', e);
    html.classList.remove('h3d', 'h3d-on');
    document.dispatchEvent(new CustomEvent('tc:hero3d-falhou', { detail: String(e) }));
    return;
  }
  window.TCHero3D = hero;
  if (estatico) return;
  // a aproximação e as luzes da abertura acontecem depois da abertura LED, quando ela existe
  const comecar = () => hero.comecarIntro();
  if (window.TC_ABERTURA && html.classList.contains('com-abertura')) {
    document.addEventListener('tc:abertura-fim', comecar, { once: true });
    setTimeout(comecar, 9000);
  } else comecar();
})();
