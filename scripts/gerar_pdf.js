/*
 * Gera o PDF da Apresentação Comercial a partir do próprio site.
 *   node scripts/gerar_pdf.js http://localhost:8080/ apresentacao-teloes.pdf
 * (sirva a pasta do projeto antes: python3 -m http.server 8080)
 * Cada slide vira uma página 1600×900. Vídeos aparecem como capa + link/QR.
 */
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:8080/';
const OUT = process.argv[3] || 'apresentacao-teloes.pdf';
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
  await p.goto(BASE + '?semabertura', { waitUntil: 'networkidle' });
  await p.evaluate(() => window.TCDeck.prepararImpressao());
  await p.evaluate(() => Promise.all([...document.querySelectorAll('#deck img')].map((i) => {
    i.loading = 'eager';
    return i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; });
  })));
  await p.evaluate(() => document.fonts.ready);
  await p.emulateMedia({ media: 'print' });
  await p.pdf({ path: OUT, width: '1600px', height: '900px', printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
  console.log('PDF gerado:', OUT, (await p.evaluate(() => window.TCDeck.total())) + ' slides');
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
