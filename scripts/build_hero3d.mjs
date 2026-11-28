/*
 * Empacota o Hero 3D (assets/js/hero3d/*.js + Three.js) em um único script clássico:
 *   assets/js/hero3d.min.js
 * Uso (na pasta do projeto):  npm install  &&  npm run build:hero3d
 * O site publicado não precisa de Node: o arquivo gerado já vai junto.
 */
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const raiz = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

// A logo vai embutida no script (data URI): assim a formação funciona também com o site
// aberto direto do computador (file://), onde o navegador bloqueia a leitura de imagens externas pela cena 3D.
const png = fs.readFileSync(path.join(raiz, 'assets/identidade/tc-logo-grupo-branca.png')).toString('base64');
fs.writeFileSync(path.join(raiz, 'assets/js/hero3d/logo-dados.js'),
  '/* GERADO por scripts/build_hero3d.mjs a partir de assets/identidade/tc-logo-grupo-branca.png — não editar. */\n' +
  'export const LOGO_DADOS = \'data:image/png;base64,' + png + '\';\n');

await build({
  entryPoints: [path.join(raiz, 'assets/js/hero3d/entrada.js')],
  outfile: path.join(raiz, 'assets/js/hero3d.min.js'),
  bundle: true, minify: true, format: 'iife', target: ['es2019'],
  legalComments: 'none',
  banner: { js: '/* Hero 3D — Grupo Telões & Cia. Inclui three.js (MIT, © three.js authors). Fonte: assets/js/hero3d/ */' }
});
console.log('ok: assets/js/hero3d.min.js');
