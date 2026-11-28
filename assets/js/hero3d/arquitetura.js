/*
 * ARQUITETURA DA SALA — paredes laterais, teto estruturado e pórtico do painel de LED.
 *
 * Referência: auditórios corporativos e salas de evento reais.
 *  - Paredes em três faixas: lambri grafite (base), painéis acústicos de tecido navy (corpo),
 *    ripas verticais (faixa alta), separadas por uma sanca contínua que esconde a luz.
 *  - Colunas estruturais nas posições originais das pilastras.
 *  - Teto: rebaixo de gesso junto às paredes com sanca de luz indireta, vigas de aço em perfil I
 *    exatamente sobre os pontos de suspensão das talhas, terças e dutos de ar pintados de escuro.
 *  - Parede do palco: pórtico que avança 1 m; o LED fica num vão com requadro de alumínio escuro.
 *
 * Toda a luz da arquitetura vem de fontes reais escondidas (RectAreaLight nas sancas): nada de
 * gradientes aditivos pintados por cima das superfícies.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { SALA } from './config.js';
import { guardar, caixa, plano } from './materiais.js';

const W = SALA.largura, X = W / 2, H = SALA.altura;

/* posições ao longo da sala (z) */
export const ARQ = {
  colunas: [-12.5, -6, 0.5, 7, 13.5, 20],      // mesmas posições das pilastras anteriores
  colunaLarg: 0.9, colunaProf: 0.55,
  portico: -17.0,                                // face do pórtico do LED (1 m à frente da parede)
  lambri: [0.15, 2.6],                           // faixa inferior
  corpo: [2.68, 7.55],                           // painéis acústicos (2 fileiras)
  sanca: 7.62,                                   // base da sanca contínua
  sancaProf: 0.66, sancaAlt: 0.3,
  ripas: [7.95, 10.85],                          // faixa alta
  rebaixo: { y: 10.9, esp: 0.32, larg: 2.8 },    // rebaixo de gesso junto às paredes
  vigas: [-15.8, -9.6, -3, 4, 10.5, 17],         // sobre as talhas do grid (zT do rig) + continuação
  vigaAlt: 0.62, vigaLarg: 0.3,
  dutos: { x: 6.6, y: 11.0, r: 0.32 }
};

