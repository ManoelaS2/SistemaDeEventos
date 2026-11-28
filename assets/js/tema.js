/**
 * Tema visual compartilhado: localStorage lembra a preferência entre visitas. data-theme
 * seleciona as variáveis de cor no CSS. A função autoexecutável mantém as variáveis isoladas.
 */

/**
 * Responsabilidade: aplicar e alternar os temas claro e escuro em todas as páginas. A função
 * executada imediatamente cria um escopo próprio, evitando que nomes como chave e html entrem
 * em conflito com os scripts das telas. A única informação persistida é a preferência de tema;
 * este arquivo não armazena dados de conta, evento ou inscrição.
 */
(() => {
  /**
   * Nome da entrada em localStorage usada exclusivamente para a preferência visual. A referência
   * a document.documentElement aponta para a tag html, cujos atributos são lidos pelos seletores
   * de tema do CSS. Os mesmos valores light e dark são utilizados ao ler, aplicar e salvar o tema.
   */
  const chave = "eas-tema";
  const html = document.documentElement;

  /**
   * Lê o atributo data-theme do elemento html e devolve um dos dois temas aceitos.
   */
  /**
   * Normaliza o tema aplicado no documento: retorna dark apenas quando o atributo contém esse
   * valor exato; ausência ou outro conteúdo é interpretado como light. As decisões sobre símbolo,
   * rótulo e próximo tema usam esta função para compartilhar a mesma regra.
   * @returns {"light"|"dark"} Tema reconhecido no atributo data-theme do elemento html.
   */
  function temaAtual() {
    return html.getAttribute("data-theme") === "dark" ?
      "dark" :
      "light";
  }

  /**
   * Atualiza o símbolo e o nome acessível do controle. Só troca o texto se ele mudou, evitando
   * que o MutationObserver dispare uma atualização sem fim.
   */
  /**
   * Sincroniza a aparência e o nome acessível do botão com o tema atual. O cabeçalho chega por
   * fetch e pode ainda não existir; o retorno antecipado evita acessá-lo antes da inserção.
   *
   * A comparação antes de trocar textContent é necessária porque o observador do cabeçalho acompanha
   * mudanças de filhos. Reatribuir o mesmo símbolo em toda chamada geraria novas mutações e repetiria
   * a atualização. O atributo aria-label descreve a ação do próximo clique, e não apenas o tema ativo.
   */
  function atualizarBotao() {
    const botao = document.querySelector(".theme-button");
    if (!botao) return;

    const escuro = temaAtual() === "dark";

    const simbolo = escuro ? "☀" : "☾";
    if (botao.textContent !== simbolo) botao.textContent = simbolo;

    botao.setAttribute(
      "aria-label",
      escuro ? "Ativar tema claro" : "Ativar tema escuro"
    );
  }

  /**
   * Troca o atributo usado pelos seletores CSS e atualiza o botão. As cores são definidas no
   * CSS, sem precisar alterar cada elemento com JavaScript.
   */
  /**
   * Aplica a preferência no ponto central usado pelo CSS e atualiza o controle disponível.
   * @param {"light"|"dark"} tema Valor já normalizado por quem chamou a função.
   *
   * As regras CSS respondem ao atributo data-theme e escolhem as cores apropriadas. A função não
   * percorre os elementos para mudar estilos individualmente e não salva a preferência por si só.
   */
  function aplicarTema(tema) {
    html.setAttribute("data-theme", tema);
    atualizarBotao();
  }

  /**
   * Valor inicial quando não existe preferência utilizável. A variável pode receber o texto
   * recuperado do armazenamento; na aplicação logo abaixo, qualquer conteúdo diferente de dark é
   * normalizado para light, mantendo apenas os dois temas reconhecidos pelo projeto.
   */
  let salvo = "light";

  /**
   * Leitura protegida da preferência entre visitas. getItem devolve null quando a chave não
   * existe; o operador || seleciona light nesse caso ou quando o texto salvo está vazio. Alguns
   * contextos de navegação bloqueiam localStorage e lançam uma exceção. O catch mantém o valor
   * inicial e permite que o restante da interface continue executando.
   */
  try {
    salvo = localStorage.getItem(chave) || "light";
  } catch {
    // Se o navegador bloquear o armazenamento, a troca visual continua funcionando nesta visita.
  }

  /**
   * Primeira aplicação do tema. Pode executar antes de o cabeçalho ser carregado: as cores do
   * documento são atualizadas agora e o botão será sincronizado quando o fragmento aparecer.
   */
  aplicarTema(salvo === "dark" ? "dark" : "light");

  /**
   * Delegação de cliques: o listener no document continua válido mesmo que o botão seja inserido
   * mais tarde pelo carregamento de componentes. closest procura o botão a partir do elemento clicado,
   * incluindo um eventual ícone interno. O encadeamento opcional permite ignorar um alvo que não
   * ofereça esse método; se não há botão correspondente, a ação termina sem trocar o tema.
   */
  document.addEventListener("click", (evento) => {
    const botao = evento.target.closest?.(".theme-button");

    if (!botao) return;

    /**
     * Calcula a alternativa ao estado atual e a aplica imediatamente. Como a mudança visual ocorre
     * antes da tentativa de persistência, o usuário recebe o novo tema mesmo quando o armazenamento
     * está indisponível. A exceção tratada abaixo afeta apenas a lembrança dessa escolha entre
     * visitas.
     */
    const novoTema = temaAtual() === "dark" ?
      "light" :
      "dark";

    aplicarTema(novoTema);

    /**
     * Salva somente a string light ou dark na chave de tema. setItem é síncrono e pode lançar erro
     * se o armazenamento estiver bloqueado. O catch preserva a preferência aplicada nesta página;
     * nesse caso, uma próxima visita poderá utilizar o valor anterior ou o padrão claro.
     */
    try {
      localStorage.setItem(chave, novoTema);
    } catch {
      // Se o navegador bloquear o armazenamento, a troca visual continua funcionando nesta visita.
    }
  });

  /**
   * Observa a inserção assíncrona do cabeçalho. Assim o botão recebe o estado correto mesmo
   * quando o HTML compartilhado termina de carregar depois do tema.
   */
  /**
   * Prepara a atualização do controle após a montagem assíncrona do cabeçalho. O contêiner já faz
   * parte do HTML inicial; o fragmento é inserido posteriormente por componente.js. Se a página não
   * possui esse contêiner, não é necessário criar um observador.
   */
  function observarHeader() {
    const header = document.getElementById("header-container");
    if (!header) return;

    /**
     * MutationObserver agenda atualizarBotao quando o conteúdo observado muda. childList acompanha
     * inserções e remoções de nós; subtree estende a observação aos descendentes. Alterações apenas
     * de atributos não são observadas por esta configuração. A atualização imediata após observe
     * cobre o caso de o cabeçalho já estar pronto quando esta função é executada.
     */
    const observador = new MutationObserver(atualizarBotao);

    observador.observe(header, {
      childList: true,
      subtree: true
    });

    atualizarBotao();
  }

  /**
   * Executa observarHeader depois que o HTML inicial estiver disponível. Enquanto o documento
   * está em loading, aguarda DOMContentLoaded; se o script for executado mais tarde, configura a
   * observação imediatamente. Esse evento não espera o fetch do cabeçalho, por isso o observador
   * continua necessário para acompanhar sua chegada.
   */
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", observarHeader);
  } else {
    observarHeader();
  }
})();
