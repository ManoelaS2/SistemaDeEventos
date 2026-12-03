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

/*
 * Inicia este módulo pela função imediata descrita abaixo.
 *
 * Função imediata: cria um escopo privado e executa a inicialização uma vez ao carregar este
 * arquivo. Constantes, funções e estado permanecem locais; somente as APIs atribuídas
 * explicitamente a window ficam disponíveis aos demais scripts.
 * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
 */
(() => {
  /*
   * Ativa o modo estrito deste escopo para transformar usos incorretos, como atribuições a
   * variáveis não declaradas, em erros detectáveis.
   */
  "use strict";

  /*
   * Define raiz. Inicializa com uma URL resolvida a partir de o texto "../../" e da base
   * document.currentScript.src, evitando depender da subpasta da página.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const raiz = new URL("../../", document.currentScript.src);
  /*
   * Define parametros. Inicializa com um leitor dos parâmetros da consulta window.location.search.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const parametros = new URLSearchParams(window.location.search);
  /*
   * Reserva o estado contextoId: ID do evento recebido na URL e mantido durante a navegação
   * relacionada. Inicializa com parametros.get("evento") || "", usando a alternativa quando o
   * primeiro valor é falso ou vazio.
   * let permite atualizar esse valor conforme o usuário interage ou a consulta avança.
   */
  let contextoId = parametros.get("evento") || "";
  /*
   * Reserva o estado consulta. Inicializa com null.
   * let permite atualizar esse valor conforme o usuário interage ou a consulta avança.
   */
  let consulta = null;
  /*
   * Define paginasDoEvento: conjunto dos nomes de telas cujos links podem receber o parâmetro
   * evento. Inicializa com um conjunto sem duplicatas construído de uma lista na ordem
   * ["\"evento.html\""; "\"programacao-evento.html\""; "\"inscricao-atividade-evento.html\"";
   * "\"editar-atividade-evento.html\""; "\"gerenciamento-evento.html\"";
   * "\"adicionar-atividade.html\""; "\"cadastrar-palest…].
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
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
  /*
   * Define rotulos: tabela de tradução dos códigos do catálogo para nomes de apresentação.
   * Inicializa com um objeto com os campos tecnologia, educacao, ciencia, cultura,
   * empreendedorismo, esportes, outros, presencial, online, hibrido, hibrida, palestra, oficina,
   * minicurso, workshop, mesa-redonda, publicado, rascunho.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const rotulos = {
    /*
     * Propriedade "tecnologia": traduz o código do catálogo para o rótulo legível "Tecnologia",
     * evitando mostrar o identificador interno como título.
     */
    tecnologia: "Tecnologia",
    /*
     * Propriedade "educacao": traduz o código do catálogo para o rótulo legível "Educação",
     * evitando mostrar o identificador interno como título.
     */
    educacao: "Educação",
    /*
     * Propriedade "ciencia": traduz o código do catálogo para o rótulo legível "Ciência e
     * pesquisa", evitando mostrar o identificador interno como título.
     */
    ciencia: "Ciência e pesquisa",
    /*
     * Propriedade "cultura": traduz o código do catálogo para o rótulo legível "Cultura", evitando
     * mostrar o identificador interno como título.
     */
    cultura: "Cultura",
    /*
     * Propriedade "empreendedorismo": traduz o código do catálogo para o rótulo legível
     * "Empreendedorismo", evitando mostrar o identificador interno como título.
     */
    empreendedorismo: "Empreendedorismo",
    /*
     * Propriedade "esportes": traduz o código do catálogo para o rótulo legível "Esportes",
     * evitando mostrar o identificador interno como título.
     */
    esportes: "Esportes",
    /*
     * Propriedade "outros": traduz o código do catálogo para o rótulo legível "Outros", evitando
     * mostrar o identificador interno como título.
     */
    outros: "Outros",
    /*
     * Propriedade "presencial": traduz o código do catálogo para o rótulo legível "Presencial",
     * evitando mostrar o identificador interno como título.
     */
    presencial: "Presencial",
    /*
     * Propriedade "online": traduz o código do catálogo para o rótulo legível "Online", evitando
     * mostrar o identificador interno como título.
     */
    online: "Online",
    /*
     * Propriedade "hibrido": traduz o código do catálogo para o rótulo legível "Híbrido", evitando
     * mostrar o identificador interno como título.
     */
    hibrido: "Híbrido",
    /*
     * Propriedade "hibrida": traduz o código do catálogo para o rótulo legível "Híbrida", evitando
     * mostrar o identificador interno como título.
     */
    hibrida: "Híbrida",
    /*
     * Propriedade "palestra": traduz o código do catálogo para o rótulo legível "Palestra",
     * evitando mostrar o identificador interno como título.
     */
    palestra: "Palestra",
    /*
     * Propriedade "oficina": traduz o código do catálogo para o rótulo legível "Oficina", evitando
     * mostrar o identificador interno como título.
     */
    oficina: "Oficina",
    /*
     * Propriedade "minicurso": traduz o código do catálogo para o rótulo legível "Minicurso",
     * evitando mostrar o identificador interno como título.
     */
    minicurso: "Minicurso",
    /*
     * Propriedade "workshop": traduz o código do catálogo para o rótulo legível "Workshop",
     * evitando mostrar o identificador interno como título.
     */
    workshop: "Workshop",
    /*
     * Propriedade "mesa-redonda": traduz o código do catálogo para o rótulo legível "Mesa-redonda",
     * evitando mostrar o identificador interno como título.
     */
    "mesa-redonda": "Mesa-redonda",
    /*
     * Propriedade "publicado": traduz o código do catálogo para o rótulo legível "Publicado",
     * evitando mostrar o identificador interno como título.
     */
    publicado: "Publicado",
    /*
     * Propriedade "rascunho": traduz o código do catálogo para o rótulo legível "Rascunho",
     * evitando mostrar o identificador interno como título.
     */
    rascunho: "Rascunho",
  };

  /*
   * Função carregar: Compartilha a leitura de eventos.json, exige HTTP, confere o formato da lista
   * e recusa IDs ou nomes ausentes e identificadores duplicados.
   * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
   * @returns promessa do catálogo; após erro uma nova chamada pode repetir a consulta.
   */
  function carregar() {
    /*
     * Inicia a leitura apenas quando não existe uma promessa compartilhada; chamadas simultâneas e
     * posteriores podem aguardar a mesma consulta.
     */
    if (!consulta) {
      /*
       * Atualiza consulta com o tratamento da rejeição da promessa, usando a função de retorno ou
       * tratamento descrita junto de seus parâmetros para limpar o estado ou informar a falha;
       * atualiza a promessa compartilhada; null após falha permite nova tentativa.
       *
       * Função imediata: cria um escopo privado e executa a inicialização uma vez ao carregar este
       * arquivo. Constantes, funções e estado permanecem locais; somente as APIs atribuídas
       * explicitamente a window ficam disponíveis aos demais scripts.
       * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
       * async faz a função devolver uma promessa; await suspende somente esta execução até a
       * operação terminar, permitindo que o navegador continue atendendo a interface.
       *
       * Função de retorno de catch: Recebe a falha da promessa anterior, libera o estado que
       * impediria nova tentativa e propaga ou trata o erro conforme o fluxo.
       *
       * @param erro - falha capturada ou código de falha usado para informar o próximo fluxo.
       * A função de seta captura o escopo externo, permitindo acessar os controles e o estado deste
       * fluxo sem variáveis globais adicionais.
       */
      consulta = (async () => {
        /*
         * Recusa execução pelo protocolo file porque as fontes e os fragmentos precisam ser
         * consultados por HTTP.
         */
        if (window.location.protocol === "file:") {
          /*
           * Interrompe o fluxo normal com um erro com a mensagem o texto "Abra o projeto pelo Live
           * Server ou por um servidor HTTP para carregar os eventos.", destinada ao tratamento do
           * fluxo; o catch ou a rejeição da promessa leva a falha ao tratamento da interface.
           */
          throw new Error(
            "Abra o projeto pelo Live Server ou por um servidor HTTP para carregar os eventos.",
          );
        }
        /*
         * Define resposta. Inicializa com o resultado aguardado de a resposta HTTP da leitura de
         * "new URL(\"assets/dados/eventos.json\", raiz)", com as opções de cache ou cancelamento
         * recebidas.
         * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
         * quando usado.
         *
         * Propriedade "cache": no-store solicita uma leitura atualizada, sem reutilizar uma cópia
         * do cache HTTP.
         */
        const resposta = await fetch(
          new URL("assets/dados/eventos.json", raiz),
          { cache: "no-store" },
        );
        /*
         * Recusa respostas HTTP de erro antes de interpretar o conteúdo; fetch pode resolver mesmo
         * para uma resposta 404 ou 500.
         */
        if (!resposta.ok)
          /*
           * Interrompe o fluxo normal com um erro com a mensagem o texto "Não foi possível carregar
           * os eventos. Tente novamente.", destinada ao tratamento do fluxo; o catch ou a rejeição
           * da promessa leva a falha ao tratamento da interface.
           */
          throw new Error(
            "Não foi possível carregar os eventos. Tente novamente.",
          );
        /*
         * Define dados. Inicializa com o resultado aguardado de os dados convertidos de JSON;
         * formato inválido rejeita a promessa.
         * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
         * quando usado.
         */
        const dados = await resposta.json();
        /*
         * Confere se o JSON ou a resposta do IBGE possui a lista esperada antes da iteração,
         * tratando dados incompletos como falha de leitura.
         */
        if (!Array.isArray(dados.eventos))
          /*
           * Interrompe o fluxo normal com um erro com a mensagem o texto "A lista de eventos está
           * em um formato inválido.", destinada ao tratamento do fluxo; o catch ou a rejeição da
           * promessa leva a falha ao tratamento da interface.
           */
          throw new Error("A lista de eventos está em um formato inválido.");
        /*
         * Define ids. Inicializa com um conjunto vazio usado para reconhecer itens já encontrados.
         * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
         * quando usado.
         */
        const ids = new Set();
        /*
         * Percorre os valores de dados.eventos, um por vez; o vínculo const evento representa o
         * item atual. O laço monta ou valida cada registro mantendo sua ordem.
         */
        for (/* Define evento. Recebe o item ou os campos desta iteração. const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando usado. */ const evento of dados.eventos) {
          /*
           * Exige evento com ID e nome textuais não vazios e identificador único, evitando
           * selecionar ou apresentar registros ambíguos.
           */
          if (
            !evento ||
            typeof evento.id !== "string" ||
            !evento.id.trim() ||
            typeof evento.nome_evento !== "string" ||
            !evento.nome_evento.trim() ||
            ids.has(evento.id)
          ) {
            /*
             * Interrompe o fluxo normal com um erro com a mensagem o texto "Confira os
             * identificadores e nomes dos eventos no JSON.", destinada ao tratamento do fluxo; o
             * catch ou a rejeição da promessa leva a falha ao tratamento da interface.
             */
            throw new Error(
              "Confira os identificadores e nomes dos eventos no JSON.",
            );
          }
          /*
           * Operação: o registro de evento.id no conjunto, permitindo reconhecer duplicatas.
           */
          ids.add(evento.id);
        }
        /*
         * Encerra esta execução devolvendo dados.eventos ao chamador de função imediata.
         */
        return dados.eventos;
      })().catch((erro) => {
        /*
         * Atualiza consulta com null; atualiza a promessa compartilhada; null após falha permite
         * nova tentativa.
         */
        consulta = null;
        /*
         * Interrompe o fluxo normal com erro; o catch ou a rejeição da promessa leva a falha ao
         * tratamento da interface.
         */
        throw erro;
      });
    }
    /*
     * Encerra esta execução devolvendo consulta ao chamador de carregar.
     */
    return consulta;
  }

  /*
   * Função publicos: Seleciona os registros que estão publicados e marcados como públicos, sem
   * aplicar filtro de data ou de conta.
   *
   * @param eventos - lista de registros do catálogo recebida da fonte compartilhada.
   * @returns nova lista de eventos publicados e públicos.
   */
  function publicos(eventos) {
    /*
     * Encerra esta execução devolvendo uma nova lista que mantém apenas os itens aprovados pela
     * condição da função recebida ao chamador de publicos.
     */
    return eventos.filter(
      /*
       * Função de retorno de filter: Avalia cada item e retorna a condição que determina se ele
       * permanece na lista, sem alterar o registro original.
       *
       * @param evento - registro do evento usado para obter seus campos, atividades e palestrantes.
       * A seta sem bloco devolve implicitamente evento.status === "publicado" &&
       * evento.visibilidade === "publico", avaliando a segunda parte somente se a primeira
       * permitir.
       */
      (evento) =>
        evento.status === "publicado" && evento.visibilidade === "publico",
    );
  }

  /*
   * Função selecionar: Procura o ID recebido na URL ou usa o primeiro item da lista fornecida;
   * registra o contexto e acusa ausência de um evento disponível.
   *
   * @param eventos - lista de registros do catálogo recebida da fonte compartilhada.
   * @returns registro do evento selecionado.
   */
  function selecionar(eventos) {
    /*
     * Define evento. Inicializa com o primeiro registro aprovado pela condição da função recebida,
     * ou undefined se não houver correspondência quando contextoId, ou eventos[0] no outro caso.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     *
     * Função de retorno de find: Avalia a correspondência de um registro e permite interromper a
     * procura no primeiro resultado.
     *
     * @param item - registro atual da coleção consultada.
     * A seta sem bloco devolve implicitamente igualdade de valor e tipo entre item.id e contextoId.
     */
    const evento = contextoId
      ? eventos.find((item) => item.id === contextoId)
      : eventos[0];
    /*
     * Decide este ramo pela expressão !evento. Quando a condição não é atendida, segue a
     * alternativa ou as instruções seguintes.
     */
    if (!evento)
      /*
       * Interrompe o fluxo normal com um erro com a mensagem "\"Evento não encontrado ou
       * indisponível.\"" quando contextoId, ou "\"Nenhum evento disponível.\"" no outro caso,
       * destinada ao tratamento do fluxo; o catch ou a rejeição da promessa leva a falha ao
       * tratamento da interface.
       */
      throw new Error(
        contextoId
          ? "Evento não encontrado ou indisponível."
          : "Nenhum evento disponível.",
      );
    /*
     * Atualiza contextoId com evento.id; mantém o ID selecionado para os próximos links
     * relacionados ao evento.
     */
    contextoId = evento.id;
    /*
     * Encerra esta execução devolvendo evento ao chamador de selecionar.
     */
    return evento;
  }

  /*
   * Função url: Resolve o caminho a partir da raiz e inclui o parâmetro evento quando existe um ID,
   * mantendo a navegação vinculada ao contexto.
   *
   * @param pagina - caminho da tela de destino em relação à raiz.
   * @param id - ID do evento acrescentado à URL para preservar o contexto da navegação. Padrão
   * contextoId: reutilizar o evento já selecionado.
   * @returns URL absoluta da página com o contexto opcional.
   */
  function url(pagina, id = contextoId) {
    /*
     * Define destino. Inicializa com uma URL resolvida a partir de pagina e da base raiz, evitando
     * depender da subpasta da página.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const destino = new URL(pagina, raiz);
    /*
     * Decide este ramo pela expressão id. Quando a condição não é atendida, segue a alternativa ou
     * as instruções seguintes.
     */
    if (id) /* Operação: a definição da chave o texto "evento" com id, atualizando o contexto ou o cache. */ destino.searchParams.set("evento", id);
    /*
     * Encerra esta execução devolvendo destino.href ao chamador de url.
     */
    return destino.href;
  }

  /*
   * Função preservarContexto: Percorre links internos conhecidos do evento e acrescenta seu ID
   * somente quando o destino ainda não informa esse parâmetro.
   *
   * @param conteiner - documento ou fragmento já montado onde os seletores devem atuar. Padrão
   * document: atuar no documento inteiro quando nenhum fragmento é indicado.
   * @returns nenhum valor; atualiza os endereços do contêiner.
   */
  function preservarContexto(conteiner = document) {
    /*
     * Sem evento selecionado não há ID a acrescentar aos atalhos; os links mantêm seus destinos
     * originais.
     */
    if (!contextoId) /* Encerra antecipadamente esta execução, sem executar o restante do bloco da função. */ return;
    /*
     * Operação: a execução de uma função para cada item da coleção, sem produzir uma nova lista.
     *
     * Função de retorno de forEach: Executa as instruções para o item atual; o retorno da função
     * não é usado para formar outra lista.
     *
     * @param link - âncora atual cujo destino será lido ou ajustado.
     * A função de seta captura o escopo externo, permitindo acessar os controles e o estado deste
     * fluxo sem variáveis globais adicionais.
     */
    conteiner.querySelectorAll("a[href]").forEach((link) => {
      /*
       * Define destino. Inicializa com uma URL resolvida a partir de o valor atual do atributo
       * "\"href\"", usado para interpretar o estado ou o destino e da base window.location.href,
       * evitando depender da subpasta da página.
       * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
       * quando usado.
       */
      const destino = new URL(link.getAttribute("href"), window.location.href);
      /*
       * Define nome. Inicializa com o último segmento da lista, que corresponde ao nome do arquivo
       * no caminho.
       * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
       * quando usado.
       */
      const nome = destino.pathname.split("/").pop();
      /*
       * Ajusta somente links da mesma origem para telas reconhecidas e que ainda não possuem o
       * parâmetro evento, preservando uma escolha explícita.
       */
      if (
        destino.origin === raiz.origin &&
        paginasDoEvento.has(nome) &&
        !destino.searchParams.has("evento")
      ) {
        /*
         * Operação: a definição da chave o texto "evento" com contextoId, atualizando o contexto ou
         * o cache.
         */
        destino.searchParams.set("evento", contextoId);
        /*
         * Atualiza link.href com destino.href; atualiza o destino do link com um endereço resolvido
         * e o contexto selecionado.
         */
        link.href = destino.href;
      }
    });
  }

  /*
   * Função data: Interpreta ano, mês e dia como calendário em UTC e formata em português, evitando
   * recuar um dia por causa do fuso do navegador.
   *
   * @param valor - valor da operação, do campo ou do item da coleção processada.
   * @param formato - opções de apresentação de dia, mês e ano passadas ao Intl.DateTimeFormat.
   * Padrão { day: "2-digit", month: "2-digit", year: "numeric" }: mostrar dia, mês e ano no padrão
   * definido.
   * @returns data formatada ou A confirmar quando ausente ou inválida.
   *
   * Propriedade "day": define a apresentação do dia com dois dígitos no formato da data.
   *
   * Propriedade "month": define a apresentação do mês com dois dígitos no formato da data.
   *
   * Propriedade "year": define a apresentação numérica do ano para reconstrução ou leitura da data.
   */
  function data(
    valor,
    formato = { day: "2-digit", month: "2-digit", year: "numeric" },
  ) {
    /*
     * Decide este ramo pela expressão !valor. Quando a condição não é atendida, segue a alternativa
     * ou as instruções seguintes.
     */
    if (!valor) /* Encerra esta execução devolvendo o texto "A confirmar" ao chamador de data. */ return "A confirmar";
    /*
     * Define [ano, mes, dia]. Inicializa com uma nova lista com a transformação de cada item pela
     * função recebida.
     * A desestruturação por posição extrai [ano, mes, dia] do par ou da lista sem repetir acessos
     * por índice.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const [ano, mes, dia] = valor.split("-").map(Number);
    /*
     * Define calendario. Inicializa com uma data construída de os milissegundos da data em UTC; o
     * mês recebe índice a partir de zero.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const calendario = new Date(Date.UTC(ano, mes - 1, dia));
    /*
     * Decide este ramo pela expressão Number.isNaN(calendario.getTime()). Quando a condição não é
     * atendida, segue a alternativa ou as instruções seguintes.
     */
    if (Number.isNaN(calendario.getTime())) /* Encerra esta execução devolvendo o texto "A confirmar" ao chamador de data. */ return "A confirmar";
    /*
     * Encerra esta execução devolvendo o texto da data ou do preço no idioma e nas opções do
     * formatador ao chamador de data.
     * ... expande itens ou campos; a cópia é superficial e não duplica profundamente os objetos
     * internos.
     */
    return new Intl.DateTimeFormat("pt-BR", {
      ...formato,
      /*
       * Propriedade "timeZone": escolhe explicitamente o fuso da formatação; UTC preserva a data de
       * calendário e o fuso do evento determina o dia de suas inscrições.
       */
      timeZone: "UTC",
    }).format(calendario);
  }

  /*
   * Função periodo: Evita repetir a mesma data em um evento de um dia e apresenta início e término
   * quando são diferentes.
   *
   * @param inicio - data inicial do intervalo no formato do catálogo.
   * @param termino - data final do intervalo, comparada à data inicial.
   * @returns texto do período formatado.
   */
  function periodo(inicio, termino) {
    /*
     * Encerra esta execução devolvendo a chamada de data; essa função interpreta ano, mês e dia
     * como calendário em UTC e formata em português, evitando recuar um dia por causa do fuso do
     * navegador. quando inicio === termino, ou texto interpolado que combina partes fixas com a
     * chamada de data; essa função interpreta ano, mês e dia como calendário em UTC e formata em
     * português, evitando recuar um dia por causa do fuso do navegador., a chamada de data; essa
     * função interpreta ano, mês e dia como calendário em UTC e formata em português, evitando
     * recuar um dia por causa do fuso do navegador. no outro caso ao chamador de periodo.
     * A interpolação ${...} combina texto fixo com os valores atuais, sem executar o resultado como
     * HTML.
     */
    return inicio === termino
      ? data(inicio)
      : `${data(inicio)} a ${data(termino)}`;
  }

  /*
   * Função preco: Distingue gratuidade de cobrança, verifica se o valor é numérico e finito e
   * formata a moeda do evento ou BRL.
   *
   * @param evento - registro do evento usado para obter seus campos, atividades e palestrantes.
   * @returns Gratuito, preço formatado ou Valor a confirmar.
   */
  function preco(evento) {
    /*
     * Decide este ramo pela expressão evento.taxa_inscricao === "gratuito". Quando a condição não é
     * atendida, segue a alternativa ou as instruções seguintes.
     */
    if (evento.taxa_inscricao === "gratuito") /* Encerra esta execução devolvendo o texto "Gratuito" ao chamador de preco. */ return "Gratuito";
    /*
     * Decide este ramo pela expressão typeof evento.valor_inscricao !== "number" ||
     * !Number.isFinite(evento.valor_inscricao). A combinação usa curto-circuito: a segunda parte só
     * é avaliada quando necessária.
     */
    if (
      typeof evento.valor_inscricao !== "number" ||
      !Number.isFinite(evento.valor_inscricao)
    )
      /*
       * Encerra esta execução devolvendo o texto "Valor a confirmar" ao chamador de preco.
       */
      return "Valor a confirmar";
    /*
     * Encerra esta execução devolvendo o texto da data ou do preço no idioma e nas opções do
     * formatador ao chamador de preco.
     */
    return new Intl.NumberFormat("pt-BR", {
      /*
       * Propriedade "style": currency solicita apresentação monetária, incluindo o símbolo adequado
       * à moeda.
       */
      style: "currency",
      /*
       * Propriedade "currency": informa a moeda do evento, utilizando BRL quando ela não foi
       * fornecida.
       */
      currency: evento.moeda || "BRL",
    }).format(evento.valor_inscricao);
  }

  /*
   * Função situacaoInscricoes: Compara o dia atual no fuso do evento com início e prazo; datas
   * ausentes ou invertidas não produzem inscrições disponíveis.
   *
   * @param evento - registro do evento usado para obter seus campos, atividades e palestrantes.
   * @returns indisponiveis, futuras, abertas ou encerradas.
   */
  function situacaoInscricoes(evento) {
    /*
     * Decide este ramo pela expressão !evento.inicio_inscricao || !evento.prazo_inscricao ||
     * evento.inicio_inscricao > evento.prazo_inscricao. A combinação usa curto-circuito: a segunda
     * parte só é avaliada quando necessária.
     */
    if (
      !evento.inicio_inscricao ||
      !evento.prazo_inscricao ||
      evento.inicio_inscricao > evento.prazo_inscricao
    )
      /*
       * Encerra esta execução devolvendo o texto "indisponiveis" ao chamador de situacaoInscricoes.
       */
      return "indisponiveis";
    /*
     * Define partes. Inicializa com as partes nomeadas da data no fuso configurado, para
     * reconstruir o dia no formato do catálogo.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const partes = new Intl.DateTimeFormat("pt-BR", {
      /*
       * Propriedade "timeZone": escolhe explicitamente o fuso da formatação; UTC preserva a data de
       * calendário e o fuso do evento determina o dia de suas inscrições.
       */
      timeZone: evento.fuso_horario || "America/Sao_Paulo",
      /*
       * Propriedade "year": define a apresentação numérica do ano para reconstrução ou leitura da
       * data.
       */
      year: "numeric",
      /*
       * Propriedade "month": define a apresentação do mês com dois dígitos no formato da data.
       */
      month: "2-digit",
      /*
       * Propriedade "day": define a apresentação do dia com dois dígitos no formato da data.
       */
      day: "2-digit",
    }).formatToParts(new Date());
    /*
     * Define campos. Inicializa com um objeto montado dos pares de chave e valor, permitindo
     * acessar ano, mês e dia pelo nome.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     *
     * Função de retorno de map: Transforma cada item no valor retornado pela expressão ou pelo
     * bloco, construindo uma nova lista.
     *
     * @param { type, value } - desestrutura o objeto e extrai type, value sem precisar repetir o
     * nome do objeto; type identifica a parte da data e value contém seu texto.
     * A seta sem bloco devolve implicitamente uma lista na ordem [type; value].
     */
    const campos = Object.fromEntries(
      partes.map(({ type, value }) => [type, value]),
    );
    /*
     * Define hoje. Inicializa com texto interpolado que combina partes fixas com campos.year,
     * campos.month, campos.day.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     * A interpolação ${...} combina texto fixo com os valores atuais, sem executar o resultado como
     * HTML.
     */
    const hoje = `${campos.year}-${campos.month}-${campos.day}`;
    /*
     * Decide este ramo pela expressão hoje > evento.prazo_inscricao. Quando a condição não é
     * atendida, segue a alternativa ou as instruções seguintes.
     */
    if (hoje > evento.prazo_inscricao) /* Encerra esta execução devolvendo o texto "encerradas" ao chamador de situacaoInscricoes. */ return "encerradas";
    /*
     * Decide este ramo pela expressão hoje < evento.inicio_inscricao. Quando a condição não é
     * atendida, segue a alternativa ou as instruções seguintes.
     */
    if (hoje < evento.inicio_inscricao) /* Encerra esta execução devolvendo o texto "futuras" ao chamador de situacaoInscricoes. */ return "futuras";
    /*
     * Encerra esta execução devolvendo o texto "abertas" ao chamador de situacaoInscricoes.
     */
    return "abertas";
  }

  /*
   * Função inscricoesAbertas: Reutiliza a classificação de inscrições para responder apenas se o
   * período atual está aberto.
   *
   * @param evento - registro do evento usado para obter seus campos, atividades e palestrantes.
   * @returns booleano que orienta os textos de disponibilidade.
   */
  function inscricoesAbertas(evento) {
    /*
     * Encerra esta execução devolvendo igualdade de valor e tipo entre a chamada de
     * situacaoInscricoes; essa função compara o dia atual no fuso do evento com início e prazo;
     * datas ausentes ou invertidas não produzem inscrições disponíveis. e o texto "abertas" ao
     * chamador de inscricoesAbertas.
     */
    return situacaoInscricoes(evento) === "abertas";
  }

  /*
   * Função atividades: Copia a lista de atividades antes de ordenar por data e horário; assim não
   * modifica a ordem original do registro.
   *
   * @param evento - registro do evento usado para obter seus campos, atividades e palestrantes.
   * @returns lista cronológica de atividades.
   */
  function atividades(evento) {
    /*
     * Encerra esta execução devolvendo a ordenação conforme a função de comparação; a lista é
     * copiada antes deste uso para preservar o registro original ao chamador de atividades.
     * ... expande itens ou campos; a cópia é superficial e não duplica profundamente os objetos
     * internos.
     *
     * Função de retorno de sort: Compara as chaves de data e horário de dois registros para definir
     * sua ordem cronológica.
     *
     * @param a - primeiro registro na comparação de ordenação, ou âncora atual no menu.
     * @param b - segundo registro na comparação cronológica de atividades.
     * A seta sem bloco devolve implicitamente o resultado da comparação textual entre as chaves de
     * data e horário, usado para ordenar as atividades.
     */
    return [...(evento.atividades || [])].sort((a, b) =>
      `${a.data_atividade} ${a.horario_inicio}`.localeCompare(
        `${b.data_atividade} ${b.horario_inicio}`,
      ),
    );
  }

  /*
   * Função nomesPalestrantes: Relaciona os IDs da atividade aos nomes dos perfis do próprio evento,
   * remove ausências e reúne os nomes para apresentação.
   *
   * @param evento - registro do evento usado para obter seus campos, atividades e palestrantes.
   * @param atividade - registro da atividade, incluindo seus IDs de palestrantes.
   * @returns nomes separados por vírgula ou A confirmar.
   */
  function nomesPalestrantes(evento, atividade) {
    /*
     * Define pessoas. Inicializa com um mapa de chaves e valores construído de uma nova lista com a
     * transformação de cada item pela função recebida.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     *
     * Função de retorno de map: Transforma cada item no valor retornado pela expressão ou pelo
     * bloco, construindo uma nova lista.
     *
     * @param pessoa - perfil ou participante atual da coleção.
     * A seta sem bloco devolve implicitamente uma lista na ordem [pessoa.id; pessoa.nome].
     */
    const pessoas = new Map(
      (evento.palestrantes || []).map((pessoa) => [pessoa.id, pessoa.nome]),
    );
    /*
     * Encerra esta execução devolvendo (atividade.palestrantes || []) .map((id) => pessoas.get(id))
     * .filter(Boolean) .join(", ") || "A confirmar", usando a alternativa quando o primeiro valor é
     * falso ou vazio ao chamador de nomesPalestrantes.
     *
     * Função de retorno de map: Transforma cada item no valor retornado pela expressão ou pelo
     * bloco, construindo uma nova lista.
     *
     * @param id - identificador usado para localizar o elemento ou transportar o contexto definido
     * pela função.
     * A seta sem bloco devolve implicitamente o valor associado à chave id, ou uma ausência quando
     * ela não foi informada.
     */
    return (
      (atividade.palestrantes || [])
        .map((id) => pessoas.get(id))
        .filter(Boolean)
        .join(", ") || "A confirmar"
    );
  }

  /*
   * Atualiza window.EASEventos com um objeto com propriedades diretas congeladas; objetos e listas
   * internos não são congelados automaticamente; mantém esse estado ou resultado disponível às
   * próximas instruções do mesmo fluxo.
   *
   * Função rotulo: Traduz os códigos conhecidos de categoria, modalidade, tipo e situação; preserva
   * um valor desconhecido ou usa A confirmar.
   *
   * @param valor - valor da operação, do campo ou do item da coleção processada.
   * A seta sem bloco devolve implicitamente rotulos[valor] || valor || "A confirmar", usando a
   * alternativa quando o primeiro valor é falso ou vazio.
   * @returns rótulo legível para a interface.
   *
   * Função imagem: Transforma um caminho de imagem relativo à raiz em URL absoluta e retorna texto
   * vazio quando o caminho não existe.
   *
   * @param caminho - caminho relativo ou segmento de rota que a função resolve a partir de sua
   * base.
   * A seta sem bloco devolve implicitamente new URL(caminho, raiz).href quando caminho, ou o texto
   * "" no outro caso.
   * @returns URL da imagem ou texto vazio.
   */
  window.EASEventos = Object.freeze({
    /*
     * Propriedade carregar: publica a referência da função na API compartilhada, sem executá-la
     * neste ponto. Compartilha a leitura de eventos.json, exige HTTP, confere o formato da lista e
     * recusa IDs ou nomes ausentes e identificadores duplicados.
     */
    carregar,
    /*
     * Propriedade publicos: publica a referência da função na API compartilhada, sem executá-la
     * neste ponto. Seleciona os registros que estão publicados e marcados como públicos, sem
     * aplicar filtro de data ou de conta.
     */
    publicos,
    /*
     * Propriedade selecionar: publica a referência da função na API compartilhada, sem executá-la
     * neste ponto. Procura o ID recebido na URL ou usa o primeiro item da lista fornecida; registra
     * o contexto e acusa ausência de um evento disponível.
     */
    selecionar,
    /*
     * Propriedade url: publica a referência da função na API compartilhada, sem executá-la neste
     * ponto. Resolve o caminho a partir da raiz e inclui o parâmetro evento quando existe um ID,
     * mantendo a navegação vinculada ao contexto.
     */
    url,
    /*
     * Propriedade preservarContexto: publica a referência da função na API compartilhada, sem
     * executá-la neste ponto. Percorre links internos conhecidos do evento e acrescenta seu ID
     * somente quando o destino ainda não informa esse parâmetro.
     */
    preservarContexto,
    /*
     * Propriedade data: publica a referência da função na API compartilhada, sem executá-la neste
     * ponto. Interpreta ano, mês e dia como calendário em UTC e formata em português, evitando
     * recuar um dia por causa do fuso do navegador.
     */
    data,
    /*
     * Propriedade periodo: publica a referência da função na API compartilhada, sem executá-la
     * neste ponto. Evita repetir a mesma data em um evento de um dia e apresenta início e término
     * quando são diferentes.
     */
    periodo,
    /*
     * Propriedade preco: publica a referência da função na API compartilhada, sem executá-la neste
     * ponto. Distingue gratuidade de cobrança, verifica se o valor é numérico e finito e formata a
     * moeda do evento ou BRL.
     */
    preco,
    /*
     * Propriedade situacaoInscricoes: publica a referência da função na API compartilhada, sem
     * executá-la neste ponto. Compara o dia atual no fuso do evento com início e prazo; datas
     * ausentes ou invertidas não produzem inscrições disponíveis.
     */
    situacaoInscricoes,
    /*
     * Propriedade inscricoesAbertas: publica a referência da função na API compartilhada, sem
     * executá-la neste ponto. Reutiliza a classificação de inscrições para responder apenas se o
     * período atual está aberto.
     */
    inscricoesAbertas,
    /*
     * Propriedade atividades: publica a referência da função na API compartilhada, sem executá-la
     * neste ponto. Copia a lista de atividades antes de ordenar por data e horário; assim não
     * modifica a ordem original do registro.
     */
    atividades,
    /*
     * Propriedade nomesPalestrantes: publica a referência da função na API compartilhada, sem
     * executá-la neste ponto. Relaciona os IDs da atividade aos nomes dos perfis do próprio evento,
     * remove ausências e reúne os nomes para apresentação.
     */
    nomesPalestrantes,
    /*
     * Propriedade "rotulo": expõe esta operação na API compartilhada para os outros scripts; os
     * parâmetros são explicados junto da função.
     */
    rotulo: (valor) => rotulos[valor] || valor || "A confirmar",
    /*
     * Propriedade "imagem": expõe esta operação na API compartilhada para os outros scripts; os
     * parâmetros são explicados junto da função.
     */
    imagem: (caminho) => (caminho ? new URL(caminho, raiz).href : ""),
  });
})();
