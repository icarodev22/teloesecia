/*
 * Validação automatizada (Playwright + Chromium).
 *   node scripts/validar.js http://localhost:8080/ <pasta-de-saida> [caminho-axe-core]
 */
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.argv[2] || 'http://localhost:8080/';
const OUT = process.argv[3] || 'validacao';
const AXE = process.argv[4];
fs.mkdirSync(OUT, { recursive: true });
const res = [];
const ok = (nome, cond, info) => { res.push({ nome, ok: !!cond, info: info || '' }); console.log((cond ? 'OK   ' : 'FALHA') + ' ' + nome + (info ? ' — ' + info : '')); };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = (p, n, o) => p.screenshot(Object.assign({ path: path.join(OUT, n + '.png') }, o || {}));
const cls = (p, sel, c) => p.evaluate(([s, k]) => document.querySelector(s).classList.contains(k), [sel, c]);

(async () => {
  const browser = await chromium.launch();
  // máquina de teste com 2 núcleos ativaria o modo "lite"; simula um computador comum para testar a galeria horizontal
  const semSuave = (c) => c.addInitScript(() => {
    try { Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 }); Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 }); } catch (e) {}
    document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.scrollBehavior = 'auto'; });
  });

  /* ================= DESKTOP ================= */
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await semSuave(ctx);
  const p = await ctx.newPage();
  const erros = [];
  p.on('pageerror', (e) => erros.push('pageerror: ' + e.message));
  p.on('console', (m) => { if (m.type() === 'error') erros.push('console: ' + m.text()); });
  p.on('requestfailed', (r) => { if (!/\.mp4/.test(r.url())) erros.push('requestfailed: ' + r.url()); });
  await p.addInitScript(() => {
    window.__cls = 0; window.__lcp = 0;
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) window.__cls += e.value; })).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { window.__lcp = e.startTime; })).observe({ type: 'largest-contentful-paint', buffered: true });
  });

  const t0 = Date.now();
  await p.goto(BASE, { waitUntil: 'domcontentloaded' });
  ok('Abertura LED ativa no primeiro acesso', await cls(p, 'html', 'com-abertura'));
  await espera(700); await shot(p, '01-abertura');
  await p.waitForFunction(() => !document.documentElement.classList.contains('com-abertura'), null, { timeout: 4000 });
  ok('Abertura termina em ~2 s', Date.now() - t0 < 2700, (Date.now() - t0) + ' ms');
  await p.reload({ waitUntil: 'domcontentloaded' });
  ok('Abertura não repete na sessão', !(await cls(p, 'html', 'com-abertura')));
  const p2 = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  await p2.goto(BASE, { waitUntil: 'domcontentloaded' }); await espera(300);
  await p2.click('.intro__skip'); await espera(400);
  ok('Botão "Pular abertura"', !(await cls(p2, 'html', 'com-abertura')));
  await p2.context().close();

  // HERO — marco 20.000
  ok('Hero: impacto 20.000 inicia após a abertura', await p.evaluate(() => document.documentElement.classList.contains('boom-go') || document.documentElement.classList.contains('boom')));
  await espera(1900);
  ok('Hero: impacto termina e libera o layout (sem classes residuais)', !(await p.evaluate(() => /boom/.test(document.documentElement.className))));
  const marco = await p.evaluate(() => document.getElementById('stage-t').textContent.replace(/\s+/g, ' ').trim());
  ok('Hero: marco com a qualificação oficial', /^Mais de 20\.000\+? eventos pelo Brasil\.$/.test(marco), marco);
  await espera(300);
  const hero = await p.evaluate(() => ({ videos: document.querySelectorAll('.stage video, #stage-win').length, rede: performance.getEntriesByType('resource').filter((r) => /bastidores|\.mp4/.test(r.name)).length }));
  ok('Hero: sem vídeo (nenhum elemento, nenhum download de vídeo ao abrir a página)', hero.videos === 0 && hero.rede === 0, JSON.stringify(hero));
  ok('Hero: nenhum vídeo tocando na página', await p.evaluate(() => [...document.querySelectorAll('video')].every((v) => v.paused)));
  await shot(p, '02-hero');
  await p.evaluate(() => scrollTo(0, innerHeight * 0.3)); await espera(500);
  const tr = await p.evaluate(() => getComputedStyle(document.getElementById('stage-frame')).getPropertyValue('--it'));
  ok('Hero: recorte se expande na rolagem', parseFloat(tr) < 76, '--it ' + tr);
  await shot(p, '03-hero-rolagem');

  // header
  await p.evaluate(() => scrollTo(0, 900)); await espera(400);
  ok('Header: fundo adaptativo', await cls(p, '#hd', 'is-solid'));
  await p.evaluate(() => scrollTo(0, 1800)); await espera(400);
  ok('Header: oculta ao descer', await cls(p, '#hd', 'is-hidden'));
  await p.mouse.wheel(0, -300); await espera(500);
  ok('Header: reaparece ao subir', !(await cls(p, '#hd', 'is-hidden')));

  for (const id of ['sobre', 'solucoes', 'producoes', 'videos', 'contato']) {
    await p.evaluate((i) => { const s = document.getElementById(i); scrollTo(0, s.offsetTop + (i === 'producoes' ? 400 : 60)); }, id);
    await espera(900);
    const ativo = await p.evaluate(() => (document.querySelector('#hd [data-nav].is-on') || {}).dataset?.nav);
    ok('Seção ativa = ' + id, ativo === id, 'ativo: ' + ativo);
    await shot(p, '04-' + id);
  }
  ok('Motions oculta sem arquivos (seção e menu)', await p.evaluate(() => document.getElementById('motions').hidden && document.querySelector('.hd__nav [data-nav=motions]').hidden));

  // separação
  const sep = await p.evaluate(() => ({
    videoEmProducoes: document.querySelectorAll('#producoes video').length,
    fotoEmVideos: document.querySelectorAll('#videos .wk__ph').length,
    imagensDeVideo: [...document.querySelectorAll('img')].filter((i) => /-capa\.jpg|-mini\.jpg|equipe\//.test(i.src)).length + [...document.querySelectorAll('video[poster]')].length,
    eventos: document.querySelectorAll('.wk').length, fotos: document.querySelectorAll('.wk__ph').length,
    equipe: document.querySelectorAll('.about figure img').length,
  }));
  ok('Separação: Produções só com fotos', sep.videoEmProducoes === 0);
  ok('Separação: Vídeos sem fotos', sep.fotoEmVideos === 0);
  ok('Nenhuma imagem/poster extraído de vídeo no site', sep.imagensDeVideo === 0, String(sep.imagensDeVideo));
  const gal = await p.evaluate(() => ({ cadastradas: window.TC.galeria.length, eventos: new Set(window.TC.galeria.map((f) => f.evento)).size }));
  ok('Produções: galeria = fotos com uso "galeria", agrupadas por evento', sep.fotos === gal.cadastradas && sep.eventos === gal.eventos, JSON.stringify([sep, gal]));
  const rep = await p.evaluate(() => {
    const base = (u) => (u || '').split('/').pop().replace(/-(\d+)\.(jpe?g|png|webp)$/i, '').replace(/\.(jpe?g|png|webp)$/i, '');
    const vis = [...document.querySelectorAll('main img')].filter((i) => !i.closest('[hidden]') && !/identidade\//.test(i.src)).map((i) => base(i.currentSrc || i.src));
    const cont = {}; vis.forEach((b) => { cont[b] = (cont[b] || 0) + 1; });
    return { total: vis.length, repetidas: Object.keys(cont).filter((k) => cont[k] > 1) };
  });
  ok('Nenhuma fotografia ou arte repetida no site público', rep.repetidas.length === 0, JSON.stringify(rep));
  ok('Verificação do cadastro de mídias sem erros', await p.evaluate(() => window.TC.verificacao.erros.length === 0), await p.evaluate(() => window.TC.verificacao.erros.join(' | ')));

  // nossa história
  await p.evaluate(() => document.getElementById('sobre').scrollIntoView()); await espera(1200);
  const hist = await p.evaluate(() => { const t = document.querySelector('#sobre .h2').getBoundingClientRect(), f = document.querySelector('.about__ph img').getBoundingClientRect(); return { tituloVisivel: t.top > 0 && t.bottom < innerHeight, ratio: f.width / f.height }; });
  ok('Nossa História: texto e fotografia em proporção original', hist.tituloVisivel && Math.abs(hist.ratio - 1254 / 1022) < 0.02, JSON.stringify(hist));
  ok('Nossa História: fotos dos espaços fixos sem nome de evento', await p.evaluate(() => document.querySelectorAll('.about img').length >= 1 && !/Verisure|Pharmapele|Fuiali/.test(document.getElementById('sobre').textContent)));

  // sócios
  const soc = await p.evaluate(() => {
    const bx = [...document.querySelectorAll('.socio')].map((n) => n.getBoundingClientRect()), col = document.querySelector('.socios').getBoundingClientRect(), txt = document.querySelector('.about__body').getBoundingClientRect();
    return { n: bx.length, larg: bx.every((r) => r.width >= 160 && r.width <= 190), prop: bx.every((r) => Math.abs(r.width / r.height - 0.8) < 0.01), linha: bx.every((r) => Math.abs(r.top - bx[0].top) < 1 && Math.abs(r.height - bx[0].height) < 1),
      centro: Math.abs((bx[0].left + bx[bx.length - 1].right) / 2 - (col.left + col.right) / 2) < 2, dentroDaColuna: bx.every((r) => r.left >= col.left - 1 && r.right <= col.right + 1), abaixoDoTexto: bx[0].top > txt.bottom,
      naColunaDoTexto: !!document.querySelector('.about__txt #socios'), umaVez: document.querySelectorAll('#socios').length === 1 && document.querySelectorAll('.socio').length === 2 };
  });
  ok('Sócios: dois boxes 4:5 de 160–190 px, lado a lado, centralizados na coluna direita, abaixo do texto', soc.n === 2 && soc.larg && soc.prop && soc.linha && soc.centro && soc.dentroDaColuna && soc.abaixoDoTexto && soc.naColunaDoTexto && soc.umaVez, JSON.stringify(soc));
  ok('Sobre: links "Produções realizadas" e "Vídeos de eventos" removidos (sem setas e contadores)', await p.evaluate(() => !document.getElementById('about-links') && !document.querySelector('#sobre .arw') && !/eventos$/m.test(document.querySelector('.about__txt').innerText) && !!document.querySelector('.hd__nav a[href="#producoes"]') && !!document.querySelector('.hd__nav a[href="#videos"]')));
  await p.hover('.socio'); await espera(500);
  const hov = await p.evaluate(() => { const b = document.querySelector('.socio'), r0 = b.getBoundingClientRect(); return { cargo: getComputedStyle(b.querySelector('.socio__cargo')).opacity, nome: getComputedStyle(b.querySelector('.socio__nome')).opacity, w: r0.width }; });
  ok('Sócios: hover revela o cargo sem aumentar o box', hov.cargo === '1' && hov.nome === '1' && hov.w <= 190, JSON.stringify(hov));
  const socd = await p.evaluate(() => [...document.querySelectorAll('.socio')].map((b) => ({ nome: b.querySelector('.socio__nome').textContent, cargo: b.querySelector('.socio__cargo').textContent, foto: b.querySelector('img').getAttribute('src').split('/').pop() })));
  ok('Sócios: Shirley Florencio Resende (CEO) e Ruy Fernandes Nogueira (COO), cada um com sua foto', /Shirley.*CEO.*socio-shirley.*Ruy.*COO.*socio-ruy/.test(JSON.stringify(socd)), JSON.stringify(socd));
  // soluções
  await p.evaluate(() => document.getElementById('solucoes').scrollIntoView()); await espera(800);
  const src1 = await p.evaluate(() => document.querySelector('#svc-media img:last-child').src);
  await p.click('#svc-2'); await espera(900);
  const src2 = await p.evaluate(() => document.querySelector('#svc-media img:last-child').src);
  ok('Soluções: seleção troca a fotografia', src1 !== src2 && await cls(p, '.svc__it:nth-child(3)', 'is-on'));
  await shot(p, '05-solucoes-selecao');
  await p.click('.svc__it.is-on .svc__det a'); await espera(900);
  ok('Soluções: contato recebe o serviço escolhido', /Cenografia e stands/.test(await p.textContent('#ct-svc')));
  await p.evaluate(() => document.getElementById('solucoes').scrollIntoView()); await espera(400);
  await p.click('#svc-4'); await espera(900);
  ok('Soluções: grupo sem foto disponível mostra composição neutra (sem repetir foto)', await p.evaluate(() => !!document.querySelector('#svc-media .svc__type:last-child') && !document.querySelector('#svc-media img:last-child:not(.svc__type-logo)')));
  await p.click('#svc-1'); await espera(1000);
  ok('Soluções: Estruturas com fotografia real de apoio, sem nome de evento', await p.evaluate(() => { const i = document.querySelector('#svc-media > img:last-child'); return !!i && /apoio-/.test(i.src) && !/Verisure|Pharmapele|Fuiali|Summit|CPIIS/.test(document.getElementById('solucoes').textContent); }));
  const ctd = await p.evaluate(() => ({
    wa: (document.querySelector('#ct-acts a.cta') || {}).href || '',
    mail: (document.querySelector('#ct-acts a[href^="mailto:"]') || {}).href || '',
    nWa: document.querySelectorAll('#contato a[href*="wa.me"]').length, nMail: document.querySelectorAll('#contato a[href^="mailto:"]').length,
    sobre: (() => { const f = document.getElementById('ct-foto').getBoundingClientRect(), i = document.querySelector('.ct__info').getBoundingClientRect(); return f.left < i.right && i.left < f.right && f.top < i.bottom && i.top < f.bottom; })()
  }));
  ok('Contato: WhatsApp (81) 9 8279-2866 com mensagem de orçamento e e-mail comercial', /wa\.me\/5581982792866\?text=.*or%C3%A7amento/.test(ctd.wa) && /mailto:comercial@teloesecia\.com\.br/.test(ctd.mail), JSON.stringify(ctd));
  ok('Contato: cada dado uma vez e nenhum texto sobre a fotografia', ctd.nWa === 1 && ctd.nMail === 1 && !ctd.sobre, JSON.stringify(ctd));
  const ft = await p.evaluate(() => { const f = document.querySelector('body > footer.ft'); return f && { logo: !!f.querySelector('.ft__logo img[src*="identidade"]'), ig: !!f.querySelector('a[href="https://www.instagram.com/teloeseciaoficial/"]'), mail: !!f.querySelector('a[href="mailto:comercial@teloesecia.com.br"]'), copy: /© 20\d\d Grupo Telões & Cia/.test(f.textContent), tel: /8279|wa\.me/.test(f.innerHTML), alt: f.getBoundingClientRect().height }; });
  ok('Rodapé: logo, Instagram, e-mail e copyright, sem telefone, compacto', ft && ft.logo && ft.ig && ft.mail && ft.copy && !ft.tel && ft.alt < 140, JSON.stringify(ft));
  ok('Nenhum QR Code no site ao vivo', await p.evaluate(() => ![...document.querySelectorAll('img')].some((i) => /assets\/qr\//.test(i.getAttribute('src') || '') && i.getClientRects().length)));
  ok('Contato: site institucional e Instagram oficiais', await p.evaluate(() => !!document.querySelector('#ct-acts a[href="https://www.teloesecia.com.br/"]') && !!document.querySelector('#ct-acts a[href*="instagram.com/teloeseciaoficial"]')));

  // galeria horizontal
  const g = await p.evaluate(() => { const w = document.getElementById('producoes'); return { top: w.offsetTop, h: w.offsetHeight }; });
  await p.evaluate((y) => scrollTo(0, y), g.top + 200); await espera(500);
  const tx0 = await p.evaluate(() => parseFloat(document.getElementById('works-track').style.getPropertyValue('--tx')));
  await p.evaluate((y) => scrollTo(0, y), g.top + g.h * 0.55); await espera(500);
  const tx1 = await p.evaluate(() => parseFloat(document.getElementById('works-track').style.getPropertyValue('--tx')));
  ok('Galeria horizontal acompanha a rolagem vertical', tx1 < tx0 - 300, tx0 + ' → ' + tx1);
  const alt = await p.evaluate(() => [...new Set([...document.querySelectorAll('.wk__ph')].map((b) => Math.round(b.getBoundingClientRect().height)))]);
  ok('Galeria: altura de referência única', alt.length === 1, alt.join(','));
  ok('Galeria: sem barra de progresso nem contadores', await p.evaluate(() => !document.querySelector('.works__prog, .works__meta, .works__now, .works__dots')));
  await shot(p, '06-galeria-horizontal');
  await p.evaluate((y) => scrollTo(0, y), g.top + g.h + 50); await espera(500);
  ok('Rolagem segue normalmente após a galeria', await p.evaluate(() => document.getElementById('videos').getBoundingClientRect().top < innerHeight));

  // visualização de produção
  await p.evaluate((y) => scrollTo(0, y), g.top + 300); await espera(500);
  await p.click('.wk .wk__open'); await espera(800);
  ok('Produção: visualização exclusiva abre', await p.evaluate(() => !document.getElementById('viewer').hidden));
  await shot(p, '07-producao-aberta');
  const nVer = await p.evaluate(() => window.TC.galeria.filter((f) => f.evento === 'multiverso-verisure-2025').length);
  for (let i = 0; i < nVer; i++) { await p.keyboard.press('ArrowRight'); await espera(200); }
  ok('Produção: avança para o próximo evento', /Pharmapele/.test(await p.textContent('#vw-ev')));
  await p.click('#vw-next-ev'); await espera(800);
  ok('Produção: botão de próximo evento', /Fuiali/.test(await p.textContent('#vw-ev')));
  await p.keyboard.press('Escape'); await espera(500);
  ok('Produção: fecha com Esc', await p.evaluate(() => document.getElementById('viewer').hidden));

  // vídeos
  await p.evaluate(() => document.getElementById('videos').scrollIntoView()); await espera(900);
  const abas = await p.$$eval('#videos [role=tab]', (t) => t.map((x) => x.textContent));
  ok('Vídeos: seletor com um agrupamento por evento publicado', abas.length === 6 && abas.includes('Innovation Meeting BR') && abas.includes('International Workshop LKcursos') && abas.includes('II Congresso Pernambucano de Inovação & Integração em Saúde'), abas.join(' | '));
  ok('Vídeos: arquivos sem evento identificado ficam fora do site', await p.evaluate(() => !document.querySelector('video[src*="a-identificar"]') && (window.TC.pendentes || []).length === 2 && !window.TC.videos.some((v) => v.pendente)));
  ok('Vídeos: nenhum motion na aba Vídeos e nenhum vídeo na aba Motions', await p.evaluate(() => window.TC.videos.every((v) => v.tipo === 'video') && window.TC.motions.every((m) => m.tipo === 'motion')));
  ok('Vídeos: só o player principal existe (sem pré-carregar todos os vídeos)', await p.evaluate(() => document.querySelectorAll('#reel video').length === 1));
  ok('Vídeos: antes do play só metadados (o próprio vídeo, sem capa gerada)', await p.evaluate(() => { const v = document.querySelector('#reel video'); return v.preload === 'metadata' && !v.poster; }));
  const prop = await p.evaluate(() => { const r = document.querySelector('#reel .pl').getBoundingClientRect(); return { r: r.width / r.height, h: r.height }; });
  ok('Vídeos: player vertical na proporção 9:16', Math.abs(prop.r - 9 / 16) < 0.01 && prop.h <= 900 * 0.75, JSON.stringify(prop));
  ok('Vídeos: ao chegar na seção nada toca sozinho', await p.evaluate(() => document.querySelector('#reel video').paused));
  ok('Vídeos: nenhum controle (nativo ou próprio) no player', await p.evaluate(() => { const v = document.querySelector('#reel video'); return !v.controls && !v.hasAttribute('controls') && !document.querySelector('#reel .pl button, #reel .pl input, #reel .pl__bar, #reel .pl__t'); }));
  await p.click('#videos [role=tab]:nth-child(2)'); await espera(1600);
  ok('Vídeos: troca de evento', /Corrida Pink/.test(await p.textContent('#reel .rv__nm')));
  const tv = await p.evaluate(() => { const v = document.querySelector('#reel video'); return { t: v.currentTime, paused: v.paused, muted: v.muted }; });
  ok('Vídeos: clique no evento inicia do começo, com áudio, sem clicar no vídeo', tv.t > 0.3 && tv.t < 2.5 && !tv.paused && !tv.muted, JSON.stringify(tv));
  await shot(p, '08-videos');
  await p.click('#reel .rv__card'); await espera(1600);
  ok('Vídeos: troca encerra o anterior e o novo começa (um só vídeo tocando)', await p.evaluate(() => document.querySelectorAll('#reel video').length === 1 && !document.querySelector('#reel video').paused && [...document.querySelectorAll('video')].filter((v) => !v.paused).length === 1));
  const abaAtiva = await p.evaluate(() => { const t = document.querySelector('#videos [role=tab][aria-selected=true]').getBoundingClientRect(), b = document.querySelector('#videos [role=tablist]').getBoundingClientRect(); return t.left >= b.left - 1 && t.right <= b.right + 1; });
  ok('Vídeos: evento selecionado destacado e inteiro à vista', abaAtiva);
  await p.evaluate(() => document.getElementById('contato').scrollIntoView()); await espera(600);
  ok('Vídeos: sair da seção (rolagem) para imagem e áudio', await p.evaluate(() => [...document.querySelectorAll('video')].every((v) => v.paused)));
  await p.evaluate(() => document.getElementById('videos').scrollIntoView()); await espera(900);
  ok('Vídeos: voltar à seção não retoma sozinho', await p.evaluate(() => [...document.querySelectorAll('video')].every((v) => v.paused)));
  await p.click('#videos [role=tab]:nth-child(1)'); await espera(1000);
  await p.evaluate(() => document.querySelector('.hd__nav a[href="#sobre"]').click()); await espera(120);
  ok('Vídeos: clique no menu para o vídeo na hora', await p.evaluate(() => [...document.querySelectorAll('video')].every((v) => v.paused)));
  await p.goto(BASE + '#video/video-01'); await espera(1200);
  ok('Link direto #video/id → ENESCAP 2026 (mesmo vídeo de antes)', /ENESCAP 2026/.test(await p.textContent('#reel .rv__nm')) && /evento-nao-identificado-a\/video-01\.mp4/.test(await p.evaluate(() => document.querySelector('#reel video').getAttribute('src') || '')));
  ok('Produções: sem o contador "N eventos" e com o título', await p.evaluate(() => !document.getElementById('works-count') && !/\d+ eventos/.test(document.querySelector('.works__lead').textContent) && /Produções realizadas/.test(document.querySelector('.works__lead').textContent)));

  // apresentação
  await p.goto(BASE + '#apresentacao'); await espera(1200);
  ok('Apresentação abre', await p.evaluate(() => !document.getElementById('apresentacao-view').hidden));
  const total = await p.evaluate(() => window.TCDeck.total());
  for (let i = 0; i < total; i++) { await espera(620); await shot(p, '09-slide-' + String(i + 1).padStart(2, '0')); await p.keyboard.press('ArrowRight'); }
  ok('Apresentação: teclado até o fim', (await p.textContent('#pr-n')).startsWith(String(total).padStart(2, '0')), await p.textContent('#pr-n'));
  await p.keyboard.press('Escape'); await espera(900);
  ok('Apresentação: Esc volta ao site', await p.evaluate(() => document.getElementById('apresentacao-view').hidden));

  // métricas e acessibilidade
  await p.goto(BASE + '?semabertura', { waitUntil: 'load' }); await espera(1500);
  const met = await p.evaluate(() => ({ cls: window.__cls, lcp: Math.round(window.__lcp) }));
  ok('CLS < 0,1', met.cls < 0.1, met.cls.toFixed(4));
  ok('LCP local < 2,5 s', met.lcp < 2500, met.lcp + ' ms');
  if (AXE) {
    await p.addScriptTag({ path: AXE });
    await p.evaluate(() => document.querySelectorAll('[data-r]').forEach((n) => n.classList.add('is-in')));
    await espera(1300);
    const ax = await p.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] })).violations.map((v) => v.id + ' (' + v.nodes.length + ') ' + v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' ; ')));
    ok('axe-core WCAG 2 A/AA sem violações', ax.length === 0, ax.join(' | '));
  }
  ok('Sem erros de script/console/requisição', erros.length === 0, erros.join(' | '));
  await shot(p, '00-pagina-inteira', { fullPage: false });
  await ctx.close();

  /* ================= MOTIONS (dados de teste, só nesta verificação) ================= */
  const mctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const mp = await mctx.newPage();
  await mp.route('**/assets/js/dados.js', async (r) => {
    const resp = await r.fetch(); let t = await resp.text();
    t += '\nwindow.TC.motions=[{id:"teste-motion-1",evento:"congresso-apaes-pe-3",pasta:"assets/videos/congresso-apaes-pe-3",arquivo:"apaes-pe-01.mp4",w:720,h:1280,duracao:18.5,loop:true,ordem:1},{id:"apaes-pe-01",evento:"congresso-apaes-pe-3",pasta:"assets/videos/congresso-apaes-pe-3",w:720,h:1280,duracao:18.5}];';
    t += '\nwindow.TC.fotos.push(Object.assign({}, window.TC.fotos[0], { id: "foto-duplicada", arquivo: window.TC.fotos[0].id }));';
    r.fulfill({ response: resp, body: t });
  });
  await mp.goto(BASE + '?semabertura'); await espera(800);
  const ver = await mp.evaluate(() => window.TC.verificacao.erros);
  ok('Cadastro: id repetido e arquivo repetido são bloqueados', ver.some((e) => /id repetido "apaes-pe-01"/.test(e)) && ver.some((e) => /cadastrado duas vezes/.test(e)), ver.join(' | '));
  ok('Cadastro: duplicatas ficam fora do site público', await mp.evaluate(() => window.TC.motions.length === 1 && !window.TC.galeria.some((f) => f.id === 'foto-duplicada')));
  ok('Motions: seção e menu aparecem quando há arquivos', await mp.evaluate(() => !document.getElementById('motions').hidden && !document.querySelector('.hd__nav [data-nav=motions]').hidden));
  await mp.evaluate(() => document.getElementById('motions').scrollIntoView()); await espera(600);
  await mp.click('.mg__it'); await espera(1500);
  const mv = await mp.evaluate(() => { const v = document.querySelector('#mv-stage video'), r = document.querySelector('#mv-stage .pl').getBoundingClientRect(); return { open: !document.getElementById('mot-view').hidden, loop: v.loop, playing: !v.paused, ratio: r.width / r.height }; });
  ok('Motions: prévias sem textos sobre as peças', await mp.evaluate(() => [...document.querySelectorAll('.mg__it')].every((b) => b.textContent.trim() === '')));
  ok('Motions: nome do evento uma vez por grupo', await mp.evaluate(() => document.querySelectorAll('.mg__nm').length === new Set(window.TC.motions.map((m) => m.evento)).size));
  ok('Motions: carrossel horizontal', await mp.evaluate(() => getComputedStyle(document.querySelector('.mg__row')).overflowX === 'auto'));
  ok('Motions: player dedicado, loop e proporção original', mv.open && mv.loop && mv.playing && Math.abs(mv.ratio - 0.5625) < 0.01, JSON.stringify(mv));
  await shot(mp, '10-motion-teste');
  await mp.keyboard.press('Escape'); await espera(300);
  ok('Motions: fecha com Esc', await mp.evaluate(() => document.getElementById('mot-view').hidden));
  await mctx.close();

  /* ================= MOBILE ================= */
  const mo = await browser.newContext(Object.assign({}, devices['iPhone 13']));
  await semSuave(mo);
  const m = await mo.newPage();
  const merr = []; m.on('pageerror', (e) => merr.push(e.message));
  await m.goto(BASE + '?semabertura'); await espera(1800);
  await shot(m, '20-mobile-hero');
  const mh = await m.evaluate(() => { const r = document.getElementById('stage-frame').getBoundingClientRect(); const t = document.querySelector('.mk__num').getBoundingClientRect(); return { fotoNaTela: r.top < innerHeight && r.height > 250, semVideo: !document.querySelector('.stage video'), numeroCabe: t.right <= innerWidth - 8 && t.left >= 0, titulo: t.top > 0, fonte: parseFloat(getComputedStyle(document.querySelector('.mk__num')).fontSize) }; });
  ok('Mobile: hero com fotografia na primeira tela e sem vídeo', mh.fotoNaTela && mh.semVideo && mh.titulo, JSON.stringify(mh));
  ok('Mobile: 20.000+ protagonista sem ultrapassar a tela', mh.numeroCabe && mh.fonte >= 60, mh.fonte + 'px');
  await m.click('.hd__menu'); await espera(800);
  ok('Mobile: menu abre', await cls(m, '#menu', 'is-open'));
  ok('Mobile: foco no fechar', await m.evaluate(() => document.activeElement.classList.contains('menu__close')));
  await shot(m, '21-mobile-menu');
  await m.click('#menu a[href="#producoes"]'); await espera(1200);
  ok('Mobile: menu fecha ao escolher seção', !(await cls(m, '#menu', 'is-open')));
  await m.evaluate(() => document.querySelectorAll('[data-r]').forEach((n) => n.classList.add('is-in'))); await espera(900);
  await shot(m, '22-mobile-producoes');
  const car = await m.evaluate(() => { const r = document.querySelector('.wk__row'); return { snap: getComputedStyle(r).scrollSnapType, larg: r.scrollWidth > r.clientWidth, pin: getComputedStyle(document.querySelector('.works__pin')).position }; });
  ok('Mobile: carrossel nativo com snap e sem fixação', /x/.test(car.snap) && car.larg && car.pin !== 'sticky', JSON.stringify(car));
  const peek = await m.evaluate(() => { const r = [...document.querySelectorAll('.wk__row')].find((x) => x.children.length > 1); if (!r) return null; const b = r.children[1].getBoundingClientRect(); return b.left < innerWidth && b.right > innerWidth; });
  ok('Mobile: parte da próxima foto visível, sem indicadores extras', peek !== false && await m.evaluate(() => !document.querySelector('.works__dots')), String(peek));
  for (const id of ['sobre', 'solucoes', 'videos', 'contato']) { await m.evaluate((i) => document.getElementById(i).scrollIntoView(), id); await espera(700); await shot(m, '23-mobile-' + id); }
  const mv2 = await m.evaluate(() => { const r = document.querySelector('#reel .pl').getBoundingClientRect(); return { w: r.width, h: r.height, vh: innerHeight }; });
  await m.evaluate(() => document.getElementById('contato').scrollIntoView()); await espera(700);
  const mct = await m.evaluate(() => { const b = document.querySelector('.cta').getBoundingClientRect(), n = document.querySelector('.cta__t b').getBoundingClientRect(), f = document.getElementById('ct-foto').getBoundingClientRect(); return { cabe: b.right <= innerWidth && n.right <= b.right, fotoDepois: f.top >= b.bottom, fonte: parseFloat(getComputedStyle(document.querySelector('.cta__t b')).fontSize) }; });
  ok('Mobile: telefone inteiro, legível e antes da fotografia', mct.cabe && mct.fotoDepois && mct.fonte >= 18, JSON.stringify(mct));
  ok('Mobile: player proporcional', mv2.h <= mv2.vh * 0.75 && Math.abs(mv2.w / mv2.h - 0.5625) < 0.01, JSON.stringify(mv2));
  ok('Mobile: sem rolagem horizontal', await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  const msvc = await m.evaluate(async () => { document.getElementById('svc-1').click(); await new Promise((r) => setTimeout(r, 900)); const it = document.querySelector('.svc__it.is-on'), md = document.getElementById('svc-media'); return { dentro: it.contains(md), depoisDoTexto: md.getBoundingClientRect().top >= it.querySelector('.svc__det p:not(.svc__cit)').getBoundingClientRect().bottom }; });
  ok('Mobile: Soluções mostra a imagem logo depois das informações', msvc.dentro && msvc.depoisDoTexto, JSON.stringify(msvc));
  ok('Mobile: fotografias de Produções apenas expositivas', await m.evaluate(() => getComputedStyle(document.querySelector('.wk__ph')).pointerEvents === 'none' && getComputedStyle(document.querySelector('.wk__open')).display === 'none'));
  const mso = await m.evaluate(() => { const r = document.getElementById('socios'), b = r.children; return { snap: getComputedStyle(r).scrollSnapType, peek: b[1].getBoundingClientRect().left < innerWidth, rola: r.scrollWidth > r.clientWidth, depoisDoTexto: r.getBoundingClientRect().top > document.querySelector('.about__body').getBoundingClientRect().bottom }; });
  ok('Mobile: sócios em carrossel com snap, logo após o texto, parte do próximo visível', /x/.test(mso.snap) && mso.peek && mso.rola && mso.depoisDoTexto, JSON.stringify(mso));
  await m.evaluate(() => document.querySelector('.socio').scrollIntoView({ block: 'center' })); await espera(500);
  const s0 = await m.$('.socio'); const bb = await s0.boundingBox();
  await m.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2); await espera(500);
  ok('Mobile: toque no sócio revela o cargo', await m.evaluate(() => document.querySelector('.socio').classList.contains('is-open') && getComputedStyle(document.querySelector('.socio__cargo')).opacity === '1'));
  // deslize horizontal sobre o carrossel não pode revelar o cargo do segundo sócio
  const s1 = await (await m.$$('.socio'))[1].boundingBox(); const cdp = await m.context().newCDPSession(m);
  const tp = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: s1.y + s1.height / 2 }] });
  await tp('touchStart', Math.min(s1.x + 40, 380)); for (let k = 1; k <= 8; k++) { await tp('touchMove', Math.min(s1.x + 40, 380) - k * 22); await espera(16); } await tp('touchEnd'); await espera(700);
  ok('Mobile: deslizar o carrossel não revela o cargo por engano', await m.evaluate(() => !document.querySelectorAll('.socio')[1].classList.contains('is-open')));
  await m.goto(BASE + '?semabertura#apresentacao'); await espera(1300);
  ok('Apresentação na tela: QR Codes ocultos', await m.evaluate(() => [...document.querySelectorAll('.sl__qr')].every((q) => !q.getClientRects().length)));
  ok('Apresentação no modo PDF: QR Codes presentes', await m.evaluate(() => { window.TCDeck.prepararImpressao(); const n = [...document.querySelectorAll('.sl__qr')].filter((q) => q.getClientRects().length).length; dispatchEvent(new Event('afterprint')); return n >= 1; }));
  await shot(m, '24-mobile-apresentacao');
  ok('Mobile: sem erros de script', merr.length === 0, merr.join(' | '));
  await mo.close();

  /* ================= MOVIMENTO REDUZIDO / SEM JS ================= */
  const rc = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
  const r = await rc.newPage();
  await r.goto(BASE); await espera(700);
  ok('Reduzido: sem abertura', !(await cls(r, 'html', 'com-abertura')));
  ok('Reduzido: sem animação do 20.000 e composição final visível', await r.evaluate(() => !/boom/.test(document.documentElement.className) && getComputedStyle(document.querySelector('.mk__num')).opacity === '1'));
  ok('Reduzido: nenhum vídeo toca sozinho', await r.evaluate(() => [...document.querySelectorAll('video')].every((v) => v.paused)));
  ok('Reduzido: galeria sem fixação (rolagem nativa)', await r.evaluate(() => getComputedStyle(document.querySelector('.works__pin')).position !== 'sticky'));
  await rc.close();
  const nc = await browser.newContext({ viewport: { width: 1280, height: 800 }, javaScriptEnabled: false });
  const n = await nc.newPage();
  await n.goto(BASE); await espera(400);
  ok('Sem JS: hero visível', await n.evaluate(() => getComputedStyle(document.querySelector('.mk__num')).opacity === '1' && getComputedStyle(document.querySelector('.intro')).display === 'none'));
  await nc.close();

  await browser.close();
  fs.writeFileSync(path.join(OUT, 'resultado.json'), JSON.stringify(res, null, 1));
  const f = res.filter((x) => !x.ok).length;
  console.log('\n' + (res.length - f) + '/' + res.length + ' verificações aprovadas');
  process.exit(f ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
