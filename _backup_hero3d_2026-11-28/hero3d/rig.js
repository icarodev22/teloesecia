/*
 * ESTRUTURAS DE ILUMINAÇÃO — grid de box truss (40 cm) suspenso por talhas,
 * torres de treliça nas laterais do palco, moving heads com feixes azuis e brancos
 * (cada feixe termina numa mancha de luz no piso), elipsoidais de frente, barras de LED e cabos.
 */
import * as THREE from 'three';
import { COR, SALA } from './config.js';
import { guardar, caixa, cilindro } from './materiais.js';
import { instancias, malha, sombraContato } from './sala.js';
import { PecaInstanciada } from './lote.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const Y = new THREE.Vector3(0, 1, 0);
function tubo(a, b, r) {
  const d = new THREE.Vector3().subVectors(b, a), len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(Y, d.clone().normalize());
  return new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(r, len, r));
}

/* Box truss entre dois pontos: 4 banzos + diagonais nas 4 faces */
function trelica(a, b, lista, s) {
  s = s || 0.4;
  const d = new THREE.Vector3().subVectors(b, a), len = d.length(); d.normalize();
  const lado = new THREE.Vector3().crossVectors(d, Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : Y).normalize();
  const cima = new THREE.Vector3().crossVectors(lado, d).normalize();
  const cantos = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => lado.clone().multiplyScalar(i * s / 2).add(cima.clone().multiplyScalar(j * s / 2)));
  cantos.forEach((c) => lista.banzo.push(tubo(a.clone().add(c), b.clone().add(c), 0.024)));
  // conectores cônicos entre segmentos de 3 m (encaixe real de box truss)
  if (lista.conector) for (let t = 3; t < len - 0.5; t += 3) cantos.forEach((c) => {
    const p0 = a.clone().addScaledVector(d, t - 0.06).add(c), p1 = a.clone().addScaledVector(d, t + 0.06).add(c);
    lista.conector.push(tubo(p0, p1, 0.034));
  });
  const passo = 0.5, n = Math.floor(len / passo);
  for (let f = 0; f < 4; f++) {
    const c0 = cantos[f], c1 = cantos[(f + 1) % 4];
    for (let k = 0; k < n; k++) {
      const p0 = a.clone().addScaledVector(d, k * passo), p1 = a.clone().addScaledVector(d, (k + 1) * passo);
      const [u, v] = k % 2 ? [c0, c1] : [c1, c0];
      lista.diag.push(tubo(p0.clone().add(u), p1.clone().add(v), 0.0125));   // diagonal Ø 25 mm (Q40 real)
    }
  }
}

/* Material dos feixes: aditivo, mais forte junto à lente e nas bordas vistas de lado */
function materialFeixe(cor) {
  return guardar(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uCor: { value: new THREE.Color(cor) }, uInt: { value: 0.06 }, uTempo: { value: 0 } },
    vertexShader: `varying float vV; varying vec3 vN; varying vec3 vVista; varying vec3 vMundo;
      void main(){ vV = uv.y;
        mat4 m = modelMatrix;
        #ifdef USE_INSTANCING
          m = m * instanceMatrix;
        #endif
        vec4 w = m * vec4(position, 1.0);
        vN = normalize(mat3(m) * normal); vVista = normalize(cameraPosition - w.xyz); vMundo = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uCor; uniform float uInt, uTempo; varying float vV; varying vec3 vN; varying vec3 vVista; varying vec3 vMundo;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      float ruido(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
      void main(){
        // borda suave: forte no eixo do feixe, some nas bordas vistas de lado
        float lado = pow(abs(dot(normalize(vN), normalize(vVista))), 2.2);
        // decaimento ao longo do comprimento (mais denso junto à lente)
        float ao = 0.2 + 0.8 * pow(vV, 1.6);
        // partículas em suspensão: variação lenta e discreta (atmosfera), sem fumaça
        float poeira = 0.82 + 0.36 * ruido(vMundo * 1.7 + vec3(0.0, uTempo * 0.12, 0.0));
        float a = uInt * ao * lado * poeira;
        gl_FragColor = vec4(uCor * a, 1.0); }`
  }));
}