export function construirArquitetura(g, mat, q) {
  const cacheRb = new Map();
  const rb = (w, h, d, r) => {
    const k = [w, h, d, r].map((v) => v.toFixed(3)).join('|');
    if (!cacheRb.has(k)) cacheRb.set(k, guardar(new RoundedBoxGeometry(w, h, d, 2, r)));
    return cacheRb.get(k);
  };
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
  const zIni = ARQ.portico, zFim = SALA.entrada;
  const luzes = [];

  /* ================= PAREDES LATERAIS ================= */
  // limites dos módulos entre colunas
  const lim = [zIni, ...ARQ.colunas, zFim];
  const meiaCol = ARQ.colunaLarg / 2;
  const fresta = 0.05;
  [-1, 1].forEach((s) => {
    // fundo escuro (aparece nas frestas entre painéis)
    const f = add(plano(zFim - SALA.fundo, H), mat.fundoAcustico, s * X, H / 2, (zFim + SALA.fundo) / 2);
    f.rotation.y = -s * Math.PI / 2;

    for (let i = 0; i < lim.length - 1; i++) {
      const a = lim[i] + (i === 0 ? 0 : meiaCol) + fresta, b = lim[i + 1] - (i === lim.length - 2 ? 0 : meiaCol) - fresta;
      const larg = b - a;
      if (larg < 0.5) continue;
      const logo = s > 0 && i === 1;              // módulo da logo oficial (parede direita, z ≈ −9,25)
      // lambri grafite: 2 painéis por módulo
      const nL = Math.max(1, Math.round(larg / 2.8));
      const wL = (larg - (nL - 1) * fresta) / nL, hL = ARQ.lambri[1] - ARQ.lambri[0];
      for (let k = 0; k < nL; k++) {
        const z = a + wL / 2 + k * (wL + fresta);
        add(rb(0.05, hL, wL, 0.012), mat.lambri, s * (X - 0.025), ARQ.lambri[0] + hL / 2, z);
      }
      // corpo: painéis acústicos em 2 fileiras (ou um painel único no módulo da logo)
      const hC = ARQ.corpo[1] - ARQ.corpo[0];
      if (logo) {
        add(rb(0.1, hC, larg, 0.02), mat.tecidoGrafite, s * (X - 0.05), ARQ.corpo[0] + hC / 2, (a + b) / 2);
      } else {
        const hP = (hC - fresta) / 2;
        for (let r = 0; r < 2; r++) for (let k = 0; k < nL; k++) {
          const z = a + wL / 2 + k * (wL + fresta);
          // fileiras com profundidades alternadas: o relevo aparece com a luz rasante da sanca
          const d = (r + k) % 2 ? 0.09 : 0.06;
          add(rb(d, hP, wL, 0.02), mat.tecido, s * (X - d / 2), ARQ.corpo[0] + hP / 2 + r * (hP + fresta), z);
        }
      }
    }

    // colunas estruturais (cantos levemente arredondados) com base de alumínio
    ARQ.colunas.forEach((z) => {
      const hc = ARQ.rebaixo.y;
      add(rb(ARQ.colunaProf, hc, ARQ.colunaLarg, 0.025), mat.estrutura, s * (X - ARQ.colunaProf / 2), hc / 2, z);
      add(caixa(0.02, 0.1, ARQ.colunaLarg + 0.004), mat.palcoBorda, s * (X - ARQ.colunaProf - 0.005), 0.05, z);
    });

    // sanca contínua: prateleira + aba frontal (esconde a luz para cima) + perfil de alumínio
    const comp = zFim - zIni, zc = (zFim + zIni) / 2;
    add(caixa(ARQ.sancaProf, 0.08, comp), mat.estrutura, s * (X - ARQ.sancaProf / 2), ARQ.sanca + 0.04, zc);
    add(caixa(0.05, ARQ.sancaAlt, comp), mat.estrutura, s * (X - ARQ.sancaProf + 0.025), ARQ.sanca + ARQ.sancaAlt / 2, zc);
    add(caixa(0.012, 0.025, comp), mat.palcoBorda, s * (X - ARQ.sancaProf - 0.002), ARQ.sanca + ARQ.sancaAlt - 0.02, zc);

    // ripas verticais na faixa alta, sobre fundo escuro
    const hR = ARQ.ripas[1] - ARQ.ripas[0], passo = 0.2 * (q.ripas || 1);
    const gRipa = caixa(0.07, hR, 0.06);
    const ripas = new THREE.InstancedMesh(gRipa, mat.ripaAlta, Math.ceil(comp / passo));
    let n = 0;
    for (let z = zIni + 0.1; z < zFim - 0.05; z += passo) {
      ripas.setMatrixAt(n++, new THREE.Matrix4().makeTranslation(s * (X - 0.06), ARQ.ripas[0] + hR / 2, z));
    }
    ripas.count = n; ripas.instanceMatrix.needsUpdate = true; ripas.receiveShadow = true;
    g.add(ripas); guardar({ dispose: () => ripas.dispose() });

    // rodapé recuado: fresta de sombra com luz azul discreta rente ao piso (marca)
    add(caixa(0.04, 0.03, comp), mat.fitaAzulSuave, s * (X - 0.06), 0.06, zc);

    /* ---------- luz real nas sancas (fontes escondidas) ---------- */
    // 1) lavagem para baixo: ilumina os painéis acústicos e o lambri de cima para baixo
    const lav = new THREE.RectAreaLight(0xe4ebff, 45, 0.14, comp);
    lav.position.set(s * (X - 0.45), ARQ.sanca - 0.01, zc);
    lav.up.set(0, 0, 1); lav.lookAt(s * (X + 0.32), ARQ.sanca - 1, zc);
    g.add(lav); luzes.push(lav);
    // 2) luz para cima: rasante nas ripas e na face inferior do rebaixo
    if (q.detalhes) {
      const sup = new THREE.RectAreaLight(0xdfe7ff, 20, 0.1, comp);
      sup.position.set(s * (X - 0.4), ARQ.sanca + 0.12, zc);
      sup.up.set(0, 0, 1); sup.lookAt(s * (X + 0.25), ARQ.sanca + 1.12, zc);
      g.add(sup); luzes.push(sup);
    }
  });

  /* ================= TETO ================= */
  const R = ARQ.rebaixo, xin = X - R.larg, zc = (zFim + SALA.fundo) / 2, comp = zFim - SALA.fundo;
  // laje (escura, recebe a luz da sanca do rebaixo)
  const laje = add(plano(W, comp), mat.laje, 0, H, zc); laje.rotation.x = Math.PI / 2;
  [-1, 1].forEach((s) => {
    // rebaixo de gesso: corpo + aba que esconde a sanca + friso de sombra na parede
    add(caixa(R.larg, R.esp, comp), mat.gesso, s * (X - R.larg / 2), R.y + R.esp / 2, zc);
    add(caixa(0.05, 0.2, comp), mat.gesso, s * (xin + 0.025), R.y + R.esp + 0.1, zc);
    // sanca do rebaixo: luz indireta para o centro do teto
    const sc = new THREE.RectAreaLight(0xdfe6ff, 55, 0.12, comp);
    sc.position.set(s * (xin + 0.2), R.y + R.esp + 0.05, zc);
    sc.up.set(0, 0, 1); sc.lookAt(s * (xin - 1.0), R.y + R.esp + 1.0, zc);
    g.add(sc); luzes.push(sc);
    // downlights no rebaixo (fontes visíveis; discretos)
    const disco = guardar(new THREE.CircleGeometry(0.07, 18));
    for (let z = -14; z <= 20; z += 3.4) {
      const d = new THREE.Mesh(disco, mat.fitaTeto); d.position.set(s * (X - 1.4), R.y - 0.004, z); d.rotation.x = Math.PI / 2; g.add(d);
    }
  });
  // vigas de aço em perfil I, sobre os pontos de suspensão das talhas
  const yv = H - ARQ.vigaAlt, Lv = 2 * xin;
  ARQ.vigas.forEach((z) => {
    add(caixa(Lv, 0.025, ARQ.vigaLarg), mat.vigaAco, 0, yv + 0.0125, z);                 // mesa inferior
    add(caixa(Lv, ARQ.vigaAlt - 0.05, 0.018), mat.vigaAco, 0, yv + ARQ.vigaAlt / 2, z);  // alma
    add(caixa(Lv, 0.025, ARQ.vigaLarg), mat.vigaAco, 0, H - 0.0125, z);                   // mesa superior
  });
  // terças (perfis menores entre as vigas, ao longo da sala)
  [-10.4, -5.2, 0, 5.2, 10.4].forEach((x) => {
    add(caixa(0.12, 0.2, comp), mat.vigaAco, x, H - 0.1, zc);
  });
  // dutos de ar redondos (pintados de escuro), com abraçadeiras e tirantes
  const D = ARQ.dutos;
  const gDuto = guardar(new THREE.CylinderGeometry(D.r, D.r, comp - 1, 40, 1, true)).rotateX(Math.PI / 2);
  const gAbr = guardar(new THREE.CylinderGeometry(D.r + 0.012, D.r + 0.012, 0.05, 40, 1, true)).rotateX(Math.PI / 2);
  [-1, 1].forEach((s) => {
    add(gDuto, mat.duto, s * D.x, D.y, zc + 0.5);
    for (let z = SALA.fundo + 1.6; z < zFim - 1; z += 2.4) {
      add(gAbr, mat.duto, s * D.x, D.y, z);
      add(caixa(0.012, H - ARQ.vigaAlt - D.y, 0.012), mat.vigaAco, s * D.x, (D.y + yv) / 2 + D.r / 2, z);
    }
  });

  /* ================= PÓRTICO DO PAINEL DE LED ================= */
  const L = SALA.led, xa = L.largura / 2 + 0.45, prof = ARQ.portico - SALA.fundo;
  const topo = L.base + L.altura + 0.55, zp = (ARQ.portico + SALA.fundo) / 2;
  [-1, 1].forEach((s) => {
    const larg = X - xa;
    add(caixa(larg, H, prof), mat.estrutura, s * (xa + larg / 2), H / 2, zp);
    // requadro do vão (alumínio escuro): recebe a luz do próprio telão
    add(caixa(0.03, topo - SALA.palco.altura, prof), mat.requadro, s * (xa - 0.015), SALA.palco.altura + (topo - SALA.palco.altura) / 2, zp);
    // painéis acústicos na face do pórtico (2 colunas × 3 fileiras)
    const a = xa + 0.25, b = X - 0.05, wP = (b - a - fresta) / 2;
    const y0 = 0.3, y1 = topo - 0.2, hP = (y1 - y0 - 2 * fresta) / 3;
    for (let c = 0; c < 2; c++) for (let r = 0; r < 3; r++) {
      const d = (c + r) % 2 ? 0.09 : 0.06;
      add(rb(wP, hP, d, 0.02), mat.tecido, s * (a + wP / 2 + c * (wP + fresta)), y0 + hP / 2 + r * (hP + fresta), ARQ.portico + d / 2);
    }
    // lambri do pórtico até o piso
    add(rb(b - a, 0.25, 0.04, 0.01), mat.lambri, s * (a + (b - a) / 2), 0.15, ARQ.portico + 0.02);
  });
  // testeira acima do LED, com friso de sombra e perfil de alumínio
  add(caixa(2 * xa, H - topo, prof), mat.estrutura, 0, (H + topo) / 2, zp);
  add(caixa(2 * xa, 0.03, prof), mat.requadro, 0, topo - 0.015, zp);
  add(caixa(2 * xa + 0.02, 0.05, 0.02), mat.palcoBorda, 0, topo + 0.45, ARQ.portico + 0.01);
  add(caixa(2 * xa - 0.6, 0.04, 0.03), mat.fundoAcustico, 0, topo + 0.6, ARQ.portico + 0.005);
  // lavagem do pórtico: régua de luz no teto, rente à face do pórtico, iluminando de cima para baixo
  const lp = new THREE.RectAreaLight(0xe2e9ff, 38, W - 1, 0.12);
  lp.position.set(0, H - ARQ.vigaAlt - 0.05, ARQ.portico + 0.7);
  lp.lookAt(0, 3.5, ARQ.portico - 0.6);
  g.add(lp); luzes.push(lp);

  return { luzes };
}
