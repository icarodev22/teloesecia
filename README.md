# Grupo Telões & Cia — site institucional

Site estático em HTML, CSS e JavaScript puro. Não precisa de build e não usa dependências externas em produção.

## Como abrir

- **Rápido:** dê dois cliques em `index.html`.
- **Recomendado (mais próximo de um servidor real):** dentro da pasta do projeto, rode
  ```bash
  python3 -m http.server 8080
  ```
  e acesse `http://localhost:8080/`.
- **Publicar:** envie a pasta inteira para uma hospedagem de arquivos estáticos.

Parâmetros úteis no endereço:

| Parâmetro | Efeito |
|---|---|
| `?revisao` | Mostra a lista do conteúdo que ainda falta. |
| `#apresentacao` | Abre direto a apresentação comercial. |
| `#video/<id>` e `#motion/<id>` | Abrem um vídeo ou motion específico. |

## Regra de mídia (definitiva)

**Vídeos são vídeos, fotografias são fotografias e artes são artes.**
- Nenhuma imagem do site, da apresentação ou do PDF é gerada a partir de arquivos de vídeo. Não há frames, capas, miniaturas nem fundos extraídos de MP4.
- Antes do play, os players carregam só os metadados e mostram **o próprio vídeo** parado. A galeria de motions também exibe o próprio motion.
- Removi o que vinha de vídeo:
  - as 8 capas e miniaturas;
  - os 3 fotogramas da equipe;
  - a assinatura antiga, que tinha sido recortada do vídeo de bastidores.
- A assinatura atual (`assets/identidade/`) foi recortada do selo T&C que aparece na faixa do Instagram de uma **fotografia** oficial. O vetor oficial continua pendente.
- Nas posições fixas (Hero, Nossa História, Soluções, Contato) a foto aparece sem nome de evento, para não se passar por outra produção.

### Organização por categoria

```
assets/
  fotos/<evento>/          fotografias originais (480 / 960 / original)
  artes/                   artes e banners oficiais (vazio — aguardando material)
  videos/<evento>/         vídeos de eventos
  videos/institucional/    (vazio no site publicado: o vídeo de bastidores saiu do Hero)
  motions/<evento>/        motions (vazio — aguardando material)
  identidade/              assinatura T&C (branca e azul)
```

### Nenhuma imagem repetida

Cada fotografia ou arte aparece **uma única vez** no site. A posição é definida pelo campo `uso` de cada imagem em `dados.js`:

| Posição (`uso`) | Imagem atual |
|---|---|
| `hero` | Carrossel de 5 slides (ordem pelo campo `ordem`): plenária Multiverso Verisure, arcos de LED, palestra AAPREV, lounge com luz vermelha e convenção com iluminação laranja (lote de 26/11) |
| `historia` | Salão montado, Seleção Pharmapele 2026 |
| `solucao:audiovisual` | Palestrante com painel de LED, Multiverso Verisure |
| `solucao:estruturas` | Túnel de LED (imagem institucional de apoio, sem evento identificado) |
| `solucao:cenografia-stands` | Cenografia de estádio, Seleção Pharmapele 2026 |
| `solucao:comunicacao-visual` | Backdrop, telões e púlpito da 35ª Jornada de Dermatologia (Pernambucana 2026) |
| `solucao:projetos-suporte` | Técnicos na mesa de operação, AAPREV |
| `contato` | Salão com iluminação azul e vermelha (foto enviada em 22/11, sem nome de evento; a faixa do Instagram foi recortada). A foto anterior (Conexão Fuiali) ficou em `reserva`. |
| `galeria` | Verisure (2), Pharmapele (1), Fuiali (2), Summit MV 2025 (2), CPIIS (2) |
| `socio` | Retratos de Shirley Florencio Resende e Ruy Fernandes Nogueira |

Desde 26/11, "Comunicação visual" e "Projetos e suporte técnico" têm fotos próprias. A composição neutra continua no código para grupos sem foto. Para mudar uma imagem de lugar, basta trocar o `uso` dela.

**Imagem institucional de apoio.** Uma foto marcada com `apoio: true` pode ocupar um grupo de Soluções sem foto específica. Ela aparece sem nome de evento e não é apresentada como registro daquele serviço.

### Verificação automática (`assets/js/registro.js`)

Roda antes do site e checa:
- ids únicos em todas as mídias;
- arquivo cadastrado duas vezes;
- posição com capacidade excedida (hero, contato e cada grupo de soluções recebem 1 imagem; Nossa História recebe até 3);
- grupo de soluções inexistente;
- nomes que indiquem imagem extraída de vídeo (`-capa`, `frame`, `thumb`, `print`, `screenshot`, pastas de vídeo/motion);
- vídeos e motions que não sejam arquivos de vídeo;
- evento não cadastrado.

O que falhar sai do site público e aparece no console e no modo `?revisao`.

### Vídeos aguardando identificação