export function construirRig(cena, mat, q) {
  const g = new THREE.Group(); g.name = 'rig'; cena.add(g);
  const yT = SALA.trelica, lista = { banzo: [], diag: [], conector: [] };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  /* ---------- GRID: duas linhas longitudinais e quatro transversais ---------- */
  const xs = 9.5, zT = [-15.8, -9.6, -3, 4], xT = 12.3;
  [-xs, xs].forEach((x) => trelica(V(x, yT, -16.6), V(x, yT, 4.8), lista));
  zT.forEach((z) => trelica(V(-xT, yT, z), V(xT, yT, z), lista));

  /* ---------- TORRES de treliça (ground support) nas laterais do palco ---------- */
  const torres = [-11.2, 11.2], hTorre = 6.4;
  torres.forEach((x) => trelica(V(x, 0.08, -10.4), V(x, hTorre, -10.4), lista));
  // tubos sem tampas (as pontas ficam dentro dos encaixes): metade dos triângulos, mesma aparência
  instancias(cilindro(1, 1, 1, 12, true), mat.trelica, lista.banzo, g);
  instancias(cilindro(1, 1, 1, 8, true), mat.trelica, lista.diag, g);
  instancias(cilindro(1, 1, 1, 12), mat.trelica, lista.conector, g);
  torres.forEach((x) => {
    malha(caixa(1.1, 0.04, 1.1), mat.aco, x, 0.02, -10.4, g);              // base
    sombraContato(g, x, -10.4, 1.1, 1.1);
    malha(caixa(0.5, 0.06, 0.5), mat.trelica, x, hTorre + 0.03, -10.4, g);  // tampa
  });

  // blocos de canto, talhas e correntes até o teto
  const blocos = [], talhas = [], correntes = [];
  zT.forEach((z) => [-xs, xs].forEach((x) => {
    blocos.push(new THREE.Matrix4().makeTranslation(x, yT, z));
    talhas.push(new THREE.Matrix4().makeTranslation(x, yT + 0.62, z));
    correntes.push(tubo(V(x, yT + 0.8, z), V(x, SALA.altura, z), 0.014));
    correntes.push(tubo(V(x, yT + 0.2, z), V(x, yT + 0.45, z), 0.014));
  }));
  // pontos extras de suspensão nas pontas das transversais
  zT.forEach((z) => [-xT + 0.3, xT - 0.3].forEach((x) => correntes.push(tubo(V(x, yT + 0.2, z), V(x, SALA.altura, z), 0.012))));
  instancias(caixa(0.46, 0.46, 0.46), mat.trelica, blocos, g);
  instancias(caixa(0.26, 0.36, 0.3), mat.preto, talhas, g);
  instancias(cilindro(1, 1, 1, 6), mat.aco, correntes, g);

  /* ---------- MOVING HEADS: geometria refinada, instanciada por parte ----------
     Cada aparelho é uma hierarquia de nós sem malha (base → garfo [pan] → cabeça [tilt]);
     as partes são InstancedMesh e recebem as matrizes desses nós a cada quadro. */
  const rb = (w, h, d, r) => guardar(new RoundedBoxGeometry(w, h, d, 2, r));
  const juntar = (lista) => { const geos = lista.map(([geo, m]) => { let x = geo.clone().applyMatrix4(m); if (x.index) x = x.toNonIndexed(); return x; }); const r = mergeGeometries(geos); geos.forEach((x) => x.dispose()); return guardar(r); };
  const T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
  const RZ = (a) => new THREE.Matrix4().makeRotationZ(a);
  // base: corpo arredondado + suporte do grampo
  const gBaseCorpo = juntar([[rb(0.42, 0.15, 0.34, 0.025), T(0, 0, 0)], [rb(0.08, 0.1, 0.08, 0.01), T(0, 0.12, 0)]]);
  const gDisplay = guardar(new THREE.PlaneGeometry(0.12, 0.05).translate(0, -0.01, 0.171));
  // garfo: barra superior + braços + cubos do eixo de inclinação
  const gGarfo = juntar([
    [rb(0.47, 0.05, 0.17, 0.02), T(0, -0.03, 0)],
    [rb(0.07, 0.38, 0.17, 0.025), T(-0.21, -0.21, 0)], [rb(0.07, 0.38, 0.17, 0.025), T(0.21, -0.21, 0)],
    [guardar(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 20)), RZ(Math.PI / 2).premultiply(T(-0.168, -0.3, 0))],
    [guardar(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 20)), RZ(Math.PI / 2).premultiply(T(0.168, -0.3, 0))]
  ]);
  // cabeça torneada (Lathe): fundo arredondado, corpo levemente cônico, aro frontal
  const perfil = [[0, 0.2], [0.07, 0.2], [0.115, 0.188], [0.145, 0.16], [0.158, 0.11], [0.16, 0.0], [0.155, -0.12], [0.148, -0.165], [0.138, -0.182], [0.125, -0.186]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  const gCabeca = guardar(new THREE.LatheGeometry(perfil, 36));
  const gAro = guardar(new THREE.TorusGeometry(0.124, 0.012, 10, 36).rotateX(Math.PI / 2).translate(0, -0.186, 0));
  const gLente = guardar(new THREE.CircleGeometry(0.112, 36).rotateX(Math.PI / 2).translate(0, -0.188, 0));
  const gHalo = guardar(new THREE.PlaneGeometry(0.75, 0.75).rotateX(Math.PI / 2).translate(0, -0.19, 0));
  const comp = 14;
  const gFeixe = guardar(new THREE.CylinderGeometry(0.07, 0.8, comp, 32, 1, true).translate(0, -comp / 2, 0));
  const matBranco = materialFeixe(new THREE.Color(0xd9e4ff));
  const matAzul = materialFeixe(new THREE.Color(COR.blue2).lerp(new THREE.Color(0x6f95ff), 0.35));
  const gMancha = guardar(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
  const manchaBranca = guardar(mat.halo.clone()); manchaBranca.color.set(0x8fa6d8); manchaBranca.opacity = 0.5;
  const manchaAzul = guardar(mat.haloAzul.clone()); manchaAzul.opacity = 0.6;
  const brilhoBranco = materialBrilho(0xdfe8ff), brilhoAzul = materialBrilho(0x6d93ff);

  const moving = [];
  // pendurado (sob a treliça) ou de pé (no topo de uma torre)
  function movingHead(x, y, z, opts) {
    const base = new THREE.Object3D(); base.position.set(x, y, z); g.add(base);
    if (opts.dePe) base.rotation.x = Math.PI;
    const garfo = new THREE.Object3D(); garfo.position.y = -0.08; base.add(garfo);
    const cab = new THREE.Object3D(); cab.position.y = -0.3; garfo.add(cab);
    const feixeNo = new THREE.Object3D(); feixeNo.position.y = -0.18; cab.add(feixeNo);
    const m = { base, garfo, cab, feixeNo, azul: !!opts.azul, feixe: !!opts.feixe, fase: opts.fase || 0, pan: opts.pan || 0, panAmp: opts.panAmp || 0.3,
      tilt: opts.tilt || 0.6, tiltAmp: opts.tiltAmp || 0.12, vel: opts.vel || 1, comp: 1, mancha: new THREE.Object3D(), manchaVisivel: false };
    moving.push(m);
    return m;
  }
  const fundo = [-10.5, -7.5, -4.5, -1.5, 1.5, 4.5, 7.5, 10.5];
  fundo.forEach((x, i) => movingHead(x, yT - 0.3, -15.8, { feixe: true, azul: i % 2 === 1, fase: i * 1.7, pan: x > 0 ? -0.1 : 0.1, tilt: 0.62, panAmp: 0.22 }));
  const meio = q.detalhes ? [-10, -6, -2, 2, 6, 10] : [-6, 6];
  meio.forEach((x, i) => movingHead(x, yT - 0.3, -9.6, { feixe: true, azul: true, fase: 2.4 + i * 1.3, pan: x * 0.025, tilt: 0.45, tiltAmp: 0.1, panAmp: 0.18, vel: 0.8 }));
  torres.forEach((x, i) => movingHead(x, hTorre + 0.16, -10.4, { dePe: true, feixe: !!q.detalhes, azul: false, fase: i * 2, pan: 0, tilt: -0.55, tiltAmp: 0.06, panAmp: 0.12, vel: 0.6 }));
  g.updateMatrixWorld(true);

  const bases = moving.map((m) => m.base), garfos = moving.map((m) => m.garfo), cabs = moving.map((m) => m.cab);
  const cabsBrancas = moving.filter((m) => !m.azul).map((m) => m.cab), cabsAzuis = moving.filter((m) => m.azul).map((m) => m.cab);
  const comFeixeB = moving.filter((m) => m.feixe && !m.azul), comFeixeA = moving.filter((m) => m.feixe && m.azul);
  const partes = [
    new PecaInstanciada(g, gBaseCorpo, mat.corpoLuz, bases, { sombra: true }),
    new PecaInstanciada(g, gDisplay, mat.lenteApagada, bases),
    new PecaInstanciada(g, gGarfo, mat.corpoLuz, garfos, { sombra: true }),
    new PecaInstanciada(g, gCabeca, mat.corpoLuz, cabs, { sombra: true }),
    new PecaInstanciada(g, gAro, mat.plasticoTec, cabs),
    new PecaInstanciada(g, gLente, mat.lenteVidro, cabsBrancas),
    new PecaInstanciada(g, gLente, mat.lenteVidroAzul, cabsAzuis),
    new PecaInstanciada(g, gHalo, mat.halo, cabsBrancas),
    new PecaInstanciada(g, gHalo, mat.haloAzul, cabsAzuis),
    new PecaInstanciada(g, gBrilho, brilhoBranco, cabsBrancas, { local: T(0, -0.24, 0), ordem: 4 }),
    new PecaInstanciada(g, gBrilho, brilhoAzul, cabsAzuis, { local: T(0, -0.24, 0), ordem: 4 })
  ];
  const feixeB = new PecaInstanciada(g, gFeixe, matBranco, comFeixeB.map((m) => m.feixeNo));
  const feixeA = new PecaInstanciada(g, gFeixe, matAzul, comFeixeA.map((m) => m.feixeNo));
  const manchaB = new PecaInstanciada(cena, gMancha, manchaBranca, comFeixeB.map((m) => m.mancha), { ordem: 2 });
  const manchaA = new PecaInstanciada(cena, gMancha, manchaAzul, comFeixeA.map((m) => m.mancha), { ordem: 2 });

  /* ---------- ELIPSOIDAIS (luz de frente): corpo torneado, barril de lentes, garfo e alças ---------- */
  const perfilElip = [[0, 0.33], [0.07, 0.33], [0.11, 0.3], [0.13, 0.2], [0.13, 0.05], [0.1, -0.02], [0.088, -0.05], [0.088, -0.42], [0.095, -0.44], [0.095, -0.5], [0.08, -0.52]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  const gElip = guardar(new THREE.LatheGeometry(perfilElip, 28));
  const gGarfoElip = juntar([[rb(0.04, 0.36, 0.05, 0.01), T(-0.15, 0.05, 0)], [rb(0.04, 0.36, 0.05, 0.01), T(0.15, 0.05, 0)], [rb(0.34, 0.04, 0.05, 0.01), T(0, 0.23, 0)]]);
  const gLenteElip = guardar(new THREE.CircleGeometry(0.075, 28));
  const gAlca = rb(0.03, 0.02, 0.09, 0.006);
  [-7.5, -4.5, -1.5, 1.5, 4.5, 7.5].forEach((x) => {
    const e = new THREE.Group(); e.position.set(x, yT - 0.42, 4); g.add(e);
    const alvo = new THREE.Vector3(x * 0.35, 1.6, -14);
    const dir = alvo.clone().sub(e.position).normalize();
    // garfo gira só em torno do eixo vertical; o corpo inclina dentro dele
    const gf = new THREE.Group(); gf.rotation.y = Math.atan2(dir.x, dir.z); e.add(gf);
    const gfMesh = new THREE.Mesh(gGarfoElip, mat.corpoLuz); gf.add(gfMesh);
    const corpo = new THREE.Group(); gf.add(corpo);
    corpo.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, dir.y, Math.hypot(dir.x, dir.z)).normalize());
    corpo.add(new THREE.Mesh(gElip, mat.corpoLuz));
    const l = new THREE.Mesh(gLenteElip, mat.lenteApagada); l.position.y = -0.521; l.rotation.x = Math.PI / 2; corpo.add(l);
    [0, Math.PI / 2, Math.PI, Math.PI * 1.5].forEach((a) => { const h = new THREE.Mesh(gAlca, mat.aco); h.position.set(Math.cos(a) * 0.135, 0.12, Math.sin(a) * 0.135); h.rotation.y = -a; corpo.add(h); });
  });

  /* ---------- BARRAS DE LED (treliça central) ---------- */
  const gBarra = rb(1.0, 0.09, 0.12, 0.015), gPontos = caixa(0.94, 0.012, 0.05);
  [-9, -5.4, -1.8, 1.8, 5.4, 9].forEach((x) => {
    malha(gBarra, mat.corpoLuz, x, yT - 0.3, -3, g);
    malha(gPontos, mat.lenteAzul, x, yT - 0.35, -3, g);
  });

  /* ---------- RIBALTA: PAR LED de piso (Ø 0,24) no fundo do palco, iluminando a base do telão ---------- */
  const perfilPar = [[0, -0.1], [0.1, -0.1], [0.118, -0.08], [0.12, 0.08], [0.112, 0.1], [0.1, 0.104]].map(([r, y]) => new THREE.Vector2(r, y));
  const gPar = guardar(new THREE.LatheGeometry(perfilPar, 28));
  const gLentePar = guardar(new THREE.CircleGeometry(0.098, 28));
  const gSuporte = juntar([[rb(0.03, 0.16, 0.05, 0.008), T(-0.135, 0, 0)], [rb(0.03, 0.16, 0.05, 0.008), T(0.135, 0, 0)], [rb(0.3, 0.02, 0.18, 0.006), T(0, -0.08, 0)]]);
  const nosPar = [], nosParB = [], nosParA = [];
  for (let x = -9; x <= 9.01; x += 2.25) {
    malha(gSuporte, mat.corpoLuz, x, SALA.palco.altura + 0.08, -16.9, g);
    const pr = new THREE.Group(); pr.position.set(x, SALA.palco.altura + 0.14, -16.9); pr.rotation.x = -0.45; g.add(pr);
    pr.add(new THREE.Mesh(gPar, mat.corpoLuz));
    const azul = Math.round(x / 2.25) % 2 !== 0;
    const l = new THREE.Mesh(gLentePar, azul ? mat.lenteVidroAzul : mat.lenteVidro); l.position.y = 0.105; l.rotation.x = -Math.PI / 2; pr.add(l);
    const no = new THREE.Object3D(); no.position.y = 0.2; pr.add(no); (azul ? nosParA : nosParB).push(no); nosPar.push(no);
  }
  g.updateMatrixWorld(true);
  new PecaInstanciada(g, gBrilho, brilhoBranco, nosParB, { ordem: 4 });
  new PecaInstanciada(g, gBrilho, brilhoAzul, nosParA, { ordem: 4 });

  /* ---------- CABOS: multicabo correndo pelas treliças e descidas para os aparelhos ---------- */
  const cabos = [];
  [-xs, xs].forEach((x) => cabos.push(tubo(V(x + 0.24, yT - 0.16, -16.4), V(x + 0.24, yT - 0.16, 4.6), 0.022)));
  zT.forEach((z) => cabos.push(tubo(V(-12, yT + 0.1, z + 0.24), V(12, yT + 0.1, z + 0.24), 0.02)));
  fundo.forEach((x) => cabos.push(tubo(V(x + 0.12, yT - 0.2, -15.6), V(x + 0.18, yT - 0.32, -15.62), 0.012)));
  torres.forEach((x) => cabos.push(tubo(V(x + 0.26, 0.02, -10.2), V(x + 0.26, hTorre, -10.2), 0.016)));
  instancias(cilindro(1, 1, 1, 8), mat.borracha, cabos, g);

  /* ---------- LUZES REAIS DO RIG ---------- */
  const luzes = [];
  // luz de frente (chave): duas elipsoidais acendem a área de apresentação do palco
  [[-1.5, 4, -1.5, -14.4, true], [4.5, 4, 3.6, -14, false]].forEach(([x, z, tx, tz, sombra]) => {
    const s = new THREE.SpotLight(0xf3f6ff, 7200, 0, 0.12, 0.6, 2);
    s.position.set(x, yT - 0.6, z); s.target.position.set(tx, 1.7, tz);
    g.add(s, s.target);
    if (sombra && q.sombras) {
      s.castShadow = true; s.shadow.mapSize.set(q.mapaSombra || 1024, q.mapaSombra || 1024); s.shadow.bias = -0.0003; s.shadow.normalBias = 0.015; s.shadow.focus = 0.9; s.shadow.radius = 3;
    }
    luzes.push(s);
  });
  // contraluz azul vinda do fundo do palco, banhando o piso livre à frente
  [-6, 6].forEach((x) => {
    const s = new THREE.SpotLight(COR.blue2, 700, 0, 0.34, 0.8, 2);
    s.position.set(x, yT - 0.4, -15.8); s.target.position.set(x * 0.5, 0, -9);
    g.add(s, s.target); luzes.push(s);
  });

  /* ---------- ANIMAÇÃO: movimentos lentos, feixes até o piso, intensidades sutis ---------- */
  const mestre = { valor: 1 };
  const o = new THREE.Vector3(), d = new THREE.Vector3();
  function atualizar(t) {
    moving.forEach((m) => {
      m.garfo.rotation.y = m.pan + m.panAmp * Math.sin(t * 0.16 * m.vel + m.fase);
      m.cab.rotation.x = m.tilt + m.tiltAmp * Math.sin(t * 0.21 * m.vel + m.fase * 0.7);
    });
    g.updateMatrixWorld(true);
    // cada feixe vai até o piso e deixa ali a sua mancha de luz
    moving.forEach((m) => {
      if (!m.feixe) return;
      const mw = m.feixeNo.matrixWorld;
      o.setFromMatrixPosition(mw);
      d.set(0, -1, 0).transformDirection(mw);
      if (d.y < -0.05) {
        const dist = Math.min(comp * 1.6, -o.y / d.y);
        m.feixeNo.scale.set(1, dist / comp, 1);
        const r = 0.07 + 0.73 * (dist / comp);
        m.mancha.position.set(o.x + d.x * dist, 0.012, o.z + d.z * dist);
        m.mancha.rotation.set(0, Math.atan2(d.x, d.z), 0);
        m.mancha.scale.set(r * 2.6, 1, r * 2.6 / Math.max(0.35, -d.y));
      } else { m.feixeNo.scale.set(1, 1, 1); m.mancha.scale.set(0.0001, 1, 0.0001); }
      m.feixeNo.updateMatrixWorld(true); m.mancha.updateMatrixWorld(true);
    });
    partes.forEach((p) => p.atualizar());
    feixeB.atualizar(); feixeA.atualizar(); manchaB.atualizar(); manchaA.atualizar();
    const k = mestre.valor;
    matBranco.uniforms.uInt.value = 0.05 * (0.88 + 0.12 * Math.sin(t * 0.5)) * k; matBranco.uniforms.uTempo.value = t; matAzul.uniforms.uTempo.value = t;
    matAzul.uniforms.uInt.value = 0.075 * (0.88 + 0.12 * Math.sin(t * 0.37 + 1)) * k;
    manchaBranca.opacity = 0.5 * k; manchaAzul.opacity = 0.6 * k;
    brilhoBranco.uniforms.uK.value = k; brilhoAzul.uniforms.uK.value = k;
  }

  return { grupo: g, atualizar, luzes, mestre };
}

