/*
 * ARQUITETURA — piso, paredes, teto, pórtico do painel de LED, painéis laterais e palco.
 */
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { SALA, PISO } from './config.js';
import { guardar, caixa, plano, cilindro, ANISO } from './materiais.js';
import { materialLed } from './led.js';
import { texPiso } from './texturas.js';
import { LOGO_DADOS } from './logo-dados.js';
import { construirArquitetura } from './arquitetura.js';

const W = SALA.largura, H = SALA.altura, X = W / 2;

function malha(geo, mat, x, y, z, pai) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x || 0, y || 0, z || 0);
  if (pai) pai.add(m);
  return m;
}
// instâncias de uma mesma geometria a partir de uma lista de matrizes
function instancias(geo, mat, matrizes, pai, sombra) {
  const im = new THREE.InstancedMesh(geo, mat, matrizes.length);
  matrizes.forEach((mx, i) => im.setMatrixAt(i, mx));
  im.instanceMatrix.needsUpdate = true;
  if (sombra) { im.castShadow = true; im.receiveShadow = true; }
  pai.add(im);
  guardar({ dispose: () => im.dispose() });
  return im;
}
const M4 = (x, y, z, rx, ry, rz, sx, sy, sz) => new THREE.Matrix4().compose(
  new THREE.Vector3(x, y, z),
  new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)),
  new THREE.Vector3(sx || 1, sy || 1, sz || 1)
);
export { M4, instancias, malha };

/* Sombra de contato: retângulo de bordas suaves sob o objeto (sem shadow map); mesmo material para todas,
   então o lote as funde numa única chamada de desenho. */
