/*
 * FONTE COMPARTILHADA E CONTEXTO DOS EVENTOS
 *
 * Responsabilidades: consultar assets/dados/eventos.json, validar a lista e os
 * identificadores, selecionar o evento da URL e fornecer funções de formatação e
 * relacionamento de atividades e palestrantes.
 *
 * A consulta usa fetch por HTTP e compartilha uma promessa por página; em caso de
 * falha, libera uma nova tentativa. publicos filtra os registros publicados e públicos,
 * enquanto selecionar usa o parâmetro evento ou o primeiro item da lista recebida.
 *
 * As funções calculam a situação das inscrições conforme o dia no fuso do evento,
 * formatam datas de calendário sem deslocamento local e preços em moeda, ordenam
 * atividades e resolvem os nomes de palestrantes pelos IDs.
 *
 * A função imediata expõe window.EASEventos, usada por paginas-eventos.js,
 * paginas-admin.js e pela integração dos fragmentos. Os links relacionados recebem o
 * parâmetro evento; o arquivo não cria inscrições, controla ocupação de vagas ou grava
 * JSON.
 */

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

  /* Guarda a consulta em andamento para que chamadas simultâneas compartilhem o mesmo resultado. */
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
        /* Usa um conjunto para detectar IDs repetidos antes de disponibilizar o catálogo. */
        const ids = new Set();
        for ( const evento of dados.eventos) {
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
        /* Libera a consulta salva após uma falha para permitir tentar novamente. */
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

  /* Acrescenta o evento atual aos links internos relacionados, sem sobrescrever um evento já informado. */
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
    /* Cria e formata a data em UTC para evitar que o fuso local altere o dia informado no JSON. */
    const calendario = new Date(Date.UTC(ano, mes - 1, dia));
    if (Number.isNaN(calendario.getTime())) return "A confirmar";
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
    /* Obtém o dia atual no fuso do evento. As datas em AAAA-MM-DD podem ser comparadas como texto. */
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
    /* Relaciona os IDs de palestrantes da atividade aos nomes cadastrados no evento. */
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
    rotulo: (valor) => rotulos[valor] || valor || "A confirmar",
    imagem: (caminho) => (caminho ? new URL(caminho, raiz).href : ""),
  });
})();
