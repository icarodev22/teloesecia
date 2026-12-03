/*
 * HERO 3D — ponto de entrada (empacotado em assets/js/hero3d.min.js por scripts/build_hero3d.mjs).
 *
 * Integração com o site (site.js):
 *  - lê o progresso de rolagem do Hero em window.TCM.heroP (0–1), calculado por site.js;
 *  - avisa o crédito da foto exibida no telão por window.TCM.heroCredito(foto|null);
 *  - dispara "tc:hero3d-pronto" quando o primeiro quadro está na tela e
 *    "tc:hero3d-falhou" se algo impedir a cena (o site volta para a imagem e o carrossel de fotos).
 * A interface do Hero (marco 20.000+, botões, crédito) continua sendo HTML, separada da cena.
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { QUALIDADE, CAMERA, FORMACAO, COR, SALA, AMBIENTE } from './config.js';
import { criarFormacao } from './logo.js';
import { consolidar } from './lote.js';
import { criarMateriais, descartar, guardar, ANISO } from './materiais.js';
import { construirSala } from './sala.js';
import { construirRig } from './rig.js';
import { construirPlateia } from './plateia.js';
import { construirSom, construirOperacao, construirLaterais } from './equipamentos.js';
import { construirLuzes } from './luzes.js';
import { criarCamera } from './camera.js';
import { programacao } from './led.js';

const html = document.documentElement;
const avisar = (nome, det) => document.dispatchEvent(new CustomEvent(nome, { detail: det }));
const easeOut = (x) => 1 - Math.pow(1 - x, 3);


const NIVEIS = ['low', 'medium', 'high', 'ultra'];

/*
 * NÍVEL INICIAL pela capacidade real do aparelho (não só pela largura da tela):
 * GPU (nome informado pelo navegador), núcleos, memória, tamanho máximo de textura,
 * pixels físicos da tela, economia de dados e tipo de aparelho. O nível é só o ponto de partida:
 * a taxa de quadros medida durante a navegação corrige a qualidade depois (ver "governador").
 */
function perfilAparelho(renderer, nivelForcado) {
  const gl = renderer.getContext();
  let gpu = '';
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    gpu = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '');
  } catch (e) { /* navegador não informa a GPU */ }
  const g = gpu.toLowerCase();
  const toque = matchMedia('(hover: none), (pointer: coarse)').matches;
  const ladoMenor = Math.min(screen.width, screen.height);
  const celular = toque && ladoMenor < 600;            // em pé ou deitado
  const tablet = toque && !celular;
  const nucleos = navigator.hardwareConcurrency || 4;
  const memoria = navigator.deviceMemory || 0;          // 0 = navegador não informa (Safari, Firefox)
  const dpr = devicePixelRatio || 1;
  const pixelsFisicos = screen.width * screen.height * dpr * dpr;
  let maxTextura = 16384;
  try { maxTextura = gl.getParameter(gl.MAX_TEXTURE_SIZE) || maxTextura; } catch (e) { /* padrão */ }
  const economia = !!(navigator.connection && navigator.connection.saveData);

  const software = /swiftshader|llvmpipe|softpipe|software|basic render|microsoft basic/.test(g);
  const fraca = /mali-(4\d\d|t\d+|g31|g51|g52|g57|g68)|adreno \(tm\) ([1-5]\d\d|6[0-3]\d)|adreno ([1-5]\d\d|6[0-3]\d)|powervr|sgx|videocore|intel\(r\) (hd|uhd) graphics|intel (hd|uhd)|gma |mesa dri/.test(g);
  const forte = /rtx|gtx|geforce|quadro|radeon (rx|pro)|radeon\(tm\) rx|apple m\d|adreno \(tm\) (7[3-9]\d|8\d\d)|adreno (7[3-9]\d|8\d\d)|mali-g7[1-9]\d|immortalis|xclipse/.test(g);

  let pts = celular ? 1 : tablet ? 2 : 2;               // celular: medium · tablet/desktop: high
  if (forte) pts += 1;
  if (fraca) pts -= 1;
  if (nucleos <= 4) pts -= 1;
  if (memoria && memoria <= 2) pts -= 1;
  if (maxTextura < 8192) pts -= 1;
  if (economia) pts -= 1;
  // telas enormes (4K+) só ficam no ultra com GPU reconhecidamente forte
  if (!forte && pixelsFisicos > 8.3e6) pts = Math.min(pts, 2);
  if (celular) pts = Math.min(pts, 2);                  // celular nunca começa no ultra
  if (software) pts = 0;                                // renderização por CPU: só o nível low aguenta
  pts = Math.max(0, Math.min(3, pts));
  const nivel = NIVEIS.indexOf(nivelForcado) >= 0 ? nivelForcado : NIVEIS[pts];
  return { nivel, gpu, celular, tablet, toque, nucleos, memoria, maxTextura, software };
}


