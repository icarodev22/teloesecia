# Otimização do Hero 3D — 28/11/2026

O Hero 3D foi restaurado (arquivos originais) e otimizado sem mudar composição, câmera, animações ou abertura.

## Alterações técnicas
- **4 níveis de qualidade** (`assets/js/hero3d/config.js`): ultra (= original), high, medium, low. Todos com a mesma sala, objetos e animações.
- **Detecção pela capacidade real** (`main.js → perfilAparelho`): nome da GPU (WEBGL_debug_renderer_info), núcleos, memória, tamanho máx. de textura, pixels físicos da tela, economia de dados, celular/tablet/desktop. GPU por software → low. `?nivel=ultra|high|medium|low` força um nível.
- **Resolução dinâmica (DRS)**: escala da resolução interna de 100% a 60% (−10% / +5%), tamanho visual do canvas inalterado; aplicada no início do quadro seguinte (sem quadro vazio/piscada).
- **Governador de qualidade**: médias de 1 s, 2 janelas ruins para descer, 4 s boas para subir (espera dobra até 32 s se oscilar), 1,5 s de estabilização após cada ajuste. Degraus: resolução → bloom → reflexo → partículas da logo → sombras.
- **Limite de quadros**: 60 fps (evita 120 fps em telas de 120 Hz) e 30 fps no nível low (bateria/calor).
- **Shaders compilados de forma assíncrona** (`compileAsync`) — a imagem do Hero segue na tela; a abertura começa no primeiro quadro visível.
- **Perda de contexto WebGL**: recupera a cena (um degrau de qualidade a menos, ambiente e sombras recalculados). Só desiste se o navegador não devolver o contexto em 8 s.
- **Suspensão fora da tela**: IntersectionObserver + Page Visibility cancelam o laço; a retomada não reinicia a cena.
- **Barra do Safari/Chrome**: mudanças só de altura (< 20%) em aparelhos de toque esperam 300 ms antes de redimensionar.
- **Celulares estreitos (320–375 px)**: a câmera mantém o campo horizontal para o telão não ser cortado.
- **Sem aceleração gráfica** (renderização por CPU): no mínimo do nível low e abaixo de 12 fps, a cena continua 3D mas desenha só quando a câmera se move.
- Já existiam e foram mantidos: instancing da plateia, LOD, lotes estáticos fundidos por material, sombras sob demanda, descarte de recursos.

## Build
O `hero3d.min.js` foi gerado a partir de `assets/js/hero3d/main.js`, `config.js` e `camera.js`. Um `npm install && npm run build:hero3d` gera o mesmo comportamento.