let matContato = null;
export function sombraContato(pai, x, z, w, d, ry, forca) {
  if (!matContato) {
    const n = 128, c = document.createElement('canvas'); c.width = c.height = n;
    const g = c.getContext('2d'); g.filter = 'blur(14px)'; g.fillStyle = '#000'; g.fillRect(26, 26, n - 52, n - 52);
    const t = guardar(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace;
    matContato = guardar(new THREE.MeshBasicMaterial({ map: t, color: 0x000000, transparent: true, opacity: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  }
  const m = new THREE.Mesh(guardar(new THREE.PlaneGeometry(w * 1.5, d * 1.5).rotateX(-Math.PI / 2)), matContato);
  m.position.set(x, 0.006, z); m.rotation.y = ry || 0; m.renderOrder = 1;
  if (forca !== undefined) m.scale.set(forca, 1, forca);
  pai.add(m);
  return m;
}

export function construirSala(cena, mat, q, renderer) {
  const g = new THREE.Group(); g.name = 'sala'; cena.add(g);
  const prof = SALA.entrada - SALA.fundo, zc = (SALA.entrada + SALA.fundo) / 2;

  /* ---------- PISO: um único material físico (epóxi grafite semibrilhante) ----------
     O Reflector só produz a imagem refletida (não desenha nada: colorWrite desligado). O material
     PBR do piso usa essa imagem no lugar do reflexo de ambiente, e o próprio pipeline do three.js
     aplica Fresnel e rugosidade: reflexo forte só em ângulo rasante, fraco olhando para baixo.
     A rugosidade vira desfoque via mipmaps da imagem refletida, alongado na vertical (como num
     piso real), com variação natural pela textura de rugosidade. Sem espelho perfeito. */
  let refletor = null;
  const rug = guardar(texPiso()); rug.repeat.set(W / 4, prof / 4); rug.anisotropy = ANISO.max;
  const geoPiso = plano(W, prof);
  const matPiso = guardar(new THREE.MeshStandardMaterial({
    color: PISO.cor, roughness: PISO.rugosidade, roughnessMap: rug, metalness: 0
  }));
  const piso = malha(geoPiso, matPiso, 0, 0, zc, g);
  piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true;
  if (q.reflexo > 0) {
    const tam = new THREE.Vector2(); renderer.getDrawingBufferSize(tam);
    refletor = new Reflector(geoPiso, {
      textureWidth: Math.max(256, Math.round(tam.x * q.reflexo)),
      textureHeight: Math.max(256, Math.round(tam.y * q.reflexo)),
      clipBias: 0.003, multisample: 0   // sem MSAA: a imagem é desfocada pelos mipmaps
    });
    refletor.rotation.x = -Math.PI / 2; refletor.position.set(0, 0, zc);
    refletor.material.colorWrite = false; refletor.material.depthWrite = false;
    refletor.renderOrder = -10;                       // atualiza a imagem antes de o piso ser desenhado
    const rtRef = refletor.getRenderTarget();
    rtRef.texture.generateMipmaps = true; rtRef.texture.minFilter = THREE.LinearMipmapLinearFilter;
    // o piso não pode aparecer no próprio reflexo (leria e escreveria a mesma textura)
    const antes = refletor.onBeforeRender;
    refletor.onBeforeRender = function (r, c, cam) { piso.visible = false; antes.call(this, r, c, cam); piso.visible = true; };
    g.add(refletor);
    guardar(rtRef); guardar(refletor.material);
    const uRef = { uRefTex: { value: rtRef.texture }, uRefMat: refletor.material.uniforms.textureMatrix, uRefForca: { value: PISO.forcaReflexo }, uRefTexel: { value: new THREE.Vector2(1 / rtRef.width, 1 / rtRef.height) }, uTelaInv: { value: new THREE.Vector2(1 / tam.x, 1 / tam.y) } };
    matPiso.userData.uRef = uRef;
    matPiso.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, uRef);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uRefTex;\nuniform float uRefForca;\nuniform vec2 uRefTexel, uTelaInv;')
        .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
          {
            // um ponto do piso está no próprio plano do espelho: a imagem refletida dele cai na mesma posição da tela
            vec2 ruv = gl_FragCoord.xy * uTelaInv;
            float rr = material.roughness;
            // desfoque pela rugosidade: nível de mip + 5 amostras alongadas na vertical (rastro de reflexo)
            float lod = clamp(rr * rr * 14.0, 0.0, 6.0);
            vec2 passo = uRefTexel * exp2(lod) * vec2(0.6, 2.2);
            // amostras não finitas (picos HDR do render refletido) são descartadas, não espalhadas pelos mips
            vec4 acc = vec4(0.0);
            #define AMOSTRA(o, l, w) { vec3 c = textureLod(uRefTex, ruv + (o), (l)).rgb; if (c == c && max(c.r, max(c.g, c.b)) < 6.0e4) acc += vec4(min(c, vec3(64.0)), 1.0) * (w); }
            AMOSTRA(vec2(0.0), lod, 0.3)
            AMOSTRA(vec2(0.0, 1.0) * passo, lod, 0.2)
            AMOSTRA(-vec2(0.0, 1.0) * passo, lod, 0.2)
            AMOSTRA(vec2(0.0, 2.2) * passo, lod + 0.7, 0.15)
            AMOSTRA(-vec2(0.0, 2.2) * passo, lod + 0.7, 0.15)
            vec3 pl = acc.w > 0.0 ? acc.rgb / acc.w : vec3(0.0);
            float dentro = step(0.0, ruv.x) * step(ruv.x, 1.0) * step(0.0, ruv.y) * step(ruv.y, 1.0) * step(0.001, acc.w);
            #if defined( RE_IndirectSpecular )
              radiance = mix(radiance, pl * uRefForca, dentro);
            #endif
            // a luz do telão e das sancas já chega ao piso pelas luzes reais: o ambiente entra só como rebatimento
            iblIrradiance *= ${PISO.rebatimento.toFixed(3)};
          }`);
    };
    matPiso.customProgramCacheKey = () => 'pisoPBR';
  }
  // resolução da imagem refletida acompanha o canvas (drawing buffer × fator do nível de qualidade)
  // bw/bh: drawing buffer da tela (para mapear gl_FragCoord); rw/rh: base da imagem refletida
  function ajustarReflexo(bw, bh, fator, rw = bw, rh = bh) {
    if (!refletor) return;
    const w = Math.max(256, Math.round(rw * fator)), h = Math.max(256, Math.round(rh * fator));
    refletor.getRenderTarget().setSize(w, h);
    matPiso.userData.uRef.uRefTexel.value.set(1 / w, 1 / h);
    matPiso.userData.uRef.uTelaInv.value.set(1 / bw, 1 / bh);
  }

  /* ---------- PAREDES, TETO E PÓRTICO DO LED: arquitetura construída (arquitetura.js) ---------- */
  construirArquitetura(g, mat, q);
  const L = SALA.led, cy = L.base + L.altura / 2;
  malha(plano(W, H), mat.paredeFundo, 0, H / 2, SALA.fundo, g);

  /* ---------- PAINEL DE LED PRINCIPAL ---------- */
  const ledMat = materialLed({ largura: L.largura, altura: L.altura, intensidade: 2.1, modo: 1 });
  const led = malha(plano(L.largura, L.altura), ledMat, 0, cy, L.z, g);
  // estrutura traseira, fresta de sombra (2 cm) e moldura de alumínio escuro com cantos arredondados
  const rbm = (w, h, d, r) => guardar(new RoundedBoxGeometry(w, h, d, 2, r));
  malha(caixa(L.largura + 0.24, L.altura + 0.24, 0.32), mat.moldura, 0, cy, L.z - 0.17, g);
  malha(caixa(L.largura + 0.04, L.altura + 0.04, 0.02), mat.preto, 0, cy, L.z - 0.012, g);
  [[0, cy + L.altura / 2 + 0.07], [0, cy - L.altura / 2 - 0.07]].forEach(([x, y]) => malha(rbm(L.largura + 0.26, 0.1, 0.07, 0.012), mat.palcoBorda, x, y, L.z + 0.02, g));
  [-1, 1].forEach((s) => malha(rbm(0.1, L.altura + 0.04, 0.07, 0.012), mat.palcoBorda, s * (L.largura / 2 + 0.07), cy, L.z + 0.02, g));

  /* ---------- PAINÉIS VERTICAIS SECUNDÁRIOS ---------- */
  const lateralMats = [];
  [-1, 1].forEach((s, i) => {
    const pl = new THREE.Group();
    pl.position.set(s * 14.1, 0, -15.2); pl.rotation.y = -s * 0.22; g.add(pl);
    const m2 = materialLed({ largura: 3.0, altura: 7.0, intensidade: 1.7, varInicial: i ? 4 : 0 });
    lateralMats.push(m2);
    malha(plano(3.0, 7.0), m2, 0, 1.4 + 3.5, 0.06, pl);
    malha(caixa(3.16, 7.16, 0.16), mat.moldura, 0, 1.4 + 3.5, -0.04, pl);
    // base de piso (ground support)
    malha(caixa(1.1, 1.4, 0.55), mat.pretoFosco, 0, 0.7, -0.05, pl);
    malha(caixa(1.06, 0.02, 0.02), mat.fitaAzulSuave, 0, 1.39, 0.235, pl);
  });

  /* ---------- LOGO GRUPO T&C iluminada na parede direita (arquivo oficial) ---------- */
  const assin = guardar(new THREE.TextureLoader().load(LOGO_DADOS, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; }));
  const matAssin = guardar(new THREE.MeshBasicMaterial({ map: assin, color: new THREE.Color(0xcfe0ff).multiplyScalar(1.5), transparent: true, depthWrite: false }));
  const ass = malha(plano(3.4, 3.4 * 465 / 796), matAssin, X - 0.104, 5.2, -9.25, g); ass.rotation.y = -Math.PI / 2;

  /* ---------- PALCO ---------- */
  const P = SALA.palco, zp = P.frente - P.profundidade / 2;
  const rb = (w, h, d, r) => guardar(new RoundedBoxGeometry(w, h, d, 2, r));
  const palco = malha(rb(P.largura, P.altura - 0.12, P.profundidade, 0.015), mat.palcoTopo, 0, 0.12 + (P.altura - 0.12) / 2, zp, g);
  palco.castShadow = palco.receiveShadow = true;
  // perfil de alumínio preto na borda frontal e nas laterais do tampo (nosing de praticável)
  malha(rb(P.largura + 0.03, 0.035, 0.045, 0.006), mat.palcoBorda, 0, P.altura - 0.0175, P.frente + 0.005, g);
  [-1, 1].forEach((s) => malha(rb(0.045, 0.035, P.profundidade, 0.006), mat.palcoBorda, s * (P.largura / 2 + 0.005), P.altura - 0.0175, zp, g));
  // face frontal (saia) fosca e escura
  malha(caixa(P.largura, P.altura - 0.12, 0.02), mat.palcoFace, 0, 0.12 + (P.altura - 0.12) / 2, P.frente + 0.011, g);
  // rodapé recuado (o palco "flutua") com luz azul rente ao piso
  malha(caixa(P.largura - 0.3, 0.12, P.profundidade), mat.palcoFace, 0, 0.06, zp - 0.15, g);
  malha(caixa(P.largura - 0.3, 0.02, 0.02), mat.fitaAzul, 0, 0.03, P.frente - 0.16, g);
  // filete de luz logo abaixo do perfil frontal (embutido)
  malha(caixa(P.largura - 0.1, 0.014, 0.012), mat.fitaAzul, 0, P.altura - 0.055, P.frente + 0.02, g);
  // degrau frontal contínuo (linha arquitetônica) com luz indireta azul
  const larg2 = P.largura - 5, h2 = 0.5, d2 = 1.1;
  malha(rb(larg2, h2 - 0.08, d2, 0.012), mat.palcoTopo, 0, 0.08 + (h2 - 0.08) / 2, P.frente + d2 / 2, g).receiveShadow = true;
  malha(rb(larg2 + 0.03, 0.03, 0.04, 0.005), mat.palcoBorda, 0, h2 - 0.015, P.frente + d2 + 0.005, g);
  malha(caixa(larg2 - 0.2, 0.08, d2), mat.palcoFace, 0, 0.04, P.frente + d2 / 2 - 0.1, g);
  malha(caixa(larg2, h2 - 0.08, 0.02), mat.palcoFace, 0, 0.08 + (h2 - 0.08) / 2, P.frente + d2 + 0.011, g);
  malha(caixa(larg2 - 0.1, 0.012, 0.012), mat.fitaAzul, 0, h2 - 0.045, P.frente + d2 + 0.02, g);
  malha(caixa(larg2 - 0.2, 0.02, 0.02), mat.fitaAzulSuave, 0, 0.025, P.frente + d2 - 0.12, g);
  // escadas laterais com balizamento
  [-1, 1].forEach((s) => {
    for (let k = 1; k <= 3; k++) {
      const h = P.altura - k * 0.25, d = 0.36;
      const st = malha(rb(1.6, h, d, 0.01), mat.palcoTopo, s * (P.largura / 2 - 1.2), h / 2, P.frente + d * (k - 0.5), g);
      st.receiveShadow = true;
      // friso metálico de degrau com balizamento embutido
      malha(rb(1.62, 0.02, 0.035, 0.004), mat.palcoBorda, s * (P.largura / 2 - 1.2), h - 0.01, P.frente + d * k - 0.012, g);
      malha(caixa(1.5, 0.008, 0.008), mat.fitaAzulSuave, s * (P.largura / 2 - 1.2), h - 0.03, P.frente + d * k + 0.004, g);
    }
  });

  // sombras de contato: ao longo do pé do palco e do degrau, sob as bases dos painéis verticais
  sombraContato(g, 0, P.frente - 0.1, P.largura, 0.45);
  sombraContato(g, 0, P.frente + d2 + 0.05, larg2, 0.35);
  [-1, 1].forEach((s) => sombraContato(g, s * 14.1, -15.2, 1.2, 0.7, -s * 0.22));
  // púlpito removido em 27/11: ficava isolado à direita e disputava atenção com a logo no enquadramento final

  return { grupo: g, ledMat, lateralMats, led, refletor, ajustarReflexo };
}