/* todas as texturas usadas pelos materiais da cena (mapas e uniforms) */
function texturasDaCena(cena) {
  const vistos = new Set(), lista = [];
  const add = (t) => { if (t && t.isTexture && !vistos.has(t) && t.image) { vistos.add(t); lista.push(t); } };
  cena.traverse((o) => {
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    ms.forEach((m) => {
      for (const k in m) { const v = m[k]; if (v && v.isTexture) add(v); }
      if (m.uniforms) for (const k in m.uniforms) { const v = m.uniforms[k].value; if (v && v.isTexture) add(v); }
    });
  });
  return lista;
}
/* cena temporária com um quad por material dos passes do composer (para compilar os shaders em paralelo) */
function cenaDosPasses(composer) {
  let quad = null;
  const mats = new Set();
  composer.passes.forEach((p) => {
    if (p.fsQuad && p.fsQuad._mesh && !quad) quad = p.fsQuad._mesh;
    if (p.fsQuad && p.fsQuad.material) mats.add(p.fsQuad.material);
    for (const k in p) {
      const v = p[k];
      if (v && v.isMaterial) mats.add(v);
      else if (Array.isArray(v)) v.forEach((x) => { if (x && x.isMaterial) mats.add(x); });
    }
  });
  if (!quad || !mats.size) return null;
  const cena = new THREE.Scene();
  mats.forEach((m) => { const k = quad.clone(); k.material = m; k.frustumCulled = false; cena.add(k); });
  return cena;
}

/*
 * Entrada pública. No desktop/laptop a montagem é ESCALONADA: cada etapa (sala, rig, plateia, lotes,
 * texturas, shaders, ambiente) roda numa tarefa própria — a página continua respondendo entre elas e não há
 * um travamento único e longo no carregamento. No celular/tablet o caminho é o mesmo de antes (sem pausas).
 */
export function iniciar(opts) {
  const escalonar = !matchMedia('(hover: none), (pointer: coarse)').matches;
  const pausa = escalonar ? () => new Promise((r) => setTimeout(r, 0)) : () => null;
  let api = null, intro = false, encerrado = false;
  const desistir = (motivo) => { html.classList.remove('h3d', 'h3d-on'); avisar('tc:hero3d-falhou', motivo); };
  const pronto = montarCena(opts, pausa, escalonar).then((a) => {
    api = a;
    if (encerrado) { a.destruir(); return; }
    if (intro) a.comecarIntro();
  }, (e) => {
    if (window.console) console.warn('[T&C hero 3D] indisponível, usando a imagem do Hero:', e);
    if (!encerrado) desistir(String(e && e.message || e));
  });
  return {
    pronto,
    comecarIntro() { if (api) api.comecarIntro(); else intro = true; },
    destruir() { encerrado = true; if (api) api.destruir(); },
    falhar(m) { encerrado = true; if (api) api.falhar(m); else desistir(m); },
    estado() { return api ? api.estado() : { carregando: true }; }
  };
}

