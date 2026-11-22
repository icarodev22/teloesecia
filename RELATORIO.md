# Relatório — atualização de 22/11/2026

## Arquivos modificados
- `index.html`: Sobre (sócios na coluna de texto, links removidos) e novo rodapé fora da seção Contato.
- `assets/js/dados.js`: 2 eventos novos, 6 fotos na galeria, 1 imagem de apoio para Soluções e novos retratos dos sócios.
- `assets/js/site.js`: Sobre, toque e deslize dos sócios, imagem de Soluções no mobile, Produções sem toque no mobile e rodapé.
- `assets/js/apresentacao.js`: QR Codes marcados como "só PDF"; a foto do slide de contato ocupa a altura do QR na tela.
- `assets/css/site.css`: estilos de sócios, Soluções no mobile, Produções no mobile, rodapé e regra dos QR.
- `scripts/validar.js`: verificações novas; o total passou de 88 para 100.
- `apresentacao-teloes.pdf`: regenerado, com 11 páginas, os QR Codes e as 2 produções novas.
- `README.md` e `previa/`: atualizados.
- Novas mídias:
  - `assets/fotos/summit-mv-2025/`
  - `assets/fotos/cpiis/`
  - `assets/fotos/institucional/apoio/`
  - `assets/fotos/institucional/socios/socio-shirley-*` e `socio-ruy-*`
  - cada pasta tem uma subpasta `originais/` com os arquivos recebidos intactos.

## Produções realizadas — novas fotografias
| Arquivo original | Evento | id |
|---|---|---|
| SaveClip.App_475634509_… | Summit MV 2025 · Mercado e Cliente | sum-475634509 |
| SaveClip.App_475439100_… | Summit MV 2025 · Mercado e Cliente | sum-475439100 |
| SaveClip.App_475280512_… | Summit MV 2025 · Mercado e Cliente | sum-475280512 |
| SaveClip.App_475695508_… | Summit MV 2025 · Mercado e Cliente | sum-475695508 |
| SaveClip.App_584401758_… | Congresso Pernambucano de Inovação & Integração em Saúde · CPIIS | cpi-584401758 |
| SaveClip.App_588998513_… | Congresso Pernambucano de Inovação & Integração em Saúde · CPIIS | cpi-588998513 |
| SaveClip.App_588916161_… | **Evento não identificado na foto**: fora de Produções, usada como apoio em Soluções › Estruturas | apoio-588916161 |

- Encontradas: 7.
- Adicionadas em Produções: 6.
- Duplicadas: 0, conferido por hash exato e por comparação visual com as 7 novas e com as 15 já cadastradas.
- A galeria passou de 5 fotos em 3 eventos para 11 fotos em 5 eventos. O percurso horizontal se ajustou sozinho.

## Problemas encontrados e corrigidos
- **Soluções no mobile:** a imagem aparecia antes das informações (`order: -1`). Agora ela vem logo depois da solução ativa.
- **Produções no mobile:** as fotos abriam a visualização em tela cheia ao toque. Agora são só expositivas.
- **"Ver produção":** a seta decorativa saiu.
- **QR Codes:** apareciam na apresentação em tela. Agora só aparecem na exportação do PDF.
- **Validador:** em máquina de 2 núcleos, o site entra no modo leve e a galeria horizontal deixava de ser testada. O teste agora simula um computador comum.

## Testes executados
- `scripts/validar.js`: **100/100 aprovadas**. Inclui:
  - hover e toque dos sócios;
  - deslize sem revelação acidental;
  - Soluções;
  - galeria horizontal;
  - ausência de QR no site e presença no modo PDF;
  - rodapé;
  - axe-core sem violações;
  - CLS 0;
  - console sem erros.
- **Auditoria de largura:** 1920, 1600, 1440, 1366, 1280, 1024, 768, 430, 414, 390, 375, 360 e 320 px. Com o `overflow-x: clip` do body desligado, nenhum elemento passou da tela. Não houve imagem quebrada ou deformada nem erro no console.
- **PDF:** exportado e convertido em imagens para conferência. São 11 páginas 16:9, com os QR em 3 slides e sem páginas em branco.

## Não validado
- **Dispositivos físicos** (iPhone e Android reais): os testes usaram emulação do Chromium com toque.
- **Safari/WebKit:** não foi testado.

## Pendências de conteúdo
- **Soluções sem foto própria:**
  - **Comunicação visual:** composição neutra.
  - **Projetos e suporte técnico:** composição neutra.
  - **Estruturas:** imagem institucional de apoio.
- **Foto do túnel de LED:** confirmar o evento.
- **Edição do CPIIS nas fotos:** confirmar. Os painéis não mostram o número da edição.
- **Retratos antigos dos sócios** (`socio-01-*`, `socio-02-*`): não são mais usados e ficaram fora do ZIP.
