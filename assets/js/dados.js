/*
 * DADOS DO SITE — GRUPO TELÕES & CIA
 *
 * REGRAS DE MÍDIA (verificadas automaticamente por assets/js/registro.js)
 *  1. Vídeos são vídeos, motions são motions, fotografias são fotografias, artes são artes.
 *     Nenhuma imagem é gerada a partir de vídeo ou motion (sem frames, capas ou miniaturas).
 *  2. Cada fotografia ou arte aparece UMA ÚNICA VEZ no site: o campo "uso" define
 *     a posição pública dela. Não repetir a mesma imagem com outro corte ou zoom.
 *  3. Cada arquivo pertence a um evento (quando aplicável) e a um tipo.
 *
 * CADASTRO — campos de cada mídia
 *   id        identificador único (sem espaços)
 *   tipo      "fotografia" | "arte" | "video" | "motion"
 *   evento    slug do evento (bloco "eventos"); null em artes institucionais
 *   arquivo / pasta   caminho do arquivo (fotos: assets/fotos/<evento>/<id>-<largura>.jpg;
 *             vídeos/motions: pasta + arquivo com o nome original — sem "arquivo", usa <id>.mp4)
 *   w, h      dimensões originais (a proporção vem daqui)
 *   ordem     ordem de exibição dentro do evento/galeria
 *   uso       (fotos e artes) onde a imagem aparece. Valores possíveis:
 *               "galeria"           Produções realizadas (padrão)
 *               "hero"              fotografia principal do Hero
 *               "historia"          Nossa História
 *               "solucao:<id>"      foto de um grupo de Soluções (id do bloco solucoes)
 *               "contato"           fotografia da seção de contato
 *               "socio"             retrato de sócio (Sobre) — ligado pelo bloco "socios"
 *               "reserva"           cadastrada, mas fora do site público
 *
 * Pastas por categoria:
 *   assets/fotos/<evento>/  ·  assets/artes/  ·  assets/videos/<evento>/  ·  assets/videos/institucional/
 *   assets/motions/<evento>/  ·  assets/identidade/
 *
 * Campos vazios ("" ou null) NÃO aparecem no site público.
 * Abra o site com ?revisao para ver pendências e o resultado da verificação.
 */
