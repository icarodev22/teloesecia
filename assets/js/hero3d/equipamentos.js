/*
 * EQUIPAMENTOS — sonorização (line arrays suspensos e subwoofers), posto técnico
 * de operação (consoles, monitores e racks) e cases de transporte nas laterais.
 */
import * as THREE from 'three';
import { SALA } from './config.js';
import { guardar, caixa, cilindro, plano } from './materiais.js';
import { malha, sombraContato } from './sala.js';
import { texConsole, texMonitor, texRack } from './texturas.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// texturas de tela/console compartilhadas (duas variantes de cada): menos texturas na GPU
const cacheTex = new Map();
function texCompartilhada(tipo, variante) {
  const k = tipo + variante;
  if (!cacheTex.has(k)) cacheTex.set(k, guardar(tipo === 'monitor' ? texMonitor(variante ? 18 : 11) : tipo === 'console' ? texConsole(variante ? 9 : 3) : texRack(variante ? 6 : 5)));
  return cacheTex.get(k);
}

const rb = (w, h, d, r) => guardar(new RoundedBoxGeometry(w, h, d, 2, r));

/* Módulo de line array (perfil trapezoidal real: frente 0,30 m, fundo 0,22 m, profundidade 0,55 m),
   extrudado na largura com chanfro — o gabinete não é mais uma caixa reta. Frente em z = 0. */
function geoModulo() {
  const f = new THREE.Shape();
  f.moveTo(0, 0); f.lineTo(0, -0.3); f.lineTo(-0.55, -0.26); f.lineTo(-0.55, -0.04); f.lineTo(0, 0);
  const geo = new THREE.ExtrudeGeometry(f, { depth: 1.0, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 2, curveSegments: 1 });
  // extrusão ao longo de z → gira para a largura ficar em x; frente (x=0 do perfil) passa a ser z=0
  geo.rotateY(-Math.PI / 2); geo.translate(0.5, 0, 0);
  geo.computeVertexNormals();
  return guardar(geo);
}

/* ---------- SONORIZAÇÃO ---------- */
export function construirSom(cena, mat) {
  const g = new THREE.Group(); g.name = 'som'; cena.add(g);
  const gCx = geoModulo(), gGrade = plano(0.92, 0.25), gMoldura = rb(0.98, 0.27, 0.02, 0.006);
  const gFerragem = rb(0.035, 0.22, 0.42, 0.006), gAlca = rb(0.02, 0.04, 0.16, 0.006);
  const angulos = [0, 1, 1.5, 2, 3, 4, 5.5, 7, 9, 11.5];          // curvatura em J (graus)
  [-1, 1].forEach((s) => {
    const arr = new THREE.Group(); arr.position.set(s * 12.0, 9.2, -14.0); arr.rotation.y = -s * 0.1; g.add(arr);
    // bumper (quadro de içamento), talha e manilha
    malha(rb(1.14, 0.06, 0.7, 0.01), mat.aco, 0, 0.05, -0.2, arr);
    [-0.5, 0.5].forEach((x) => malha(rb(0.04, 0.12, 0.7, 0.008), mat.aco, x, 0.1, -0.2, arr));
    malha(rb(0.24, 0.32, 0.26, 0.02), mat.corpoLuz, 0, 0.36, -0.2, arr);
    malha(guardar(new THREE.TorusGeometry(0.04, 0.008, 8, 16)), mat.aco, 0, 0.13, -0.2, arr);
    malha(cilindro(0.014, 0.014, SALA.altura - 9.7, 6), mat.aco, 0, (SALA.altura - 9.2) / 2 + 0.3, 0, arr);
    let piv = new THREE.Group(); arr.add(piv);
    angulos.forEach((a, i) => {
      const nivel = new THREE.Group();
      nivel.position.set(0, i ? -0.275 : 0, i ? 0.25 : 0);
      nivel.rotation.x = THREE.MathUtils.degToRad(i ? a - angulos[i - 1] : 0);
      piv.add(nivel);
      const cx = malha(gCx, mat.caixa, 0, 0, 0, nivel); cx.castShadow = true;
      // grade recuada 1 cm dentro da moldura frontal
      malha(gGrade, mat.gradeCaixa, 0, -0.15, 0.003, nivel);
      malha(gMoldura, mat.caixa, 0, -0.15, -0.004, nivel).scale.set(1, 1, 1);
      // ferragens de içamento (aço) e alças laterais embutidas
      [-1, 1].forEach((sx) => {
        malha(gFerragem, mat.aco, sx * 0.52, -0.15, -0.22, nivel);
        malha(gAlca, mat.borracha, sx * 0.505, -0.12, -0.3, nivel);
      });
      piv = nivel;
    });
    // subwoofers no piso, ao lado do palco
    // subwoofers (1,2 × 0,6 × 0,8) empilhados: cantos arredondados, grade recuada, alças embutidas e pés
    const gSub = rb(1.2, 0.6, 0.8, 0.02), gGradeSub = plano(1.08, 0.48), gPe = cilindro(0.04, 0.045, 0.02, 12);
    for (let k = 0; k < 2; k++) {
      const y = 0.32 + k * 0.62;
      malha(gSub, mat.caixa, s * 12.1, y, -12.4, g).castShadow = true;
      malha(gGradeSub, mat.gradeCaixa, s * 12.1, y, -11.995, g);
      [-1, 1].forEach((sx) => malha(rb(0.02, 0.05, 0.2, 0.006), mat.borracha, s * 12.1 + sx * 0.601, y + 0.12, -12.4, g));
      if (!k) [[-0.5, -0.32], [0.5, -0.32], [-0.5, 0.32], [0.5, 0.32]].forEach(([dx, dz]) => malha(gPe, mat.borracha, s * 12.1 + dx, 0.01, -12.4 + dz, g));
      if (!k) sombraContato(g, s * 12.1, -12.4, 1.2, 0.8);
    }
  });
  return g;
}

