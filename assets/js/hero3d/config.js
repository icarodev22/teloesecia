/*
 * HERO 3D — parâmetros centrais da sala audiovisual.
 * Unidades em metros. Eixos: x para a direita, y para cima, z na direção da entrada (câmera).
 * Cores: os mesmos valores definidos em assets/css/site.css (:root).
 */
export const COR = {
  bg: 0x05070d,        // --bg
  bg2: 0x090d18,       // --bg-2
  surface: 0x0f1626,   // --surface
  blue: 0x1d4ed0,      // --blue (azul institucional / royal)
  blue2: 0x3b6cf2,     // --blue-2 (azul elétrico)
  blue3: 0x1640b4,     // --blue-3
  blueDeep: 0x0b2466,  // --blue-deep (navy)
  sky: 0xa9c6ff,       // --sky
  text: 0xeef1f6       // --text (branco)
};

/* Dimensões da sala */
export const SALA = {
  largura: 32,          // x de -16 a 16 — showroom aberto, centro livre
  fundo: -18,           // parede do painel
  entrada: 22,
  altura: 12,
  palco: { largura: 20, profundidade: 6.8, altura: 1.0, frente: -11.2 },
  led: { largura: 22, altura: 8, z: -17.55, base: 1.5 },
  trelica: 10.3          // altura do eixo das treliças
};

/*
 * CÂMERA — trajetória de dolly controlada pela rolagem.
 * pos: pontos da posição; alvo: pontos para onde a câmera olha.
 * As curvas são Catmull-Rom (centrípetas), percorridas com aceleração e desaceleração suaves.
 */
export const CAMERA = {
  desktop: {
    fov: 50,
    pos: [[0, 1.75, 19.5], [0.8, 1.8, 14.2], [2.0, 2.05, 9], [1.7, 2.3, 4.4], [0.35, 2.45, 1.0]],
    alvo: [[0.4, 4.9, -17], [-0.2, 4.85, -17], [-1.0, 4.95, -17], [-0.6, 5.2, -17], [-0.05, 5.55, -17]],
    olhar: { x: 0.55, y: 0.28 }      // amplitude do olhar com o cursor (m no alvo)
  },
  mobile: {
    fov: 56,
    pos: [[0, 2.3, 13.5], [0.5, 2.35, 9.5], [0.9, 2.5, 5.5], [0.45, 2.7, 2.8]],
    alvo: [[0, 4.1, -17], [-0.3, 4.1, -17], [-0.5, 4.25, -17], [-0.2, 4.45, -17]],
    olhar: { x: 0, y: 0 }
  },
  amortecimento: 7.5,   // quanto maior, mais rápido a câmera alcança a rolagem (1/s)
  intro: { recuo: 1.6, duracao: 2400 }   // aproximação discreta na abertura
};

/* Linha do tempo da rolagem do Hero (fração do percurso do .stage) */
export const TEMPO = {
  cameraInicio: 0.02,
  cameraFim: 0.88
};

/*
 * FORMAÇÃO DA LOGO no painel principal. Fonte: logo oficial "GRUPO T&C" enviada em 26/11
 * (original em assets/identidade/originais/logo-grupo-tc-oficial.png; extraída sem o fundo, sem redesenho).
 * inicio/fim: fração da rolagem do Hero em que a construção começa e termina —
 * distribuída por boa parte do percurso; a câmera termina depois (TEMPO.cameraFim).
 */
export const FORMACAO = {
  arquivo: 'assets/identidade/tc-logo-grupo-branca.png',
  proporcao: 465 / 796,     // altura/largura do arquivo (não alterar)
  largura: 10.2,            // largura da logo no painel (m)
  centro: [0, 0.1],        // deslocamento do centro da logo em relação ao centro do painel (m)
  inicio: 0.06,
  fim: 0.8,
  amortecimento: 4.5,
  fragmentos: 5200
};

