/*
 * ÁLBUM DE FOTOS — dados (único arquivo a editar para publicar fotografias).
 *
 * Ainda SEM fotografias: o material fotográfico não foi entregue. Enquanto "fotos" estiver vazio,
 * a página mostra um estado vazio discreto e o card da página inicial fica sem imagem.
 *
 * COMO ADICIONAR UMA FOTO
 *   1. Coloque o arquivo em assets/fotos/album/ (JPG ou WebP, lado maior até 2400 px).
 *      Opcional: uma versão menor com o mesmo nome + "-960" (ex.: palco-01-960.jpg) para carregamento rápido.
 *   2. Acrescente um item em "fotos":
 *        { arquivo: "palco-01.jpg", miniatura: "palco-01-960.jpg",
 *          categorias: ["estrutura", "iluminacao"],          // ids da lista "categorias" (uma ou mais)
 *          alt: "Palco com treliças e iluminação cênica",    // descrição real da imagem (acessibilidade)
 *          largura: 2400, altura: 1600,                      // dimensões reais (evita saltos na página)
 *          legenda: "" }                                     // opcional; só nome real de evento/cliente
 *   3. Pronto — não há build. A ordem da lista é a ordem na galeria.
 *
 * COMO ADICIONAR UMA CATEGORIA
 *   Acrescente { id: "sem-espacos-nem-acentos", nome: "Nome exibido" } em "categorias".
 *   "Todas" é automática e não entra na lista.
 *
 * CAPA DO ACESSO NA PÁGINA INICIAL
 *   capa: { src, srcset, alt } — caminhos a partir da raiz do site. É a ÚNICA foto usada nesta etapa
 *   (repetida de Produções, com autorização); a galeria continua vazia até chegar o material oficial.
 */
window.TC_ALBUM = {
  pasta: "assets/fotos/album/",
  capa: {
    src: "assets/fotos/multiverso-verisure-2025/mul-569656212-1440.jpg",
    srcset: "assets/fotos/multiverso-verisure-2025/mul-569656212-480.jpg 480w, assets/fotos/multiverso-verisure-2025/mul-569656212-960.jpg 960w, assets/fotos/multiverso-verisure-2025/mul-569656212-1440.jpg 1440w",
    alt: "Plenária lotada diante do palco com telões laterais — Convenção Multiverso Verisure 2025"
  },
  categorias: [
    { id: "estrutura", nome: "Estrutura" },
    { id: "cenografia", nome: "Cenografia" },
    { id: "audiovisual", nome: "Audiovisual" },
    { id: "iluminacao", nome: "Iluminação" },
    { id: "paineis-led", nome: "Painéis de LED" },
    { id: "producoes", nome: "Produções" }
  ],
  fotos: []
};