/* ---------- POSTO TÉCNICO (área secundária, à esquerda, de frente para o palco) ---------- */
export function construirOperacao(cena, mat) {
  const g = new THREE.Group(); g.name = 'operacao';
  g.position.set(-12.4, 0, 0.6); g.rotation.y = -0.55; cena.add(g);
  const matsMapa = new Map();
  const comMapa = (tex) => { if (!matsMapa.has(tex)) matsMapa.set(tex, guardar(new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.4, metalness: 0.2 }))); return matsMapa.get(tex); };
  // praticável baixo
  malha(caixa(5.3, 0.2, 2.6), mat.palcoTopo, 0, 0.1, 0.2, g).receiveShadow = true;
  sombraContato(g, 0, 0.2, 5.3, 2.6);
  malha(caixa(5.3, 0.012, 0.012), mat.fitaAzulSuave, 0, 0.012, 1.51, g);
  // mesa
  malha(caixa(3.6, 0.05, 0.95), mat.moldura, 0, 0.98, 0.1, g);
  malha(caixa(3.6, 0.72, 0.04), mat.pretoFosco, 0, 0.58, -0.36, g);
  [-1.75, 1.75].forEach((x) => malha(caixa(0.05, 0.78, 0.9), mat.pretoFosco, x, 0.59, 0.1, g));
  // consoles: luz (esquerda) e áudio (direita)
  [[-0.9, 1.4, 3], [0.85, 1.55, 9]].forEach(([x, w, seed]) => {
    const topo = comMapa(texCompartilhada('console', seed === 9 ? 1 : 0));
    const geo = caixa(w, 0.12, 0.72);
    const c = new THREE.Mesh(geo, [mat.preto, mat.preto, topo, mat.preto, mat.preto, mat.preto]);
    c.position.set(x, 1.07, 0.05); c.rotation.x = -0.12; g.add(c);
  });
  // monitores: telas voltadas aos operadores (que olham o palco); a câmera as vê por trás deles
  const gTela = plano(0.6, 0.35), gCorpo = caixa(0.64, 0.39, 0.035);
  [-1.25, -0.4, 0.45, 1.3].forEach((x, i) => {
    const m = new THREE.Group(); m.position.set(x, 1.42, -0.32); m.rotation.x = 0.06; g.add(m);
    malha(gCorpo, mat.preto, 0, 0, 0, m);
    const tela = new THREE.Mesh(gTela, guardar(new THREE.MeshBasicMaterial({ map: texCompartilhada('monitor', i % 2) })));
    tela.position.z = 0.019; m.add(tela);
    malha(caixa(0.04, 0.3, 0.04), mat.aco, 0, -0.33, -0.02, m);
  });
  // racks de equipamentos
  [-2.2, 2.2].forEach((x, i) => {
    const r = new THREE.Mesh(caixa(0.56, 1.5, 0.62), [mat.preto, mat.preto, mat.preto, mat.preto, comMapa(texCompartilhada('rack', i % 2)), mat.preto]);
    r.position.set(x, 0.95, 0.05); g.add(r);
  });
  // banquetas
  const gAss = cilindro(0.22, 0.22, 0.06, 18), gHaste = cilindro(0.03, 0.03, 0.62, 8);
  [-0.9, 0.85].forEach((x) => { malha(gAss, mat.cadeira, x, 0.86, 0.9, g); malha(gHaste, mat.cadeiraPe, x, 0.52, 0.9, g); });
  return g;
}