Vídeos e motions com `pendente: true` (ou sem `evento`) ficam cadastrados e guardados em `assets/videos/a-identificar/`, mas **não aparecem no site**. A lista aparece no modo `?revisao`. Para publicar um deles:
1. Cadastre o evento.
2. Mova o arquivo para a pasta do evento.
3. Preencha `evento` e remova `pendente`.

### Cadastrar novos materiais

1. **Identificar o tipo:** fotografia, arte, vídeo ou motion.
2. **Copiar o arquivo para a pasta da categoria:**
   - fotos em `assets/fotos/<evento>/`;
   - artes em `assets/artes/`;
   - vídeos em `assets/videos/<evento>/`;
   - motions em `assets/motions/<evento>/`.

   Vídeos e motions podem manter o nome original: use o campo `arquivo`.
3. **Cadastrar no bloco correspondente de `dados.js`** com `id`, `tipo`, `evento`, `w`/`h`, `ordem` e, para fotos e artes, `uso`.
4. **Evento desconhecido:** cadastre o evento com `nome: null`. Ele aparece como "Nome a confirmar" e fica sinalizado no modo `?revisao`.
5. **Conferir:** abra o site com `?revisao`. A galeria, os vídeos e os motions se atualizam sozinhos a partir do cadastro.

## Direção visual (v3 — estrutura fluida)

- **Fundo escuro contínuo.** Por trás de tudo há linhas finas e lentas que seguem o traço da assinatura T&C.
- **Superfícies azuis com bordas orgânicas.** Aparecem só em dois pontos: Soluções e Contato, cada uma com um recorte assimétrico próprio.
- **Sobreposições controladas.** A terceira fotografia de Nossa História avança sobre a superfície de Soluções, e a fotografia de Soluções ultrapassa o topo da superfície azul.
- **Bordas arredondadas.**
  - Fotografias: 20 a 32 px.
  - Players: 20 px.
  - Botões: formato pílula.
- **Vidro só onde faz sentido.** O efeito translúcido aparece no header flutuante e nos controles do visualizador de motions.
- **Uma curva de movimento.** Entradas e mudanças de estado usam `cubic-bezier(.22, 1, .36, 1)`, sem efeito elástico.

### Tipografia

Os títulos usam **Manrope** (pesos 500 e 600). Textos e interface usam **Inter** (pesos 400 a 600). As fontes estão em `assets/fonts/` e funcionam sem internet.

A escala é fluida, feita com `clamp()`:

| Elemento | Tamanho |
|---|---|
| Título do Hero | 32 a 60 px |
| Títulos de seção | 26 a 46 px |
| Serviços | 19 a 27 px |
| Texto | 15 a 17,5 px |
| Navegação | 14 px |

O espaçamento entre letras é de −0,03 a −0,04 em nos títulos e próximo de zero no texto. Não há rótulos repetidos acima dos títulos, numeração decorativa nem textos em caixa alta.

### Revelação de texto na rolagem (`assets/js/texto.js`)
- Elementos com `data-rv` têm as palavras reveladas conforme a posição real da rolagem: começam em 30% de opacidade e chegam à cor original do texto; ao subir, voltam. Sem dependências (o projeto não usa GSAP): um único valor `--p` por elemento, atualizado só para os elementos visíveis; cada palavra calcula a opacidade no CSS.
- Aplicado em: título e texto de Nossa História, título e texto do Contato. Não é aplicado no Hero, para não competir com a formação da logo.
- Movimento reduzido: o texto aparece completo e estático.

## Seções

