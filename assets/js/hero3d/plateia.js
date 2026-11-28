/*
 * PLATEIA E PÚLPITO — transforma o showroom num auditório corporativo.
 *
 * Cadeiras de auditório (referência: poltronas de centro de convenções):
 *  - assento e encosto estofados com volume real (almofadas com coroa, borda frontal arredondada,
 *    encosto com abas laterais, apoio lombar e inclinação de 12°), casca traseira rígida grafite;
 *  - pés laterais de alumínio grafite compartilhados entre cadeiras vizinhas, com sapata e braço estofado;
 *  - fileiras em arco (centro no palco), dois blocos com corredor central e corredor transversal.
 *
 * Desempenho:
 *  - cada peça é um InstancedMesh (geometria e material compartilhados);
 *  - dois níveis de detalhe: as cadeiras perto da câmera usam a geometria cheia e as distantes,
 *    a simplificada (mesma silhueta); a troca acompanha a câmera, com histerese;
 *  - as cadeiras ficam na camada 1: entram na imagem, mas não no reflexo do piso, na captura de
 *    ambiente nem no mapa de sombras (sombra de contato própria, instanciada).
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SALA } from './config.js';
import { guardar, aaEspecular } from './materiais.js';
import { sombraContato } from './sala.js';

export const PLATEIA = {
  corredor: 2.2,          // meia largura do corredor central (m): a câmera passa por ele
  passo: 0.56,            // largura de cada lugar (eixo a eixo dos pés)
  fileira: 0.95,          // distância entre fileiras
  blocos: [[-6.2, 6], [2.2, 8]],   // [z da primeira fileira, nº de fileiras]: bloco da frente e de trás
  raioArco: 40,           // fileiras em arco, centro à frente do palco
  lugares: { alto: 9, medio: 6, baixo: 6 },
  lodPerto: { alto: 6.5, medio: 0, baixo: 0 }, lodFolga: 0.8,   // distância (m) da troca de detalhe e histerese
  luzPlateia: 70, luzPulpito: 2200,   // candela: luz geral suave sobre a plateia e foco do púlpito
  camada: 1
};

const CAMADA = PLATEIA.camada;

/* ---------- geometria ---------- */
// almofada: caixa arredondada subdividida e deformada (coroa, abas, lombar)
function almofada(w, h, d, seg, r, deformar) {
  const g = new RoundedBoxGeometry(w, h, d, seg, r);
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); deformar(v, w, h, d); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals();
  return g;
}

function geoCadeira(alta) {
  const seg = alta ? 2 : 1;
  // ASSENTO (topo a 0,45 m): coroa no meio, borda frontal caída (waterfall)
  const assento = almofada(0.5, 0.09, 0.48, seg, alta ? 0.035 : 0.03, (v, w, h, d) => {
    const nx = v.x / (w / 2), nz = v.z / (d / 2);
    if (v.y > 0) v.y += 0.014 * (1 - nx * nx) * (1 - nz * nz);
    if (v.z < 0) v.y -= 0.012 * nz * nz;                       // frente (-z) arredondada para baixo
  }).translate(0, 0.405, -0.02);
  // ENCOSTO: abas laterais avançando, apoio lombar, topo mais estreito, inclinação de 12°
  const encosto = almofada(0.5, 0.6, 0.075, seg, alta ? 0.03 : 0.025, (v, w, h) => {
    const t = (v.y + h / 2) / h, nx = v.x / (w / 2);
    v.x *= 1 - 0.07 * t;
    v.z -= 0.04 * nx * nx;                                      // abas abraçam as costas
    v.z -= 0.018 * Math.sin(Math.PI * THREE.MathUtils.clamp((t - 0.05) / 0.6, 0, 1)); // lombar
  });
  encosto.rotateX(0.21).translate(0, 0.79, 0.25);
  const estofado = mergeGeometries([assento, encosto]);
  // CASCA traseira rígida (abraça o encosto por trás) + base do assento
  const casca = almofada(0.52, 0.62, 0.025, seg, 0.012, (v, w, h) => {
    const t = (v.y + h / 2) / h, nx = v.x / (w / 2);
    v.x *= 1 - 0.07 * t; v.z -= 0.04 * nx * nx;
  });
  casca.rotateX(0.21).translate(0, 0.785, 0.3);
  const baseAssento = new RoundedBoxGeometry(0.48, 0.025, 0.44, 1, 0.01).translate(0, 0.348, -0.01);
  // de longe a base do assento não aparece (fica na sombra do próprio assento)
  const rigido = alta ? mergeGeometries([casca, baseAssento]) : casca.clone();
  // BRAÇO estofado (sobre cada pé); de longe, um bloco simples basta (tem poucos pixels)
  const braco = (alta ? almofada(0.065, 0.04, 0.36, 1, 0.018, (v, w, h, d) => {
    if (v.z < 0) v.y -= 0.01 * (v.z / (d / 2)) ** 2;
  }) : new THREE.BoxGeometry(0.065, 0.04, 0.36)).translate(0, 0.655, 0.02);
  [assento, encosto, casca, baseAssento].forEach((x) => x.dispose());
  return { estofado: guardar(estofado), rigido: guardar(rigido), braco: guardar(braco) };
}

