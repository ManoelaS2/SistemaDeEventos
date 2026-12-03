/*
 * CONSULTAS ADMINISTRATIVAS DO PROTÓTIPO
 *
 * Responsabilidades: montar as telas de eventos cadastrados, dados do evento,
 * atividades, programação, palestrantes, equipe, frequência e credenciamento a partir
 * do atributo data-admin-pagina.
 *
 * Executado com defer, aguarda EASAutenticacao.pronta e só apresenta dados após o
 * acesso ser liberado. window.EASEventos fornece o catálogo e as formatações; equipe,
 * frequência e credenciamento consultam também assets/dados/administracao.json.
 *
 * A visão geral usa todos os eventos. As demais telas selecionam o evento da URL e
 * associam registros administrativos por evento_id; as listas de presença usam também
 * atividade_id. Ausência de registros gera indicadores e mensagens correspondentes.
 *
 * Os painéis, fichas e tabelas são criados com elementos do DOM e textContent. Este
 * arquivo apenas apresenta registros: não cria eventos, altera atividades, cadastra
 * pessoas, registra presença ou entrada, emite certificados ou grava os JSONs.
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
   * Define E: referência curta à API compartilhada window.EASEventos. Inicializa com
   * window.EASEventos.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const E = window.EASEventos;
  /*
   * Define raizProjeto. Inicializa com uma URL resolvida a partir de o texto "../../" e da base
   * document.currentScript.src, evitando depender da subpasta da página.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const raizProjeto = new URL("../../", document.currentScript.src);
  /*
   * Define raiz. Inicializa com o primeiro elemento que corresponde a o texto
   * "[data-admin-pagina]", dentro da região consultada.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const raiz = document.querySelector("[data-admin-pagina]");
  /*
   * Encerra a preparação se o ponto de montagem ou controle não existe; o mesmo script pode ser
   * importado em páginas que não oferecem esse recurso.
   */
  if (!raiz) /* Encerra antecipadamente esta execução, sem executar o restante do bloco da função. */ return;
  /*
   * Define tipo. Inicializa com raiz.dataset.adminPagina.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const tipo = raiz.dataset.adminPagina;
  /*
   * Define estado. Inicializa com o primeiro elemento que corresponde a o texto
   * "[data-admin-estado]", dentro da região consultada.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const estado = raiz.querySelector("[data-admin-estado]");
  /*
   * Define conteudo. Inicializa com o primeiro elemento que corresponde a o texto
   * "[data-admin-conteudo]", dentro da região consultada.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const conteudo = raiz.querySelector("[data-admin-conteudo]");
  /*
   * Define paineis. Inicializa com o primeiro elemento que corresponde a o texto
   * "#admin-informacoes", dentro da região consultada.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const paineis = raiz.querySelector("#admin-informacoes");

  /*
   * Função elemento: Cria um nó HTML, aplica classe opcional e insere o conteúdo por textContent
   * para tratar os registros como texto.
   *
   * @param tag - nome do elemento HTML que será criado, como p, div, table ou img.
   * @param classe - classes CSS a aplicar ao novo elemento, separadas por espaços. Padrão "": não
   * aplicar classes adicionais quando omitido.
   * @param texto - conteúdo literal do elemento, inserido sem interpretar marcação HTML. Padrão "":
   * criar o elemento sem conteúdo inicial.
   * @returns elemento ainda não inserido no documento.
   */
  function elemento(tag, classe = "", texto = "") {
    /*
     * Define no. Inicializa com um novo elemento HTML do tipo tag, inicialmente fora do documento.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const no = document.createElement(tag);
    /*
     * Aplica classes apenas quando a função recebeu um nome não vazio, mantendo o elemento padrão
     * quando a especialização foi omitida.
     */
    if (classe) /* Atualiza no.className com classe; atribui as classes de apresentação previstas pelos estilos compartilhados. */ no.className = classe;
    /*
     * Atualiza no.textContent com texto; substitui o conteúdo textual, sem interpretar os valores
     * como HTML.
     */
    no.textContent = texto;
    /*
     * Encerra esta execução devolvendo no ao chamador de elemento.
     */
    return no;
  }

  /*
   * Função painel: Cria uma seção de cartão com título e corpo e a acrescenta à área administrativa
   * de informações.
   *
   * @param titulo - título legível da ficha, painel ou grupo de informações.
   * @returns corpo do cartão que receberá a ficha, tabela ou perfil.
   */
  function painel(titulo) {
    /*
     * Define secao. Inicializa com a chamada de elemento; essa função cria um nó HTML, aplica
     * classe opcional e insere o conteúdo por textContent para tratar os registros como texto..
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const secao = elemento("section", "cartao");
    /*
     * Define corpo. Inicializa com a chamada de elemento; essa função cria um nó HTML, aplica
     * classe opcional e insere o conteúdo por textContent para tratar os registros como texto..
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const corpo = elemento("div", "cartao-conteudo");
    /*
     * Operação: a inserção de a chamada de elemento; essa função cria um nó HTML, aplica classe
     * opcional e insere o conteúdo por textContent para tratar os registros como texto. no final do
     * elemento, preservando a ordem dos argumentos.
     */
    corpo.append(elemento("h2", "cartao-titulo", titulo));
    /*
     * Operação: a inserção de corpo no final do elemento, preservando a ordem dos argumentos.
     */
    secao.append(corpo);
    /*
     * Operação: a inserção de secao no final do elemento, preservando a ordem dos argumentos.
     */
    paineis.append(secao);
    /*
     * Encerra esta execução devolvendo corpo ao chamador de painel.
     */
    return corpo;
  }

  /*
   * Função ficha: Transforma pares de rótulo e valor em dl, dt e dd dentro de um painel, usando Não
   * informado para valores nulos ou ausentes.
   *
   * @param titulo - título legível da ficha, painel ou grupo de informações.
   * @param campos - lista de pares com rótulo e valor para a ficha ou os indicadores.
   * @returns nenhum valor; acrescenta a ficha à consulta.
   */
  function ficha(titulo, campos) {
    /*
     * Define corpo. Inicializa com a chamada de painel; essa função cria uma seção de cartão com
     * título e corpo e a acrescenta à área administrativa de informações..
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const corpo = painel(titulo);
    /*
     * Define lista. Inicializa com a chamada de elemento; essa função cria um nó HTML, aplica
     * classe opcional e insere o conteúdo por textContent para tratar os registros como texto..
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const lista = elemento("dl", "evento-ficha");
    /*
     * Percorre os valores de campos, um por vez; o vínculo const [nome, valor] representa o item
     * atual. O laço monta ou valida cada registro mantendo sua ordem.
     * ?? usa a alternativa somente para null ou undefined, preservando valores válidos como zero.
     */
    for (/* Define [nome, valor]. Recebe o item ou os campos desta iteração. A desestruturação por posição extrai [nome, valor] do par ou da lista sem repetir acessos por índice. const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando usado. */ const [nome, valor] of campos) {
      /*
       * Define linha. Inicializa com a chamada de elemento; essa função cria um nó HTML, aplica
       * classe opcional e insere o conteúdo por textContent para tratar os registros como texto..
       * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
       * quando usado.
       */
      const linha = elemento("div");
      /*
       * Operação: a inserção de a chamada de elemento; essa função cria um nó HTML, aplica classe
       * opcional e insere o conteúdo por textContent para tratar os registros como texto.; a
       * chamada de elemento; essa função cria um nó HTML, aplica classe opcional e insere o
       * conteúdo por textContent para tratar os registros como texto. no final do elemento,
       * preservando a ordem dos argumentos.
       * ?? usa a alternativa somente para null ou undefined, preservando valores válidos como zero.
       */
      linha.append(
        elemento("dt", "", nome),
        elemento("dd", "", valor ?? "Não informado"),
      );
      /*
       * Operação: a inserção de linha no final do elemento, preservando a ordem dos argumentos.
       */
      lista.append(linha);
    }
    /*
     * Operação: a inserção de lista no final do elemento, preservando a ordem dos argumentos.
     */
    corpo.append(lista);
  }

  /*
   * Função tabela: Cria cabeçalhos e linhas em uma região rolável com foco por teclado; sem
   * registros apresenta a orientação de lista vazia.
   *
   * @param titulo - título legível da ficha, painel ou grupo de informações.
   * @param colunas - nomes das colunas apresentados como cabeçalhos da tabela.
   * @param linhas - matriz em que cada lista interna contém os valores de uma linha.
   * @param vazio - mensagem apresentada quando a consulta não possui registros.
   * @returns nenhum valor; acrescenta uma tabela de consulta.
   */
  function tabela(titulo, colunas, linhas, vazio) {
    /*
     * Define corpo. Inicializa com a chamada de painel; essa função cria uma seção de cartão com
     * título e corpo e a acrescenta à área administrativa de informações..
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const corpo = painel(titulo);
    /*
     * Decide este ramo pela expressão !linhas.length. Quando a condição não é atendida, segue a
     * alternativa ou as instruções seguintes.
     */
    if (!linhas.length) {
      /*
       * Operação: a inserção de a chamada de elemento; essa função cria um nó HTML, aplica classe
       * opcional e insere o conteúdo por textContent para tratar os registros como texto. no final
       * do elemento, preservando a ordem dos argumentos.
       */
      corpo.append(elemento("p", "texto-auxiliar", vazio));
      /*
       * Encerra antecipadamente esta execução, sem executar o restante do bloco da função.
       */
      return;
    }
    /*
     * Define regiao. Inicializa com a chamada de elemento; essa função cria um nó HTML, aplica
     * classe opcional e insere o conteúdo por textContent para tratar os registros como texto..
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const regiao = elemento("div", "tabela-rolagem");
    /*
     * Atualiza regiao.tabIndex com 0; permite que a região seja alcançada pelo teclado para rolagem
     * ou navegação.
     */
    regiao.tabIndex = 0;
    /*
     * Operação: a atualização do atributo o texto "role" para o texto "region", conforme o estado
     * da interface.
     */
    regiao.setAttribute("role", "region");
    /*
     * Operação: a atualização do atributo o texto "aria-label" para titulo, conforme o estado da
     * interface.
     */
    regiao.setAttribute("aria-label", titulo);
    /*
     * Define tabela. Inicializa com a chamada de elemento; essa função cria um nó HTML, aplica
     * classe opcional e insere o conteúdo por textContent para tratar os registros como texto..
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const tabela = elemento("table", "tabela-painel");
    /*
     * Define cabecalho. Inicializa com a chamada de elemento; essa função cria um nó HTML, aplica
     * classe opcional e insere o conteúdo por textContent para tratar os registros como texto..
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const cabecalho = elemento("thead");
    /*
     * Define titulos. Inicializa com a chamada de elemento; essa função cria um nó HTML, aplica
     * classe opcional e insere o conteúdo por textContent para tratar os registros como texto..
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const titulos = elemento("tr");
    /*
     * Percorre os valores de colunas, um por vez; o vínculo const tituloColuna representa o item
     * atual. O laço monta ou valida cada registro mantendo sua ordem.
     */
    for (/* Define tituloColuna. Recebe o item ou os campos desta iteração. const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando usado. */ const tituloColuna of colunas) {
      /*
       * Define celula. Inicializa com a chamada de elemento; essa função cria um nó HTML, aplica
       * classe opcional e insere o conteúdo por textContent para tratar os registros como texto..
       * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
       * quando usado.
       */
      const celula = elemento("th", "", tituloColuna);
      /*
       * Atualiza celula.scope com o texto "col"; mantém esse estado ou resultado disponível às
       * próximas instruções do mesmo fluxo.
       */
      celula.scope = "col";
      /*
       * Operação: a inserção de celula no final do elemento, preservando a ordem dos argumentos.
       */
      titulos.append(celula);
    }
    /*
     * Operação: a inserção de titulos no final do elemento, preservando a ordem dos argumentos.
     */
    cabecalho.append(titulos);
    /*
     * Define dados. Inicializa com a chamada de elemento; essa função cria um nó HTML, aplica
     * classe opcional e insere o conteúdo por textContent para tratar os registros como texto..
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const dados = elemento("tbody");
    /*
     * Percorre os valores de linhas, um por vez; o vínculo const valores representa o item atual. O
     * laço monta ou valida cada registro mantendo sua ordem.
     */
    for (/* Define valores. Recebe o item ou os campos desta iteração. const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando usado. */ const valores of linhas) {
      /*
       * Define linha. Inicializa com a chamada de elemento; essa função cria um nó HTML, aplica
       * classe opcional e insere o conteúdo por textContent para tratar os registros como texto..
       * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
       * quando usado.
       */
      const linha = elemento("tr");
      /*
       * Operação: a execução de uma função para cada item da coleção, sem produzir uma nova lista.
       *
       * Função de retorno de forEach: Executa as instruções para o item atual; o retorno da função
       * não é usado para formar outra lista.
       *
       * @param valor - valor da operação, do campo ou do item da coleção processada.
       * @param indice - posição do item na coleção, começando em zero.
       * A função de seta captura o escopo externo, permitindo acessar os controles e o estado deste
       * fluxo sem variáveis globais adicionais.
       */
      valores.forEach((valor, indice) => {
        /*
         * Define celula. Inicializa com a chamada de elemento; essa função cria um nó HTML, aplica
         * classe opcional e insere o conteúdo por textContent para tratar os registros como texto..
         * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
         * quando usado.
         * ?? usa a alternativa somente para null ou undefined, preservando valores válidos como
         * zero.
         */
        const celula = elemento(indice ? "td" : "th", "", valor ?? "Não informado");
        /*
         * Decide este ramo pela expressão !indice. Quando a condição não é atendida, segue a
         * alternativa ou as instruções seguintes.
         */
        if (!indice) /* Atualiza celula.scope com o texto "row"; mantém esse estado ou resultado disponível às próximas instruções do mesmo fluxo. */ celula.scope = "row";
        /*
         * Operação: a inserção de celula no final do elemento, preservando a ordem dos argumentos.
         */
        linha.append(celula);
      });
      /*
       * Operação: a inserção de linha no final do elemento, preservando a ordem dos argumentos.
       */
      dados.append(linha);
    }
    /*
     * Operação: a inserção de cabecalho; dados no final do elemento, preservando a ordem dos
     * argumentos.
     */
    tabela.append(cabecalho, dados);
    /*
     * Operação: a inserção de tabela no final do elemento, preservando a ordem dos argumentos.
     */
    regiao.append(tabela);
    /*
     * Operação: a inserção de regiao no final do elemento, preservando a ordem dos argumentos.
     */
    corpo.append(regiao);
  }

  /*
   * Função indicadores: Monta cartões de resumo a partir de pares de nome e total, mantendo o
   * significado do indicador junto de seu valor.
   *
   * @param campos - lista de pares com rótulo e valor para a ficha ou os indicadores.
   * @returns nenhum valor; acrescenta a grade de indicadores.
   */
  function indicadores(campos) {
    /*
     * Define resumo. Inicializa com a chamada de elemento; essa função cria um nó HTML, aplica
     * classe opcional e insere o conteúdo por textContent para tratar os registros como texto..
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const resumo = elemento("section", "grade admin-stats");
    /*
     * Operação: a atualização do atributo o texto "aria-label" para o texto "Resumo dos registros",
     * conforme o estado da interface.
     */
    resumo.setAttribute("aria-label", "Resumo dos registros");
    /*
     * Percorre os valores de campos, um por vez; o vínculo const [nome, total] representa o item
     * atual. O laço monta ou valida cada registro mantendo sua ordem.
     */
    for (/* Define [nome, total]. Recebe o item ou os campos desta iteração. A desestruturação por posição extrai [nome, total] do par ou da lista sem repetir acessos por índice. const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando usado. */ const [nome, total] of campos) {
      /*
       * Define cartao. Inicializa com a chamada de elemento; essa função cria um nó HTML, aplica
       * classe opcional e insere o conteúdo por textContent para tratar os registros como texto..
       * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
       * quando usado.
       */
      const cartao = elemento("article", "cartao");
      /*
       * Define corpo. Inicializa com a chamada de elemento; essa função cria um nó HTML, aplica
       * classe opcional e insere o conteúdo por textContent para tratar os registros como texto..
       * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
       * quando usado.
       */
      const corpo = elemento("div", "cartao-conteudo");
      /*
       * Operação: a inserção de a chamada de elemento; essa função cria um nó HTML, aplica classe
       * opcional e insere o conteúdo por textContent para tratar os registros como texto.; a
       * chamada de elemento; essa função cria um nó HTML, aplica classe opcional e insere o
       * conteúdo por textContent para tratar os registros como texto. no final do elemento,
       * preservando a ordem dos argumentos.
       */
      corpo.append(
        elemento("span", "cartao-legenda", nome),
        elemento("strong", "cartao-dado", total),
      );
      /*
       * Operação: a inserção de corpo no final do elemento, preservando a ordem dos argumentos.
       */
      cartao.append(corpo);
      /*
       * Operação: a inserção de cartao no final do elemento, preservando a ordem dos argumentos.
       */
      resumo.append(cartao);
    }
    /*
     * Operação: a inserção de resumo no final do elemento, preservando a ordem dos argumentos.
     */
    paineis.append(resumo);
  }

  /*
   * Função gerenciamento: Calcula totais sobre todo o catálogo e monta a tabela geral; não filtra
   * os registros por organizador ou conta.
   *
   * @param eventos - lista de registros do catálogo recebida da fonte compartilhada.
   * @returns nenhum valor; apresenta a consulta de eventos cadastrados.
   */
  function gerenciamento(eventos) {
    /*
     * Operação: a chamada de indicadores; essa função monta cartões de resumo a partir de pares de
     * nome e total, mantendo o significado do indicador junto de seu valor..
     *
     * Função de retorno de reduce: Atualiza o acumulador com a contribuição do registro corrente
     * para calcular um total.
     *
     * @param soma - total acumulado pela redução dos registros.
     * @param evento - registro do evento usado para obter seus campos, atividades e palestrantes.
     * A seta sem bloco devolve implicitamente combinação ou soma de soma e evento.limite_vagas ||
     * 0, usando a alternativa quando o primeiro valor é falso ou vazio.
     *
     * Função de retorno de reduce: Atualiza o acumulador com a contribuição do registro corrente
     * para calcular um total.
     *
     * @param soma - total acumulado pela redução dos registros.
     * @param evento - registro do evento usado para obter seus campos, atividades e palestrantes.
     * A seta sem bloco devolve implicitamente combinação ou soma de soma e (evento.atividades ||
     * []).length.
     *
     * Função de retorno de flatMap: Extrai uma lista de cada registro e reúne os resultados em uma
     * coleção de um nível.
     *
     * @param evento - registro do evento usado para obter seus campos, atividades e palestrantes.
     * A seta sem bloco devolve implicitamente uma nova lista com a transformação de cada item pela
     * função recebida.
     *
     * Função de retorno de map: Transforma cada item no valor retornado pela expressão ou pelo
     * bloco, construindo uma nova lista.
     *
     * @param pessoa - perfil ou participante atual da coleção.
     * A seta sem bloco devolve implicitamente pessoa.id.
     */
    indicadores([
      ["Eventos cadastrados", eventos.length],
      ["Vagas ofertadas", eventos.reduce((soma, evento) => soma + (evento.limite_vagas || 0), 0)],
      ["Atividades", eventos.reduce((soma, evento) => soma + (evento.atividades || []).length, 0)],
      ["Palestrantes", new Set(eventos.flatMap((evento) => (evento.palestrantes || []).map((pessoa) => pessoa.id))).size],
    ]);
    /*
     * Operação: a chamada de tabela; essa função cria cabeçalhos e linhas em uma região rolável com
     * foco por teclado; sem registros apresenta a orientação de lista vazia..
     *
     * Função de retorno de map: Transforma cada item no valor retornado pela expressão ou pelo
     * bloco, construindo uma nova lista.
     *
     * @param evento - registro do evento usado para obter seus campos, atividades e palestrantes.
     * A seta sem bloco devolve implicitamente uma lista na ordem [evento.nome_evento; o resultado
     * de E.periodo("evento.data_inicio", "evento.data_termino"); os itens reunidos em texto com o
     * separador "\" / \""; evento.limite_vagas; o resultado de E.preco("evento"); o resulta…].
     */
    tabela(
      "Eventos cadastrados",
      ["Evento", "Período", "Local", "Vagas", "Inscrição", "Situação"],
      eventos.map((evento) => [
        evento.nome_evento,
        E.periodo(evento.data_inicio, evento.data_termino),
        [evento.cidade, evento.estado].filter(Boolean).join(" / "),
        evento.limite_vagas,
        E.preco(evento),
        E.rotulo(evento.status),
      ]),
      "Nenhum evento cadastrado.",
    );
  }

  /*
   * Função informacoes: Apresenta capa e ficha do evento com organização, datas, localização,
   * preço, capacidade e política de certificados.
   *
   * @param evento - registro do evento usado para obter seus campos, atividades e palestrantes.
   * @returns nenhum valor; não altera nem cadastra eventos.
   */
  function informacoes(evento) {
    /*
     * Decide este ramo pela expressão evento.imagem_capa. Quando a condição não é atendida, segue a
     * alternativa ou as instruções seguintes.
     */
    if (evento.imagem_capa) {
      /*
       * Define capa. Inicializa com a chamada de elemento; essa função cria um nó HTML, aplica
       * classe opcional e insere o conteúdo por textContent para tratar os registros como texto..
       * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
       * quando usado.
       */
      const capa = elemento("img", "admin-consulta-capa");
      /*
       * Atualiza capa.src com o resultado de E.imagem("evento.imagem_capa"); aponta a imagem para o
       * endereço resolvido a partir do recurso do catálogo.
       */
      capa.src = E.imagem(evento.imagem_capa);
      /*
       * Atualiza capa.alt com evento.imagem_capa_alt || "", usando a alternativa quando o primeiro
       * valor é falso ou vazio; fornece a descrição alternativa da imagem ou mantém vazio o recurso
       * provisório.
       */
      capa.alt = evento.imagem_capa_alt || "";
      /*
       * Operação: a inserção de capa no final do elemento, preservando a ordem dos argumentos.
       */
      paineis.append(capa);
    }
    /*
     * Operação: a chamada de ficha; essa função transforma pares de rótulo e valor em dl, dt e dd
     * dentro de um painel, usando Não informado para valores nulos ou ausentes..
     */
    ficha("Informações do evento", [
      ["Nome", evento.nome_evento],
      ["Descrição", evento.descricao],
      ["Organização", evento.organizador],
      ["Categoria", E.rotulo(evento.categoria)],
      ["Modalidade", E.rotulo(evento.modalidade)],
      ["Período", E.periodo(evento.data_inicio, evento.data_termino)],
      ["Local", [evento.local, evento.cidade, evento.estado].filter(Boolean).join(" · ")],
      ["Fuso horário", evento.fuso_horario],
      ["Período de inscrição", E.periodo(evento.inicio_inscricao, evento.prazo_inscricao)],
      ["Vagas", evento.limite_vagas],
      ["Inscrição", E.preco(evento)],
      ["Visibilidade", evento.visibilidade === "publico" ? "Público" : "Privado"],
      ["Situação", E.rotulo(evento.status)],
      ["Certificados", evento.certificados === "apos-evento" ? "Emissão após o evento" : "Sem emissão"],
    ]);
  }

  /*
   * Função atividades: Converte as atividades cronológicas em linhas com tipo, data, horário,
   * local, vagas e palestrantes.
   *
   * @param evento - registro do evento usado para obter seus campos, atividades e palestrantes.
   * @returns nenhum valor; apresenta uma tabela de consulta.
   */
  function atividades(evento) {
    /*
     * Operação: a chamada de tabela; essa função cria cabeçalhos e linhas em uma região rolável com
     * foco por teclado; sem registros apresenta a orientação de lista vazia..
     *
     * Função de retorno de map: Transforma cada item no valor retornado pela expressão ou pelo
     * bloco, construindo uma nova lista.
     *
     * @param atividade - registro da atividade, incluindo seus IDs de palestrantes.
     * A seta sem bloco devolve implicitamente uma lista na ordem [atividade.nome_atividade; o
     * resultado de E.rotulo("atividade.tipo_atividade"); o resultado de
     * E.data("atividade.data_atividade"); texto interpolado que combina partes fixas com
     * atividade.horario_inicio, ativid…].
     */
    tabela(
      "Atividades do evento",
      ["Atividade", "Tipo", "Data", "Horário", "Local", "Vagas", "Palestrantes"],
      E.atividades(evento).map((atividade) => [
        atividade.nome_atividade,
        E.rotulo(atividade.tipo_atividade),
        E.data(atividade.data_atividade),
        `${atividade.horario_inicio} às ${atividade.horario_termino}`,
        atividade.local_atividade,
        atividade.limite_vagas,
        E.nomesPalestrantes(evento, atividade),
      ]),
      "Nenhuma atividade cadastrada neste evento.",
    );
  }

  /*
   * Função programacao: Apresenta cada atividade em sua própria ficha, incluindo descrição e
   * necessidade de inscrição, ou mostra ausência de programação.
   *
   * @param evento - registro do evento usado para obter seus campos, atividades e palestrantes.
   * @returns nenhum valor; não reserva vagas nem modifica a agenda.
   */
  function programacao(evento) {
    /*
     * Percorre os valores de a chamada de atividades; essa função converte as atividades
     * cronológicas em linhas com tipo, data, horário, local, vagas e palestrantes., um por vez; o
     * vínculo const atividade representa o item atual. O laço monta ou valida cada registro
     * mantendo sua ordem.
     * A interpolação ${...} combina texto fixo com os valores atuais, sem executar o resultado como
     * HTML.
     */
    for (/* Define atividade. Recebe o item ou os campos desta iteração. const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando usado. */ const atividade of E.atividades(evento)) {
      /*
       * Operação: a chamada de ficha; essa função transforma pares de rótulo e valor em dl, dt e dd
       * dentro de um painel, usando Não informado para valores nulos ou ausentes..
       * A interpolação ${...} combina texto fixo com os valores atuais, sem executar o resultado
       * como HTML.
       */
      ficha(atividade.nome_atividade, [
        ["Tipo", E.rotulo(atividade.tipo_atividade)],
        ["Descrição", atividade.descricao_atividade],
        ["Data", E.data(atividade.data_atividade)],
        ["Horário", `${atividade.horario_inicio} às ${atividade.horario_termino}`],
        ["Local", atividade.local_atividade || evento.local],
        ["Palestrantes", E.nomesPalestrantes(evento, atividade)],
        ["Vagas", atividade.limite_vagas],
        ["Inscrição obrigatória", atividade.exige_inscricao ? "Sim" : "Não"],
      ]);
    }
    /*
     * Decide este ramo pela expressão !E.atividades(evento).length. Quando a condição não é
     * atendida, segue a alternativa ou as instruções seguintes.
     */
    if (!E.atividades(evento).length)
      /*
       * Operação: a inserção de a chamada de elemento; essa função cria um nó HTML, aplica classe
       * opcional e insere o conteúdo por textContent para tratar os registros como texto. no final
       * do elemento, preservando a ordem dos argumentos.
       */
      paineis.append(elemento("p", "evento-resumo", "Nenhuma atividade programada neste evento."));
  }

  /*
   * Função palestrantes: Monta cartões dos perfis, com imagem opcional carregada sob demanda,
   * cargo, instituição e biografia.
   *
   * @param evento - registro do evento usado para obter seus campos, atividades e palestrantes.
   * @returns nenhum valor; apenas apresenta os palestrantes existentes.
   */
  function palestrantes(evento) {
    /*
     * Percorre os valores de evento.palestrantes || [], usando a alternativa quando o primeiro
     * valor é falso ou vazio, um por vez; o vínculo const pessoa representa o item atual. O laço
     * monta ou valida cada registro mantendo sua ordem.
     */
    for (/* Define pessoa. Recebe o item ou os campos desta iteração. const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando usado. */ const pessoa of evento.palestrantes || []) {
      /*
       * Define corpo. Inicializa com a chamada de painel; essa função cria uma seção de cartão com
       * título e corpo e a acrescenta à área administrativa de informações..
       * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
       * quando usado.
       */
      const corpo = painel(pessoa.nome);
      /*
       * Decide este ramo pela expressão pessoa.foto. Quando a condição não é atendida, segue a
       * alternativa ou as instruções seguintes.
       */
      if (pessoa.foto) {
        /*
         * Define foto. Inicializa com a chamada de elemento; essa função cria um nó HTML, aplica
         * classe opcional e insere o conteúdo por textContent para tratar os registros como texto..
         * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
         * quando usado.
         */
        const foto = elemento("img", "admin-consulta-retrato");
        /*
         * Atualiza foto.src com o resultado de E.imagem("pessoa.foto"); aponta a imagem para o
         * endereço resolvido a partir do recurso do catálogo.
         */
        foto.src = E.imagem(pessoa.foto);
        /*
         * Atualiza foto.alt com pessoa.foto_alt || "", usando a alternativa quando o primeiro valor
         * é falso ou vazio; fornece a descrição alternativa da imagem ou mantém vazio o recurso
         * provisório.
         */
        foto.alt = pessoa.foto_alt || "";
        /*
         * Atualiza foto.loading com o texto "lazy"; solicita carregar a imagem sob demanda ao se
         * aproximar da área visível.
         */
        foto.loading = "lazy";
        /*
         * Operação: a inserção de foto no final do elemento, preservando a ordem dos argumentos.
         */
        corpo.append(foto);
      }
      /*
       * Percorre os valores de uma lista na ordem [pessoa.cargo; pessoa.instituicao;
       * pessoa.biografia], um por vez; o vínculo const valor representa o item atual. O laço monta
       * ou valida cada registro mantendo sua ordem.
       */
      for (/* Define valor. Recebe o item ou os campos desta iteração. const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando usado. */ const valor of [pessoa.cargo, pessoa.instituicao, pessoa.biografia])
        /*
         * Decide este ramo pela expressão valor. Quando a condição não é atendida, segue a
         * alternativa ou as instruções seguintes.
         */
        if (valor) /* Operação: a inserção de a chamada de elemento; essa função cria um nó HTML, aplica classe opcional e insere o conteúdo por textContent para tratar os registros como texto. no final do elemento, preservando a ordem dos argumentos. */ corpo.append(elemento("p", "evento-resumo", valor));
    }
    /*
     * Decide este ramo pela expressão !(evento.palestrantes || []).length. Quando a condição não é
     * atendida, segue a alternativa ou as instruções seguintes.
     */
    if (!(evento.palestrantes || []).length)
      /*
       * Operação: a inserção de a chamada de elemento; essa função cria um nó HTML, aplica classe
       * opcional e insere o conteúdo por textContent para tratar os registros como texto. no final
       * do elemento, preservando a ordem dos argumentos.
       */
      paineis.append(elemento("p", "evento-resumo", "Nenhum palestrante cadastrado neste evento."));
  }

  /*
   * Função equipe: Calcula indicadores e relaciona integrantes, funções e situação de certificado
   * dos registros administrativos do evento.
   *
   * @param evento - registro do evento usado para obter seus campos, atividades e palestrantes.
   * @param registros - dados administrativos associados ao evento pelo campo evento_id.
   * @returns nenhum valor; as descrições de permissões da equipe não mudam os perfis de login.
   */
  function equipe(evento, registros) {
    /*
     * Define membros. Inicializa com registros.equipe || [], usando a alternativa quando o primeiro
     * valor é falso ou vazio.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const membros = registros.equipe || [];
    /*
     * Operação: a chamada de indicadores; essa função monta cartões de resumo a partir de pares de
     * nome e total, mantendo o significado do indicador junto de seu valor..
     *
     * Função de retorno de map: Transforma cada item no valor retornado pela expressão ou pelo
     * bloco, construindo uma nova lista.
     *
     * @param membro - integrante da equipe usado para extrair função ou situação do certificado.
     * A seta sem bloco devolve implicitamente membro.funcao.
     *
     * Função de retorno de filter: Avalia cada item e retorna a condição que determina se ele
     * permanece na lista, sem alterar o registro original.
     *
     * @param membro - integrante da equipe usado para extrair função ou situação do certificado.
     * A seta sem bloco devolve implicitamente igualdade de valor e tipo entre membro.certificado e
     * o texto "Apto".
     *
     * Função de retorno de filter: Avalia cada item e retorna a condição que determina se ele
     * permanece na lista, sem alterar o registro original.
     *
     * @param membro - integrante da equipe usado para extrair função ou situação do certificado.
     * A seta sem bloco devolve implicitamente igualdade de valor e tipo entre membro.certificado e
     * o texto "Pendente".
     */
    indicadores([
      ["Integrantes", membros.length],
      ["Funções", new Set(membros.map((membro) => membro.funcao)).size],
      ["Aptos ao certificado", membros.filter((membro) => membro.certificado === "Apto").length],
      ["Pendências", membros.filter((membro) => membro.certificado === "Pendente").length],
    ]);
    /*
     * Operação: a chamada de ficha; essa função transforma pares de rótulo e valor em dl, dt e dd
     * dentro de um painel, usando Não informado para valores nulos ou ausentes..
     */
    ficha("Organização", [["Organizador", evento.organizador]]);
    /*
     * Operação: a chamada de tabela; essa função cria cabeçalhos e linhas em uma região rolável com
     * foco por teclado; sem registros apresenta a orientação de lista vazia..
     *
     * Função de retorno de map: Transforma cada item no valor retornado pela expressão ou pelo
     * bloco, construindo uma nova lista.
     *
     * @param membro - integrante da equipe usado para extrair função ou situação do certificado.
     * A seta sem bloco devolve implicitamente uma lista na ordem [membro.nome; membro.funcao;
     * membro.permissoes; membro.certificado].
     */
    tabela(
      "Integrantes da equipe",
      ["Integrante", "Função", "Permissões", "Certificado"],
      membros.map((membro) => [membro.nome, membro.funcao, membro.permissoes, membro.certificado]),
      "Nenhum integrante de equipe informado para este evento.",
    );
  }

  /*
   * Função frequencia: Reúne participações para os indicadores e associa cada tabela à atividade
   * correspondente pelo atividade_id.
   *
   * @param evento - registro do evento usado para obter seus campos, atividades e palestrantes.
   * @param registros - dados administrativos associados ao evento pelo campo evento_id.
   * @returns nenhum valor; não marca presença nem grava alterações.
   */
  function frequencia(evento, registros) {
    /*
     * Define frequencias. Inicializa com registros.frequencias || [], usando a alternativa quando o
     * primeiro valor é falso ou vazio.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const frequencias = registros.frequencias || [];
    /*
     * Define participantes. Inicializa com uma lista que transforma cada registro e reúne suas
     * listas internas em um nível.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     *
     * Função de retorno de flatMap: Extrai uma lista de cada registro e reúne os resultados em uma
     * coleção de um nível.
     *
     * @param registro - registro atual da lista de dados administrativos ou da consulta.
     * A seta sem bloco devolve implicitamente registro.participantes || [], usando a alternativa
     * quando o primeiro valor é falso ou vazio.
     */
    const participantes = frequencias.flatMap((registro) => registro.participantes || []);
    /*
     * Operação: a chamada de indicadores; essa função monta cartões de resumo a partir de pares de
     * nome e total, mantendo o significado do indicador junto de seu valor..
     *
     * Função de retorno de filter: Avalia cada item e retorna a condição que determina se ele
     * permanece na lista, sem alterar o registro original.
     *
     * @param pessoa - perfil ou participante atual da coleção.
     * A seta sem bloco devolve implicitamente igualdade de valor e tipo entre pessoa.status e o
     * texto "presente".
     *
     * Função de retorno de filter: Avalia cada item e retorna a condição que determina se ele
     * permanece na lista, sem alterar o registro original.
     *
     * @param pessoa - perfil ou participante atual da coleção.
     * A seta sem bloco devolve implicitamente igualdade de valor e tipo entre pessoa.status e o
     * texto "pendente".
     */
    indicadores([
      ["Registros de participação", participantes.length],
      ["Presenças", participantes.filter((pessoa) => pessoa.status === "presente").length],
      ["Pendências", participantes.filter((pessoa) => pessoa.status === "pendente").length],
      ["Atividades", (evento.atividades || []).length],
    ]);
    /*
     * Percorre os valores de a chamada de atividades; essa função converte as atividades
     * cronológicas em linhas com tipo, data, horário, local, vagas e palestrantes., um por vez; o
     * vínculo const atividade representa o item atual. O laço monta ou valida cada registro
     * mantendo sua ordem.
     * A interpolação ${...} combina texto fixo com os valores atuais, sem executar o resultado como
     * HTML.
     */
    for (/* Define atividade. Recebe o item ou os campos desta iteração. const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando usado. */ const atividade of E.atividades(evento)) {
      /*
       * Define pessoas. Inicializa com uma lista que transforma cada registro e reúne suas listas
       * internas em um nível.
       * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
       * quando usado.
       *
       * Função de retorno de filter: Avalia cada item e retorna a condição que determina se ele
       * permanece na lista, sem alterar o registro original.
       *
       * @param registro - registro atual da lista de dados administrativos ou da consulta.
       * A seta sem bloco devolve implicitamente igualdade de valor e tipo entre
       * registro.atividade_id e atividade.id.
       *
       * Função de retorno de flatMap: Extrai uma lista de cada registro e reúne os resultados em
       * uma coleção de um nível.
       *
       * @param registro - registro atual da lista de dados administrativos ou da consulta.
       * A seta sem bloco devolve implicitamente registro.participantes || [], usando a alternativa
       * quando o primeiro valor é falso ou vazio.
       */
      const pessoas = frequencias
        .filter((registro) => registro.atividade_id === atividade.id)
        .flatMap((registro) => registro.participantes || []);
      /*
       * Operação: a chamada de tabela; essa função cria cabeçalhos e linhas em uma região rolável
       * com foco por teclado; sem registros apresenta a orientação de lista vazia..
       * A interpolação ${...} combina texto fixo com os valores atuais, sem executar o resultado
       * como HTML.
       *
       * Função de retorno de map: Transforma cada item no valor retornado pela expressão ou pelo
       * bloco, construindo uma nova lista.
       *
       * @param pessoa - perfil ou participante atual da coleção.
       * A seta sem bloco devolve implicitamente uma lista na ordem [pessoa.nome; pessoa.email; o
       * texto "Presente" quando pessoa.status === "presente", ou o texto "Pendente" no outro caso].
       */
      tabela(
        `${atividade.nome_atividade} · ${E.data(atividade.data_atividade)} · ${atividade.horario_inicio} às ${atividade.horario_termino}`,
        ["Participante", "E-mail", "Situação"],
        pessoas.map((pessoa) => [pessoa.nome, pessoa.email, pessoa.status === "presente" ? "Presente" : "Pendente"]),
        "Nenhum registro de presença informado para esta atividade.",
      );
    }
  }

  /*
   * Função credenciamento: Separa credenciados e aguardando, calcula o percentual de entrada e
   * apresenta participantes e histórico dos registros.
   *
   * @param evento - registro do evento usado para obter seus campos, atividades e palestrantes.
   * @param registros - dados administrativos associados ao evento pelo campo evento_id.
   * @returns nenhum valor; não lê QR Code nem registra entradas.
   */
  function credenciamento(evento, registros) {
    /*
     * Define participantes. Inicializa com registros.credenciamentos || [], usando a alternativa
     * quando o primeiro valor é falso ou vazio.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const participantes = registros.credenciamentos || [];
    /*
     * Define credenciados. Inicializa com uma nova lista que mantém apenas os itens aprovados pela
     * condição da função recebida.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     *
     * Função de retorno de filter: Avalia cada item e retorna a condição que determina se ele
     * permanece na lista, sem alterar o registro original.
     *
     * @param pessoa - perfil ou participante atual da coleção.
     * A seta sem bloco devolve implicitamente igualdade de valor e tipo entre pessoa.status e o
     * texto "credenciado".
     */
    const credenciados = participantes.filter((pessoa) => pessoa.status === "credenciado");
    /*
     * Operação: a chamada de indicadores; essa função monta cartões de resumo a partir de pares de
     * nome e total, mantendo o significado do indicador junto de seu valor..
     * A interpolação ${...} combina texto fixo com os valores atuais, sem executar o resultado como
     * HTML.
     *
     * Função de retorno de filter: Avalia cada item e retorna a condição que determina se ele
     * permanece na lista, sem alterar o registro original.
     *
     * @param pessoa - perfil ou participante atual da coleção.
     * A seta sem bloco devolve implicitamente igualdade de valor e tipo entre pessoa.status e o
     * texto "aguardando".
     */
    indicadores([
      ["Inscritos", participantes.length],
      ["Credenciados", credenciados.length],
      ["Aguardando", participantes.filter((pessoa) => pessoa.status === "aguardando").length],
      ["Taxa de entrada", participantes.length ? `${Math.round(credenciados.length / participantes.length * 100)}%` : "0%"],
    ]);
    /*
     * Operação: a chamada de tabela; essa função cria cabeçalhos e linhas em uma região rolável com
     * foco por teclado; sem registros apresenta a orientação de lista vazia..
     *
     * Função de retorno de map: Transforma cada item no valor retornado pela expressão ou pelo
     * bloco, construindo uma nova lista.
     *
     * @param pessoa - perfil ou participante atual da coleção.
     * A seta sem bloco devolve implicitamente uma lista na ordem [pessoa.nome; pessoa.inscricao; o
     * texto "Credenciado" quando pessoa.status === "credenciado", ou o texto "Aguardando" no outro
     * caso].
     */
    tabela(
      "Participantes do evento",
      ["Participante", "Inscrição", "Situação"],
      participantes.map((pessoa) => [pessoa.nome, pessoa.inscricao, pessoa.status === "credenciado" ? "Credenciado" : "Aguardando"]),
      "Nenhum participante informado para este evento.",
    );
    /*
     * Operação: a chamada de tabela; essa função cria cabeçalhos e linhas em uma região rolável com
     * foco por teclado; sem registros apresenta a orientação de lista vazia..
     *
     * Função de retorno de map: Transforma cada item no valor retornado pela expressão ou pelo
     * bloco, construindo uma nova lista.
     *
     * @param pessoa - perfil ou participante atual da coleção.
     * A seta sem bloco devolve implicitamente uma lista na ordem [pessoa.horario; pessoa.nome;
     * pessoa.inscricao; pessoa.metodo].
     */
    tabela(
      "Histórico de credenciamentos",
      ["Horário", "Participante", "Inscrição", "Método"],
      credenciados.map((pessoa) => [pessoa.horario, pessoa.nome, pessoa.inscricao, pessoa.metodo]),
      "Nenhum credenciamento informado para este evento.",
    );
  }

  /*
   * Função carregarRegistros: Busca administracao.json sem reutilizar o cache HTTP e confere se sua
   * propriedade eventos é uma lista.
   * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
   * async faz a função devolver uma promessa; await suspende somente esta execução até a operação
   * terminar, permitindo que o navegador continue atendendo a interface.
   * @returns promessa dos registros administrativos.
   */
  async function carregarRegistros() {
    /*
     * Define resposta. Inicializa com o resultado aguardado de a resposta HTTP da leitura de "new
     * URL(\"assets/dados/administracao.json\", raizProjeto)", com as opções de cache ou
     * cancelamento recebidas.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     *
     * Propriedade "cache": no-store solicita uma leitura atualizada, sem reutilizar uma cópia do
     * cache HTTP.
     */
    const resposta = await fetch(new URL("assets/dados/administracao.json", raizProjeto), { cache: "no-store" });
    /*
     * Recusa respostas HTTP de erro antes de interpretar o conteúdo; fetch pode resolver mesmo para
     * uma resposta 404 ou 500.
     */
    if (!resposta.ok) /* Interrompe o fluxo normal com um erro com a mensagem o texto "Não foi possível carregar os registros administrativos.", destinada ao tratamento do fluxo; o catch ou a rejeição da promessa leva a falha ao tratamento da interface. */ throw new Error("Não foi possível carregar os registros administrativos.");
    /*
     * Define dados. Inicializa com o resultado aguardado de os dados convertidos de JSON; formato
     * inválido rejeita a promessa.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const dados = await resposta.json();
    /*
     * Confere se o JSON ou a resposta do IBGE possui a lista esperada antes da iteração, tratando
     * dados incompletos como falha de leitura.
     */
    if (!Array.isArray(dados.eventos)) /* Interrompe o fluxo normal com um erro com a mensagem o texto "Os registros administrativos estão em um formato inválido.", destinada ao tratamento do fluxo; o catch ou a rejeição da promessa leva a falha ao tratamento da interface. */ throw new Error("Os registros administrativos estão em um formato inválido.");
    /*
     * Encerra esta execução devolvendo dados.eventos ao chamador de carregarRegistros.
     */
    return dados.eventos;
  }

  /*
   * Função iniciar: Aguarda a autorização, consulta as fontes necessárias à tela, escolhe o evento
   * e executa o modo indicado no HTML; controla carregamento e erro.
   * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
   * async faz a função devolver uma promessa; await suspende somente esta execução até a operação
   * terminar, permitindo que o navegador continue atendendo a interface.
   * @returns promessa da montagem inicial da consulta administrativa.
   */
  async function iniciar() {
    /*
     * Operação: o resultado aguardado de window.EASAutenticacao.pronta.
     */
    await window.EASAutenticacao.pronta;
    /*
     * Decide este ramo pela expressão document.documentElement.dataset.acesso !== "liberado".
     * Quando a condição não é atendida, segue a alternativa ou as instruções seguintes.
     */
    if (document.documentElement.dataset.acesso !== "liberado") /* Encerra antecipadamente esta execução, sem executar o restante do bloco da função. */ return;
    /*
     * Agrupa as operações que podem falhar, como consultas, interpretação de dados ou construção de
     * URL, para encaminhar a exceção ao tratamento deste fluxo.
     */
    try {
      /*
       * Define [eventos, registros]. Inicializa com o resultado aguardado de uma promessa que
       * aguarda todas as operações de "[ E.carregar(), [\"equipe\", \"frequencia\",
       * \"credenciamento\"].includes(tipo) ? carregarRegistros() : P…", iniciadas sem esperar uma
       * pela outra.
       * A desestruturação por posição extrai [eventos, registros] do par ou da lista sem repetir
       * acessos por índice.
       * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
       * quando usado.
       */
      const [eventos, registros] = await Promise.all([
        E.carregar(),
        ["equipe", "frequencia", "credenciamento"].includes(tipo) ? carregarRegistros() : Promise.resolve([]),
      ]);
      /*
       * Seleciona o comportamento correspondente ao tipo de tela informado no HTML, reutilizando os
       * controladores deste arquivo.
       */
      if (tipo === "gerenciamento") /* Operação: a chamada de gerenciamento; essa função calcula totais sobre todo o catálogo e monta a tabela geral; não filtra os registros por organizador ou conta.. */ gerenciamento(eventos);
      else /* Decide este ramo pela expressão !eventos.length. Quando a condição não é atendida, segue a alternativa ou as instruções seguintes. */ if (!eventos.length) {
        /*
         * Operação: a inserção de a chamada de elemento; essa função cria um nó HTML, aplica classe
         * opcional e insere o conteúdo por textContent para tratar os registros como texto. no
         * final do elemento, preservando a ordem dos argumentos.
         */
        paineis.append(elemento("p", "evento-resumo", "Nenhum evento cadastrado."));
      } else {
        /*
         * Define evento. Inicializa com o resultado de E.selecionar("eventos").
         * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
         * quando usado.
         */
        const evento = E.selecionar(eventos);
        /*
         * Atualiza raiz.querySelector("[data-admin-resumo]").textContent com texto interpolado que
         * combina partes fixas com evento.nome_evento, o resultado de
         * E.periodo("evento.data_inicio", "evento.data_termino"), evento.cidade || evento.local ||
         * "Local a confirmar", usando a alternativa quando o primeiro valor é falso ou vazio;
         * substitui o conteúdo textual, sem interpretar os valores como HTML.
         * A interpolação ${...} combina texto fixo com os valores atuais, sem executar o resultado
         * como HTML.
         */
        raiz.querySelector("[data-admin-resumo]").textContent = `${evento.nome_evento} · ${E.periodo(evento.data_inicio, evento.data_termino)} · ${evento.cidade || evento.local || "Local a confirmar"}`;
        /*
         * Define registro. Inicializa com registros.find((item) => item.evento_id === evento.id) ||
         * {}, usando a alternativa quando o primeiro valor é falso ou vazio.
         * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
         * quando usado.
         *
         * Função de retorno de find: Avalia a correspondência de um registro e permite interromper
         * a procura no primeiro resultado.
         *
         * @param item - registro atual da coleção consultada.
         * A seta sem bloco devolve implicitamente igualdade de valor e tipo entre item.evento_id e
         * evento.id.
         */
        const registro = registros.find((item) => item.evento_id === evento.id) || {};
        /*
         * Define paginas. Inicializa com um objeto com os campos informacoes, atividades,
         * programacao, palestrantes, equipe, frequencia, credenciamento.
         * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
         * quando usado.
         *
         * Propriedade informacoes: publica a referência da função na API compartilhada, sem
         * executá-la neste ponto. Apresenta capa e ficha do evento com organização, datas,
         * localização, preço, capacidade e política de certificados.
         *
         * Propriedade atividades: publica a referência da função na API compartilhada, sem
         * executá-la neste ponto. Converte as atividades cronológicas em linhas com tipo, data,
         * horário, local, vagas e palestrantes.
         *
         * Propriedade programacao: publica a referência da função na API compartilhada, sem
         * executá-la neste ponto. Apresenta cada atividade em sua própria ficha, incluindo
         * descrição e necessidade de inscrição, ou mostra ausência de programação.
         *
         * Propriedade palestrantes: publica a referência da função na API compartilhada, sem
         * executá-la neste ponto. Monta cartões dos perfis, com imagem opcional carregada sob
         * demanda, cargo, instituição e biografia.
         *
         * Propriedade equipe: publica a referência da função na API compartilhada, sem executá-la
         * neste ponto. Calcula indicadores e relaciona integrantes, funções e situação de
         * certificado dos registros administrativos do evento.
         *
         * Propriedade frequencia: publica a referência da função na API compartilhada, sem
         * executá-la neste ponto. Reúne participações para os indicadores e associa cada tabela à
         * atividade correspondente pelo atividade_id.
         *
         * Propriedade credenciamento: publica a referência da função na API compartilhada, sem
         * executá-la neste ponto. Separa credenciados e aguardando, calcula o percentual de entrada
         * e apresenta participantes e histórico dos registros.
         */
        const paginas = { informacoes, atividades, programacao, palestrantes, equipe, frequencia, credenciamento };
        /*
         * Operação: o resultado de paginas[tipo]("evento", "registro").
         */
        paginas[tipo](evento, registro);
        /*
         * Operação: o resultado de E.preservarContexto().
         */
        E.preservarContexto();
      }
      /*
       * Atualiza conteudo.hidden com false; sincroniza a visibilidade com o estado de acesso,
       * carregamento ou quantidade de resultados.
       */
      conteudo.hidden = false;
      /*
       * Atualiza estado.hidden com true; sincroniza a visibilidade com o estado de acesso,
       * carregamento ou quantidade de resultados.
       */
      estado.hidden = true;
    } /* Trata a exceção recebida em erro, que permite consultar sua mensagem ou categoria. O tratamento abaixo decide entre informar a falha, permitir nova tentativa ou solicitar identificação, sem considerar a operação anterior como concluída. */ catch (erro) {
      /*
       * Atualiza estado.querySelector("p").textContent com o texto "Os dados estão em um formato
       * inválido." quando erro instanceof SyntaxError, ou erro.message no outro caso; substitui o
       * conteúdo textual, sem interpretar os valores como HTML.
       */
      estado.querySelector("p").textContent = erro instanceof SyntaxError
        ? "Os dados estão em um formato inválido."
        : erro.message;
    } finally /* Bloco finally: Informa que a atualização terminou, tanto em sucesso quanto em falha, para encerrar o estado de processamento da região. */ {
      /*
       * Operação: a atualização do atributo o texto "aria-busy" para o texto "false", conforme o
       * estado da interface.
       */
      raiz.setAttribute("aria-busy", "false");
    }
  }
  /*
   * Operação: a chamada de iniciar; essa função aguarda a autorização, consulta as fontes
   * necessárias à tela, escolhe o evento e executa o modo indicado no HTML; controla carregamento e
   * erro..
   */
  iniciar();
})();