1. **Hero 3D: showroom audiovisual (desde 26/11; segunda versão a partir da imagem de referência).** O Hero é um showroom audiovisual aberto em 3D real (Three.js), percorrido por uma câmera conduzida pela rolagem. Não há plateia: o centro fica livre entre a entrada e o palco.
   - **Cena:** sala de 32 × 40 m com pé-direito de 12 m.
     - **Telão:** painel de LED de 22 × 8 m como protagonista, com gabinetes de 0,5 m, emendas e calibração por gabinete.
     - **Palco:** 20 m de largura, degrau frontal contínuo, filetes de luz azul, escadas balizadas e púlpito. No fundo do palco, uma ribalta de refletores de piso.
     - **Luz:** grid de box truss prateado suspenso por talhas, com duas linhas de moving heads cujos feixes azuis e brancos terminam em manchas de luz no piso, elipsoidais de frente e barras de LED. Torres de treliça nos cantos do palco, cada uma com um aparelho.
     - **Som e laterais:** line arrays entre o telão e os painéis verticais complementares, subwoofers, posto técnico à esquerda, cases de transporte à direita e um console em case aberto em primeiro plano.
     - **Arquitetura (reconstruída em 27/11, `assets/js/hero3d/arquitetura.js`):** referência de auditório corporativo.
       - Paredes laterais em três faixas: lambri grafite com fresta de sombra junto ao piso (com a linha azul discreta rente ao chão); painéis acústicos de tecido navy com frestas de 5 cm e profundidades alternadas; ripas verticais na faixa alta. Uma sanca contínua separa as faixas e esconde a luz. Colunas estruturais de 90 × 55 cm nas posições das antigas pilastras.
       - Teto: rebaixo de gesso junto às paredes com sanca de luz indireta para o centro, vigas de aço em perfil I exatamente sobre os pontos de suspensão das talhas, terças e dois dutos de ar redondos pintados de escuro.
       - Parede do telão: pórtico que avança 1 m. O LED fica num vão com requadro de alumínio escuro, e as laterais do pórtico têm o mesmo sistema de painéis acústicos.
       - Luz arquitetônica real: luzes de área (`RectAreaLight`) escondidas nas sancas (lavagem das paredes de cima para baixo, luz rasante nas ripas, sanca do teto) e uma régua no teto que lava o pórtico. As antigas "lavagens" aditivas, os frisos azuis verticais das pilastras e o brilho pintado no piso foram removidos.
       - A logo GRUPO T&C continua na parede direita, no mesmo lugar, sobre um painel grafite que ocupa o módulo dela.
   - **Plateia e púlpito (27/11, `assets/js/hero3d/plateia.js`):** o showroom virou um auditório corporativo.
     - Cadeiras de auditório com estofado de volume real (assento com coroa e borda arredondada, encosto com abas, apoio lombar e 12° de inclinação), casca traseira grafite, pés laterais de alumínio compartilhados entre vizinhas e braços estofados. Tecido com brilho de fibra (`sheen`) para a forma aparecer no escuro.
     - Dois blocos de fileiras em arco voltadas ao palco, corredor central de 4,4 m (por onde a câmera passa) e corredor transversal. 252 lugares no desktop, 168 no tablet e no celular.
     - Cada peça é um `InstancedMesh`; as cadeiras perto da câmera usam a geometria completa e as distantes uma simplificada, com a mesma silhueta. Ficam na camada 1: fora do reflexo do piso, da captura de ambiente e do mapa de sombras, com sombra de contato instanciada própria.
     - Luz: uma luz geral suave sobre a plateia e um foco dedicado ao púlpito (como numa palestra real).
     - Púlpito moderno no lado esquerdo do palco, fora da área da logo: corpo grafite afunilado, painel frontal com frisos de alumínio, tampo inclinado com aba para papel ou notebook, rodapé recuado, chapa de apoio e microfone gooseneck.
   - **Telão principal: formação da logo (desde 26/11).** O painel começa com milhares de fragmentos dispersos (blocos, linhas e partículas, com respiro) e linhas digitais atravessando. Com a rolagem, eles convergem em arco, com velocidades, escalas e brilhos diferentes, e montam a logo oficial "GRUPO T&C". Fonte: `assets/identidade/tc-logo-grupo-branca.png`, extraída da logo oficial enviada em 26/11 (original intacto em `assets/identidade/originais/logo-grupo-tc-oficial.png`), só sem o fundo, sem redesenho. As posições finais saem da máscara do próprio arquivo.
     - A logo nítida é desenhada pelo shader do painel com o contorno exato do arquivo (limiar de 50% do alfa), bloco a bloco, na mesma ordem em que os fragmentos chegam. No fim, os fragmentos se dissolvem nela e uma onda de luz atravessa a superfície. Depois a logo fica estável, com uma respiração muito leve, sem piscar.
     - A formação vai de 6% a 80% da rolagem do Hero (`FORMACAO` em `config.js`). A câmera chega ao fim aos 88%, num enquadramento centrado na logo. Tudo é reversível: ao subir, os fragmentos voltam a se dispersar.
     - Os fragmentos são um único `InstancedBufferGeometry` (5.200 no desktop, cerca de 3.600 no tablet e cerca de 1.800 no celular), calculados na GPU. Por quadro, a CPU só atualiza dois valores.
     - A luz do telão sobre a sala clareia de leve conforme a logo branca se forma.
     - O arquivo da logo tem 796 × 465 px. Se chegar um vetor oficial, basta trocar o arquivo e atualizar `FORMACAO.proporcao` (altura/largura).
   - **Painéis verticais:** o da esquerda passa as fotos com uso `hero` (com o crédito do evento no canto do Hero); o da direita, composições abstratas em shader (fitas que se cruzam com partículas, feixes de linhas, quadros em perspectiva, faixas com varredura, matriz de pontos em onda).
   - **Câmera:** `assets/js/hero3d/config.js` concentra trajetória, campo de visão, amortecimento, cores, programação do telão e níveis de qualidade. A rolagem do `.stage` (360svh no desktop, 240svh no mobile) define o alvo do percurso, e a câmera o alcança com amortecimento: para quando a rolagem para e volta quando ela volta. No desktop a moldura se abre logo no início, o marco sai de cena, a câmera, baixa e com lente aberta, avança pelo espaço livre com leve desvio lateral até um enquadramento próximo ao palco e, no fim, o Hero recua para revelar Nossa História. O cursor desloca levemente o olhar.
   - **Abertura:** a sala renderizada (`assets/hero3d/sala-*.jpg`, gerada da própria cena) aparece na hora; a cena 3D entra por cima quando fica pronta, com aproximação discreta e luzes subindo. Não há tela de abertura: o site abre direto no Hero (removida em 28/11).
   - **Qualidade de renderização (27/11, segundo as skills Threejs skills main e teloes-hero3d-render; three.js r170 mantido):**
     - *Antialiasing:* `antialias: true` no canvas; no nível alto, o composer usa render target próprio `HalfFloat` com MSAA ×4 (o antialias do canvas não chega aos buffers do composer). O SMAA foi testado: com MSAA a diferença nas bordas foi de 0,4/255 e ele tirava ~18% da nitidez do telão, então não entra no bundle (a importação embutia ~75 KB de texturas de consulta). Para reativar, veja o comentário em `montarComposer()` no `main.js`.
     - *Saneamento HDR:* um passe antes do bloom descarta NaN e limita picos (> 64). Brilhos especulares extremos estouravam o `HalfFloat` e o bloom os espalhava como manchas pretas. As lentes têm rugosidade mínima de 0,14 pelo mesmo motivo.
     - *Pixel ratio:* densidade real da tela, limitada por um teto por nível (2 / 1,75 / 1,5) e por um orçamento de pixels (5,2 / 3,4 / 2,2 milhões). O piso é 1, nunca abaixo. Tablets (lado menor ≥ 600 px) usam o nível médio.
     - *Degradação adaptativa* (abaixo de ~38 fps), em etapas reversíveis: bloom → resolução do reflexo (0,6 → 0,4 → 0,3) → fragmentos (60%) → sombra da luz-chave → pixel ratio em passos de 0,125 até 1. Com folga sustentada, devolve uma etapa por vez.
     - *Reflexos de ambiente da própria sala (27/11):* no primeiro quadro, o `PMREMGenerator` do r170 captura a cena real (telão, paredes iluminadas, treliças, feixes) a partir do meio da sala (`AMBIENTE` em `config.js`). Como o `fromScene` do r170 captura da origem, a cena é deslocada durante a captura. Os metais passam a refletir o que existe na sala. A captura é feita uma vez, com as luzes em 100%.
     - *Piso (27/11):* um único material físico (`MeshStandardMaterial`, epóxi grafite, rugosidade natural pela textura com juntas a cada 4 m). O `Reflector` (MSAA ×4, 75% do canvas no desktop) só produz a imagem refletida. O material do piso a usa no lugar do reflexo de ambiente, e o próprio pipeline PBR aplica Fresnel e rugosidade: o reflexo é forte em ângulo rasante e fraco olhando para baixo. A rugosidade vira desfoque pelos mipmaps da imagem refletida, alongado na vertical, como num piso real. Amostras não finitas são descartadas. Parâmetros em `PISO` (`config.js`). No celular, sem `Reflector`, o piso usa só o ambiente.
     - *Correção no LTC das luzes de área:* quando a visão coincide com a normal, o r170 gerava NaN (pixel preto). `materiais.js` troca essa linha do chunk por uma versão segura.
     - *Moiré e cintilação:* a máscara de pixels do LED vira média antes do moiré (filtro por `fwidth`); as emendas dos gabinetes somem à distância. Os metais têm antialiasing especular (rugosidade aumentada onde a normal varia mais rápido que o pixel); as diagonais das treliças têm o diâmetro real de 25 mm.
     - *Equipamentos:*
       - moving heads com base arredondada e display, garfo com cubos, cabeça torneada, aro e lente de vidro, instanciados por parte (cerca de 15 chamadas para todos);
       - elipsoidais com corpo torneado, garfo e alças; PARs de piso com suporte;
       - line arrays com perfil trapezoidal real, grade recuada com relevo, ferragens e alças;
       - subs com grade, alças e pés; wedges com perfil inclinado voltado ao palco;
       - cases com laminado, perfis de alumínio, cantos esféricos, fechos e rodízios;
       - treliças com conectores a cada 3 m.
     - *Materiais:* microdetalhe procedural só onde muda a leitura: granulado nas carcaças e gabinetes, laminado nos cases, alumínio escovado nas treliças, relevo na grade das caixas, juntas de praticável no palco. Anisotropia máxima do hardware.
     - *Palco:* tampo com cantos arredondados, perfil de alumínio preto nas bordas, frisos de degrau, filetes embutidos e sombras de contato. O púlpito antigo foi removido em 27/11 e um novo, na lateral do palco, voltou com a plateia (abaixo).
     - *Telão:* moldura de alumínio escuro com fresta de sombra. Os fragmentos da logo agora são módulos de LED (moldura fina + matriz 3 × 3 de pixels). As linhas horizontais que atravessavam o painel foram removidas.
     - *Luz:* feixes com borda suave e partículas em suspensão discretas; preenchimento um pouco mais alto. O ACES foi mantido: o AgX foi testado, mas desbotava o azul royal do telão.
     - *Lotes:* as peças estáticas são fundidas por material (`lote.js`), sem mudar a cena. As chamadas de desenho caíram de ~1.270 para ≤ 242 no desktop; o celular fica em 69.
   - **Métricas com a plateia (27/11):** desktop até ~641 mil triângulos e até 265 chamadas no início do percurso; tablet ~505 mil; celular ~260 mil. No teste sem GPU, a cena ficou ~25% mais pesada que antes da plateia.
   - **Métricas de 27/11, depois da arquitetura, dos reflexos e do piso** (`TCHero3D.estado()`):
     - desktop: ≤ 252 chamadas, ~444 mil triângulos, ≤ 37 texturas;
     - tablet: ≤ 151 chamadas, ~436 mil triângulos;
     - celular: 73 chamadas, ~193 mil triângulos.
     - Bundle: ~294 KB com gzip. No teste sem GPU, a cena ficou cerca de 30% mais pesada, principalmente pelas sete luzes de área. Medir em GPU real.
     - O tempo de quadro real precisa ser medido em GPU de verdade; o teste sem GPU serve só para validar a imagem.
   - **Desempenho:** o script (`assets/js/hero3d.min.js`) é carregado depois da primeira imagem. Três níveis de qualidade (bloom e reflexo no desktop; reflexo no tablet; no celular, sem reflexo, com menos feixes e menos cases). O nível desce sozinho se a taxa de quadros cair, e a cena só renderiza com o Hero visível e a aba ativa.
   - **Aparelhos e dimensões (27/11):** validado em 14 formatos (notebook 1280 e 1366, Full HD, QHD, ultrawide 3440, MacBook retina, janela em retrato, iPad Pro em pé, iPad em pé e deitado, celulares de 360 e 390 em pé e deitados).
     - O percurso da câmera é escolhido pelo formato do quadro (largo ≥ 1,15 ou alto), não pela largura da tela, e troca ao girar o aparelho mantendo o progresso. A imagem inicial segue a mesma regra (retrato ou paisagem).
     - O nível de qualidade depende do aparelho: celular (lado menor da tela < 600 px, toque) fica no nível baixo mesmo deitado; tablets no médio.
     - Celular deitado: o marco fica à esquerda e a sala à direita. Telas baixas no layout largo reduzem o marco pela altura, para ele não ser cortado.
     - A imagem refletida no piso usa no máximo 1,25 de densidade e 60% (alto) / 45% (médio) do quadro, sem MSAA: como ela é desfocada pela rugosidade, a diferença na imagem final ficou abaixo de 1% dos pixels.
   - **Alternativas:** sem WebGL 2, no modo leve (até 2 núcleos, pouca memória, economia de dados) ou com `?sem3d`, fica a imagem da sala seguida do carrossel de fotos com crossfade. Com movimento reduzido, fica só a imagem estática, e a rolagem nunca é bloqueada. Se o contexto WebGL cair, o site volta sozinho para essa alternativa.
   - **Editar a cena:** os fontes estão em `assets/js/hero3d/`. Depois de mudar, rode `npm install` e `npm run build:hero3d`. Para refazer as imagens iniciais, abra `?semabertura&cena-estatica=0` e capture o quadro da moldura (`?cena-estatica=0.5` mostra o meio do percurso).