// pé lateral: chapa de alumínio com perfil afunilado, sapata no piso e suporte do braço
function geoPe(alta) {
  const s = new THREE.Shape();
  s.moveTo(-0.2, 0); s.lineTo(0.22, 0); s.lineTo(0.22, 0.018);
  s.quadraticCurveTo(0.08, 0.03, 0.06, 0.12);
  s.lineTo(0.035, 0.635); s.lineTo(-0.035, 0.635); s.lineTo(-0.06, 0.12);
  s.quadraticCurveTo(-0.08, 0.03, -0.2, 0.018); s.lineTo(-0.2, 0);
  const g = new THREE.ExtrudeGeometry(s, alta
    ? { depth: 0.04, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 6 }
    : { depth: 0.046, bevelEnabled: false, curveSegments: 2 });
  g.rotateY(Math.PI / 2).translate(-0.02, 0, 0);   // perfil no plano z-y, espessura em x
  return guardar(g);
}

/* ---------- materiais ---------- */
function materiaisPlateia() {
  // tecido grafite com brilho de fibra (sheen): a forma aparece com a luz rasante, sem clarear o tecido
  const tecido = guardar(new THREE.MeshPhysicalMaterial({
    color: 0x17181d, roughness: 0.86, metalness: 0,
    sheen: 1, sheenColor: new THREE.Color(0x56627e), sheenRoughness: 0.5
  }));
  const casca = guardar(aaEspecular(new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.42, metalness: 0.1 })));
  const aluminio = guardar(aaEspecular(new THREE.MeshStandardMaterial({ color: 0x5a606b, roughness: 0.34, metalness: 0.9 })));
  const braco = guardar(aaEspecular(new THREE.MeshStandardMaterial({ color: 0x0f1013, roughness: 0.55, metalness: 0.05 })));
  return { tecido, casca, aluminio, braco };
}

