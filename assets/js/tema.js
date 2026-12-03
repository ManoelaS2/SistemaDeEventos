/*
 * PREFERÊNCIA DE TEMA CLARO E ESCURO
 *
 * Responsabilidades: aplicar a aparência do protótipo pelo atributo data-theme do
 * elemento html e manter o rótulo e o símbolo do botão de tema coerentes com a seleção
 * atual.
 *
 * Lê a chave eas-tema em localStorage e usa o tema claro quando não há uma preferência
 * válida ou o armazenamento não pode ser consultado. A troca é aplicada imediatamente e
 * tenta salvar a escolha para as próximas navegações.
 *
 * O clique é tratado por delegação, permitindo que o botão funcione depois da montagem
 * assíncrona do cabeçalho. Um MutationObserver acompanha header-container para
 * atualizar o controle quando o fragmento chega.
 *
 * Os estilos de variaveis.css definem as paletas. A função imediata mantém o estado
 * privado e aguarda DOMContentLoaded somente para observar o cabeçalho, caso o
 * documento ainda esteja em construção.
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
   * Define chave. Inicializa com o texto "eas-tema".
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const chave = "eas-tema";
  /*
   * Define html. Inicializa com document.documentElement.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const html = document.documentElement;

  /*
   * Função temaAtual: Interpreta somente data-theme dark como escuro e usa claro para qualquer
   * outro valor.
   * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
   * @returns dark ou light, mantendo a aparência em um dos dois temas previstos.
   */
  function temaAtual() {
    /*
     * Encerra esta execução devolvendo o texto "dark" quando html.getAttribute("data-theme") ===
     * "dark", ou o texto "light" no outro caso ao chamador de temaAtual.
     */
    return html.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }

  /*
   * Função atualizarBotao: Encontra o controle já montado e sincroniza símbolo e nome acessível com
   * a aparência atual; não escreve o mesmo símbolo novamente.
   * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
   * @returns nenhum valor; evita alterações desnecessárias observadas no cabeçalho.
   */
  function atualizarBotao() {
    /*
     * Define botao. Inicializa com o primeiro elemento que corresponde a o texto ".theme-button",
     * dentro da região consultada.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const botao = document.querySelector(".theme-button");
    /*
     * Encerra a preparação se o ponto de montagem ou controle não existe; o mesmo script pode ser
     * importado em páginas que não oferecem esse recurso.
     */
    if (!botao) /* Encerra antecipadamente esta execução, sem executar o restante do bloco da função. */ return;

    /*
     * Define escuro. Inicializa com igualdade de valor e tipo entre a chamada de temaAtual; essa
     * função interpreta somente data-theme dark como escuro e usa claro para qualquer outro valor.
     * e o texto "dark".
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const escuro = temaAtual() === "dark";

    /*
     * Define simbolo. Inicializa com o texto "☀" quando escuro, ou o texto "☾" no outro caso.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const simbolo = escuro ? "☀" : "☾";
    /*
     * Só altera o texto quando ele difere do símbolo desejado, evitando notificações desnecessárias
     * ao observador do cabeçalho.
     */
    if (botao.textContent !== simbolo) /* Atualiza botao.textContent com simbolo; substitui o conteúdo textual, sem interpretar os valores como HTML. */ botao.textContent = simbolo;

    /*
     * Operação: a atualização do atributo o texto "aria-label" para "\"Ativar tema claro\"" quando
     * escuro, ou "\"Ativar tema escuro\"" no outro caso, conforme o estado da interface.
     */
    botao.setAttribute(
      "aria-label",
      escuro ? "Ativar tema claro" : "Ativar tema escuro",
    );
  }

  /*
   * Função aplicarTema: Atualiza data-theme no html para ativar a paleta CSS e sincroniza o
   * controle quando ele já existe.
   *
   * @param tema - aparência clara ou escura aplicada no atributo data-theme.
   * @returns nenhum valor; a persistência é tratada pelo fluxo de clique.
   */
  function aplicarTema(tema) {
    /*
     * Operação: a atualização do atributo o texto "data-theme" para tema, conforme o estado da
     * interface.
     */
    html.setAttribute("data-theme", tema);
    /*
     * Operação: a chamada de atualizarBotao; essa função encontra o controle já montado e
     * sincroniza símbolo e nome acessível com a aparência atual; não escreve o mesmo símbolo
     * novamente..
     */
    atualizarBotao();
  }

  /*
   * Reserva o estado salvo. Inicializa com o texto "light".
   * let permite atualizar esse valor conforme o usuário interage ou a consulta avança.
   */
  let salvo = "light";

  /*
   * Tenta ler ou atualizar o armazenamento do navegador dentro de uma região tratada, pois acesso
   * bloqueado ou JSON salvo inválido podem lançar uma exceção. O catch abaixo define a resposta
   * adequada sem assumir que a gravação ou leitura ocorreu.
   */
  try {
    /*
     * Atualiza salvo com localStorage.getItem(chave) || "light", usando a alternativa quando o
     * primeiro valor é falso ou vazio; mantém esse estado ou resultado disponível às próximas
     * instruções do mesmo fluxo.
     */
    salvo = localStorage.getItem(chave) || "light";
  } /* Tolera a falha sem criar outra exceção: o fluxo mantém o padrão em memória ou segue para a alternativa definida após este bloco. A ausência de parâmetro indica que o detalhe do erro não é necessário aqui. */ catch {
  }

  /*
   * Operação: a chamada de aplicarTema; essa função atualiza data-theme no html para ativar a
   * paleta CSS e sincroniza o controle quando ele já existe..
   */
  aplicarTema(salvo === "dark" ? "dark" : "light");

  /*
   * Operação: o registro do evento "click": uma ativação por ponteiro ou teclado executa a ação do
   * controle.
   *
   * Função de tratamento de evento click: uma ativação por ponteiro ou teclado executa a ação do
   * controle. A função é passada à API agora e executada quando o evento ocorre.
   *
   * @param evento - objeto do evento click, usado para consultar alvo, tecla, toque ou dados
   * adicionais e controlar a ação padrão.
   * A função de seta captura o escopo externo, permitindo acessar os controles e o estado deste
   * fluxo sem variáveis globais adicionais.
   */
  document.addEventListener("click", (evento) => {
    /*
     * Define botao. Inicializa com o ancestral mais próximo que corresponde a o texto
     * ".theme-button", permitindo reconhecer cliques nos símbolos internos de um controle.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     * ?. evita executar a leitura ou chamada quando a referência opcional está ausente.
     */
    const botao = evento.target.closest?.(".theme-button");

    /*
     * Encerra a preparação se o ponto de montagem ou controle não existe; o mesmo script pode ser
     * importado em páginas que não oferecem esse recurso.
     */
    if (!botao) /* Encerra antecipadamente esta execução, sem executar o restante do bloco da função. */ return;

    /*
     * Define novoTema: tema oposto ao atual, escolhido para a ação de alternância. Inicializa com o
     * texto "light" quando temaAtual() === "dark", ou o texto "dark" no outro caso.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const novoTema = temaAtual() === "dark" ? "light" : "dark";

    /*
     * Operação: a chamada de aplicarTema; essa função atualiza data-theme no html para ativar a
     * paleta CSS e sincroniza o controle quando ele já existe..
     */
    aplicarTema(novoTema);

    /*
     * Tenta ler ou atualizar o armazenamento do navegador dentro de uma região tratada, pois acesso
     * bloqueado ou JSON salvo inválido podem lançar uma exceção. O catch abaixo define a resposta
     * adequada sem assumir que a gravação ou leitura ocorreu.
     */
    try {
      /*
       * Operação: a gravação de novoTema na chave chave do armazenamento do navegador.
       */
      localStorage.setItem(chave, novoTema);
    } /* Tolera a falha sem criar outra exceção: o fluxo mantém o padrão em memória ou segue para a alternativa definida após este bloco. A ausência de parâmetro indica que o detalhe do erro não é necessário aqui. */ catch {
    }
  });

  /*
   * Função observarHeader: Observa a inserção ou substituição de filhos do cabeçalho para atualizar
   * o botão que chega por fetch.
   * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
   * @returns nenhum valor; registra um MutationObserver e sincroniza o estado inicial.
   */
  function observarHeader() {
    /*
     * Define header. Inicializa com o elemento de id "header-container"; esse ID é o ponto de
     * montagem do cabeçalho e o alvo observado por tema.js.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const header = document.getElementById("header-container");
    /*
     * Decide este ramo pela expressão !header. Quando a condição não é atendida, segue a
     * alternativa ou as instruções seguintes.
     */
    if (!header) /* Encerra antecipadamente esta execução, sem executar o restante do bloco da função. */ return;

    /*
     * Define observador. Inicializa com um observador que executa atualizarBotao quando a árvore
     * monitorada muda.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const observador = new MutationObserver(atualizarBotao);

    /*
     * Operação: o início da observação de header, conforme as opções de filhos e descendentes.
     */
    observador.observe(header, {
      /*
       * Propriedade "childList": observa adições e remoções de filhos para detectar a montagem
       * assíncrona do botão de tema.
       */
      childList: true,
      /*
       * Propriedade "subtree": estende a observação aos descendentes do cabeçalho; observar apenas
       * seus filhos diretos não cobriria todo o botão.
       */
      subtree: true,
    });

    /*
     * Operação: a chamada de atualizarBotao; essa função encontra o controle já montado e
     * sincroniza símbolo e nome acessível com a aparência atual; não escreve o mesmo símbolo
     * novamente..
     */
    atualizarBotao();
  }

  /*
   * Se o HTML ainda está sendo construído, aguarda DOMContentLoaded para observar o cabeçalho; caso
   * contrário inicia a observação imediatamente.
   */
  if (document.readyState === "loading") {
    /*
     * Operação: o registro do evento "DOMContentLoaded": o HTML já foi construído e os elementos
     * podem ser consultados.
     */
    document.addEventListener("DOMContentLoaded", observarHeader);
  } else {
    /*
     * Operação: a chamada de observarHeader; essa função observa a inserção ou substituição de
     * filhos do cabeçalho para atualizar o botão que chega por fetch..
     */
    observarHeader();
  }
})();