1b. **Hero THE STAGE + marco 20.000.** Fotografia real em moldura arredondada e a composição "Mais de / 20.000+ / eventos pelo Nordeste." (texto editável em `hero.marco`, no `dados.js`).
   - **Impacto (cerca de 1,5 s):** no carregamento, o número entra levemente ampliado, com revelação por máscara, e se acomoda na posição final. Um brilho azul discreto acompanha a entrada, e a luz do fundo reage.
   - Na sequência entram "Mais de", "eventos pelo Nordeste.", os botões e o header.
   - Não há contador de 0 a 20.000. A animação usa só transform, opacity e clip-path, sem filtros pesados.
   - O impacto se repete a cada carregamento completo da página, mas não com movimento reduzido. Sem JavaScript, a composição final aparece direto. Se o script falhar, uma salvaguarda revela tudo em 4,5 s.
   - **Sem vídeo (desde 22/11).** O vídeo de bastidores foi retirado do Hero junto com o elemento, os botões, a lógica de reprodução, os observadores, os estilos e o cadastro `bastidores`. Nada de vídeo é baixado ao abrir a página. Não entrou nenhum elemento no lugar.
   - **Carrossel de fundo (desde 26/11).** As fotos com uso `hero` passam sozinhas, em loop, a cada 6 s, com crossfade de 1,6 s (a nova surge por cima da anterior). O slide 1 é o `<img>` do HTML, então aparece na hora, também sem JS. Cada slide seguinte só entra depois de baixado e decodificado, e o próximo é pré-carregado. O carrossel (só sem a cena 3D) começa depois do carregamento, pausa fora da tela e com a aba oculta, e com movimento reduzido fica parado no slide 1. Enquadramento por foto: `posicao` (desktop) e `posicaoMobile`. O crédito do evento acompanha o slide e some nas fotos sem evento.
   - O movimento do cursor desloca de leve a fotografia.
   - Ao rolar, o recorte se expande e a imagem recua para revelar a seção seguinte.
   - No mobile, a composição é própria: o marco e, logo abaixo, a fotografia.