/*
 * REFLEXOS DE AMBIENTE gerados da própria sala (PMREM da cena real, capturado uma vez).
 * sonda: ponto de captura (m) — meio da sala, à altura dos equipamentos;
 * sigma: desfoque extra da captura; intensidade: scene.environmentIntensity.
 */
export const AMBIENTE = { sonda: [0, 3.6, -6], sigma: 0.02, intensidade: 1.0 };

/*
 * PISO: epóxi grafite semibrilhante (material físico único; ver sala.js).
 * forcaReflexo: escala da imagem refletida antes do Fresnel (1 = física).
 * rebatimento: fração da luz difusa do ambiente (a luz direta já vem das luzes reais).
 */
export const PISO = { cor: 0x0d0e11, rugosidade: 0.65, forcaReflexo: 1.0, rebatimento: 0.2 };

/* Programação do painel de LED: gráficos abstratos alternando com fotos reais de eventos */
export const LED = {
  abstrato: 7.5,   // s em cada composição abstrata
  foto: 6,         // s em cada fotografia
  fade: 1.6        // s de crossfade
};

/*
 * Níveis de qualidade (escolhidos pela capacidade real do aparelho — GPU, núcleos, memória, tela —
 * e corrigidos durante a navegação pela taxa de quadros medida). Todos mantêm a mesma sala,
 * os mesmos objetos e as mesmas animações; muda só o custo de renderização.
 *  ultra:  GPU dedicada / Apple M — equivalente ao original (bloom, reflexo do piso, sombras 2048).
 *  high:   desktops e tablets bons — resolução interna e sombras um pouco menores.
 *  medium: celulares e computadores com GPU integrada — sem bloom, reflexo leve.
 *  low:    aparelhos de entrada — sem reflexo nem sombras dinâmicas, 30 fps estáveis.
 * dprDesktop: teto do pixel ratio no computador; ladoMovel: lado maior do buffer interno em celular/tablet
 *   (ex.: 1600 px num iPhone de 844 pt = 1,9×), limitado à densidade real da tela. Piso global: 1080 px no lado maior;
 * orcamentoPixels: máximo de pixels do canvas (limita telas muito grandes);
 * reflexo: resolução do espelho do piso em relação ao canvas; plateia: densidade da plateia (plateia.js);
 * fpsMin: abaixo disso a qualidade desce; fpsTeto: limite de quadros (economia de bateria e calor);
 * escalaMin: piso da resolução dinâmica (fração do dpr do nível).
 */
export const QUALIDADE = {
  ultra: { dprDesktop: 1.5, ladoMovel: 1920, orcamentoPixels: 5.2e6, reflexo: 0.6, bloom: true, sombras: true, mapaSombra: 2048, detalhes: 1, ripas: 1, fragmentos: 1, plateia: 'alto', fpsMin: 52, fpsTeto: 60, escalaMin: 0.7 },
  high: { dprDesktop: 1, ladoMovel: 1920, orcamentoPixels: 3.6e6, reflexo: 0.45, bloom: true, sombras: true, mapaSombra: 1024, detalhes: 1, ripas: 1, fragmentos: 1, plateia: 'alto', fpsMin: 48, fpsTeto: 60, escalaMin: 0.7 },
  medium: { dprDesktop: 0.85, ladoMovel: 1600, orcamentoPixels: 2.2e6, reflexo: 0.3, bloom: false, sombras: true, mapaSombra: 1024, detalhes: 1, ripas: 1, fragmentos: 1, plateia: 'alto', fpsMin: 40, fpsTeto: 60, escalaMin: 0.6 },
  low: { dprDesktop: 0.75, ladoMovel: 1280, orcamentoPixels: 1.2e6, reflexo: 0, bloom: false, sombras: false, mapaSombra: 1024, detalhes: 1, ripas: 1, fragmentos: 1, plateia: 'medio', fpsMin: 26, fpsTeto: 30, escalaMin: 0.6 }
};
