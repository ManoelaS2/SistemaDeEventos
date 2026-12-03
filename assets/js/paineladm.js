/*
 * CARREGAMENTO E DESTAQUE DO MENU DO PAINEL
 *
 * Responsabilidades: montar includes/painel-adm.html no elemento painel-adm, resolver
 * seus links em relação à raiz do projeto e destacar a página atualmente aberta.
 *
 * A função assíncrona imediata encerra quando o ponto de montagem não existe. Após o
 * fetch, aguarda EASAutenticacao.pronta e solicita atualizarInterface para aplicar o
 * título, as permissões e o contexto do evento.
 *
 * O link correspondente ao nome do arquivo atual recebe painel-selecionado e
 * aria-current. Quando o menu possui rolagem horizontal, ajusta sua posição para manter
 * o destino atual visível.
 *
 * O menu apresenta apenas atalhos; a exigência de acesso de cada página pertence a
 * autenticacao.js. O script não consulta registros administrativos nem altera dados ou
 * permissões.
 */

/*
 * Inicia este módulo pela função imediata descrita abaixo.
 *
 * Função imediata: cria um escopo privado e executa a inicialização uma vez ao carregar este
 * arquivo. Constantes, funções e estado permanecem locais; somente as APIs atribuídas
 * explicitamente a window ficam disponíveis aos demais scripts.
 * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
 * async faz a função devolver uma promessa; await suspende somente esta execução até a operação
 * terminar, permitindo que o navegador continue atendendo a interface.
 */
(async () => {
  /*
   * Define painel. Inicializa com o elemento de id "painel-adm"; esse ID é o ponto de montagem do
   * menu compartilhado por paineladm.js.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const painel = document.getElementById("painel-adm");
  /*
   * Encerra a preparação se o ponto de montagem ou controle não existe; o mesmo script pode ser
   * importado em páginas que não oferecem esse recurso.
   */
  if (!painel) /* Encerra antecipadamente esta execução, sem executar o restante do bloco da função. */ return;

  /*
   * Define raiz. Inicializa com uma URL resolvida a partir de o texto "../../" e da base
   * document.currentScript.src, evitando depender da subpasta da página.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const raiz = new URL("../../", document.currentScript.src);
  /*
   * Define resposta. Inicializa com o resultado aguardado de a resposta HTTP da leitura de "new
   * URL(\"includes/painel-adm.html\", raiz)".
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const resposta = await fetch(new URL("includes/painel-adm.html", raiz));
  /*
   * Recusa respostas HTTP de erro antes de interpretar o conteúdo; fetch pode resolver mesmo para
   * uma resposta 404 ou 500.
   */
  if (!resposta.ok) /* Interrompe o fluxo normal com um erro com a mensagem o texto "Não foi possível carregar o painel.", destinada ao tratamento do fluxo; o catch ou a rejeição da promessa leva a falha ao tratamento da interface. */ throw new Error("Não foi possível carregar o painel.");
  /*
   * Atualiza painel.innerHTML com o resultado aguardado de o conteúdo textual da resposta para
   * montar o fragmento local; monta a marcação do fragmento local compartilhado; os dados dos JSONs
   * são apresentados por textContent nos controladores.
   */
  painel.innerHTML = await resposta.text();
  /*
   * Operação: a execução de uma função para cada item da coleção, sem produzir uma nova lista.
   *
   * Função de retorno de forEach: Executa as instruções para o item atual; o retorno da função não
   * é usado para formar outra lista.
   *
   * @param link - âncora atual cujo destino será lido ou ajustado.
   * A função de seta captura o escopo externo, permitindo acessar os controles e o estado deste
   * fluxo sem variáveis globais adicionais.
   */
  painel.querySelectorAll("a[href]").forEach((link) => {
    /*
     * Atualiza link.href com new URL(link.getAttribute("href"), raiz).href; atualiza o destino do
     * link com um endereço resolvido e o contexto selecionado.
     */
    link.href = new URL(link.getAttribute("href"), raiz).href;
  });

  /*
   * Operação: o resultado aguardado de window.EASAutenticacao.pronta.
   */
  await window.EASAutenticacao.pronta;
  /*
   * Operação: o resultado de window.EASAutenticacao.atualizarInterface("painel").
   */
  window.EASAutenticacao.atualizarInterface(painel);

  /*
   * Define pagina. Inicializa com o último segmento da lista, que corresponde ao nome do arquivo no
   * caminho.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const pagina = location.pathname.split("/").pop();

  /*
   * Operação: a execução de uma função para cada item da coleção, sem produzir uma nova lista.
   *
   * Função de retorno de forEach: Executa as instruções para o item atual; o retorno da função não
   * é usado para formar outra lista.
   *
   * @param a - primeiro registro na comparação de ordenação, ou âncora atual no menu.
   * A função de seta captura o escopo externo, permitindo acessar os controles e o estado deste
   * fluxo sem variáveis globais adicionais.
   */
  painel.querySelectorAll("a").forEach((a) => {
    /*
     * Decide este ramo pela expressão new URL(a.href, location.href).pathname.split("/").pop() ===
     * pagina. Quando a condição não é atendida, segue a alternativa ou as instruções seguintes.
     */
    if (new URL(a.href, location.href).pathname.split("/").pop() === pagina) {
      /*
       * Operação: a aplicação da classe o texto "painel-selecionado" para diferenciar o destino
       * atual no menu.
       */
      a.classList.add("painel-selecionado");
      /*
       * Operação: a atualização do atributo o texto "aria-current" para o texto "page", conforme o
       * estado da interface.
       */
      a.setAttribute("aria-current", "page");

      /*
       * Define menu. Inicializa com o ancestral mais próximo que corresponde a o texto
       * ".admin-menu", permitindo reconhecer cliques nos símbolos internos de um controle.
       * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
       * quando usado.
       */
      const menu = a.closest(".admin-menu");
      /*
       * Confere se o menu existe e seu conteúdo excede a área visível antes de ajustar a rolagem
       * horizontal.
       */
      if (menu && menu.scrollWidth > menu.clientWidth) {
        /*
         * Atualiza menu.scrollLeft usando +=, combinando com o valor anterior com diferença entre
         * a.getBoundingClientRect().left e menu.getBoundingClientRect().left; ajusta apenas a
         * rolagem horizontal do menu, mantendo a página na posição atual.
         */
        menu.scrollLeft +=
          a.getBoundingClientRect().left - menu.getBoundingClientRect().left;
      }
    }
  });
})();