window.TC = {
  empresa: {
    nome: "Grupo Telões & Cia",
    sigla: "T&C",
    /*
     * Nossa História — texto curto montado a partir dos temas da comunicação
     * oficial (planejamento, precisão técnica, bastidores, equipe técnica
     * especializada, tecnologia para eventos, preparação de estruturas).
     * Substitua pelo texto institucional oficial quando a empresa enviar.
     */
    historia: [
      "Por trás de cada evento, a Telões & Cia trabalha com planejamento, preparação das estruturas e precisão técnica na operação.",
      "A equipe técnica cuida dos bastidores, da tecnologia para eventos à montagem, para que tudo esteja pronto quando o público chegar."
    ],
    // Ano de fundação, cidade-sede etc. — só preencher com informação confirmada.
    fundacao: "",
    sede: ""
  },

  contato: {
    // dados comerciais do material oficial
    whatsapp: "5581982792866",                 // formato internacional, só dígitos
    whatsappExibicao: "(81) 9 8279-2866",
    whatsappMensagem: "Olá! Gostaria de solicitar um orçamento com a Telões & Cia.",
    email: "comercial@teloesecia.com.br",
    texto: "Envie a data, o local e o formato do seu evento pelo WhatsApp ou por e-mail.",
    instagram: "teloeseciaoficial",          // perfil oficial
    chamada: "Solicite seu orçamento"        // CTA usado nos materiais oficiais
  },

  // Endereço público do site (usado nos links e QR codes do PDF).
  // Enquanto vazio, o PDF aponta para o Instagram oficial.
  siteUrl: "",

  /*
   * EVENTOS
   * nome / complemento: transcritos das peças visíveis nas fotos e vídeos.
   * nome null = evento ainda sem nome confirmado (aparece como "Nome a confirmar").
   */
  eventos: {
    "multiverso-verisure-2025": { nome: "Multiverso Verisure", complemento: "Convenção de Vendas 2025" },
    "selecao-pharmapele-2026": { nome: "Seleção Pharmapele 2026", complemento: "Convenção de Franqueados" },
    "conexao-fuiali-3a-edicao": { nome: "Conexão Fuiali", complemento: "3ª edição" },
    "congresso-apaes-pe-3": { nome: "3º Congresso Estadual das APAEs/PE", complemento: "" },
    "corrida-pink-2026-granado": { nome: "Corrida Pink 2026", complemento: "Granado" },
    "evento-nao-identificado-a": { nome: "ENESCAP 2026", complemento: "" },   // nome confirmado em 22/11
    // transcritos das peças visíveis nos vídeos recebidos (painel, backdrop e portal de entrada)
    "innovation-meeting-br": { nome: "Innovation Meeting BR", complemento: "" },
    "workshop-lkcursos-4a-edicao": { nome: "International Workshop LKcursos", complemento: "4ª edição" },
    "cpiis-2": { nome: "II Congresso Pernambucano de Inovação & Integração em Saúde", complemento: "CPIIS" },
    // lote de fotografias recebido em 22/11 — nomes transcritos dos painéis visíveis nas fotos
    "summit-mv-2025": { nome: "Summit MV 2025", complemento: "Mercado e Cliente" },
    // as fotos mostram "CPIIS · Congresso Pernambucano de Inovação & Integração em Saúde", sem número
    // de edição. Se for a mesma edição do vídeo (II), troque o evento das fotos para "cpiis-2".
    "cpiis": { nome: "Congresso Pernambucano de Inovação & Integração em Saúde", complemento: "CPIIS" },
    // lote recebido em 26/11 — nomes transcritos dos painéis visíveis nas fotos
    "aaprev": { nome: "AAPREV", complemento: "Associação dos Advogados Previdenciaristas de Pernambuco" },
    "jornada-dermatologia-pe-2026": { nome: "Pernambucana 2026", complemento: "35ª Jornada de Dermatologia" }
  },

  /*
   * FOTOGRAFIAS — registros reais, cada uma vinculada ao seu evento.
   * Cada foto ocupa uma única posição (campo "uso"). Galeria: 11 fotos de 5 eventos.
   */
  fotos: [
    { id: "mul-569810158", tipo: "fotografia", evento: "multiverso-verisure-2025", uso: "galeria", ordem: 1,
      w: 1440, h: 1440, larguras: [480, 960, 1440], cor: "#575152", alt: "Entrada do evento com painéis de LED e a marca Verisure" },
    { id: "mul-571804588", tipo: "fotografia", evento: "multiverso-verisure-2025", uso: "galeria", ordem: 2,
      w: 1440, h: 1440, larguras: [480, 960, 1440], cor: "#4b2f31", alt: "Participantes com bastões luminosos durante a convenção" },
    { id: "mul-569656212", tipo: "fotografia", evento: "multiverso-verisure-2025", uso: "hero", ordem: 1,
      w: 1440, h: 1440, larguras: [480, 960, 1440], cor: "#2d2117", alt: "Plenária lotada diante do palco com telões laterais" },
    { id: "mul-572602107", tipo: "fotografia", evento: "multiverso-verisure-2025", uso: "solucao:audiovisual", ordem: 1,
      w: 1440, h: 1440, larguras: [480, 960, 1440], cor: "#631d31", alt: "Palestrante no palco com painel de LED ao fundo" },

    { id: "sel-715870753", tipo: "fotografia", evento: "selecao-pharmapele-2026", uso: "galeria", ordem: 1,
      w: 1254, h: 1022, larguras: [480, 960, 1254], cor: "#706f81", alt: "Arena de Negócios com parede azul iluminada e balcões brancos" },
    { id: "sel-716722789", tipo: "fotografia", evento: "selecao-pharmapele-2026", uso: "historia", ordem: 1,
      w: 1254, h: 1022, larguras: [480, 960, 1254], cor: "#4a4642", alt: "Salão montado com mesas, carpete azul e palco ao fundo" },
    { id: "sel-716885932", tipo: "fotografia", evento: "selecao-pharmapele-2026", uso: "solucao:cenografia-stands", ordem: 1,
      w: 1254, h: 1022, larguras: [480, 960, 1254], cor: "#3f4247", alt: "Cenografia com painel de estádio e o escudo Seleção Pharmapele 2026" },

    { id: "con-576527816", tipo: "fotografia", evento: "conexao-fuiali-3a-edicao", uso: "galeria", ordem: 1,
      w: 1080, h: 720, larguras: [480, 960, 1080], cor: "#807c74", alt: "Palco com poltronas e telas de projeção da Conexão Fuiali" },
    { id: "con-580729848", tipo: "fotografia", evento: "conexao-fuiali-3a-edicao", uso: "galeria", ordem: 2,
      w: 1080, h: 721, larguras: [480, 960, 1080], cor: "#909da3", alt: "Mesa com prisma de identificação, taça e kit do participante" },
    // substituída na seção Contato em 22/11 — fica cadastrada, fora do site público
    { id: "con-580649572", tipo: "fotografia", evento: "conexao-fuiali-3a-edicao", uso: "reserva", ordem: 1,
      w: 1080, h: 720, larguras: [480, 960, 1080], cor: "#796d6a", alt: "Auditório preparado com cadeiras e materiais sobre os assentos" },

    /* lote recebido em 22/11 — originais preservados em <pasta>/originais/ com o nome de origem.
       Summit MV: a pedido, só a foto do salão verde (475439100) e a do corredor ficam na galeria; as outras duas vão para reserva. */
    { id: "sum-475634509", tipo: "fotografia", evento: "summit-mv-2025", uso: "reserva", ordem: 1,
      w: 1440, h: 1080, larguras: [480, 960, 1440], cor: "#503c8e", alt: "Plenária montada com telões laterais, painel do Summit MV e poltronas no palco" },
    { id: "sum-475439100", tipo: "fotografia", evento: "summit-mv-2025", uso: "galeria", ordem: 2,
      w: 960, h: 720, larguras: [480, 960], cor: "#3d6457", alt: "Salão com mesas redondas, iluminação cênica no teto e telões do Summit MV" },
    { id: "sum-475280512", tipo: "fotografia", evento: "summit-mv-2025", uso: "reserva", ordem: 3,
      w: 960, h: 720, larguras: [480, 960], cor: "#595060", alt: "Mesas e palco com painel do Summit MV 2025 Mercado e Cliente" },
    { id: "sum-475695508", tipo: "fotografia", evento: "summit-mv-2025", uso: "galeria", ordem: 4,
      w: 960, h: 720, larguras: [480, 960], cor: "#71605e", alt: "Corredor de acesso à plenária com painéis de comunicação visual e iluminação de piso" },
    { id: "cpi-584401758", tipo: "fotografia", evento: "cpiis", uso: "galeria", ordem: 1,
      w: 1080, h: 1350, larguras: [480, 960, 1080], cor: "#4c4e73", alt: "Palestrante diante do painel do CPIIS com o público em primeiro plano" },
    { id: "cpi-588998513", tipo: "fotografia", evento: "cpiis", uso: "galeria", ordem: 2,
      w: 1080, h: 1350, larguras: [480, 960, 1080], cor: "#1f3c81", alt: "Palestrante no palco com painel de LED do CPIIS e tela de apresentação" },

    /* imagem institucional de apoio (sem evento identificado na foto) — usada só em Soluções,
       sem nome de evento. Veio no mesmo lote das fotos do CPIIS; confirmar o evento. */
    { id: "apoio-588916161", tipo: "fotografia", evento: null, pasta: "assets/fotos/institucional/apoio", uso: "solucao:estruturas", ordem: 1,
      w: 1080, h: 1350, larguras: [480, 960, 1080], cor: "#7a74a0", alt: "", apoio: true },

    /* fotografia da seção Contato (enviada em 22/11). Exibida sem nome de evento.
       A faixa do Instagram gravada embaixo foi removida por recorte; original intacto em contato/originais/ */
    { id: "contato-705976139", tipo: "fotografia", evento: null, pasta: "assets/fotos/institucional/contato", uso: "contato", ordem: 1,
      w: 1122, h: 1205, larguras: [480, 960, 1122], cor: "#231850", posicao: "15% 60%",
      alt: "Salão preparado com mesas, cadeiras, painel de LED lateral e iluminação cênica em azul e vermelho" },

    /* CARROSSEL DO HERO (lote de 26/11) — slides 2 a 5; o slide 1 é a plenária Verisure (mul-569656212).
       Ordem dos slides = campo "ordem". Selos, bordas e faixas do Instagram foram removidos por recorte;
       originais intactos em <pasta>/originais/. A primeira foto do lote era uma montagem: entrou só
       a metade de cima (arcos de LED), porque a de baixo tinha o selo do Instagram sobre a plateia.
       Enquadramento: "posicao" (desktop, Hero largo) e "posicaoMobile" (moldura 5:6). */
    { id: "hero-584385379", tipo: "fotografia", evento: null, pasta: "assets/fotos/institucional/hero", uso: "hero", ordem: 2,
      w: 1080, h: 694, larguras: [480, 960, 1080], cor: "#34393f", posicao: "50% 62%", posicaoMobile: "42% 55%",
      alt: "Túnel de arcos hexagonais iluminados em LED sobre carpete azul" },
    { id: "apr-779527783", tipo: "fotografia", evento: "aaprev", pasta: "assets/fotos/aaprev", uso: "hero", ordem: 3,
      w: 816, h: 886, larguras: [480, 816], cor: "#3f384b", posicao: "50% 38%", posicaoMobile: "50% 45%",
      alt: "Palestrante no palco com painel de LED da AAPREV diante da plateia" },
    { id: "hero-707137401", tipo: "fotografia", evento: null, pasta: "assets/fotos/institucional/hero", uso: "hero", ordem: 4,
      w: 1254, h: 1010, larguras: [480, 960, 1254], cor: "#351212", posicao: "50% 42%", posicaoMobile: "62% 50%",
      alt: "Ambiente com mesas altas, banners de marcas e iluminação cênica vermelha" },
    { id: "hero-708123766", tipo: "fotografia", evento: null, pasta: "assets/fotos/institucional/hero", uso: "hero", ordem: 5,
      w: 1122, h: 1090, larguras: [480, 960, 1122], cor: "#402a2c", posicao: "50% 44%", posicaoMobile: "45% 48%",
      alt: "Convenção com participantes em mesas, iluminação laranja no teto e painel de palco" },

    /* SOLUÇÕES — fotos próprias enviadas em 26/11 (substituem a composição neutra).
       Comunicação visual: a original é uma montagem de três fotos; entrou a de cima (backdrop, telões e
       púlpito com a identidade da Jornada). Projetos e suporte técnico: mesa de operação na AAPREV,
       sem a borda e a faixa do Instagram. Originais intactos em <pasta>/originais/. */
    { id: "jor-comunicacao-visual", tipo: "fotografia", evento: "jornada-dermatologia-pe-2026", pasta: "assets/fotos/jornada-dermatologia-pe-2026",
      uso: "solucao:comunicacao-visual", ordem: 1, w: 1932, h: 1092, larguras: [480, 960, 1440, 1932], cor: "#ab9f87", posicao: "70% 40%",
      alt: "Palco com backdrop, painéis e púlpito com a identidade visual da 35ª Jornada de Dermatologia" },
    { id: "apr-suporte-tecnico", tipo: "fotografia", evento: "aaprev", pasta: "assets/fotos/aaprev", uso: "solucao:projetos-suporte", ordem: 1,
      w: 872, h: 892, larguras: [480, 872], cor: "#3e3e56", posicao: "50% 58%",
      alt: "Técnicos operando a mesa de luz e os sistemas de vídeo diante do palco da AAPREV" },

    /* retratos dos sócios (institucionais, sem evento) — originais em socios/originais/
       enquadramento: object-position e ampliação interna (o box mostra o retrato do busto para cima) */
    { id: "socio-shirley", tipo: "fotografia", evento: null, pasta: "assets/fotos/institucional/socios", uso: "socio", ordem: 1,
      w: 1122, h: 1402, larguras: [480, 960, 1122], cor: "#686977", alt: "Shirley Florencio Resende, CEO da Telões & Cia", posicao: "50% 0%", zoom: 1.5 },
    { id: "socio-ruy", tipo: "fotografia", evento: null, pasta: "assets/fotos/institucional/socios", uso: "socio", ordem: 2,
      w: 1086, h: 1448, larguras: [480, 960, 1086], cor: "#493e3f", alt: "Ruy Fernandes Nogueira, COO da Telões & Cia", posicao: "50% 0%", zoom: 1.45 }
  ],

  /*
   * ARTES E BANNERS oficiais — assets/artes/<arquivo>. Mesmas regras de "uso" das fotos.
   * Modelo: { id: "arte-stand-01", tipo: "arte", evento: null, arquivo: "assets/artes/stand-01.jpg",
   *           w: 1080, h: 1350, ordem: 1, uso: "solucao:cenografia-stands", alt: "..." }
   */
  artes: [],

  /* VÍDEOS DE EVENTOS — somente vídeos, agrupados por evento */
  videos: [
    { id: "apaes-pe-01", tipo: "video", evento: "congresso-apaes-pe-3", pasta: "assets/videos/congresso-apaes-pe-3",
      w: 720, h: 1280, duracao: 18.5, ordem: 1 },
    { id: "corrida-pink-01", tipo: "video", evento: "corrida-pink-2026-granado", pasta: "assets/videos/corrida-pink-2026-granado",
      w: 720, h: 1280, duracao: 19.5, ordem: 1 },
    { id: "video-01", tipo: "video", evento: "evento-nao-identificado-a", pasta: "assets/videos/evento-nao-identificado-a",
      w: 720, h: 1280, duracao: 36.2, ordem: 1 },

    // lote recebido em 22/11 — arquivos originais, nomes preservados (já otimizados para streaming)
    { id: "innovation-meeting-br-01", tipo: "video", evento: "innovation-meeting-br", pasta: "assets/videos/innovation-meeting-br",
      arquivo: "SaveClip.App_AQP0zidTGo7_kcDoReREIQY02GriRMOBYxxEncq3yPl_drxJmj2kN0-ybvCWLSpPjUGnvdvkyJyODITp3R5GC5O9054CtHN0VojHxIo.mp4",
      w: 720, h: 1280, duracao: 13.3, ordem: 1 },
    { id: "workshop-lkcursos-01", tipo: "video", evento: "workshop-lkcursos-4a-edicao", pasta: "assets/videos/workshop-lkcursos-4a-edicao",
      arquivo: "SaveClip.App_AQOqtOtuPkTpqeC4rfdv9PdqEz0PjuN01L9YD8L_b2r7nIPs4bHinBKT-MewKU4KC3UmpHAgQ2sS7MGICmEo_B_tFMu0u81bHH29S_w.mp4",
      w: 720, h: 1280, duracao: 27.6, ordem: 1 },
    { id: "cpiis-2-01", tipo: "video", evento: "cpiis-2", pasta: "assets/videos/cpiis-2",
      arquivo: "SaveClip.App_AQPHlsHavrBjfcNfFuVzT0e2PSwLfgsFeCanSpSy8oLDWVmD6DgV86hYwkC8_XsKhvK84nsW7-Vjjg5EHaD0dLRpdHuErZLi4i8KAQY.mp4",
      w: 720, h: 1280, duracao: 10.8, ordem: 1 },

    // AGUARDANDO IDENTIFICAÇÃO DO EVENTO — cadastrados, mas fora do site público (pendente: true)
    { id: "pendente-jornada-recife-expo", tipo: "video", evento: null, pendente: true, pasta: "assets/videos/a-identificar",
      arquivo: "SaveClip.App_AQNT3IwG2PmpBTsxEwTXQhjU8LFHDlmiPbu6qsHcy1fSsLQQTOn1QF0h1EzSb5qua7WtKz8P-6S3YRlzUIsAuzp0rOsyW0nQNdhgXIk.mp4",
      w: 720, h: 1280, duracao: 24.2, ordem: 1,
      nota: "Recife Expo Center; credenciamento com 'Jornada…' (nome cortado) e patrocínio Diex Mídia." },
    { id: "pendente-riomar-montagem", tipo: "video", evento: null, pendente: true, pasta: "assets/videos/a-identificar",
      arquivo: "SaveClip.App_AQNosLEqn4nBUVuTAiKeXwUn6UjnSV5mdwvCPi7la2s3OnY3GM4Ljut0yD-TthDlIHuE8a_pgWeJaciWTav0RrRY5LcKT_UJwYFVE5k.mp4",
      w: 720, h: 1280, duracao: 25.1, ordem: 1,
      nota: "Montagem e público; abre com 'RioMar Eventos' (local/marca, não o nome do evento)." }
  ],

  /*
   * MOTIONS — peças produzidas para eventos (carrossel próprio, agrupado por evento).
   * Nenhum arquivo recebido até o momento. Modelo de entrada:
   * { id: "abertura-01", tipo: "motion", evento: "slug-do-evento",
   *   pasta: "assets/motions/slug-do-evento", arquivo: "nome-original.mp4", ordem: 1,
   *   w: 1920, h: 1080, duracao: 12, loop: true, audio: false }
   * O arquivo é exibido como vídeo original (sem capa). A proporção vem de w/h.
   */
  motions: [],

  /*
   * HERO "THE STAGE" — textos editáveis.
   * O título é uma sugestão editorial, não um slogan oficial.
   */
  hero: {
    identificacao: "Grupo Telões & Cia",
    /*
     * Marco institucional (editável). Texto oficial: "Mais de 20.000 eventos pelo Nordeste" (alterado de "Brasil" em 02/12/2026, a pedido).
     * O "+" é exibido junto ao número; mantenha "Mais de" para não afirmar um número exato.
     */
    marco: { antes: "Mais de", numero: "20.000", depois: "eventos pelo", destaque: "Nordeste" }
  },

  /*
   * SÓCIOS — seção Sobre. Nome e cargo aguardam as informações oficiais:
   * enquanto vazios, o site mostra "Nome a confirmar" / "Cargo a confirmar".
   * foto: id da fotografia com uso "socio".
   */
  socios: [
    { foto: "socio-shirley", nome: "Shirley Florencio Resende", cargo: "CEO" },
    { foto: "socio-ruy", nome: "Ruy Fernandes Nogueira", cargo: "COO" }
  ],


  /*
   * SOLUÇÕES — lista a validar com a empresa.
   * A foto de cada grupo é a fotografia/arte cadastrada com uso "solucao:<id>".
   * Sem foto específica, o grupo pode receber uma fotografia real ainda não usada no site,
   * marcada com apoio: true (imagem institucional de apoio, sem nome de evento).
   * Sem nenhuma foto disponível, o grupo mostra uma composição neutra.
   */
  /*
   * BOX DE ORÇAMENTO (abre em todos os botões "Solicitar orçamento"; envia pelo WhatsApp de contato.whatsapp).
   * servicos: conferidos com os serviços dos materiais oficiais (lista "solucoes" abaixo).
   *   "Produção completa" foi pedida pelo cliente, mas não aparece nos materiais oficiais recebidos — confirmar.
   * deSolucao: qual serviço já vem marcado quando o formulário é aberto a partir de um grupo da seção Soluções.
   */
  orcamento: {
    servicos: ["Estrutura para eventos", "Audiovisual", "Cenografia", "Painéis de LED", "Sonorização", "Iluminação", "Produção completa", "Outros"],
    deSolucao: { "audiovisual": "Audiovisual", "estruturas": "Estrutura para eventos", "cenografia-stands": "Cenografia", "comunicacao-visual": "Outros", "projetos-suporte": "Outros" }
  },

  solucoes: [
    /*
     * Agrupamentos de navegação (não são nomes oficiais de departamentos).
     * itens: serviços citados na bio e nos materiais oficiais.
     */
    { id: "audiovisual", nome: "Audiovisual",
      itens: ["Painéis de LED", "Projeção", "Sonorização", "Iluminação"],
      texto: "Imagem, som e luz para palcos, plenárias e ambientes." },
    { id: "estruturas", nome: "Estruturas",
      itens: ["Estruturas para eventos", "Box truss", "Palco", "Mobiliário"],
      texto: "Estrutura física do evento, do palco ao mobiliário." },
    { id: "cenografia-stands", nome: "Cenografia e stands",
      itens: ["Cenografia", "Decoração", "Stands", "Projetos personalizados"],
      citacao: "Um stand bem planejado posiciona sua marca.",
      texto: "Projetos personalizados, estrutura de alto padrão e identidade visual em cada detalhe." },
    { id: "comunicacao-visual", nome: "Comunicação visual",
      itens: ["Backdrops", "Totens"],
      texto: "Peças que levam a identidade do evento e das marcas para o espaço." },
    { id: "projetos-suporte", nome: "Projetos e suporte técnico",
      itens: ["Assessoria técnica", "Projetos", "Informática"],
      texto: "Planejamento técnico e suporte para o evento acontecer como foi projetado." }
  ]
};
