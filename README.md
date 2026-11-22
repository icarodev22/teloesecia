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
| `?semabertura` | Pula a abertura LED. |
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
  videos/institucional/    vídeo de bastidores (somente no Hero)
  motions/<evento>/        motions (vazio — aguardando material)
  identidade/              assinatura T&C (branca e azul)
```

### Nenhuma imagem repetida

Cada fotografia ou arte aparece **uma única vez** no site. A posição é definida pelo campo `uso` de cada imagem em `dados.js`:

| Posição (`uso`) | Imagem atual |
|---|---|
| `hero` | Plenária, Multiverso Verisure |
| `historia` | Salão montado, Seleção Pharmapele 2026 |
| `solucao:audiovisual` | Palestrante com painel de LED, Multiverso Verisure |
| `solucao:cenografia-stands` | Cenografia de estádio, Seleção Pharmapele 2026 |
| `contato` | Auditório preparado, Conexão Fuiali |
| `galeria` | Verisure (2), Pharmapele (1), Fuiali (2) |

Com só 10 fotos e a regra de não repetir, a galeria ficou com 5. Os grupos "Estruturas", "Comunicação visual" e "Projetos e suporte técnico" mostram uma composição tipográfica até chegarem fotos próprias. Para mudar uma imagem de lugar, basta trocar o `uso` dela.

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

- **Fundo escuro contínuo.** Por trás de tudo há linhas finas e lentas que seguem o traço da assinatura T&C. Os quadrados luminosos ficam reservados à abertura LED.
- **Superfícies azuis com bordas orgânicas.** Aparecem só em dois pontos: Soluções e Contato, cada uma com um recorte assimétrico próprio.
- **Sobreposições controladas.** A terceira fotografia de Nossa História avança sobre a superfície de Soluções, e a fotografia de Soluções ultrapassa o topo da superfície azul.
- **Bordas arredondadas.**
  - Fotografias: 20 a 32 px.
  - Players: 20 px.
  - Botões: formato pílula.
- **Vidro só onde faz sentido.** O efeito translúcido aparece no header flutuante, nos controles sobre vídeo e nos botões da janela de bastidores.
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

## Seções

1. **Hero THE STAGE + marco 20.000.** Fotografia real em moldura arredondada, com a janela do vídeo de bastidores integrada e a composição "Mais de / 20.000+ / eventos pelo Brasil." (texto editável em `hero.marco`, no `dados.js`).
   - **Impacto (cerca de 1,5 s):** logo após a abertura LED, ou já no início quando ela não roda, o número entra levemente ampliado, com revelação por máscara, e se acomoda na posição final. Um brilho azul discreto acompanha a entrada, e a luz do fundo reage.
   - Na sequência entram "Mais de", "eventos pelo Brasil.", a janela de bastidores, os botões e o header.
   - Não há contador de 0 a 20.000. A animação usa só transform, opacity e clip-path, sem filtros pesados.
   - O impacto se repete a cada carregamento completo da página, mas não com movimento reduzido. Sem JavaScript, a composição final aparece direto. Se o script falhar, uma salvaguarda revela tudo em 4,5 s.
   - O vídeo começa sozinho, sem som e em loop.
   - Há botões de play/pause e de som.
   - O movimento do cursor revela a janela, com interpolação suave e limites.
   - Ao rolar, o recorte se expande, o vídeo ganha destaque e a imagem recua para revelar a seção seguinte.
   - No mobile, a composição é própria, com o vídeo visível sem rolar.
2. **Nossa História.** Grid editorial: fotografia à esquerda, texto e caminhos (Produções e Vídeos) à direita, alinhados pela base. Com 2 ou 3 imagens cadastradas em `historia`, a composição se ajusta sozinha.
2b. **Sócios (dentro de Sobre).** Dois retratos 4:5 com cerca de 280 px de largura, centralizados e na mesma linha, com 28 px de espaço entre eles.
   - **Desktop:** ao passar o mouse, a foto ganha um zoom discreto, aparece um degradê escuro embaixo e o cargo é revelado (cerca de 350 ms). O nome fica sempre visível e o tamanho do box não muda.
   - **Mobile:** carrossel com scroll-snap, um retrato centralizado por vez e parte do próximo visível. Um toque revela o cargo e outro toque recolhe, sem atrapalhar o deslize.
   - **Fotos:** em `assets/fotos/institucional/socios/` (originais preservados), com uso `socio`.
   - **Shirley Florencio Resende — CEO** (`socio-01`) e **Ruy Fernandes Nogueira — COO** (`socio-02`), no bloco `socios` de `dados.js`.
3. **Soluções.** Seletor editorial sobre a superfície azul. Os grupos abaixo são propostas de navegação, não departamentos oficiais:
   - **Audiovisual:** painéis de LED, projeção, sonorização e iluminação.
   - **Estruturas:** estruturas para eventos, box truss, palco e mobiliário.
   - **Cenografia e stands:** cenografia, decoração, stands e projetos personalizados, com a frase da arte oficial "Um stand bem planejado posiciona sua marca.".
   - **Comunicação visual:** backdrops e totens.
   - **Projetos e suporte técnico:** assessoria técnica, projetos e informática. Como não há foto real desse serviço, o painel mostra a assinatura T&C em vez de uma foto emprestada de outro serviço.
   - A fotografia troca com uma máscara suave.
   - O serviço ativo ganha cor, peso e um pequeno indicador.
   - "Falar sobre…" leva ao contato já com o assunto preenchido.
4. **Produções realizadas.** Começa direto nas fotografias.
   - No desktop, a galeria corre na horizontal conforme a rolagem vertical, com profundidade discreta.
   - Todas as fotos têm a mesma altura de referência, sem cortes (a largura segue a proporção). Cada evento fica separado do seguinte por uma linha fina, com o nome junto às suas fotos.
   - Sem barra de progresso, contadores ou indicadores.
   - No mobile, cada evento é um carrossel com scroll snap, deixando visível parte da próxima foto.
   - "Ver produção" abre a visualização exclusiva daquele evento.
5. **Vídeos.** Sala de exibição minimalista, com seletor de eventos e player na proporção original (9:16 ganha composição própria). Ao lado, uma lista com os outros eventos (sem imagens extraídas dos vídeos).
6. **Motions.** Um carrossel horizontal por evento, que pode ser arrastado com mouse ou toque.
   - O nome do evento aparece uma vez, sobre o grupo. As peças não têm legenda, número ou selo.
   - Cada prévia é o próprio motion, em loop e sem som enquanto está visível, e pausa fora da tela.
   - Clicar abre o player ampliado (som, tela cheia, loop), na proporção original.
   - **A seção e o item de menu ficam ocultos enquanto não houver arquivos.**
7. **Contato.** Duas áreas: informações comerciais à esquerda e fotografia à direita, sem nenhum texto sobre a foto.
   - Informações, nesta ordem: título, texto curto, botão de WhatsApp **(81) 9 8279-2866** com mensagem de orçamento, e-mail **comercial@teloesecia.com.br** (mailto), Instagram e site.
   - Cada dado aparece uma vez.
   - No mobile, a ordem é título, texto, WhatsApp, e-mail e, por último, a fotografia.

A **apresentação comercial** (`#apresentacao` ou o link no header) tem 8 slides na nova identidade e exporta em PDF 16:9 (`apresentacao-teloes.pdf`).