/* ---------- sombra de contato instanciada ---------- */
function geoSombra() { return guardar(new THREE.PlaneGeometry(0.62, 0.72).rotateX(-Math.PI / 2)); }
function matSombra() {
  const n = 64, c = document.createElement('canvas'); c.width = c.height = n;
  const x = c.getContext('2d'), gr = x.createRadialGradient(n / 2, n / 2, 2, n / 2, n / 2, n / 2);
  gr.addColorStop(0, 'rgba(0,0,0,0.85)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = gr; x.fillRect(0, 0, n, n);
  const t = guardar(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace;
  return guardar(new THREE.MeshBasicMaterial({ map: t, color: 0x000000, transparent: true, opacity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
}

/* ---------- PÚLPITO ---------- */
function construirPulpito(pai, mat) {
  const P = SALA.palco, g = new THREE.Group();
  const grafite = guardar(aaEspecular(new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.42, metalness: 0.35 })));
  g.position.set(-7.0, P.altura, P.frente - 1.35); g.rotation.y = 0.32; pai.add(g);
  const alu = mat.palcoBorda;
  // poucos materiais (o lote funde as peças por material): corpo, painel e tampo no mesmo grafite acetinado
  const tampoM = grafite, frenteM = grafite;
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(guardar(geo), m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  // corpo: perfil lateral afunilado (mais fundo em cima), tampo inclinado para quem fala (−z)
  const perfil = new THREE.Shape();
  perfil.moveTo(-0.2, 0.08); perfil.lineTo(0.2, 0.08);
  perfil.lineTo(0.27, 1.17); perfil.lineTo(-0.27, 1.06); perfil.lineTo(-0.2, 0.08);
  const corpo = new THREE.ExtrudeGeometry(perfil, { depth: 0.56, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.014, bevelSegments: 3, curveSegments: 4 });
  // perfil desenhado em (z→x da forma, y); gira para a espessura ficar em x
  corpo.rotateY(-Math.PI / 2).translate(0.28, 0, 0);
  add(corpo, grafite, 0, 0, 0);
  // painel frontal (voltado para a plateia, +z): chapa escura acetinada com moldura de alumínio
  const ang = Math.atan2(0.07, 1.0);
  const frente = add(new RoundedBoxGeometry(0.5, 0.86, 0.012, 2, 0.005), frenteM, 0, 0.62, 0.258);
  frente.rotation.x = ang;
  const filete = add(new RoundedBoxGeometry(0.5, 0.012, 0.016, 1, 0.004), alu, 0, 0.16, 0.232);
  filete.rotation.x = ang;
  // tampo de leitura (couro sintético) com aba de alumínio para segurar papel/notebook
  const incl = Math.atan2(0.11, 0.54);
  const tampo = add(new RoundedBoxGeometry(0.62, 0.028, 0.6, 2, 0.01), tampoM, 0, 1.142, 0);
  tampo.rotation.x = -incl;
  const aba = add(new RoundedBoxGeometry(0.58, 0.03, 0.012, 1, 0.004), alu, 0, 1.105, -0.3);
  aba.rotation.x = -incl;
  // base: rodapé recuado (fresta de sombra) sobre uma chapa de apoio larga de alumínio escuro
  add(new RoundedBoxGeometry(0.5, 0.05, 0.36, 1, 0.008), mat.borracha, 0, 0.045, 0);
  add(new RoundedBoxGeometry(0.72, 0.022, 0.6, 2, 0.008), alu, 0, 0.011, 0);
  // friso de alumínio contornando o topo do corpo
  const friso = add(new RoundedBoxGeometry(0.585, 0.018, 0.012, 1, 0.004), alu, 0, 1.12, 0.268);
  friso.rotation.x = ang;
  // microfone gooseneck com cápsula e anel azul discreto (marca)
  const curva = new THREE.CatmullRomCurve3([new THREE.Vector3(0.2, 1.2, 0.17), new THREE.Vector3(0.2, 1.34, 0.12), new THREE.Vector3(0.15, 1.45, 0.0), new THREE.Vector3(0.09, 1.48, -0.12)]);
  add(new THREE.TubeGeometry(curva, 24, 0.0065, 8, false), alu, 0, 0, 0);
  const capsula = add(new THREE.CapsuleGeometry(0.014, 0.05, 4, 12), mat.caixa, 0.075, 1.483, -0.155);
  capsula.rotation.set(Math.PI / 2, 0, 0.45);
  add(new THREE.CylinderGeometry(0.02, 0.022, 0.025, 16), alu, 0.2, 1.2, 0.17);
  sombraContato(pai, g.position.x, g.position.z, 0.75, 0.6, g.rotation.y, 0.95).position.y = P.altura + 0.004;
  return g;
}

/* ---------- PLATEIA ---------- */
export function construirPlateia(cena, mat, nivel, grupoPalco) {
  // o púlpito entra no lote do palco: divide os materiais (alumínio, borracha) com ele
  construirPulpito(grupoPalco, mat);

  // posições: fileiras em arco, dois blocos simétricos com corredor central
  const n = PLATEIA.lugares[nivel] || 9, R = PLATEIA.raioArco, zc = SALA.palco.frente - R + 10;
  const lugares = [], pes = [];
  PLATEIA.blocos.forEach(([z0, filas]) => {
    for (let f = 0; f < filas; f++) {
      const zf = z0 + f * PLATEIA.fileira;
      [-1, 1].forEach((s) => {
        for (let k = 0; k <= n; k++) {
          const x = s * (PLATEIA.corredor + k * PLATEIA.passo);
          const arco = -(x * x) / (2 * (zf - zc));              // fileira em arco: as pontas avançam para o palco
          const ang = Math.atan2(x, zf - zc);                  // cada lugar voltado para o centro do arco
          pes.push({ x, z: zf + arco, ang });
          if (k < n) {
            const xm = s * (PLATEIA.corredor + (k + 0.5) * PLATEIA.passo);
            lugares.push({ x: xm, z: zf - (xm * xm) / (2 * (zf - zc)), ang: Math.atan2(xm, zf - zc) });
          }
        }
      });
    }
  });

  const m = materiaisPlateia();
  const alta = geoCadeira(true), baixa = geoCadeira(false);
  const gPeA = geoPe(true), gPeB = geoPe(false), gSombra = geoSombra(), mSombra = matSombra();
  const N = lugares.length, NP = pes.length;
  const im = (geo, material, count) => {
    const o = new THREE.InstancedMesh(geo, material, count);
    o.frustumCulled = false; o.layers.set(CAMADA); o.count = 0; cena.add(o);
    guardar({ dispose: () => o.dispose() });
    return o;
  };
  const pecas = {
    estofadoA: im(alta.estofado, m.tecido, N), estofadoB: im(baixa.estofado, m.tecido, N),
    rigidoA: im(alta.rigido, m.casca, N), rigidoB: im(baixa.rigido, m.casca, N),
    bracoA: im(alta.braco, m.braco, NP), bracoB: im(baixa.braco, m.braco, NP),
    peA: im(gPeA, m.aluminio, NP), peB: im(gPeB, m.aluminio, NP), sombra: im(gSombra, mSombra, N)
  };
  pecas.sombra.renderOrder = 1;

  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0);
  const matriz = (o, y) => { Q.setFromAxisAngle(Y, o.ang); P.set(o.x, y || 0, o.z); return M.compose(P, Q, S); };
  // estáticas: sombras de contato
  lugares.forEach((o, i) => pecas.sombra.setMatrixAt(i, matriz(o, 0.007)));
  pecas.sombra.count = N; pecas.sombra.instanceMatrix.needsUpdate = true;

  // nível de detalhe por distância à câmera (com histerese); só refaz quando a câmera anda
  const lodPerto = PLATEIA.lodPerto[nivel] ?? 6.5;
  const pertoL = new Uint8Array(N), pertoP = new Uint8Array(NP);
  const ultima = new THREE.Vector3(1e9, 0, 0);
  function distribuir(lista, flags, alvoA, alvoB, cam, y) {
    let a = 0, b = 0;
    const lim = lodPerto, folga = lodPerto > 0 ? PLATEIA.lodFolga : 0;
    for (let i = 0; i < lista.length; i++) {
      const o = lista[i], dx = o.x - cam.x, dz = o.z - cam.z, d = Math.sqrt(dx * dx + dz * dz);
      flags[i] = flags[i] ? (d < lim + folga ? 1 : 0) : (d < lim ? 1 : 0);
      if (flags[i]) alvoA.forEach((p) => p.setMatrixAt(a, matriz(o, y))), a++;
      else alvoB.forEach((p) => p.setMatrixAt(b, matriz(o, y))), b++;
    }
    alvoA.forEach((p) => { p.count = a; p.visible = a > 0; p.instanceMatrix.needsUpdate = true; });
    alvoB.forEach((p) => { p.count = b; p.visible = b > 0; p.instanceMatrix.needsUpdate = true; });
  }
  function atualizar(cam) {
    if (cam.distanceToSquared(ultima) < 0.09) return;
    ultima.copy(cam);
    distribuir(lugares, pertoL, [pecas.estofadoA, pecas.rigidoA], [pecas.estofadoB, pecas.rigidoB], cam);
    distribuir(pes, pertoP, [pecas.bracoA, pecas.peA], [pecas.bracoB, pecas.peB], cam);
  }

  /* luz: geral suave sobre a plateia (revela o topo dos encostos e assentos) e foco no púlpito */
  const geral = new THREE.SpotLight(0xdfe6ff, PLATEIA.luzPlateia, 0, 1.05, 1, 2);
  geral.position.set(0, 10.6, 1.4); geral.target.position.set(0, 0, 1.4);
  const foco = new THREE.SpotLight(0xf3f6ff, PLATEIA.luzPulpito, 0, 0.085, 0.75, 2);
  foco.position.set(-4.6, 9.7, -3.0); foco.target.position.set(-7.0, 1.5, SALA.palco.frente - 1.35);
  cena.add(geral, geral.target, foco, foco.target);

  return { atualizar, total: N };
}
