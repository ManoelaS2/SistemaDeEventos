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

/* Prepara os dados e utilitários compartilhados sem expor o estado interno. Lê o evento da URL e publica
   window.EASEventos com consultas, formatações e utilitários; o ID atual e a Promise ficam privados.
   Executada uma vez ao carregar este script. */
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

  /* Retorna a consulta salva ou inicia a leitura do catálogo. Mantém uma Promise em consulta e devolve a
     lista validada quando ela termina; depois de uma falha, a próxima chamada pode iniciar outra busca.
     Usada pelas páginas que precisam dos dados de eventos. */
  function carregar() {
    if (!consulta) {
      /* Busca eventos.json por HTTP e valida a lista e seus IDs. Recusa a abertura pelo protocolo file e
         registros sem ID ou nome, além de IDs repetidos; devolve dados.eventos somente depois dessas
         verificações. Executada quando carregar inicia uma nova consulta. */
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
      })().catch(/* Apaga a consulta com falha e repassa o erro ao chamador. Recebe o erro da leitura, define consulta
         como null e o lança novamente, para que a página mostre a falha e ofereça nova tentativa. Executada
         quando a leitura do catálogo é rejeitada. */ (erro) => {
        /* Libera a consulta salva após uma falha para permitir tentar novamente. */
        consulta = null;
        throw erro;
      });
    }
    return consulta;
  }

  /* Retorna somente eventos publicados e públicos. Recebe uma lista e cria outra com filter, preservando a
     lista original; ambos os campos status e visibilidade precisam permitir a exibição. Usada no catálogo e
     nas consultas sem permissão administrativa. */
  function publicos(eventos) {
    return eventos.filter(
      /* Confere a publicação e a visibilidade de cada evento. Retorna true apenas quando status é publicado
         e visibilidade é publico; registros que atendem a somente uma condição ficam fora da lista. Usada
         por filter ao selecionar os registros públicos. */
      (evento) =>
        evento.status === "publicado" && evento.visibilidade === "publico",
    );
  }

  /* Escolhe o evento da URL ou o primeiro disponível e valida sua existência. Recebe os eventos disponíveis,
     procura contextoId e atualiza esse contexto com o registro encontrado; lança erro se não houver um
     evento válido. Usada nas telas de um evento específico. */
  function selecionar(eventos) {
    const evento = contextoId
      /* Compara cada ID com o evento da URL. Recebe um evento por vez e retorna true quando item.id coincide
         com contextoId; find encerra na primeira correspondência. Usada por find até localizar o registro
         selecionado. */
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

  /* Monta um endereço relativo à raiz com o ID do evento. Recebe o caminho da página e um ID opcional,
     usando o contexto atual como padrão; devolve a URL completa com o parâmetro evento, quando disponível.
     Usada na criação dos links entre páginas relacionadas. */
  function url(pagina, id = contextoId) {
    const destino = new URL(pagina, raiz);
    if (id) destino.searchParams.set("evento", id);
    return destino.href;
  }

  /* Acrescenta o evento atual aos links internos que ainda não têm um ID. Recebe um contêiner ou usa
     document; sem um evento atual, encerra a operação, e com um ID percorre somente links de páginas
     relacionadas. Usada após montar páginas e fragmentos. */
  function preservarContexto(conteiner = document) {
    if (!contextoId) return;
    /* Ajusta cada link interno relacionado sem sobrescrever seu evento. Confere origem, nome da página e
       ausência do parâmetro evento; altera o href apenas se todas essas condições forem atendidas. Executada
       ao preservar o contexto na navegação. */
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

  /* Formata uma data em português usando UTC para preservar o dia. Recebe a data no formato AAAA-MM-DD e
     opções de apresentação; usa UTC e devolve A confirmar se faltar o valor ou a conversão não produzir uma
     data. Usada em fichas, cartões e agendas. */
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

  /* Formata uma data única ou um intervalo de datas. Recebe início e término: se forem iguais, mostra uma
     única data; caso contrário, une as duas datas formatadas com a palavra a. Usada para apresentar os
     períodos do evento e das inscrições. */
  function periodo(inicio, termino) {
    return inicio === termino
      ? data(inicio)
      : `${data(inicio)} a ${data(termino)}`;
  }

  /* Retorna Gratuito, o valor formatado ou um aviso de valor ausente. Lê taxa_inscricao, valor_inscricao e
     moeda do evento; valores numéricos válidos usam Intl.NumberFormat, com BRL quando não há moeda
     informada. Usada ao exibir a taxa de inscrição. */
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

  /* Compara os prazos com o dia atual no fuso do evento. Confere a ordem e a presença dos prazos; devolve
     indisponiveis, futuras, abertas ou encerradas conforme a data obtida no fuso do evento. Usada para
     indicar e filtrar a situação das inscrições. */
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
      /* Transforma cada parte da data em um par de campo e valor. Recebe os campos type e value produzidos
         por Intl e retorna um par, permitindo que Object.fromEntries organize ano, mês e dia por nome. Usada
         ao obter ano, mês e dia no fuso do evento. */
      partes.map(({ type, value }) => [type, value]),
    );
    const hoje = `${campos.year}-${campos.month}-${campos.day}`;
    if (hoje > evento.prazo_inscricao) return "encerradas";
    if (hoje < evento.inicio_inscricao) return "futuras";
    return "abertas";
  }

  /* Informa se as inscrições estão abertas. Recebe um evento e compara o retorno de situacaoInscricoes com
     abertas; situações futuras, encerradas ou indisponíveis resultam em false. Usada nos rótulos de prazo
     dos cartões do catálogo. */
  function inscricoesAbertas(evento) {
    return situacaoInscricoes(evento) === "abertas";
  }

  /* Retorna uma cópia das atividades em ordem cronológica. Aceita um evento sem atividades e usa uma lista
     vazia nesse caso; faz uma cópia antes do sort para não alterar os registros carregados do JSON. Usada
     nas listas e fichas de programação. */
  function atividades(evento) {
    /* Compara data e horário de duas atividades. Recebe duas atividades e retorna a comparação textual de
       data e horário; o formato ano-mês-dia permite organizar os registros cronologicamente. Usada por sort
       enquanto ordena a programação. */
    return [...(evento.atividades || [])].sort((a, b) =>
      `${a.data_atividade} ${a.horario_inicio}`.localeCompare(
        `${b.data_atividade} ${b.horario_inicio}`,
      ),
    );
  }

  /* Relaciona os IDs de palestrantes aos nomes e trata ausências. Recebe o evento e a atividade, monta uma
     consulta por ID e une os nomes encontrados; se nenhum nome existir, devolve A confirmar. Usada na
     apresentação das atividades. */
  function nomesPalestrantes(evento, atividade) {
    /* Relaciona os IDs de palestrantes da atividade aos nomes cadastrados no evento. */
    const pessoas = new Map(
      /* Retorna um par de ID e nome para cada palestrante. Recebe um palestrante e retorna [id, nome],
         formato usado pelo Map para encontrar os nomes sem percorrer todos os perfis a cada ID. Usada por
         map ao montar a tabela de consulta dos nomes. */
      (evento.palestrantes || []).map((pessoa) => [pessoa.id, pessoa.nome]),
    );
    return (
      (atividade.palestrantes || [])
        /* Procura o nome de cada ID vinculado à atividade. Recebe um ID da atividade e consulta o Map; IDs
           sem pessoa correspondente geram undefined e são removidos pelo filter seguinte. Usada por map
           antes de reunir os nomes em um texto. */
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
    /* Traduz um código do catálogo ou mantém o valor recebido. Recebe um código, procura sua tradução em
       rotulos e, se ela não existir, devolve o próprio valor ou A confirmar quando ele estiver vazio. Usada
       para exibir categorias, modalidades e situações. */
    rotulo: (valor) => rotulos[valor] || valor || "A confirmar",
    /* Resolve o caminho de uma imagem pela raiz ou retorna texto vazio. Recebe o caminho relativo e usa new
       URL para devolver o endereço completo; um caminho ausente produz texto vazio para o chamador tratar.
       Usada ao montar capas e fotos dos eventos. */
    imagem: (caminho) => (caminho ? new URL(caminho, raiz).href : ""),
  });
})();
