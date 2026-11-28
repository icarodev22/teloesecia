/*
 * LUZES E AMBIENTE
 * - Ambiente provisório (PMREM de uma mini-cena) só até o primeiro quadro: aí o main.js o troca
 *   pela captura da sala real (gerarAmbiente), e os metais passam a refletir o que existe ali.
 * - O painel de LED ilumina a sala com uma RectAreaLight na cor média do conteúdo exibido.
 * - Preenchimento baixo em navy e névoa atmosférica discreta.
 */
import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { COR, SALA } from './config.js';
import { guardar } from './materiais.js';

export function construirLuzes(cena, renderer) {
  RectAreaLightUniformsLib.init();
  cena.fog = new THREE.FogExp2(COR.bg, 0.0125);
  cena.background = new THREE.Color(COR.bg);

  // mini-cena para os reflexos
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x010204);
  const em = (cor, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(k), side: THREE.DoubleSide });
  const L = SALA.led;
  const p1 = new THREE.Mesh(new THREE.PlaneGeometry(L.largura, L.altura), em(COR.blue2, 3));
  p1.position.set(0, L.base + L.altura / 2, -17); env.add(p1);
  [-14.9, 14.9].forEach((x) => { const s = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 30), em(0xffffff, 4)); s.position.set(x, 9.4, 2); env.add(s); });
  for (let z = -14; z < 6; z += 5) { const b = new THREE.Mesh(new THREE.BoxGeometry(22, 0.05, 0.3), em(0xd8e2ff, 1.4)); b.position.set(0, 10, z); env.add(b); }
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), em(COR.blueDeep, 0.12)); piso.rotation.x = -Math.PI / 2; env.add(piso);
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(env, 0.03, 0.1, 60, { position: new THREE.Vector3(0, 2, 2) });
  cena.environment = guardar(rt.texture);
  cena.environmentIntensity = 0.55;
  env.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  pm.dispose();

  const luzes = [];
  // painel de LED como fonte de luz de área
  const area = new THREE.RectAreaLight(COR.blue2, 1.4, L.largura, L.altura);
  area.position.set(0, L.base + L.altura / 2, L.z + 0.05); area.lookAt(0, L.base + L.altura / 2, 10);
  cena.add(area); luzes.push(area);
  // preenchimento: céu navy, chão quase preto
  const hemi = new THREE.HemisphereLight(0x26304a, 0x06070a, 1.0);
  cena.add(hemi); luzes.push(hemi);
  // preenchimento branco vindo da entrada: dá forma aos equipamentos e às paredes
  const entrada = new THREE.PointLight(0xdfe6ff, 420, 0, 2);
  entrada.position.set(0, 7.5, SALA.entrada - 4); cena.add(entrada); luzes.push(entrada);
  // preenchimento azul nas laterais (cases, posto técnico, painéis complementares)
  [-1, 1].forEach((s) => {
    const l = new THREE.PointLight(COR.blue2, 45, 0, 2);
    l.position.set(s * 12.5, 5.5, -2); cena.add(l); luzes.push(l);
  });

  return { area, luzes };
}