## Separação das mídias

| Área | Conteúdo |
|---|---|
| Produções | 5 fotografias (uso `galeria`) de 3 eventos: Multiverso Verisure, Seleção Pharmapele 2026, Conexão Fuiali |
| Vídeos | 6 vídeos públicos em 6 eventos: 3º Congresso Estadual das APAEs/PE, Corrida Pink 2026, Innovation Meeting BR, International Workshop LKcursos (4ª edição), II Congresso Pernambucano de Inovação & Integração em Saúde (CPIIS) e 1 evento sem nome confirmado. Mais 2 vídeos cadastrados como pendentes, fora do site |
| Motions | Nenhum arquivo recebido |
| Hero | Vídeo de bastidores (não se repete em outro lugar) |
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

O comando abaixo roda **88 verificações, e as 88 passam**:

```bash
node scripts/validar.js http://localhost:8080/ validacao/ [axe.min.js]
```

O que elas cobrem:
- **Abertura:** duração, exibição uma vez por sessão e botão de pular.
- **Hero:** impacto do 20.000 (início, fim sem resíduos, texto "Mais de 20.000 eventos pelo Brasil"), autoplay silencioso, loop, revelação pelo cursor, som, play/pause e expansão na rolagem.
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

Revisei também as larguras 1440, 1280, 768, 390 e 360 px, sem rolagem horizontal em nenhuma.

## Materiais que ainda faltam

1. WhatsApp e e-mail aplicados conforme o material oficial informado: (81) 9 8279-2866 e comercial@teloesecia.com.br.
2. **Texto institucional** oficial para Nossa História. O texto atual, curto, foi montado a partir dos temas dos materiais oficiais e pode ser trocado em `empresa.historia`.
3. **Nome oficial** do evento do vídeo `video-01` (hoje aparece como "Nome a confirmar").
4. **Arquivos de motion**, com o evento de cada um.
5. **Mais fotografias**, sobretudo da equipe e da operação, das soluções sem imagem própria e mais registros por evento para a galeria, além de **artes oficiais** para `assets/artes/`.
6. **Logo em vetor (SVG)** e códigos de cor do manual da marca. A assinatura atual foi recortada do selo de uma foto, em baixa resolução de origem.
7. **Eventos de 2 vídeos** em `assets/videos/a-identificar/`:
   - credenciamento "Jornada…" no Recife Expo Center, com patrocínio Diex Mídia;
   - montagem que abre com a marca "RioMar Eventos".
8. Confirmação da lista de **Soluções** e dos nomes de eventos transcritos das peças.
8. **Endereço público do site** (`siteUrl`), para os links do PDF abrirem cada vídeo. Hoje apontam para o Instagram.
9. O documento "Hyper-Saturated Fluid" e as **sete capturas do Instagram** não chegaram como anexo. A direção fluida seguiu a descrição escrita. Os dados oficiais (20.000+, serviços, frases da arte de stands, CTA, site e Instagram) vieram do texto do pedido.
10. **Fotos reais de stands** e de **projetos/suporte técnico**, para os grupos de Soluções que hoje não têm imagem própria.