/* ---------- CASES DE TRANSPORTE (flight cases): corpo preto, cantoneiras de alumínio, alças e rodízios ---------- */
function caseTransporte(pai, mat, w, h, d, x, y, z, ry, rodas) {
  const c = new THREE.Group(); c.position.set(x, y, z); c.rotation.y = ry || 0; pai.add(c);
  const yb = rodas ? 0.13 : 0;
  if (!y) sombraContato(pai, x, z, w, d, ry);
  malha(rb(w, h, d, 0.012), mat.caseCorpo, 0, yb + h / 2, 0, c).castShadow = true;
  const e = 0.028;
  // perfis de alumínio nas 12 arestas (cantoneira em L ≈ 30 mm)
  [[w, e, e, 0, 0, d / 2], [w, e, e, 0, 0, -d / 2], [w, e, e, 0, h, d / 2], [w, e, e, 0, h, -d / 2],
   [e, h, e, w / 2, h / 2, d / 2], [e, h, e, -w / 2, h / 2, d / 2], [e, h, e, w / 2, h / 2, -d / 2], [e, h, e, -w / 2, h / 2, -d / 2],
   [e, e, d, w / 2, 0, 0], [e, e, d, -w / 2, 0, 0], [e, e, d, w / 2, h, 0], [e, e, d, -w / 2, h, 0]]
    .forEach(([a, b, cc, px, py, pz]) => malha(caixa(a, b, cc), mat.aluminio, px, yb + py, pz, c));   // arredondamento < 1 cm é invisível
  // cantos esféricos de aço nas 8 quinas
  const gCanto = guardar(new THREE.SphereGeometry(0.03, 10, 6));
  [-1, 1].forEach((a) => [0, 1].forEach((b) => [-1, 1].forEach((cc) => malha(gCanto, mat.aco, a * w / 2, yb + b * h, cc * d / 2, c))));
  // perfil de fechamento da tampa, fechos borboleta e alças embutidas
  malha(caixa(w + 0.012, 0.022, d + 0.012), mat.aluminio, 0, yb + h * 0.66, 0, c);
  [-1, 1].forEach((sd) => malha(caixa(0.07, 0.06, 0.015), mat.aco, sd * w * 0.28, yb + h * 0.66, d / 2 + 0.012, c));
  [-1, 1].forEach((sd) => malha(caixa(0.016, 0.06, 0.18), mat.aco, sd * (w / 2 + 0.01), yb + h * 0.8, 0, c));
  if (rodas) [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => {
    const px = a * (w / 2 - 0.09), pz = b * (d / 2 - 0.09);
    malha(caixa(0.08, 0.012, 0.08), mat.aco, px, 0.125, pz, c);                       // placa
    malha(caixa(0.05, 0.05, 0.02), mat.aco, px, 0.095, pz, c);                        // garfo
    malha(cilindro(0.05, 0.05, 0.035, 16), mat.borracha, px, 0.05, pz, c).rotation.z = Math.PI / 2;  // roda Ø 0,10
  });
  return c;
}

