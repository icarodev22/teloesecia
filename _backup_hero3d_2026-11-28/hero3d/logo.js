/*
 * FORMAÇÃO DA LOGO NO PAINEL DE LED
 *
 * Fonte de verdade: assets/identidade/tc-assinatura-branca.png (arquivo oficial do site).
 * - A máscara (canal alfa) da logo define as posições finais dos fragmentos: cada fragmento
 *   termina numa célula da grade que cobre o desenho original.
 * - Os fragmentos (blocos, linhas e partículas) são um único InstancedBufferGeometry;
 *   a posição de cada um é calculada na GPU a partir do progresso (uForma), sem trabalho por frame na CPU.
 * - A logo nítida, exatamente igual ao arquivo, é desenhada pelo shader do próprio painel (led.js),
 *   bloco a bloco, enquanto os fragmentos se encaixam; no fim os fragmentos se dissolvem nela.
 * Tudo é filho do painel: a logo é exibida pelo LED, com a perspectiva da cena.
 */
import * as THREE from 'three';
import { FORMACAO, COR } from './config.js';
import { guardar } from './materiais.js';
import { rnd } from './texturas.js';
import { LOGO_DADOS } from './logo-dados.js';

const vert = /* glsl */`
  attribute vec2 aFim;      // posição final no painel (m)
  attribute vec3 aIni;      // posição inicial (m); z = profundidade à frente do painel
  attribute vec4 aVar;      // x: atraso, y: tamanho, z: brilho, w: tipo (0 bloco, 1 linha, 2 partícula)
  uniform float uForma, uTempo, uTamFim;
  varying float vA, vTipo, vE;
  varying vec2 vQ;
  varying vec3 vCor;
  uniform vec3 cRoyal, cEletrico, cBranco;
  void main() {
    float d = aVar.x;
    float k = clamp((uForma - d * 0.45) / 0.4, 0.0, 1.0);
    float e = k * k * k * (k * (k * 6.0 - 15.0) + 10.0);                 // suave nas pontas
    // deriva lenta enquanto disperso (cada fragmento com fase e amplitude próprias)
    vec3 ini = aIni + vec3(sin(uTempo * (0.18 + d * 0.2) + d * 40.0) * 0.18, cos(uTempo * (0.15 + d * 0.17) + d * 31.0) * 0.12, 0.0);
    vec3 fim = vec3(aFim, 0.015);
    vec3 p = mix(ini, fim, e);
    // trajetória em arco: sai do plano do painel e volta (profundidade), com desvio lateral próprio
    float arco = sin(e * 3.14159);
    vec2 dir = normalize(fim.xy - ini.xy + vec2(1e-4));
    p.xy += vec2(-dir.y, dir.x) * arco * (aVar.y * 6.0 - 0.9);
    p.z += arco * (0.25 + aVar.z * 0.9);
    // forma: linhas longas e partículas pequenas viram blocos do tamanho da célula final
    // módulos de LED: blocos quadrados e retangulares curtos (2:1) — sem traços longos horizontais
    vec2 sz = aVar.w < 0.5 ? vec2(aVar.y) : (aVar.w < 1.5 ? vec2(aVar.y * 1.9, aVar.y) : vec2(aVar.y * 0.55));
    sz = mix(sz, vec2(uTamFim), e);
    vec3 pos = p + vec3(position.xy * sz, 0.0);
    // brilho: cintila disperso, ganha intensidade no deslocamento, dissolve na logo nítida
    float cint = 0.55 + 0.45 * sin(uTempo * (0.8 + aVar.z * 1.6) + d * 70.0);
    float disperso = (0.05 + 0.6 * aVar.z * aVar.z * aVar.z) * cint;     // poucos brilhantes, muitos discretos (respiro)
    float viagem = arco * (0.8 + aVar.z);
    float some = 1.0 - smoothstep(0.82, 0.97, uForma);
    vA = (mix(disperso, 0.6, e) + viagem * 0.45) * some;
    vCor = mix(mix(cRoyal, cEletrico, aVar.z), cBranco, max(e * 0.85, step(1.5, aVar.w) * 0.6));
    vTipo = aVar.w; vE = e; vQ = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;
const frag = /* glsl */`
  varying float vA, vTipo, vE;
  varying vec2 vQ;
  varying vec3 vCor;
  void main() {
    vec2 q = abs(vQ) * 2.0;                              // 0 no centro, 1 na borda
    float m;
    if (vTipo > 1.5 && vE < 0.6) m = pow(max(0.0, 1.0 - length(vQ) * 2.0), 2.2);          // partícula
    else {
      // módulo de LED: moldura escura fina + matriz 3×3 de pixels com borda suave (filtrada por derivadas)
      float borda = (1.0 - smoothstep(0.8, 0.92, q.x)) * (1.0 - smoothstep(0.8, 0.92, q.y));
      vec2 pg = (vQ + 0.5) * 3.0, pf = abs(fract(pg) - 0.5);
      float fw = max(fwidth(pg.x), fwidth(pg.y));
      float pix = 1.0 - smoothstep(0.3, 0.46, max(pf.x, pf.y));
      m = borda * mix(0.35 + 0.65 * pix, 0.75, smoothstep(0.35, 0.7, fw));   // longe: vira a média (sem moiré)
    }
    float a = vA * m;
    if (a < 0.003) discard;
    gl_FragColor = vec4(vCor * a * 1.6, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/* Amostra a máscara da logo numa grade: devolve as células cheias (coordenadas 0–1) */
function amostrar(img, alvo) {
  const W = 420, H = Math.round(W * img.height / img.width);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0, W, H);
  const a = g.getImageData(0, 0, W, H).data;
  let cheios = 0;
  for (let i = 3; i < a.length; i += 4) if (a[i] > 127) cheios++;
  // tamanho da célula para que o número de células cheias fique próximo do alvo
  const passo = Math.max(1, Math.sqrt(cheios / alvo));
  const cel = [];
  for (let y = passo / 2; y < H; y += passo) for (let x = passo / 2; x < W; x += passo) {
    if (a[(Math.floor(y) * W + Math.floor(x)) * 4 + 3] > 127) cel.push([x / W, y / H]);
  }
  return { cel, passo: passo / W };
}

export function criarFormacao(painel, largura, altura, q, matLed) {
  const F = FORMACAO;
  const lw = F.largura, lh = lw * F.proporcao;                  // logo no painel (m)
  const u = matLed.uniforms;
  u.uLogoRect.value.set(0.5 + F.centro[0] / largura, 0.5 + F.centro[1] / altura, lw / largura, lh / altura);
  const total = Math.round(F.fragmentos * (q.fragmentos || 1));

  const mat = guardar(new THREE.ShaderMaterial({
    vertexShader: vert, fragmentShader: frag,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: {
      uForma: { value: 0 }, uTempo: { value: 0 }, uTamFim: { value: 0.1 },
      cRoyal: { value: new THREE.Color(COR.blue) }, cEletrico: { value: new THREE.Color(COR.blue2) }, cBranco: { value: new THREE.Color(COR.text) }
    }
  }));
  let malha = null;

  const textura = new Promise((ok, falha) => {
    new THREE.TextureLoader().load(LOGO_DADOS, (t) => {   // = F.arquivo, embutido (funciona também em file://)
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true;
      guardar(t);
      u.uLogo.value = t; u.uLogoOk.value = 1;
      const { cel, passo } = amostrar(t.image, total * 0.82);
      mat.uniforms.uTamFim.value = passo * lw * 0.9;
      montar(cel, passo);
      ok(t);
    }, undefined, falha);
  });

  function montar(cel, passo) {
    const r = rnd(2026);
    const base = guardar(new THREE.PlaneGeometry(1, 1));
    const geo = guardar(new THREE.InstancedBufferGeometry());
    geo.index = base.index; geo.attributes.position = base.attributes.position;
    const fim = new Float32Array(total * 2), ini = new Float32Array(total * 3), vr = new Float32Array(total * 4);
    const cx = F.centro[0], cy = F.centro[1];
    for (let i = 0; i < total; i++) {
      // posição final: uma célula da logo (as excedentes reforçam células já ocupadas, com leve deslocamento)
      const c = cel[i % cel.length], extra = i >= cel.length;
      const jx = extra ? (r() - 0.5) * passo * 0.6 : 0, jy = extra ? (r() - 0.5) * passo * 0.6 : 0;
      fim[i * 2] = cx + (c[0] + jx - 0.5) * lw;
      fim[i * 2 + 1] = cy + (0.5 - c[1] - jy) * lh;
      // posição inicial: faixas horizontais com respiro, espalhadas por todo o painel; parte flutua à frente
      const faixa = Math.floor(r() * 5), yb = -altura * 0.38 + faixa * (altura * 0.19);
      ini[i * 3] = (r() - 0.5) * largura * 0.96;
      ini[i * 3 + 1] = yb + (r() - 0.5) * altura * 0.13;
      ini[i * 3 + 2] = r() < 0.22 ? 0.2 + r() * 1.6 : 0.02 + r() * 0.08;
      // atraso: a construção avança da esquerda para a direita com variação, como um sistema montando o desenho
      const ordem = c[0] * 0.55 + (1 - c[1]) * 0.15 + r() * 0.3;
      const tipo = r() < 0.22 ? 1 : (r() < 0.3 ? 2 : 0);   // 1 = módulo 2:1 (não mais traço horizontal)
      vr[i * 4] = Math.min(1, ordem);
      vr[i * 4 + 1] = 0.035 + r() * 0.09;
      vr[i * 4 + 2] = r();
      vr[i * 4 + 3] = tipo;
    }
    geo.setAttribute('aFim', new THREE.InstancedBufferAttribute(fim, 2));
    geo.setAttribute('aIni', new THREE.InstancedBufferAttribute(ini, 3));
    geo.setAttribute('aVar', new THREE.InstancedBufferAttribute(vr, 4));
    geo.instanceCount = total;
    malha = new THREE.Mesh(geo, mat);
    malha.frustumCulled = false; malha.renderOrder = 3;
    painel.add(malha);
  }

  // progresso (0–1) e tempo: só uniforms por frame
  function atualizar(forma, tempo) {
    mat.uniforms.uForma.value = forma;
    mat.uniforms.uTempo.value = tempo;
    u.uForma.value = forma;
  }
  // fração de fragmentos ativos (degradação de desempenho); não recria atributos
  function quantidade(f) { if (malha) malha.geometry.instanceCount = Math.max(1, Math.round(total * f)); }
  return { atualizar, textura, total, quantidade };
}