async function montarCena(opts, pausa, escalonar) {
  const { moldura, fotos, estatico } = opts;
  const marca = (n) => { try { performance.mark('h3d:' + n); } catch (e) { /* sem User Timing */ } };
  marca('inicio');
  const mobile = matchMedia('(max-width: 860px)').matches;
  const limpar = [];
  const ouvir = (alvo, ev, fn, o) => { alvo.addEventListener(ev, fn, o); limpar.push(() => alvo.removeEventListener(ev, fn, o)); };

  /* ---------- renderer ---------- */
  const canvas = document.createElement('canvas');
  canvas.className = 'stage__gl'; canvas.setAttribute('aria-hidden', 'true');
  // antialias sempre ligado: vale para o caminho sem composer. Com composer, o MSAA vem do render target próprio.
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false, stencil: false });
  renderer.info.autoReset = false;                   // métricas do quadro inteiro (composer faz vários renders)

  // ?nivel=ultra|high|medium|low força um nível (testes)
  const forcado = (location.search.match(/[?&]nivel=(\w+)/) || [])[1];
  const perfil = perfilAparelho(renderer, forcado);
  const nivel = perfil.nivel, q = QUALIDADE[nivel];

  ANISO.max = renderer.capabilities.getMaxAnisotropy();
  // MSAA do composer: 4 amostras só até 1× de resolução; acima disso 2 já resolvem as bordas (metade da memória e da banda)
  const amostrasMSAA = Math.min(perfil.celular || perfil.tablet || (q.dprDesktop || 1) > 1 ? 2 : 4, renderer.capabilities.maxSamples || 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = q.sombras;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;             // sombras só quando algo que projeta sombra muda

  /*
   * Estado dinâmico: efeitos (reversíveis) + escala da resolução interna (Dynamic Resolution Scaling).
   * A escala multiplica o pixel ratio do nível; o tamanho visual do canvas na página nunca muda.
   */
  const din = { bloom: q.bloom, reflexo: q.reflexo, fragmentos: 1, sombras: q.sombras, escala: 1 };
  let tamanho = { w: 1, h: 1 };
  function medirMoldura() {
    const r = moldura.getBoundingClientRect();
    tamanho = { w: Math.max(1, Math.round(r.width)), h: Math.max(1, Math.round(r.height)) };
    return tamanho;
  }
  /*
   * Resolução interna. Celular/tablet: alvo pelo lado maior do buffer (ladoMovel), não por um DPR fixo —
   * telas Retina/AMOLED recebem pixels de verdade. Desktop: teto de DPR do nível. Em todos: orçamento de pixels
   * e PISO DE NITIDEZ de 1080 px no lado maior (ou a resolução nativa, se menor): a resolução dinâmica nunca
   * deixa a cena abaixo disso — antes ela chegava a 0,6× (≈ 230 × 400 px num iPhone).
   */
  const PISO_LADO = 1080;
  const movel = perfil.celular || perfil.tablet;
  function pixelRatioCom(escala) {
    const dev = devicePixelRatio || 1;
    const lado = Math.max(tamanho.w, tamanho.h);
    const porOrcamento = Math.sqrt(q.orcamentoPixels / Math.max(1, tamanho.w * tamanho.h));
    const teto = movel ? q.ladoMovel / lado : q.dprDesktop;
    const base = Math.min(dev, teto, porOrcamento);
    const piso = Math.min(dev, PISO_LADO / lado);
    return Math.max(piso, base * escala);
  }
  const pixelRatio = () => pixelRatioCom(din.escala);
  medirMoldura();
  renderer.setPixelRatio(pixelRatio());
  renderer.setSize(tamanho.w, tamanho.h, false);
  await pausa();
  const sombraForaDoPalco = () => { renderer.shadowMap.needsUpdate = true; };

  /* ---------- cena ---------- */
  const cena = new THREE.Scene();
  const mat = criarMateriais();
  const { area } = construirLuzes(cena, renderer);
  await pausa();
  const sala = construirSala(cena, mat, q, renderer);
  await pausa();
  const rig = construirRig(cena, mat, q);
  await pausa();
  const gSom = construirSom(cena, mat);
  const gOperacao = construirOperacao(cena, mat);
  await pausa();
  const gLaterais = construirLaterais(cena, mat, q);
  await pausa();
  const plateia = construirPlateia(cena, mat, q.plateia, sala.grupo);
  await pausa();
  // lotes: peças estáticas fundidas por material (mesma cena, muito menos chamadas de desenho)
  const lotes = [];
  for (const g of [sala.grupo, rig.grupo, gSom, gOperacao, gLaterais]) { lotes.push(consolidar(g)); await pausa(); }
  cena.traverse((o) => { if (o.isMesh && !o.material.transparent && o.material.type === 'MeshStandardMaterial') o.receiveShadow = true; });
  sombraForaDoPalco();

  await pausa();
  const camera = criarCamera(mobile);
  camera.cam.layers.enable(1);              // camada 1: plateia (fora do reflexo, da captura de ambiente e das sombras)
  camera.redimensionar(tamanho.w, tamanho.h);

  /* ---------- telão principal e painéis ---------- */
  const formacao = criarFormacao(sala.led, SALA.led.largura, SALA.led.altura, q, sala.ledMat);
  formacao.textura.catch(() => { if (window.console) console.warn('[T&C hero 3D] logo não carregada; o telão segue com o fundo.'); });
  const progFotos = programacao(sala.lateralMats[0], estatico ? [] : fotos, (foto) => {
    if (window.TCM && window.TCM.heroCredito) window.TCM.heroCredito(foto);
  });
  const progGraf = programacao(sala.lateralMats[1], [], null);
  const forma = { atual: 0 };
  const corAzul = new THREE.Color(COR.blue).lerp(new THREE.Color(COR.blue2), 0.35), corLogo = new THREE.Color(0xbcd0ff);
  const baseLed = sala.ledMat.uniforms.uIntensidade.value;
  const lateralMats = sala.lateralMats;

  /* ---------- pós-processamento (bloom) ---------- */
  let composer = null, bloom = null;
  function montarComposer() {
    if (!din.bloom || composer) return;
    const t = new THREE.Vector2(); renderer.getSize(t);
    const rt = new THREE.WebGLRenderTarget(t.x, t.y, { type: THREE.HalfFloatType, samples: amostrasMSAA });
    composer = new EffectComposer(renderer, rt);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(t.x, t.y);
    composer.addPass(new RenderPass(cena, camera.cam));
    // saneamento HDR: descarta NaN e limita picos (> 64) antes do bloom
    composer.addPass(new ShaderPass({
      uniforms: { tDiffuse: { value: null } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); c.rgb = (c.r == c.r && c.g == c.g && c.b == c.b) ? min(c.rgb, vec3(64.0)) : vec3(0.0); gl_FragColor = c; }'
    }));
    bloom = new UnrealBloomPass(new THREE.Vector2(t.x / 2, t.y / 2), 0.42, 0.55, 0.92);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
  }
  function desmontarComposer() {
    if (!composer) return;
    composer.passes.forEach((p) => p.dispose && p.dispose());
    composer.dispose(); composer = null; bloom = null;   // libera os dois buffers do composer na GPU
  }
  montarComposer();
  marca('cena-montada');
  await pausa();

  /* ---------- tamanho: aplicado no início do quadro seguinte (sem quadro vazio = sem piscar) ---------- */
  let redimPendente = false, tRedim = 0;
  function aplicarTamanho() {
    redimPendente = false;
    const { w, h } = medirMoldura();
    const pr = pixelRatio();
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    camera.redimensionar(w, h);
    if (composer) { composer.setPixelRatio(pr); composer.setSize(w, h); }
    // a imagem refletida é desfocada pela rugosidade do piso: não precisa da densidade de tela retina
    if (sala.refletor) {
      const prRef = Math.min(pr, 1.25);
      sala.ajustarReflexo(w * pr, h * pr, din.reflexo, w * prRef, h * prRef);
    }
  }
  function agendarTamanho() { redimPendente = true; pedir(); }
  // Safari/Chrome no celular: a barra de endereço muda só a altura durante a rolagem — espera ela assentar
  const ro = new ResizeObserver((es) => {
    const r = es[0].contentRect, w = Math.round(r.width), h = Math.round(r.height);
    if (w === tamanho.w && h === tamanho.h) return;
    clearTimeout(tRedim);
    if (perfil.toque && w === tamanho.w && Math.abs(h - tamanho.h) < tamanho.h * 0.2) tRedim = setTimeout(agendarTamanho, 300);
    else agendarTamanho();
  });
  ro.observe(moldura);
  limpar.push(() => { ro.disconnect(); clearTimeout(tRedim); });

  /* ---------- olhar com o cursor (desktop) ---------- */
  if (!mobile && matchMedia('(hover: hover) and (pointer: fine)').matches && CAMERA.desktop.olhar.x) {
    const stage = moldura.closest('.stage');
    ouvir(stage, 'pointermove', (e) => camera.definirOlhar((e.clientX / innerWidth - 0.5) * 2, -(e.clientY / innerHeight - 0.5) * 2), { passive: true });
    ouvir(stage, 'pointerleave', () => camera.definirOlhar(0, 0));
  }

  /* ---------- intensidade geral (abertura: luzes sobem de forma gradual) ---------- */
  const emissivos = ['fitaAzul', 'fitaAzulSuave', 'fitaBranca', 'lente', 'lenteAzul', 'halo', 'haloAzul', 'lavagemAzul', 'lavagemBranca'].map((k) => ({ m: mat[k], c: mat[k].color.clone() }));
  const emissivosPbr = ['lenteVidro', 'lenteVidroAzul', 'lenteApagada'].map((k) => ({ m: mat[k], i: mat[k].emissiveIntensity }));
  const baseLuzes = [];
  cena.traverse((o) => { if (o.isLight) baseLuzes.push({ l: o, i: o.intensity }); });
  let luzMestre = 1;
  function mestre(k) {
    luzMestre = k;
    emissivos.forEach((e) => e.m.color.copy(e.c).multiplyScalar(k));
    emissivosPbr.forEach((e) => { e.m.emissiveIntensity = e.i * k; });
    baseLuzes.forEach((b) => { b.l.intensity = b.i * k; });
    sala.ledMat.uniforms.uLuz.value = 0.35 + 0.65 * k;
    sala.lateralMats.forEach((m) => { m.uniforms.uLuz.value = 0.25 + 0.75 * k; });
    rig.mestre.valor = k;
  }

  /* ---------- laço ---------- */
  let raf = 0, visivel = true, ultimo = performance.now(), tempo = estatico ? 14 : 0, introIni = -1;
  let primeiro = true, morto = false, perdido = false, compilado = false, ambientePendente = false, ambientePronto = false, aquecido = false, sobDemanda = false;
  const intro = { ativa: !estatico, dur: CAMERA.intro.duracao };
  camera.estado.recuo = intro.ativa ? CAMERA.intro.recuo : 0;
  if (intro.ativa) mestre(0.45); else mestre(1);
  const corArea = new THREE.Color();
  const areaBase = area.intensity;
  const intervaloMin = 1000 / q.fpsTeto - 4;          // limite de quadros (folga de 4 ms para não perder vsync)

  /* Reflexos de ambiente gerados da própria sala (PMREM da cena real, capturado uma vez). */
  function gerarAmbiente() {
    const k = luzMestre;
    if (k !== 1) { mestre(1); rig.atualizar(tempo); }
    const espelho = sala.refletor, visEspelho = espelho ? espelho.visible : false;
    if (espelho) espelho.visible = false;
    const P = AMBIENTE.sonda;
    cena.position.set(-P[0], -P[1], -P[2]); cena.updateMatrixWorld(true);
    renderer.shadowMap.needsUpdate = true;
    const pm = new THREE.PMREMGenerator(renderer);
    const rt = pm.fromScene(cena, AMBIENTE.sigma, 0.1, 80);
    pm.dispose();
    cena.position.set(0, 0, 0); cena.updateMatrixWorld(true);
    renderer.shadowMap.needsUpdate = true;
    if (espelho) espelho.visible = visEspelho;
    const antigo = cena.environment;
    cena.environment = guardar(rt).texture;
    cena.environmentIntensity = AMBIENTE.intensidade;
    if (antigo) antigo.dispose();
    if (k !== 1) { mestre(k); rig.atualizar(tempo); }
  }

  function quadro(agora) {
    raf = 0;
    if (morto || perdido || !compilado) return;
    // desktop: o reflexo de ambiente (PMREM) é gerado num quadro só dele, antes do primeiro quadro visível
    if (primeiro && escalonar && !ambientePronto) {
      marca('ambiente-ini'); try { gerarAmbiente(); } catch (e) { /* mantém o ambiente simplificado */ } marca('ambiente-fim');
      ambientePronto = true; pedir(); return;
    }
    // limite de quadros do nível (ex.: 30 fps no low; 60 fps em telas de 120 Hz)
    if (!primeiro && !estatico && agora - ultimo < intervaloMin) { if (visivel) pedir(); return; }
    const dtReal = agora - ultimo;
    const dt = Math.min(0.1, dtReal / 1000); ultimo = agora;
    if (!estatico) tempo += dt;
    if (redimPendente) aplicarTamanho();

    // abertura: a aproximação começa no primeiro quadro visível (não durante a compilação)
    if (primeiro && introIni >= 0) introIni = agora;
    if (intro.ativa && introIni >= 0) {
      const x = Math.min(1, (agora - introIni) / intro.dur);
      camera.estado.recuo = CAMERA.intro.recuo * (1 - easeOut(x));
      mestre(0.45 + 0.55 * easeOut(Math.min(1, x * 1.25)));
      if (x >= 1) intro.ativa = false;
    }

    const tA = performance.now();
    const p = window.TCM && typeof window.TCM.heroP === 'number' ? window.TCM.heroP : 0;
    camera.definirRolagem(estatico ? estatico.p : p);
    camera.atualizar(dt, primeiro || estatico);
    plateia.atualizar(camera.cam.position);

    if (!estatico) { progFotos.atualizar(tempo, dt); progGraf.atualizar(tempo + 3, dt); }
    rig.atualizar(tempo);

    const pf = estatico ? estatico.p : p;
    const alvoF = THREE.MathUtils.clamp((pf - FORMACAO.inicio) / (FORMACAO.fim - FORMACAO.inicio), 0, 1);
    forma.atual = (primeiro || estatico) ? alvoF : forma.atual + (alvoF - forma.atual) * (1 - Math.exp(-dt * FORMACAO.amortecimento));
    if (Math.abs(alvoF - forma.atual) < 1e-4) forma.atual = alvoF;
    formacao.atualizar(forma.atual, tempo);

    const u = sala.ledMat.uniforms; u.uTime.value = tempo;
    u.uIntensidade.value = baseLed * (1 + 0.1 * forma.atual);
    for (let i = 0; i < lateralMats.length; i++) lateralMats[i].uniforms.uTime.value = tempo * 0.9 + i * 7;
    area.color.copy(corArea.copy(corAzul).lerp(corLogo, forma.atual * 0.45));
    area.intensity = areaBase * luzMestre * (1 + 0.3 * forma.atual);

    if ((primeiro && !ambientePronto) || ambientePendente) { ambientePendente = false; marca('ambiente-ini'); try { gerarAmbiente(); } catch (e) { /* mantém o ambiente simplificado */ } marca('ambiente-fim'); }
    const tR = performance.now();
    renderer.info.reset();
    cronoGPU.inicio();
    if (composer) composer.render(); else renderer.render(cena, camera.cam);
    cronoGPU.fim();
    const tF = performance.now();
    perf.atual += tR - tA; perf.render += tF - tR; perf.n++;
    if (perf.n >= 60) { perf.mAtual = perf.atual / perf.n; perf.mRender = perf.render / perf.n; perf.atual = perf.render = perf.n = 0; }

    // desktop: um quadro de aquecimento ainda invisível (mapa de sombra, reflexo do piso e alocações de primeira vez)
    // separa esse custo do quadro em que a cena aparece
    if (primeiro && escalonar && !aquecido) { aquecido = true; marca('aquecimento'); pedir(); return; }
    if (primeiro) {
      primeiro = false;
      marca('primeiro-quadro');
      gov.aquecer(agora, 3000);
      canvas.classList.add('is-on');
      html.classList.add('h3d-on');
      avisar('tc:hero3d-pronto');
      if (estatico) html.dataset.hero3d = 'pronto';
    } else if (!estatico) gov.medir(agora, dtReal);
    if (visivel && !estatico && (!sobDemanda || emMovimento())) pedir();
  }
  // modo sob demanda: só há quadro novo enquanto câmera, logo ou abertura estão mudando
  function emMovimento() {
    const e = camera.estado;
    return intro.ativa || redimPendente || Math.abs(e.alvo - e.atual) > 1e-4 || Math.abs(e.olharAlvoX - e.olharX) > 1e-3 ||
      Math.abs(e.olharAlvoY - e.olharY) > 1e-3 || formaPendente();
  }
  function formaPendente() {
    const p = window.TCM && typeof window.TCM.heroP === 'number' ? window.TCM.heroP : 0;
    const alvoF = THREE.MathUtils.clamp((p - FORMACAO.inicio) / (FORMACAO.fim - FORMACAO.inicio), 0, 1);
    return Math.abs(alvoF - forma.atual) > 1e-4;
  }
  ouvir(window, 'scroll', () => { if (sobDemanda && visivel) pedir(); }, { passive: true });
  function pedir() { if (!raf && !morto && !perdido) raf = requestAnimationFrame(quadro); }
  const perf = { atual: 0, render: 0, n: 0, mAtual: 0, mRender: 0 };
  if (/[?&]perf/.test(location.search)) window.TCHero3DDebug = { cena, renderer, camera, sala, din, WebGLRenderTarget: THREE.WebGLRenderTarget, get composer() { return composer; }, pausar(v) { morto = v; if (!v) pedir(); } };

  /*
   * CRONÔMETRO DA GPU (EXT_disjoint_timer_query_webgl2, quando o navegador oferece):
   * mede quanto a GPU leva para desenhar cada quadro, sem esperar por ela (consultas lidas 2–3 quadros depois).
   */
  const cronoGPU = (() => {
    const gl = renderer.getContext();
    let ext = null;
    try { ext = renderer.extensions.has('EXT_disjoint_timer_query_webgl2') ? renderer.extensions.get('EXT_disjoint_timer_query_webgl2') : null; } catch (e) { ext = null; }
    const livres = [], pendentes = [];
    let ativa = null;
    const c = { ok: !!ext, soma: 0, n: 0,
      inicio() {
        if (!ext || ativa || perdido) return;
        const q = livres.pop() || gl.createQuery();
        gl.beginQuery(ext.TIME_ELAPSED_EXT, q); ativa = q;
      },
      fim() {
        if (!ativa) return;
        gl.endQuery(ext.TIME_ELAPSED_EXT); pendentes.push(ativa); ativa = null;
        while (pendentes.length) {
          const q = pendentes[0];
          if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) break;
          pendentes.shift();
          if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) { c.soma += gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; c.n++; }
          livres.push(q);
        }
        if (pendentes.length > 6) livres.push(pendentes.shift());   // GPU muito atrasada: descarta a mais antiga
      },
      ler() { const m = c.n ? c.soma / c.n : -1; c.soma = 0; c.n = 0; return m; },
      reiniciar() { livres.length = 0; pendentes.length = 0; ativa = null; c.soma = 0; c.n = 0; }
    };
    return c;
  })();

  /*
   * CONTROLADOR DE ESTABILIDADE — decide pelo tempo real de cada quadro:
   *  - orçamento do quadro = 1000 / fpsTeto do nível (16,7 ms ou 33,3 ms);
   *  - custo medido = tempo de GPU (cronômetro) quando existe; senão, o intervalo real entre quadros;
   *  - janelas de 1 s; 2 janelas acima de 85% do orçamento (ou abaixo do fpsMin) → desce um degrau;
   *    1 janela muito ruim (< 60% do fpsMin) → desce na hora;
   *  - folga (custo < 55% do orçamento e fps no teto) por N janelas → sobe um degrau
   *    (N começa em 4 s e dobra, até 32 s, se a subida precisar ser desfeita — sem oscilação);
   *  - 1,5 s de estabilização sem medir depois de cada ajuste.
   * Degraus: resolução interna em 4 patamares fixos (100/85/72/60% do teto — poucos realocamentos de buffer)
   * e só depois efeitos secundários (bloom → reflexo → partículas da logo → sombras).
   */
  const PATAMARES = [1, 0.85, 0.72, 0.6];
  // efeitos secundários saem ANTES da nitidez (reflexo → bloom → sombras); a logo (partículas) nunca é reduzida
  const efeitos = [
    { ok: () => sala.refletor && din.reflexo > 0.3, faz: () => { din.reflexo = 0.3; }, desfaz: () => { din.reflexo = q.reflexo; } },
    { ok: () => din.bloom, faz: () => { din.bloom = false; desmontarComposer(); }, desfaz: () => { din.bloom = true; montarComposer(); } },
    { ok: () => din.sombras && chave.castShadow, faz: () => { din.sombras = false; chave.castShadow = false; renderer.shadowMap.needsUpdate = true; }, desfaz: () => { din.sombras = true; chave.castShadow = true; renderer.shadowMap.needsUpdate = true; } }
  ];
  const chave = rig.luzes.find((l) => l.castShadow) || { castShadow: false };
  const cortes = [];
  const orcamento = 1000 / q.fpsTeto;
  const gov = {
    ini: 0, quadros: 0, ruins: 0, boas: 0, critico: 0, espera: 4, ultimaSubida: -1e9, estavelAte: 0, fps: 0, gpu: -1,
    // estabilização: 3 s depois do primeiro quadro (compilação, envio de texturas e rede ainda disputam o aparelho),
    // 1,5 s depois de cada ajuste — o arranque não derruba mais a resolução à toa
    aquecer(t, ms) { this.estavelAte = t + (ms || 1500); this.ini = t; this.quadros = 0; cronoGPU.ler(); },
    medir(t, dtReal) {
      if (t < this.estavelAte) return;
      if (dtReal > 4000) { this.aquecer(t); return; }          // pausa longa (depurador, aba congelada)
      this.quadros++;
      const janela = t - this.ini;
      if (janela < 1000) return;
      const fps = this.fps = this.quadros * 1000 / janela;
      const gpu = this.gpu = cronoGPU.ler();
      this.ini = t; this.quadros = 0;
      const pesado = fps < q.fpsMin || (gpu > 0 && gpu > orcamento * 0.85);
      const folgado = fps >= Math.max(q.fpsMin + 6, q.fpsTeto * 0.85) && (gpu < 0 || gpu < orcamento * 0.6);
      if (pesado) {
        this.boas = 0; this.ruins++;
        if (this.ruins >= 2 || fps < q.fpsMin * 0.6) {
          this.ruins = 0;
          if (t - this.ultimaSubida < 8000) this.espera = Math.min(32, this.espera * 2);
          if (descer(fps < q.fpsMin * 0.75)) this.aquecer(t);
          // já no mínimo e ainda abaixo de 12 fps (GPU ausente / renderização por CPU):
          // a cena continua 3D, mas passa a desenhar só quando a câmera se move (rolagem, abertura)
          else if (fps < 12 && ++this.critico >= 3 && !sobDemanda) {
            sobDemanda = true;
            if (window.console) console.info('[T&C hero 3D] aparelho sem aceleração gráfica suficiente: renderização sob demanda.');
          }
        }
      } else {
        this.ruins = 0;
        if (folgado) {
          if (++this.boas >= this.espera) { this.boas = 0; if (subir()) { this.ultimaSubida = t; this.aquecer(t); } }
        } else this.boas = 0;
      }
    }
  };
  const patamar = () => PATAMARES.indexOf(din.escala);
  function descer(severo) {
    const efeito = efeitos.find((x) => x.ok());
    const i = patamar(), proximo = PATAMARES[i + 1];
    // só conta como degrau se a resolução de fato cair (o piso de 1080 px pode segurá-la)
    const podeEscala = proximo !== undefined && proximo >= q.escalaMin - 1e-6 && pixelRatioCom(proximo) < pixelRatio() - 0.01;
    if (efeito) { efeito.faz(); cortes.push(efeito); agendarTamanho(); return true; }
    if (podeEscala) { din.escala = proximo; agendarTamanho(); return true; }
    return false;                                              // já no mínimo do nível: mantém estável
  }
  function subir() {
    const i = patamar();                                       // nitidez volta primeiro, efeitos depois
    if (i > 0) { din.escala = PATAMARES[i - 1]; agendarTamanho(); return true; }
    const e = cortes.pop();
    if (e) { e.desfaz(); agendarTamanho(); return true; }
    return false;
  }

  /* ---------- só renderiza com o Hero visível e a aba ativa ---------- */
  function retomar() { ultimo = performance.now(); gov.aquecer(ultimo); pedir(); }
  const io = new IntersectionObserver((es) => {
    const v = es[0].isIntersecting && !document.hidden;
    if (v === visivel) return;
    visivel = v;
    if (visivel) retomar(); else if (raf) { cancelAnimationFrame(raf); raf = 0; }
  });
  io.observe(moldura); limpar.push(() => io.disconnect());
  ouvir(document, 'visibilitychange', () => {
    visivel = !document.hidden;
    if (visivel) retomar(); else if (raf) { cancelAnimationFrame(raf); raf = 0; }
  });

  /* ---------- perda de contexto WebGL: recupera em vez de abandonar a cena ----------
     O three.js recria o estado da GPU no "restored"; aqui a cena volta com um degrau de qualidade
     a menos, o ambiente é recapturado e as sombras recalculadas. Só desiste se o navegador
     não devolver o contexto (incompatibilidade real). */
  let perdas = 0, tPerda = 0;
  ouvir(canvas, 'webglcontextlost', (e) => {
    e.preventDefault();
    perdido = true; perdas++;
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    clearTimeout(tPerda);
    tPerda = setTimeout(() => { if (perdido) falhar('contexto WebGL não restaurado'); }, 8000);
  });
  ouvir(canvas, 'webglcontextrestored', () => {
    clearTimeout(tPerda);
    perdido = false;
    if (perdas >= 4) { falhar('contexto WebGL instável'); return; }
    cronoGPU.reiniciar();
    desmontarComposer();
    descer(true);
    montarComposer();
    renderer.shadowMap.needsUpdate = true;
    ambientePendente = true;
    redimPendente = true;
    retomar();
  });
  limpar.push(() => clearTimeout(tPerda));

  function comecarIntro() { if (introIni < 0) introIni = performance.now(); pedir(); }

  function falhar(motivo) {
    if (morto) return;
    destruir();
    html.classList.remove('h3d', 'h3d-on');
    avisar('tc:hero3d-falhou', motivo);
  }
  function destruir() {
    morto = true;
    if (raf) cancelAnimationFrame(raf);
    limpar.forEach((f) => f());
    desmontarComposer();
    descartar();
    renderer.dispose();
    renderer.forceContextLoss && renderer.forceContextLoss();
    canvas.remove();
  }

  /* Texturas carregadas depois (fotos do painel lateral): decodificadas fora da thread principal (img.decode)
     e enviadas à GPU assim que chegam — e não no quadro em que a foto aparece (era um engasgo visível). */
  window.__tcTex = (t) => {
    const im = t.image;
    const enviar = () => { if (!morto && !perdido) { try { renderer.initTexture(t); } catch (e) { /* envia no uso */ } } };
    if (im && typeof im.decode === 'function') im.decode().then(enviar, enviar); else setTimeout(enviar, 0);
  };
  limpar.push(() => { window.__tcTex = null; });

  // a tela entra por trás da sombra do Hero (a interface fica por cima, separada da cena)
  const sombra = moldura.querySelector('.stage__shade');
  moldura.insertBefore(canvas, sombra);
  // shaders compilados sem travar a página (KHR_parallel_shader_compile quando existe);
  // enquanto isso a imagem do Hero continua na tela
  const iniciarLaco = () => { if (compilado) return; compilado = true; marca('shaders-prontos'); ultimo = performance.now(); pedir(); };
  // desktop: texturas enviadas à GPU uma por tarefa (antes iam todas juntas no primeiro quadro)
  if (escalonar) {
    for (const t of texturasDaCena(cena)) { if (morto) break; try { renderer.initTexture(t); } catch (e) { /* envia no uso */ } await pausa(); }
    marca('texturas-enviadas');
  }
  let compilacao = null;
  try {
    if (renderer.compileAsync) {
      const tarefas = [renderer.compileAsync(cena, camera.cam)];
      // desktop: os shaders do bloom (composer) também compilam em paralelo, e não no primeiro quadro visível
      if (escalonar && composer) { const extra = cenaDosPasses(composer); if (extra) tarefas.push(renderer.compileAsync(extra, camera.cam)); }
      compilacao = Promise.all(tarefas);
    }
  } catch (e) { compilacao = null; }
  if (compilacao && compilacao.then) {
    compilacao.then(iniciarLaco, iniciarLaco);
    setTimeout(iniciarLaco, 6000);                             // salvaguarda
  } else {
    try { renderer.compile(cena, camera.cam); } catch (e) { /* compila no primeiro quadro */ }
    iniciarLaco();
  }

  // leitura do estado (testes e depuração)
  const estado = () => ({
    camera: camera.estado.atual, forma: forma.atual, nivel, gpu: perfil.gpu, dpr: renderer.getPixelRatio(), buffer: [canvas.width, canvas.height], escala: din.escala,
    fps: Math.round(gov.fps), gpuMs: gov.gpu < 0 ? null : +gov.gpu.toFixed(2), cronometroGPU: cronoGPU.ok, sobDemanda, cortes: cortes.length, bloom: !!composer, msaa: composer ? amostrasMSAA : 'canvas',
    chamadas: renderer.info.render.calls, triangulos: renderer.info.render.triangles,
    texturas: renderer.info.memory.textures, geometrias: renderer.info.memory.geometries, programas: renderer.info.programs.length,
    lotes: lotes.map((l) => l.antes + '→' + l.depois).join(' '),
    cadeiras: plateia.total, perdas, msAtualizar: +perf.mAtual.toFixed(2), msRender: +perf.mRender.toFixed(2)
  });
  return { comecarIntro, destruir, falhar, estado };
}