export function construirLaterais(cena, mat, q) {
  const g = new THREE.Group(); g.name = 'laterais'; cena.add(g);
  // lado direito: área de cases organizada junto à parede, entre a entrada e o palco
  caseTransporte(g, mat, 1.2, 1.0, 0.8, 12.6, 0, 2.6, -0.3, true);
  caseTransporte(g, mat, 1.2, 0.7, 0.8, 12.6, 1.12, 2.6, -0.3, false);
  caseTransporte(g, mat, 1.0, 1.1, 0.8, 11.3, 0, 4.4, -0.15, true);
  caseTransporte(g, mat, 1.6, 0.6, 0.6, 13.6, 0, -1.2, -0.1, true);
  if (q.detalhes) {
    caseTransporte(g, mat, 0.6, 0.45, 0.5, 13.6, 0.72, -1.2, -0.1, false);
    caseTransporte(g, mat, 1.0, 1.3, 0.7, 13.9, 0, -5.4, 0.05, true);
  }
  // console de iluminação em case aberto, em primeiro plano à esquerda (parallax forte no início do percurso)
  const cc = caseTransporte(g, mat, 1.5, 0.82, 0.95, -2.25, 0, 17.0, 0.3, true);
  const tex = texCompartilhada('console', 0);
  const topo = guardar(new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.7, roughness: 0.4, metalness: 0.2 }));
  const sup = new THREE.Mesh(caixa(1.38, 0.05, 0.85), [mat.preto, mat.preto, topo, mat.preto, mat.preto, mat.preto]);
  sup.position.set(0, 0.12 + 0.84, 0); sup.rotation.x = -0.08; cc.add(sup);
  // tampa aberta com o mesmo acabamento dos cases: laminado, perfis de alumínio e cantos de aço
  const tampa = new THREE.Group(); tampa.position.set(0, 0.12 + 0.82 + 0.3, -0.62); tampa.rotation.x = -0.42; cc.add(tampa);
  malha(rb(1.5, 0.7, 0.1, 0.01), mat.caseCorpo, 0, 0, 0, tampa);
  [[1.5, 0.028, 0, 0.35], [1.5, 0.028, 0, -0.35]].forEach(([w, h, x, y]) => malha(caixa(w, h, 0.11), mat.aluminio, x, y, 0, tampa));
  [-0.75, 0.75].forEach((x) => malha(caixa(0.028, 0.7, 0.11), mat.aluminio, x, 0, 0, tampa));
  [-0.75, 0.75].forEach((x) => [-0.35, 0.35].forEach((y) => malha(guardar(new THREE.SphereGeometry(0.03, 10, 6)), mat.aco, x, y, 0, tampa)));
  const tela = new THREE.Mesh(plano(0.62, 0.36), guardar(new THREE.MeshBasicMaterial({ map: texCompartilhada('monitor', 1) })));
  tela.position.set(0.25, 0.12 + 0.82 + 0.33, -0.56); tela.rotation.x = -0.42; cc.add(tela);
  // monitores de retorno (wedges) na frente do palco
  const P = SALA.palco;
  [-3.2, 3.2].forEach((x) => {
    // a grade aponta para o fundo do palco (para quem se apresenta), como num retorno real
    const w = new THREE.Group(); w.position.set(x, P.altura, P.frente - 0.55); g.add(w);
    const perfil = new THREE.Shape(); perfil.moveTo(0, 0); perfil.lineTo(0.45, 0); perfil.lineTo(0.45, 0.14); perfil.lineTo(0.08, 0.35); perfil.lineTo(0, 0.35); perfil.lineTo(0, 0);
    const gW = guardar(new THREE.ExtrudeGeometry(perfil, { depth: 0.6, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 }));
    gW.rotateY(Math.PI / 2); gW.translate(-0.3, 0, 0.22);
    malha(gW, mat.caixa, 0, 0, 0, w).castShadow = true;
    sombraContato(g, x, P.frente - 0.55, 0.6, 0.45);
    const gr = malha(plano(0.54, 0.36), mat.gradeCaixa, 0, 0.245, -0.045, w); gr.rotation.x = -2.08; gr.position.addScaledVector(new THREE.Vector3(0, 0.87, -0.49), 0.004);   // normal da face inclinada do perfil
  });
  // distribuidores de energia ao pé das torres de treliça
  [-1, 1].forEach((s) => {
    caseTransporte(g, mat, 0.7, 0.55, 0.5, s * 12.2, 0, -9.4, s * 0.2, true);
    malha(caixa(0.5, 0.03, 0.02), mat.fitaAzulSuave, s * 12.2, 0.6, -9.14, g);
  });
  // lado esquerdo: cases junto ao posto técnico
  caseTransporte(g, mat, 1.2, 1.0, 0.8, -13.6, 0, -4.2, 0.1, true);
  if (q.detalhes) {
    caseTransporte(g, mat, 0.9, 0.6, 0.6, -13.6, 1.12, -4.2, 0.1, false);
    caseTransporte(g, mat, 1.5, 0.55, 0.6, -14.0, 0, 7.5, 0, true);
  }
  return g;
}