/* Brilho das lentes: quad instanciado que sempre encara a câmera (substitui sprites individuais) */
const gBrilho = new THREE.PlaneGeometry(1, 1);
let texBrilho = null;
function materialBrilho(cor) {
  if (!texBrilho) {
    const n = 128, c = document.createElement('canvas'); c.width = c.height = n;
    const x = c.getContext('2d'), gr = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.12, 'rgba(255,255,255,.6)'); gr.addColorStop(0.4, 'rgba(255,255,255,.1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, n, n);
    texBrilho = guardar(new THREE.CanvasTexture(c)); texBrilho.colorSpace = THREE.SRGBColorSpace;
    guardar(gBrilho);
  }
  return guardar(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uMapa: { value: texBrilho }, uCor: { value: new THREE.Color(cor) }, uTam: { value: 0.62 }, uK: { value: 1 } },
    vertexShader: `uniform float uTam; varying vec2 vUv;
      void main(){ vUv = uv;
        vec4 c = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        c.xy += position.xy * uTam;
        gl_Position = projectionMatrix * c; }`,
    fragmentShader: `uniform sampler2D uMapa; uniform vec3 uCor; uniform float uK; varying vec2 vUv;
      void main(){ float a = texture2D(uMapa, vUv).a; gl_FragColor = vec4(uCor * a * uK * 1.3, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
}