2. **Nossa História.** Grid editorial: fotografia à esquerda; à direita, o texto institucional e, logo abaixo, os dois sócios. Com 2 ou 3 imagens cadastradas em `historia`, a composição se ajusta sozinha. Não há mais links "Produções realizadas" / "Vídeos de eventos" nesta área (eles continuam no menu).
2b. **Sócios (dentro da coluna de texto de Sobre).** Dois retratos 4:5 com 160 a 190 px de largura, lado a lado, centralizados na coluna, com 18 px entre eles. Não há uma seção separada.
   - **Desktop:** ao passar o mouse, a foto ganha um zoom interno discreto, aparece um degradê escuro embaixo e o cargo é revelado (cerca de 350 ms). O nome fica sempre visível e o tamanho do box não muda.
   - **Mobile:** logo depois do texto, um carrossel com scroll-snap, um retrato em destaque e parte do próximo visível. Um toque revela o cargo e outro recolhe. Um deslize (o dedo anda mais de 8 px) não revela.
   - **Fotos:** em `assets/fotos/institucional/socios/`, com uso `socio`. Os arquivos recebidos estão intactos em `originais/`. Os campos `posicao` e `zoom` enquadram o retrato do busto para cima dentro do box.
   - **Shirley Florencio Resende — CEO** (`socio-shirley`) e **Ruy Fernandes Nogueira — COO** (`socio-ruy`), no bloco `socios` de `dados.js`.
