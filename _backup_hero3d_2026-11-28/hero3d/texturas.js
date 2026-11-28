/*
 * Texturas procedurais (canvas). Nenhum arquivo extra é baixado para a sala:
 * piso, grade das caixas de som, consoles, monitores, racks e halos de luz são desenhados aqui.
 */
import * as THREE from 'three';

function tela(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}
function textura(c, cor) {
  const t = new THREE.CanvasTexture(c);
  if (cor) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
// pseudoaleatório estável (a sala é sempre igual)
export function rnd(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

/* Concreto polido escuro: variação de rugosidade (canal verde) para o reflexo do piso se quebrar */
export function texPiso() {
  const n = 512, [c, g] = tela(n, n), r = rnd(7);
  g.fillStyle = '#808080'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 2600; i++) {
    const x = r() * n, y = r() * n, rad = 4 + r() * 46, v = 100 + r() * 60;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, `rgba(${v},${v},${v},.10)`); gr.addColorStop(1, 'rgba(128,128,128,0)');
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // juntas de corte do epóxi (placas de 4 m na textura repetida): sulco mais áspero, 1,5 cm
  g.strokeStyle = 'rgba(205,205,205,.9)'; g.lineWidth = 2;
  g.strokeRect(1, 1, n - 2, n - 2);
  const t = textura(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/* Grade perfurada das caixas de som */
export function texGrade() {
  const n = 256, [c, g] = tela(n, n);
  g.fillStyle = '#26292f'; g.fillRect(0, 0, n, n);
  g.fillStyle = '#07080a';
  for (let y = 0; y < n; y += 8) for (let x = (y / 8) % 2 ? 4 : 0; x < n; x += 8) { g.beginPath(); g.arc(x + 2, y + 2, 2.2, 0, 7); g.fill(); }
  const t = textura(c, true);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/* Superfície de console (faders, botões e pequenos LEDs), sem textos */
export function texConsole(seed) {
  const w = 512, h = 256, [c, g] = tela(w, h), r = rnd(seed || 3);
  g.fillStyle = '#16181d'; g.fillRect(0, 0, w, h);
  // canais com faders
  for (let i = 0; i < 24; i++) {
    const x = 12 + i * 20.5;
    g.fillStyle = '#0a0b0e'; g.fillRect(x + 7, 120, 3, 120);
    g.fillStyle = '#c9ced8'; g.fillRect(x + 2, 140 + r() * 80, 13, 9);
    for (let k = 0; k < 5; k++) { g.fillStyle = '#2a2e36'; g.beginPath(); g.arc(x + 8.5, 20 + k * 19, 6, 0, 7); g.fill(); }
    // medidores
    const nivel = 2 + Math.floor(r() * 9);
    for (let k = 0; k < 10; k++) { g.fillStyle = k < nivel ? (k > 7 ? '#eef1f6' : '#3b6cf2') : '#20242c'; g.fillRect(x + 3, 112 - k * 2.2 - 6, 11, 1.4); }
  }
  // botões iluminados
  for (let i = 0; i < 24; i++) { g.fillStyle = r() > 0.55 ? '#3b6cf2' : '#2a2e36'; g.fillRect(14 + i * 20.5, 248 - 12, 13, 6); }
  return textura(c, true);
}

/* Telas dos monitores de operação: formas de onda, grades e medidores (sem texto) */
export function texMonitor(seed) {
  const w = 512, h = 300, [c, g] = tela(w, h), r = rnd(seed || 11);
  const fundo = g.createLinearGradient(0, 0, 0, h);
  fundo.addColorStop(0, '#0b1430'); fundo.addColorStop(1, '#060a18');
  g.fillStyle = fundo; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(169,198,255,.10)'; g.lineWidth = 1;
  for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  for (let y = 0; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  // forma de onda
  g.strokeStyle = '#3b6cf2'; g.lineWidth = 2; g.beginPath();
  for (let x = 0; x < w; x += 2) { const y = 150 + Math.sin(x * 0.045 + seed) * 38 * Math.sin(x * 0.008) + (r() - 0.5) * 16; x ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.stroke();
  // blocos de linha do tempo
  for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? 'rgba(59,108,242,.55)' : 'rgba(238,241,246,.35)'; g.fillRect(20 + r() * 380, 230 + (i % 3) * 18, 40 + r() * 90, 11); }
  // medidores laterais
  for (let i = 0; i < 8; i++) { const v = 40 + r() * 120; g.fillStyle = i % 4 === 3 ? '#eef1f6' : '#1d4ed0'; g.fillRect(470 + (i % 4) * 9, 20 + 170 - v, 6, v); }
  return textura(c, true);
}

/* Frente de rack: unidades com pequenos LEDs */
export function texRack(seed) {
  const w = 128, h = 512, [c, g] = tela(w, h), r = rnd(seed || 5);
  g.fillStyle = '#0c0d10'; g.fillRect(0, 0, w, h);
  for (let y = 4; y < h - 20; y += 22 + Math.floor(r() * 3) * 22) {
    g.fillStyle = '#1b1e24'; g.fillRect(6, y, w - 12, 18 + Math.floor(r() * 2) * 22);
    for (let k = 0; k < 6; k++) if (r() > 0.4) { g.fillStyle = r() > 0.3 ? '#3b6cf2' : '#eef1f6'; g.fillRect(14 + k * 7, y + 6, 3, 3); }
  }
  return textura(c, true);
}

/* Halo radial (lentes e pontos de luz) */
export function texHalo() {
  const n = 128, [c, g] = tela(n, n);
  const gr = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,255,255,.55)');
  gr.addColorStop(0.5, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, n, n);
  return textura(c, true);
}

/* Lavagem de luz em parede: forte na fonte (base), dissipando para cima e para os lados */
export function texLavagem() {
  const w = 128, h = 256, [c, g] = tela(w, h);
  const img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = (x / (w - 1)) * 2 - 1, v = 1 - y / (h - 1);        // v=0 na base
    const lado = Math.max(0, 1 - u * u);
    const sobe = Math.pow(1 - v, 2.2);
    const a = Math.pow(lado, 1.6) * sobe;
    const i = (y * w + x) * 4;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = 255; img.data[i + 3] = Math.round(a * 255);
  }
  g.putImageData(img, 0, 0);
  return textura(c, true);
}

/* ---------- MICRODETALHE PBR (mapas de dados: sem SRGBColorSpace) ---------- */

// relevo procedural → normal map (diferenças finitas sobre um campo de altura)
function normalDeAltura(alt, n, forca) {
  const [c, g] = tela(n, n), img = g.createImageData(n, n);
  const H = (x, y) => alt[((y + n) % n) * n + ((x + n) % n)];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * forca, dy = (H(x, y + 1) - H(x, y - 1)) * forca;
    const l = Math.hypot(dx, dy, 1), i = (y * n + x) * 4;
    img.data[i] = (-dx / l * 0.5 + 0.5) * 255; img.data[i + 1] = (-dy / l * 0.5 + 0.5) * 255; img.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}
function ruido(n, seed, escalas) {
  const r = rnd(seed), alt = new Float32Array(n * n);
  escalas.forEach(([celula, peso]) => {
    const m = Math.ceil(n / celula), grade = Array.from({ length: m * m }, () => r());
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const gx = x / celula, gy = y / celula, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0;
      const v = (a, b) => grade[((b % m) * m) + (a % m)];
      const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      const top = v(x0, y0) * (1 - sx) + v(x0 + 1, y0) * sx, bot = v(x0, y0 + 1) * (1 - sx) + v(x0 + 1, y0 + 1) * sx;
      alt[y * n + x] += (top * (1 - sy) + bot * sy) * peso;
    }
  });
  return alt;
}
// pintura texturizada (corpos de luminária) e poliuréia (gabinetes de caixa): granulado fino / grosso
export function texGranulado(seed, grosso) {
  const n = 256;
  return normalDeAltura(ruido(n, seed, grosso ? [[3, 1], [7, 0.6]] : [[2, 1], [4, 0.5]]), n, grosso ? 2.2 : 1.6);
}
// laminado ABS de case: pontilhado regular em relevo
export function texLaminado() {
  const n = 256, alt = new Float32Array(n * n), r = rnd(41);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const cx = (x % 8) - 3.5, cy = (y % 8) - 3.5;
    alt[y * n + x] = Math.max(0, 1 - Math.hypot(cx, cy) / 3.2) + r() * 0.15;
  }
  return normalDeAltura(alt, n, 1.4);
}
// alumínio escovado: estrias longitudinais (rugosidade; canal G) — acompanham o comprimento do tubo (v)
export function texEscovado() {
  const n = 256, [c, g] = tela(n, n), r = rnd(77), img = g.createImageData(n, n);
  const coluna = Array.from({ length: n }, () => 0.42 + r() * 0.3);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const v = Math.round((coluna[x] * 0.8 + 0.2 * r()) * 255), i = (y * n + x) * 4;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}
// grade perfurada: relevo dos furos (normal) — complementa a textura de cor texGrade()
export function texGradeRelevo() {
  const n = 256, alt = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const ox = (Math.floor(y / 8) % 2) ? 4 : 0, cx = ((x + ox) % 8) - 2, cy = (y % 8) - 2;
    alt[y * n + x] = Math.hypot(cx, cy) < 2.2 ? 0 : 1;
  }
  return normalDeAltura(alt, n, 1.2);
}
// juntas de praticável do palco (2 × 1 m): rugosidade com sulcos
export function texPalco() {
  const w = 512, h = 256, [c, g] = tela(w, h), r = rnd(19);
  g.fillStyle = '#7a7a7a'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { const v = 105 + r() * 50; g.fillStyle = `rgba(${v},${v},${v},.25)`; g.fillRect(r() * w, r() * h, 2 + r() * 10, 1 + r() * 3); }
  g.strokeStyle = '#2a2a2a'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, w - 3, h - 3);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}
