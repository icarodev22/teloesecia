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

function nivelInicial(mobile) {
  // o nível depende do APARELHO, não da orientação: um celular deitado (tela larga) continua celular
  const toque = matchMedia('(hover: none), (pointer: coarse)').matches;
  const ladoMenor = Math.min(screen.width, screen.height);
  if ((toque || mobile) && ladoMenor < 600) return 'baixo';          // celulares, em pé ou deitados
  if (mobile) return 'medio';                                         // tablets no layout móvel
  if (toque || innerWidth <= 1180 || (navigator.hardwareConcurrency || 8) <= 4) return 'medio';
  return 'alto';
}

export function iniciar(opts) {
  const { moldura, fotos, estatico } = opts;
  const mq = matchMedia('(max-width: 860px)');
  const mobile = mq.matches;
  let nivel = nivelInicial(mobile), q = QUALIDADE[nivel];
  const limpar = [];
  const ouvir = (alvo, ev, fn, o) => { alvo.addEventListener(ev, fn, o); limpar.push(() => alvo.removeEventListener(ev, fn, o)); };

  /* ---------- renderer ---------- */
  const canvas = document.createElement('canvas');
  canvas.className = 'stage__gl'; canvas.setAttribute('aria-hidden', 'true');
  // antialias sempre ligado: vale para o caminho sem composer (médio/baixo, ou alto depois de cortar o bloom).
  // Com composer, o MSAA vem do render target próprio (o antialias do canvas não chega aos buffers do composer).
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false, stencil: false });
  renderer.info.autoReset = false;                   // métricas do quadro inteiro (composer faz vários renders)
  ANISO.max = renderer.capabilities.getMaxAnisotropy();
  const amostrasMSAA = Math.min(4, renderer.capabilities.maxSamples || 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = q.sombras;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;      // válido no r170
  renderer.shadowMap.autoUpdate = false;             // sombras só quando algo que projeta sombra muda
  /*
   * Estado dinâmico de qualidade: começa no nível do aparelho e é ajustado em etapas reversíveis
   * (efeitos caros saem antes da resolução; o pixel ratio nunca desce abaixo de 1).
   */
  const din = { bloom: q.bloom, reflexo: q.reflexo, fragmentos: 1, sombras: q.sombras, dprFator: 1 };
  /* Pixel ratio: densidade real da tela, limitada pelo teto do nível e por um orçamento de pixels
     (evita 4K × 2 em monitores grandes); piso de 1 — ou a própria densidade, se a tela for < 1. */
  function dprMax() {
    const dev = devicePixelRatio || 1;
    const r = moldura.getBoundingClientRect();
    const area = Math.max(1, r.width * r.height);
    const porOrcamento = Math.sqrt(q.orcamentoPixels / area);
    const alvo = Math.min(dev, q.dpr, porOrcamento) * din.dprFator;
    return Math.max(Math.min(1, dev), alvo);
  }
  renderer.setPixelRatio(dprMax());
  const sombraForaDoPalco = () => { renderer.shadowMap.needsUpdate = true; };

  const r0 = moldura.getBoundingClientRect();
  renderer.setSize(Math.max(1, r0.width), Math.max(1, r0.height), false);

  /* ---------- cena ---------- */
  const cena = new THREE.Scene();
  const mat = criarMateriais();
  const { area } = construirLuzes(cena, renderer);
  const sala = construirSala(cena, mat, q, renderer);
  const rig = construirRig(cena, mat, q);
  const gSom = construirSom(cena, mat);
  const gOperacao = construirOperacao(cena, mat);
  const gLaterais = construirLaterais(cena, mat, q);
  const plateia = construirPlateia(cena, mat, nivel, sala.grupo);
  // lotes: peças estáticas fundidas por material (mesma cena, muito menos chamadas de desenho)
  const lotes = [sala.grupo, rig.grupo, gSom, gOperacao, gLaterais].map(consolidar);
  // sombras: piso, palco e equipamentos recebem; só o necessário projeta
  cena.traverse((o) => { if (o.isMesh && !o.material.transparent && o.material.type === 'MeshStandardMaterial') o.receiveShadow = true; });
  sombraForaDoPalco();

  const camera = criarCamera(mobile);
  camera.cam.layers.enable(1);              // camada 1: plateia (fora do reflexo, da captura de ambiente e das sombras)
  camera.redimensionar(Math.max(1, r0.width), Math.max(1, r0.height));

  /* ---------- telão principal: formação da logo; painéis verticais: fotos de eventos e gráficos ---------- */
  const formacao = criarFormacao(sala.led, SALA.led.largura, SALA.led.altura, q, sala.ledMat);
  formacao.textura.catch(() => { if (window.console) console.warn('[T&C hero 3D] logo não carregada; o telão segue com o fundo.'); });
  const progFotos = programacao(sala.lateralMats[0], estatico ? [] : fotos, (foto) => {
    if (window.TCM && window.TCM.heroCredito) window.TCM.heroCredito(foto);
  });
  const progGraf = programacao(sala.lateralMats[1], [], null);
  const forma = { atual: 0 };
  const corAzul = new THREE.Color(COR.blue).lerp(new THREE.Color(COR.blue2), 0.35), corLogo = new THREE.Color(0xbcd0ff);
  const baseLed = sala.ledMat.uniforms.uIntensidade.value;

  /* ---------- pós-processamento (nível alto) ----------
     RenderPass → bloom → [SMAA] → OutputPass. O render target do composer é HalfFloat com MSAA
     (samples 4): resolve o serrilhado da geometria. O SMAA foi testado e não compensou (ver README). */
  let composer = null, bloom = null, rtComposer = null;
  function montarComposer() {
    if (!din.bloom || composer) return;
    const t = new THREE.Vector2(); renderer.getSize(t);
    rtComposer = new THREE.WebGLRenderTarget(t.x, t.y, { type: THREE.HalfFloatType, samples: amostrasMSAA });
    composer = new EffectComposer(renderer, rtComposer);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(t.x, t.y);
    composer.addPass(new RenderPass(cena, camera.cam));
    // saneamento HDR: descarta NaN e limita picos (> 64) antes do bloom, que os espalharia como manchas
    composer.addPass(new ShaderPass({
      uniforms: { tDiffuse: { value: null } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); c.rgb = (c.r == c.r && c.g == c.g && c.b == c.b) ? min(c.rgb, vec3(64.0)) : vec3(0.0); gl_FragColor = c; }'
    }));
    bloom = new UnrealBloomPass(new THREE.Vector2(t.x / 2, t.y / 2), 0.42, 0.55, 0.92);
    composer.addPass(bloom);
    // SMAA: testado e dispensado (ver README); para reativar, importe SMAAPass e adicione aqui:
    // composer.addPass(new SMAAPass(t.x * renderer.getPixelRatio(), t.y * renderer.getPixelRatio()));  — r170 exige largura e altura
    composer.addPass(new OutputPass());
  }
  function desmontarComposer() {
    if (!composer) return;
    composer.passes.forEach((p) => p.dispose && p.dispose());
    composer.dispose(); composer = null; bloom = null;
    rtComposer = null;              // o composer libera os seus dois buffers (o original e o clone)
  }
  montarComposer();

  /* ---------- tamanho ---------- */
  function redimensionar() {
    const r = moldura.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    renderer.setPixelRatio(dprMax());
    renderer.setSize(w, h, false);
    camera.redimensionar(w, h);
    if (composer) { composer.setPixelRatio(dprMax()); composer.setSize(w, h); }
    // a imagem refletida é desfocada pela rugosidade do piso: não precisa da densidade de tela retina
    if (sala.refletor) {
      const pr = renderer.getPixelRatio(), prRef = Math.min(pr, 1.25);
      sala.ajustarReflexo(w * pr, h * pr, din.reflexo, w * prRef, h * prRef);
    }
    pedir();
  }
  const ro = new ResizeObserver(redimensionar); ro.observe(moldura);
  limpar.push(() => ro.disconnect());

  /* ---------- olhar com o cursor (desktop) ---------- */
  if (!mobile && matchMedia('(hover: hover) and (pointer: fine)').matches && CAMERA.desktop.olhar.x) {
    const stage = moldura.closest('.stage');
    ouvir(stage, 'pointermove', (e) => camera.definirOlhar((e.clientX / innerWidth - 0.5) * 2, -(e.clientY / innerHeight - 0.5) * 2));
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
  let amostras = 0, soma = 0, primeiro = true, morto = false;
  const intro = { ativa: !estatico, dur: CAMERA.intro.duracao };
  camera.estado.recuo = intro.ativa ? CAMERA.intro.recuo : 0;
  if (intro.ativa) mestre(0.45); else mestre(1);
  const corArea = new THREE.Color();
  const areaBase = area.intensity;

  /*
   * Reflexos de ambiente gerados da PRÓPRIA SALA (uma vez, no primeiro quadro):
   * o PMREM do r170 captura a cena real — telão, paredes iluminadas, sancas, treliças, feixes —
   * a partir de um ponto no meio da sala, e os metais passam a refletir o que existe ali.
   * O fromScene do r170 captura a partir da origem: a cena é deslocada durante a captura.
   * O espelho do piso fica oculto (não precisa entrar no reflexo e evita renders recursivos).
   */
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
    if (morto) return;
    const dt = Math.min(0.1, (agora - ultimo) / 1000); ultimo = agora;
    if (!estatico) tempo += dt;

    // abertura: aproximação discreta + luzes subindo
    if (intro.ativa && introIni >= 0) {
      const x = Math.min(1, (agora - introIni) / intro.dur);
      camera.estado.recuo = CAMERA.intro.recuo * (1 - easeOut(x));
      mestre(0.45 + 0.55 * easeOut(Math.min(1, x * 1.25)));
      if (x >= 1) intro.ativa = false;
    }

    const p = window.TCM && typeof window.TCM.heroP === 'number' ? window.TCM.heroP : 0;
    camera.definirRolagem(estatico ? estatico.p : p);
    camera.atualizar(dt, primeiro || estatico);
    plateia.atualizar(camera.cam.position);

    if (!estatico) { progFotos.atualizar(tempo, dt); progGraf.atualizar(tempo + 3, dt); }
    rig.atualizar(tempo);

    // formação da logo: vinculada à rolagem (com amortecimento próprio), reversível
    const pf = estatico ? estatico.p : p;
    const alvoF = THREE.MathUtils.clamp((pf - FORMACAO.inicio) / (FORMACAO.fim - FORMACAO.inicio), 0, 1);
    forma.atual = (primeiro || estatico) ? alvoF : forma.atual + (alvoF - forma.atual) * (1 - Math.exp(-dt * FORMACAO.amortecimento));
    if (Math.abs(alvoF - forma.atual) < 1e-4) forma.atual = alvoF;
    formacao.atualizar(forma.atual, tempo);

    const u = sala.ledMat.uniforms; u.uTime.value = tempo;
    u.uIntensidade.value = baseLed * (1 + 0.1 * forma.atual);
    sala.lateralMats.forEach((m, i) => { m.uniforms.uTime.value = tempo * 0.9 + i * 7; });
    // a luz do telão sobre a sala clareia conforme a logo branca se forma
    area.color.copy(corArea.copy(corAzul).lerp(corLogo, forma.atual * 0.45));
    area.intensity = areaBase * luzMestre * (1 + 0.3 * forma.atual);

    if (primeiro) { try { gerarAmbiente(); } catch (e) { /* mantém o ambiente simplificado */ } }
    renderer.info.reset();
    if (composer) composer.render(); else renderer.render(cena, camera.cam);

    if (primeiro) {
      primeiro = false;
      canvas.classList.add('is-on');
      html.classList.add('h3d-on');
      avisar('tc:hero3d-pronto');
      if (estatico) html.dataset.hero3d = 'pronto';
    }

    // qualidade adaptativa: < 28 fps troca pela imagem; < 50 fps corta uma etapa (sem devolver, para não oscilar)
    if (!estatico && agora - (introIni > 0 ? introIni : agora) > 800) {
      soma += dt; amostras++;
      if (amostras >= 30 || soma >= 1) {
        const media = soma / amostras; soma = 0; amostras = 0;
        if (media > 1 / 28) { falhar('desempenho'); return; }   // muito lento: troca direto pela imagem
        if (media > 1 / 50) { folga = 0; degradar(); }
        else if (false && cortes.length) { folga += 90; if (folga >= 300) { folga = 0; restaurar(); } }
        else folga = 0;
      }
    }
    if (visivel && !estatico) pedir();
  }
  function pedir() { if (!raf && !morto) raf = requestAnimationFrame(quadro); }

  /* Degradação em etapas reversíveis, nesta ordem: bloom → reflexo → fragmentos → sombras → pixel ratio (piso 1). */
  const cortes = [];
  let folga = 0;
  const etapas = [
    { ok: () => din.bloom, faz: () => { din.bloom = false; desmontarComposer(); }, desfaz: () => { din.bloom = true; montarComposer(); } },
    { ok: () => sala.refletor && din.reflexo > 0.4, faz: () => { din.reflexo = 0.4; }, desfaz: () => { din.reflexo = q.reflexo; } },
    { ok: () => sala.refletor && din.reflexo > 0.3, faz: () => { din.reflexo = 0.3; }, desfaz: () => { din.reflexo = 0.4; } },
    { ok: () => din.fragmentos > 0.6, faz: () => { din.fragmentos = 0.6; formacao.quantidade(0.6); }, desfaz: () => { din.fragmentos = 1; formacao.quantidade(1); } },
    { ok: () => din.sombras && chave.castShadow, faz: () => { din.sombras = false; chave.castShadow = false; }, desfaz: () => { din.sombras = true; chave.castShadow = true; renderer.shadowMap.needsUpdate = true; } },
    { ok: () => dprMax() > 1.001, faz: () => { din.dprFator = Math.max(0.25, din.dprFator - 0.125); }, desfaz: () => { din.dprFator = Math.min(1, din.dprFator + 0.125); } }
  ];
  const chave = rig.luzes.find((l) => l.castShadow) || { castShadow: false };
  function degradar() {
    const e = etapas.find((x) => x.ok());
    if (!e) { falhar('desempenho'); return; }   // nada mais a cortar: troca pela imagem estática
    e.faz(); cortes.push(e); redimensionar();
  }
  function restaurar() {
    const e = cortes.pop();
    if (e) { e.desfaz(); redimensionar(); }
  }

  /* ---------- só renderiza com o Hero visível e a aba ativa ---------- */
  const io = new IntersectionObserver((es) => { visivel = es[0].isIntersecting && !document.hidden; if (visivel) { ultimo = performance.now(); pedir(); } });
  io.observe(moldura); limpar.push(() => io.disconnect());
  ouvir(document, 'visibilitychange', () => { visivel = !document.hidden; if (visivel) { ultimo = performance.now(); pedir(); } });
  ouvir(canvas, 'webglcontextlost', (e) => { e.preventDefault(); falhar('contexto WebGL perdido'); });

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

  // a tela entra por trás da sombra do Hero (a interface fica por cima, separada da cena)
  const sombra = moldura.querySelector('.stage__shade');
  moldura.insertBefore(canvas, sombra);
  try { renderer.compile(cena, camera.cam); } catch (e) { /* compila no primeiro quadro */ }
  pedir();

  // leitura do estado (testes e depuração): progresso da câmera e da formação da logo
  const estado = () => ({
    camera: camera.estado.atual, forma: forma.atual, nivel, dpr: renderer.getPixelRatio(), cortes: cortes.length, msaa: composer ? amostrasMSAA : 'canvas',
    chamadas: renderer.info.render.calls, triangulos: renderer.info.render.triangles,
    texturas: renderer.info.memory.textures, geometrias: renderer.info.memory.geometries, programas: renderer.info.programs.length,
    lotes: lotes.map((l) => l.antes + '→' + l.depois).join(' '),
    cadeiras: plateia.total
  });
  return { comecarIntro, destruir, falhar, estado };
}