3. **Soluções.** Seletor editorial sobre a superfície azul. Os grupos abaixo são propostas de navegação, não departamentos oficiais:
   - **Audiovisual:** painéis de LED, projeção, sonorização e iluminação.
   - **Estruturas:** estruturas para eventos, box truss, palco e mobiliário.
   - **Cenografia e stands:** cenografia, decoração, stands e projetos personalizados, com a frase da arte oficial "Um stand bem planejado posiciona sua marca.".
   - **Comunicação visual:** backdrops e totens.
   - **Projetos e suporte técnico:** assessoria técnica, projetos e informática. Como não há foto real disponível, o painel mostra a assinatura T&C e os serviços (composição neutra).
   - **Estruturas** usa uma imagem institucional de apoio. **Comunicação visual** e **Projetos e suporte técnico** têm fotos próprias (26/11).
   - **Mobile:** nome e informações da solução ativa e, logo em seguida, a imagem dela. O mesmo painel de imagem muda de lugar, sem duplicar.
   - A fotografia troca com uma máscara suave.
   - O serviço ativo ganha cor, peso e um pequeno indicador.
   - "Falar sobre…" leva ao contato já com o assunto preenchido.
4. **Produções realizadas.** Começa direto nas fotografias.
   - No desktop, a galeria corre na horizontal conforme a rolagem vertical, com profundidade discreta.
   - Todas as fotos têm a mesma altura de referência, sem cortes (a largura segue a proporção). Cada evento fica separado do seguinte por uma linha fina, com o nome junto às suas fotos.
   - Sem barra de progresso, contadores ou indicadores. O antigo "N eventos" abaixo do título foi removido.
   - No mobile, cada evento é um carrossel com scroll snap, deixando visível parte da próxima foto.
   - No desktop, "Ver produção" e as fotos abrem a visualização exclusiva do evento.
   - No mobile, as fotos são apenas expositivas: tocar não abre lightbox, zoom nem modal.
5. **Vídeos.** Sala de exibição minimalista, com seletor de eventos e player na proporção original (9:16 ganha composição própria). Ao lado, uma lista com os outros eventos (sem imagens extraídas dos vídeos).
   - **Apresentação de portfólio, sem player convencional.**
     - Não há controles nativos (`controls` desligado, sem PiP, download ou tela cheia) nem controles próprios: nada de play, barra de progresso, tempo, volume ou tela cheia.
     - O espaço, a proporção 9:16, as bordas e a posição do player não mudaram.
   - **Clique no evento** (aba, setas do teclado ou "Outros eventos"):
     - o vídeo começa do início (`currentTime = 0`) e tenta tocar com áudio;
     - a reprodução é disparada dentro do próprio clique, o que libera o som nos navegadores;
     - a troca é imediata, com uma entrada curta em fade de 320 ms;
     - o anterior para e é descartado (download abortado), então nunca tocam dois vídeos;
     - clicar de novo no evento ativo reinicia o vídeo.
   - **Se o navegador recusar o áudio:**
     - o vídeo não é forçado e não começa sem som;
     - aparece só a frase "Toque no vídeo para assistir.";
     - um toque no próprio vídeo tenta de novo, com som.
   - Tocar no vídeo durante a reprodução pausa e continua (não há botão).
   - **Sair da seção** (rolagem, menu, link para outra seção ou troca de aba do navegador):
     - imagem e som param na hora;
     - o player usado é descartado e um novo, parado, entra no lugar;
     - ao voltar, nada retoma: o visitante escolhe um evento de novo.
     - A seção conta como "ativa" enquanto cruza a faixa central da tela (`IntersectionObserver`).
   - Ao abrir a página, o player fica parado no primeiro evento.
