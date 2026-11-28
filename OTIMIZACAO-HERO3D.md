# Hero 3D — auditoria e correção de desempenho (28/11/2026)

Cópia da implementação anterior: `_backup_hero3d_2026-11-28/`.

## Diagnóstico (medido, não presumido)
Ambiente: Chromium 64-bit sem GPU (renderização por CPU, llvmpipe) via Playwright. Esse renderizador gasta
tempo na mesma proporção que uma GPU gasta (pixels × custo do shader), então serve para **comparar** custos —
os milissegundos absolutos NÃO valem para aparelhos reais.

| Investigado | Resultado |
|---|---|
| Loops de rAF / instâncias duplicadas | 1 instância, 1 laço de render; fora do Hero a página tem 1 laço (fundo, 60 rAF/s) |
| Listeners duplicados | nenhum (scroll 6, resize 6 — um por módulo) |
| CPU por quadro (JS) | atualização 0,2 ms + preparo do render 2,8 ms — **não é o gargalo** |
| Vazamento de memória | heap estável (42,6 MB) e texturas/geometrias/programas estáveis em 60 s |
| Geometria | 332 mil triângulos/passe, 250 chamadas (plateia já instanciada com LOD, peças estáticas já fundidas) |
| **Resolução interna** | custo ∝ pixels: DPR 1,5 = 1,68×, DPR 2 = 2,53× o custo de DPR 1 — **maior alavanca** |
| **Iluminação** | 18 luzes calculadas por pixel; as 8 de área = ~40% do quadro |
| **MSAA** | o antisserrilhado multiplica o custo por pixel (no renderizador por CPU ~2×; em GPU real, banda) |
| Bloom | ~4% do quadro |
| Reflexo do piso | ~6% |
| Sombras | ~3% (já atualizadas só quando mudam) |
| Fotos do painel lateral | 1440 px decodificadas e enviadas à GPU no quadro em que aparecem (engasgo de ~50 ms) |
| CSS/página | foto do Hero continuava composta sob o canvas; parallax da foto escrevia estilo a cada movimento do mouse; fundo animado desenhava atrás da cena coberta |

Tentativa descartada: recortar luzes por material. Medi a contribuição de cada luz em cada material (8 pontos do
percurso, desktop/celular/tablet). Com critério que preserva a imagem, o ganho foi só 4–5% e dobrava os shaders
compilados — não compensou. As 18 luzes são necessárias ao visual.

## Alterações
- `assets/js/hero3d/config.js` — tetos de resolução interna (DPR) por classe: desktop 1,5 / 1,0 / 0,85 / 0,75 e
  celular-tablet 1,0 / 1,0 / 0,75 / 0,6 (ultra/high/medium/low). Nunca usa a densidade física da tela.
- `assets/js/hero3d/main.js` — controlador por tempo real de quadro (cronômetro de GPU `EXT_disjoint_timer_query_webgl2`
  quando existe; senão intervalo entre quadros), janelas de 1 s, histerese, espera crescente contra oscilação;
  resolução em 4 patamares fixos (100/85/72/60%) — poucos realocamentos de buffer; MSAA do bloom 2× acima de DPR 1;
  texturas novas decodificadas fora da thread principal e enviadas à GPU ao chegar; laço sem closures.
- `assets/js/hero3d/materiais.js` — gancho de pré-envio de textura.
- `assets/js/hero3d/entrada.js` — fotos do painel lateral em 960 px (era 1440).
- `assets/js/hero3d/camera.js` — campo horizontal mantido em celulares estreitos.
- `assets/js/site.js` — sem escrever o parallax da foto quando a cena 3D está ativa; informa quando a cena cobre a tela.
- `assets/js/fundo.js` — não desenha enquanto a cena 3D cobre a tela inteira.
- `assets/css/site.css` — a foto sob a cena sai da composição depois que o 3D aparece.
- `assets/js/hero3d.min.js` — build de produção gerado a partir dos arquivos acima.

## Medições (antes = versão anterior; mesmo motor e mesma cena, custo de desenho no renderizador por CPU)
| Caso | DPR antes → depois | Pixels | Custo |
|---|---|---|---|
| Desktop Full HD (ultra) | 1 → 1 | 2,07 → 2,07 Mpx | igual (±4%, ruído) |
| Notebook retina 1440×900 (high) | 1,67 → 1,0 | 3,60 → 1,30 Mpx | −54% |
| Notebook GPU integrada 1366×768 (medium) | 1,0 → 0,85 | 1,05 → 0,76 Mpx | −20% |
| Celular 390×844 DPR3 (medium) | 1,5 → 0,75 | 0,29 → 0,07 Mpx | −53% |
| Celular de entrada 360×800 (low) | 1,25 → 0,6 | 0,26 → 0,06 Mpx | −61% |

## Testes executados
Abertura (abertura LED → cena 3D em 7 s), 60 s de render com mouse em movimento (heap 42,6 MB estável),
rolagem rápida 3× topo↔fim (mesma instância, sem perda de contexto), saída e volta ao Hero (0 quadros fora,
retoma sem reiniciar), aba oculta simulada (0 quadros), 4 redimensionamentos (sem reiniciar), toque no celular
(sem erros), 12 resoluções de 320 a 2560 px, perda e recuperação de contexto WebGL. Nenhum erro no console.

## Limitações
- Sem GPU no ambiente de teste: não há FPS real medido em nenhum aparelho; o FPS do ambiente (~2) é do renderizador por CPU.
- Não testado em aparelhos reais, Safari, Firefox nem Android/iOS reais (só emulação de tela no Chromium).
- Gestos de rolagem por toque sintéticos não rolam nem o site original neste ambiente (limitação da emulação).
- Aba oculta foi simulada (evento visibilitychange), não uma troca real de aba.
