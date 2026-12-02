/* Fonte compartilhada de eventos. Não grava inscrições nem altera o arquivo JSON. */
(() => {
  "use strict";

  const raiz = new URL("../../", document.currentScript.src);
  const parametros = new URLSearchParams(window.location.search);
  let contextoId = parametros.get("evento") || "";
  let consulta = null;
  const paginasDoEvento = new Set([
    "evento.html",
    "programacao-evento.html",
    "inscricao-atividade-evento.html",
    "editar-atividade-evento.html",
    "gerenciamento-evento.html",
    "adicionar-atividade.html",
    "cadastrar-palestrante.html",
    "gerenciamento-equipe.html",
    "frequencia.html",
    "credenciamento.html",
  ]);
  const rotulos = {
    tecnologia: "Tecnologia",
    educacao: "Educação",
    ciencia: "Ciência e pesquisa",
    cultura: "Cultura",
    empreendedorismo: "Empreendedorismo",
    esportes: "Esportes",
    outros: "Outros",
    presencial: "Presencial",
    online: "Online",
    hibrido: "Híbrido",
    hibrida: "Híbrida",
    palestra: "Palestra",
    oficina: "Oficina",
    minicurso: "Minicurso",
    workshop: "Workshop",
    "mesa-redonda": "Mesa-redonda",
    publicado: "Publicado",
    rascunho: "Rascunho",
  };

  /** Compartilha uma requisição por página; uma falha permite nova tentativa. */
  function carregar() {
    if (!consulta) {
      consulta = (async () => {
        if (window.location.protocol === "file:") {
          throw new Error(
            "Abra o projeto pelo Live Server ou por um servidor HTTP para carregar os eventos.",
          );
        }
        const resposta = await fetch(
          new URL("assets/dados/eventos.json", raiz),
          { cache: "no-store" },
        );
        if (!resposta.ok)
          throw new Error(
            "Não foi possível carregar os eventos. Tente novamente.",
          );
        const dados = await resposta.json();
        if (!Array.isArray(dados.eventos))
          throw new Error("A lista de eventos está em um formato inválido.");
        const ids = new Set();
        for (const evento of dados.eventos) {
          if (
            !evento ||
            typeof evento.id !== "string" ||
            !evento.id.trim() ||
            typeof evento.nome_evento !== "string" ||
            !evento.nome_evento.trim() ||
            ids.has(evento.id)
          ) {
            throw new Error(
              "Confira os identificadores e nomes dos eventos no JSON.",
            );
          }
          ids.add(evento.id);
        }
        return dados.eventos;
      })().catch((erro) => {
        consulta = null;
        throw erro;
      });
    }
    return consulta;
  }

  function publicos(eventos) {
    return eventos.filter(
      (evento) =>
        evento.status === "publicado" && evento.visibilidade === "publico",
    );
  }

  /** Um ID inexistente gera erro; sem ID, abre o primeiro evento disponível. */
  function selecionar(eventos) {
    const evento = contextoId
      ? eventos.find((item) => item.id === contextoId)
      : eventos[0];
    if (!evento)
      throw new Error(
        contextoId
          ? "Evento não encontrado ou indisponível."
          : "Nenhum evento disponível.",
      );
    contextoId = evento.id;
    return evento;
  }

  function url(pagina, id = contextoId) {
    const destino = new URL(pagina, raiz);
    if (id) destino.searchParams.set("evento", id);
    return destino.href;
  }

  /** Chamado também quando cabeçalho e menu chegam por fetch, após a autenticação. */
  function preservarContexto(conteiner = document) {
    if (!contextoId) return;
    conteiner.querySelectorAll("a[href]").forEach((link) => {
      const destino = new URL(link.getAttribute("href"), window.location.href);
      const nome = destino.pathname.split("/").pop();
      if (
        destino.origin === raiz.origin &&
        paginasDoEvento.has(nome) &&
        !destino.searchParams.has("evento")
      ) {
        destino.searchParams.set("evento", contextoId);
        link.href = destino.href;
      }
    });
  }

  function data(
    valor,
    formato = { day: "2-digit", month: "2-digit", year: "numeric" },
  ) {
    if (!valor) return "A confirmar";
    const [ano, mes, dia] = valor.split("-").map(Number);
    const calendario = new Date(Date.UTC(ano, mes - 1, dia));
    if (Number.isNaN(calendario.getTime())) return "A confirmar";
    // Datas de calendário não devem recuar um dia quando o navegador está no Brasil.
    return new Intl.DateTimeFormat("pt-BR", {
      ...formato,
      timeZone: "UTC",
    }).format(calendario);
  }

  function periodo(inicio, termino) {
    return inicio === termino
      ? data(inicio)
      : `${data(inicio)} a ${data(termino)}`;
  }

  function preco(evento) {
    if (evento.taxa_inscricao === "gratuito") return "Gratuito";
    if (
      typeof evento.valor_inscricao !== "number" ||
      !Number.isFinite(evento.valor_inscricao)
    )
      return "Valor a confirmar";
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: evento.moeda || "BRL",
    }).format(evento.valor_inscricao);
  }

  function situacaoInscricoes(evento) {
    if (
      !evento.inicio_inscricao ||
      !evento.prazo_inscricao ||
      evento.inicio_inscricao > evento.prazo_inscricao
    )
      return "indisponiveis";
    const partes = new Intl.DateTimeFormat("pt-BR", {
      timeZone: evento.fuso_horario || "America/Sao_Paulo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());
    const campos = Object.fromEntries(
      partes.map(({ type, value }) => [type, value]),
    );
    const hoje = `${campos.year}-${campos.month}-${campos.day}`;
    if (hoje > evento.prazo_inscricao) return "encerradas";
    if (hoje < evento.inicio_inscricao) return "futuras";
    return "abertas";
  }

  function inscricoesAbertas(evento) {
    return situacaoInscricoes(evento) === "abertas";
  }

  function atividades(evento) {
    return [...(evento.atividades || [])].sort((a, b) =>
      `${a.data_atividade} ${a.horario_inicio}`.localeCompare(
        `${b.data_atividade} ${b.horario_inicio}`,
      ),
    );
  }

  function nomesPalestrantes(evento, atividade) {
    const pessoas = new Map(
      (evento.palestrantes || []).map((pessoa) => [pessoa.id, pessoa.nome]),
    );
    return (
      (atividade.palestrantes || [])
        .map((id) => pessoas.get(id))
        .filter(Boolean)
        .join(", ") || "A confirmar"
    );
  }

  function locais(evento) {
    return [
      ...new Set(
        atividades(evento)
          .map((atividade) => atividade.local_atividade)
          .filter(Boolean),
      ),
    ];
  }

  window.EASEventos = Object.freeze({
    carregar,
    publicos,
    selecionar,
    url,
    preservarContexto,
    data,
    periodo,
    preco,
    situacaoInscricoes,
    inscricoesAbertas,
    atividades,
    nomesPalestrantes,
    locais,
    rotulo: (valor) => rotulos[valor] || valor || "A confirmar",
    imagem: (caminho) => (caminho ? new URL(caminho, raiz).href : ""),
  });
})();