6. **Motions.** Um carrossel horizontal por evento, que pode ser arrastado com mouse ou toque.
   - O nome do evento aparece uma vez, sobre o grupo. As peças não têm legenda, número ou selo.
   - Cada prévia é o próprio motion, em loop e sem som enquanto está visível, e pausa fora da tela.
   - Clicar abre o player ampliado (som, tela cheia, loop), na proporção original.
   - **A seção e o item de menu ficam ocultos enquanto não houver arquivos.**
7. **Contato.** Duas áreas: informações comerciais à esquerda e fotografia à direita, sem nenhum texto sobre a foto.
   - Informações, nesta ordem: título, texto curto, botão de WhatsApp **(81) 9 8279-2866** com mensagem de orçamento, e-mail **comercial@teloesecia.com.br** (mailto), Instagram e site.
   - Cada dado aparece uma vez.
   - No mobile, a ordem é título, texto, WhatsApp, e-mail e, por último, a fotografia.
8. **Rodapé.** Faixa azul-marinho compacta com três partes: logo T&C (esquerda), Instagram e e-mail (centro) e "© 2026 Grupo Telões & Cia" (direita). No mobile, os itens ficam empilhados e centralizados. O telefone não aparece no rodapé, porque o WhatsApp é a ação principal de Contato.

### QR Codes — somente no PDF

Os QR Codes (`assets/qr/`) só existem nos slides da apresentação e só aparecem na exportação.
- Os blocos levam a classe `sl__so-pdf`, que fica com `display: none` fora da impressão.
- Só `html.printing-deck` (ligada por `TCDeck.prepararImpressao()`, pelo botão "Exportar PDF" e por `scripts/gerar_pdf.js`) os exibe.
- Na apresentação em tela, a foto do slide de contato ocupa a altura que seria do QR, sem deixar espaço vazio.
- Depois da impressão (`afterprint`) a classe sai e os QR somem de novo, inclusive ao recarregar.

A **apresentação comercial** (`#apresentacao` ou o link no header) tem 8 slides na nova identidade e exporta em PDF 16:9 (`apresentacao-teloes.pdf`).

## Separação das mídias

| Área | Conteúdo |
|---|---|
| Produções | 9 fotografias (uso `galeria`) de 5 eventos: Multiverso Verisure, Seleção Pharmapele 2026, Conexão Fuiali, Summit MV 2025 e Congresso Pernambucano de Inovação & Integração em Saúde (CPIIS) |
| Vídeos | 6 vídeos públicos em 6 eventos: 3º Congresso Estadual das APAEs/PE, Corrida Pink 2026, Innovation Meeting BR, International Workshop LKcursos (4ª edição), II Congresso Pernambucano de Inovação & Integração em Saúde (CPIIS) e ENESCAP 2026. Mais 2 vídeos cadastrados como pendentes, fora do site |
| Motions | Nenhum arquivo recebido |
| Hero | Sem vídeo (retirado em 22/11) |
| Nossa História | Uma fotografia própria da posição `historia` (sem repetir as da galeria) |

Todo o conteúdo fica em `assets/js/dados.js`:
- O título do Hero é editável (`hero.titulo`, e `\n` quebra a linha).
- Cada arquivo está ligado a um evento e a um tipo de mídia.

### Adicionar um motion

1. Coloque `<id>.mp4` em `assets/motions/<evento>/` (sem capas: a galeria exibe o próprio motion).
2. Acrescente a entrada em `motions` no `dados.js`:
   ```js
   { id: "abertura-01", evento: "selecao-pharmapele-2026",
     pasta: "assets/motions/selecao-pharmapele-2026",
     w: 1920, h: 1080, duracao: 12, loop: true, audio: false }
   ```

### Atualizar o PDF

```bash
node scripts/gerar_pdf.js http://localhost:8080/ apresentacao-teloes.pdf
```

## Validação

O comando abaixo roda **103 verificações, e as 103 passam** (última execução: 22/11/2026):

```bash
node scripts/validar.js http://localhost:8080/ validacao/ [axe.min.js]
```

O que elas cobrem:
- **Abertura:** duração, exibição uma vez por sessão e botão de pular.
- **Hero:** impacto do 20.000 (início, fim sem resíduos, texto "Mais de 20.000 eventos pelo Nordeste"), autoplay silencioso, loop, revelação pelo cursor, som, play/pause e expansão na rolagem.
- **Header e navegação:** comportamento do header e seção ativa.
- **Mídias:** separação entre fotos, vídeos e motions; nenhuma imagem ou poster extraído de vídeo; nenhuma fotografia repetida; bloqueio de id e de arquivo duplicados.
- **Nossa História e Soluções:** proporção das fotos e troca de foto na seleção.
- **Galeria horizontal:** avanço junto com a rolagem e liberação da rolagem depois dela.
- **Visualização de produção e vídeos:** reprodução, troca de vídeo e link direto.
- **Motions:** testados com um dado temporário (proporção, loop, abrir e fechar).
- **Apresentação.**
- **Desempenho:** CLS 0 e LCP local de cerca de 100 ms.
- **Acessibilidade:** axe-core WCAG 2 A/AA sem violações.
- **Mobile:** vídeo visível no Hero, menu, carrossel e ausência de rolagem horizontal.
- **Sem animação e sem JavaScript:** o site continua funcionando.

