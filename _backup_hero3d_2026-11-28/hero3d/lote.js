/*
 * LOTES — redução de chamadas de desenho sem mudar a cena.
 *
 * consolidar(raiz): funde as malhas ESTÁTICAS de um grupo numa única malha por material
 * (mesma posição, mesma aparência). Ficam de fora: InstancedMesh, ShaderMaterial (telões, feixes),
 * sprites, materiais múltiplos e tudo que estiver sob um nó com userData.dinamico = true.
 * Chame depois de montar o grupo e antes do primeiro quadro.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { guardar } from './materiais.js';

const ATRIBUTOS = ['position', 'normal', 'uv'];

function preparar(geo, matriz) {
  let g = geo.clone().applyMatrix4(matriz);
  if (g.index) g = g.toNonIndexed();
  Object.keys(g.attributes).forEach((k) => { if (!ATRIBUTOS.includes(k)) g.deleteAttribute(k); });
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  if (!g.attributes.normal) g.computeVertexNormals();
  g.morphAttributes = {};
  return g;
}

export function consolidar(raiz) {
  raiz.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(raiz.matrixWorld).invert();
  const grupos = new Map();      // chave: material + sombra
  const remover = [];
  raiz.traverse((o) => {
    if (o === raiz || !o.isMesh || o.isInstancedMesh) return;
    let p = o, din = false;
    while (p && p !== raiz) { if (p.userData.dinamico) { din = true; break; } p = p.parent; }
    if (din || Array.isArray(o.material) || o.material.isShaderMaterial || o.children.length) return;
    const chave = o.material.uuid + (o.castShadow ? ':s' : '') + (o.receiveShadow ? ':r' : '') + ':' + o.renderOrder;
    if (!grupos.has(chave)) grupos.set(chave, { mat: o.material, cast: o.castShadow, rec: o.receiveShadow, ordem: o.renderOrder, geos: [] });
    grupos.get(chave).geos.push(preparar(o.geometry, new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)));
    remover.push(o);
  });
  remover.forEach((o) => o.parent.remove(o));
  let n = 0;
  grupos.forEach((gr) => {
    const geo = guardar(mergeGeometries(gr.geos, false));
    gr.geos.forEach((g) => g.dispose());
    if (!geo) return;
    const m = new THREE.Mesh(geo, gr.mat);
    m.castShadow = gr.cast; m.receiveShadow = gr.rec; m.renderOrder = gr.ordem;
    raiz.add(m); n++;
  });
  return { antes: remover.length, depois: n };
}

/*
 * Peça repetida e animada (moving heads): uma InstancedMesh por parte, com as matrizes
 * recalculadas a cada quadro a partir dos nós de transformação (Object3D sem malha).
 */
export class PecaInstanciada {
  constructor(pai, geo, mat, nos, opcoes) {
    this.nos = nos;                                   // Object3D cuja matrixWorld posiciona cada instância
    this.local = new THREE.Matrix4();                 // deslocamento da parte em relação ao nó
    if (opcoes && opcoes.local) this.local.copy(opcoes.local);
    this.malha = new THREE.InstancedMesh(geo, mat, nos.length);
    this.malha.frustumCulled = false;
    if (opcoes && opcoes.sombra) this.malha.castShadow = true;
    if (opcoes && opcoes.ordem) this.malha.renderOrder = opcoes.ordem;
    pai.add(this.malha);
    guardar({ dispose: () => this.malha.dispose() });
    this._m = new THREE.Matrix4(); this._inv = new THREE.Matrix4();
    this.atualizar();
  }
  atualizar() {
    const inv = this._inv.copy(this.malha.parent.matrixWorld).invert();
    this.nos.forEach((no, i) => {
      this._m.multiplyMatrices(no.matrixWorld, this.local).premultiply(inv);
      this.malha.setMatrixAt(i, this._m);
    });
    this.malha.instanceMatrix.needsUpdate = true;
  }
}