Também foram auditadas as larguras 1920, 1600, 1440, 1366, 1280, 1024, 768, 430, 414, 390, 375, 360 e 320 px. Em todas, com o `overflow-x: clip` do body desligado, nenhum elemento passa da tela e nenhuma imagem fica deformada ou quebrada. Não houve erros no console.

O validador simula 8 núcleos de CPU, porque em máquinas com 2 núcleos o site entra no modo leve e a galeria horizontal é desativada de propósito.

## Materiais que ainda faltam

1. WhatsApp e e-mail aplicados conforme o material oficial informado: (81) 9 8279-2866 e comercial@teloesecia.com.br.
2. **Texto institucional** oficial para Nossa História. O texto atual, curto, foi montado a partir dos temas dos materiais oficiais e pode ser trocado em `empresa.historia`.
3. ~~Nome oficial do evento do vídeo `video-01`~~ → **ENESCAP 2026** (confirmado em 22/11).
4. **Arquivos de motion**, com o evento de cada um.
5. **Mais fotografias**, sobretudo da equipe e da operação, das soluções sem imagem própria e mais registros por evento para a galeria, além de **artes oficiais** para `assets/artes/`.
6. **Logo em vetor (SVG)** e códigos de cor do manual da marca. A assinatura atual foi recortada do selo de uma foto, em baixa resolução de origem.
7. **Eventos de 2 vídeos** em `assets/videos/a-identificar/`:
   - credenciamento "Jornada…" no Recife Expo Center, com patrocínio Diex Mídia;
   - montagem que abre com a marca "RioMar Eventos".
8. Confirmação da lista de **Soluções** e dos nomes de eventos transcritos das peças.
8. **Endereço público do site** (`siteUrl`), para os links do PDF abrirem cada vídeo. Hoje apontam para o Instagram.
9. O documento "Hyper-Saturated Fluid" e as **sete capturas do Instagram** não chegaram como anexo. A direção fluida seguiu a descrição escrita. Os dados oficiais (20.000+, serviços, frases da arte de stands, CTA, site e Instagram) vieram do texto do pedido.
10. **Fotos reais** para **Comunicação visual** e **Projetos e suporte técnico** (hoje com composição neutra). **Estruturas** também precisa de foto própria, porque usa uma imagem de apoio.
11. **Evento da foto do túnel de LED** (`apoio-588916161`). Ela veio no mesmo lote das fotos do CPIIS, mas o evento não aparece na imagem. Por isso não entrou em Produções.
12. **Edição do CPIIS** nas fotos novas. Os painéis mostram só "CPIIS", sem o "II". Se for a mesma edição do vídeo, troque `evento: "cpiis"` por `"cpiis-2"` nas duas fotos.

## Atualização 02/12/2026 — álbum, orçamento e texto do Hero
- **Hero:** "Mais de 20.000+ eventos pelo **Nordeste**." (`hero.marco.destaque` em `dados.js`).
- **Álbum de fotos:** página `album.html` (carregada só quando visitada) + card na página inicial, logo após Produções.
  Fotos, categorias e capa ficam em `assets/js/album-dados.js` (instruções no topo do arquivo) — sem build.
  Ainda sem fotografias: a página mostra um estado vazio e o card aparece sem imagem.
- **Orçamento:** todo botão com `data-orcamento` abre o formulário (`assets/js/orcamento.js`; modal no desktop,
  painel inferior no celular). A mensagem é montada e enviada ao WhatsApp de `contato.whatsapp`; campos opcionais
  vazios ficam de fora; nada é armazenado. Opções em `orcamento` no `dados.js`.
  "Produção completa" foi pedida, mas não aparece nos materiais oficiais — confirmar com o cliente.

## Atualização 02/12/2026 (noite)
- **Box de orçamento compacto** (440 px no desktop, proporcional no celular): Seu nome, O que você precisa?, Quando?, Onde?, Mais informações → "Solicitar via WhatsApp".
- **Acesso ao álbum:** desktop com foto à esquerda e título/botão à direita; celular com a foto ocupando o card e o texto sobre ela. Capa: plenária Multiverso Verisure 2025 (`capa` em `album-dados.js`). Galeria segue vazia.
- **Desktop/laptop — carregamento do 3D em etapas:** montagem da cena, envio de texturas, compilação (inclusive dos shaders do bloom, em paralelo), reflexo de ambiente e um quadro de aquecimento rodam em tarefas separadas antes da cena aparecer; o fundo animado espera a cena. Celular sem mudança. Marcas `h3d:*` no Performance do navegador mostram cada etapa.
