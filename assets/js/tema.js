/*
 * TEMA COMPARTILHADO — A função imediata isola variáveis e aplica light ou dark em
 * document.documentElement. variaveis.css interpreta data-theme; localStorage lembra somente a
 * preferência visual. Pode executar no head antes do cabeçalho, pois o botão será sincronizado após
 * sua inserção. Mudar valores, chave ou classe do controle exige manter CSS e HTML coerentes.
 */

(() => {

  /*
   * Nome da preferência salva no navegador e referência à tag html. Trocar a chave deixa de
   * recuperar escolhas antigas; trocar o elemento que recebe data-theme limita o tema aos seus
   * descendentes e pode deixar parte da página com outra paleta.
   */
  const chave = "eas-tema";
  /*
   * Guarda a tag html, ancestral de toda a interface. Aplicar data-theme aqui permite que as
   * variáveis de tema sejam herdadas pelas páginas e pelos fragmentos.
   */
  const html = document.documentElement;

  /*
   * Retorna dark somente quando o atributo contém exatamente esse valor; ausência ou qualquer outro
   * conteúdo vira light. Adicionar um terceiro tema exige atualizar esta normalização, a
   * alternância e os seletores CSS.
   */
  function temaAtual() {
    /*
     * Normaliza o atributo atual: apenas o texto exato dark retorna escuro; qualquer outro valor
     * retorna light. Alterar as opções exige acompanhar CSS, alternância e persistência.
     */
    return html.getAttribute("data-theme") === "dark" ?
      "dark" :
      "light";
  }

  /*
   * Sincroniza símbolo e nome acessível de .theme-button, caso o fragmento já exista. O símbolo
   * indica a alternativa disponível: sol no escuro e lua no claro. textContent só é reatribuído
   * quando muda; remover essa comparação faz o MutationObserver reagir às próprias alterações
   * continuamente.
   */
  function atualizarBotao() {
    /*
     * Procura o primeiro botão de tema disponível. Como o cabeçalho chega depois por fetch, ele
     * pode ainda não existir nesta chamada.
     */
    const botao = document.querySelector(".theme-button");
    /*
     * Sem botão, encerra só a sincronização do controle. A aplicação das cores na tag html continua
     * possível antes da chegada do cabeçalho.
     */
    if (!botao) return;

    /*
     * Transforma o tema atual em uma decisão booleana usada pelo símbolo e pelo nome acessível.
     * Manter uma leitura comum evita os dois mostrarem estados diferentes.
     */
    const escuro = temaAtual() === "dark";

    /*
     * Mostra sol quando o tema atual é escuro e lua quando é claro, indicando a alternativa do
     * próximo clique. Trocar apenas os símbolos não troca a paleta.
     */
    const simbolo = escuro ? "☀" : "☾";
    /*
     * Só escreve quando o símbolo mudou. textContent gera mutações observadas no cabeçalho; retirar
     * a comparação pode criar um ciclo de observações sem fim.
     */
    if (botao.textContent !== simbolo) botao.textContent = simbolo;

    /*
     * Descreve a ação seguinte para leitores de tela. O rótulo precisa acompanhar o estado
     * aplicado, mesmo quando o símbolo é apenas um caractere.
     */
    botao.setAttribute(
      "aria-label",
      escuro ? "Ativar tema claro" : "Ativar tema escuro"
    );
  }

  /*
   * Aplica o atributo lido pelo CSS e atualiza o botão, sem salvar a preferência nesta função.
   * Alterar o atributo usado aqui exige atualizar temaAtual() e os seletores de tema; mudar apenas
   * a cor do botão não troca a paleta do documento.
   */
  function aplicarTema(tema) {
    /*
     * Define o atributo consumido pelos seletores CSS de tema. Mudar o nome data-theme ou os
     * valores exige ajustar todas as regras correspondentes.
     */
    html.setAttribute("data-theme", tema);
    /*
     * Sincroniza o botão disponível depois de trocar o atributo. Sem a chamada, a paleta pode mudar
     * deixando símbolo e descrição anteriores.
     */
    atualizarBotao();
  }

  /*
   * Começa no tema claro e tenta ler a preferência salva. Não consulta a preferência de cor do
   * sistema. O catch preserva o funcionamento quando o armazenamento é bloqueado; sem ele, um erro
   * de leitura impediria a configuração restante.
   */
  let salvo = "light";

  /*
   * Protege a leitura da preferência, que pode falhar por restrição do navegador. O valor inicial
   * claro permanece se houver exceção.
   */
  try {
    /*
     * Recupera o texto salvo ou usa light quando a entrada não existir ou estiver vazia. Um valor
     * diferente de dark ainda será normalizado na aplicação seguinte.
     */
    salvo = localStorage.getItem(chave) || "light";
  } catch {
    // Mantém o padrão claro se o navegador não permitir ler a preferência anterior.
  }

  /*
   * Aplica imediatamente o valor normalizado. Quando o script está no head sem defer, isso acontece
   * antes de analisar o body; com defer ou no fim da página, a aplicação ocorre mais tarde e pode
   * haver exibição inicial do tema padrão.
   */
  aplicarTema(salvo === "dark" ? "dark" : "light");

  /*
   * O listener delegado encontra .theme-button mesmo após o carregamento assíncrono do header.
   * closest aceita cliques em um filho do botão. Mudar a classe exige atualizar o fragmento e este
   * seletor; registrar diretamente no botão antes de sua inserção não o encontra.
   */
  document.addEventListener("click", (evento) => {
    /*
     * Procura o botão a partir do alvo ou de um ancestral; o método é chamado somente se existir.
     * Assim, um ícone interno também pode acionar a alternância.
     */
    const botao = evento.target.closest?.(".theme-button");

    /*
     * Ignora cliques fora do controle de tema. Sem a proteção, qualquer clique no documento poderia
     * trocar a paleta.
     */
    if (!botao) return;

    /*
     * Escolhe o outro tema, aplica-o imediatamente e depois tenta persistir. Se a gravação falhar,
     * a troca continua nesta página e pode ser perdida ao navegar. Remover aplicarTema deixa a
     * preferência salva sem retorno visual imediato.
     */
    const novoTema = temaAtual() === "dark" ?
      "light" :
      "dark";

    /*
     * Aplica a nova paleta antes de tentar gravar a preferência. Uma falha posterior no
     * armazenamento não desfaz o retorno visual.
     */
    aplicarTema(novoTema);

    /*
     * Isola a gravação da preferência para manter a alternância funcionando mesmo com localStorage
     * indisponível.
     */
    try {
      /*
       * Salva apenas light ou dark na chave de tema. Mudar a chave deixa de recuperar as escolhas
       * antigas, sem alterar os dados de localização.
       */
      localStorage.setItem(chave, novoTema);
    } catch {
      // A paleta já mudou nesta tela; somente a persistência para outra navegação deixa de ocorrer.
    }
  });

  /*
   * Observa inserções e remoções de filhos dentro de #header-container e sincroniza o botão quando
   * header.html chega. childList e subtree incluem os descendentes, mas não mudanças de atributos.
   * Remover subtree pode deixar alterações internas sem acompanhamento; retirar a atualização
   * direta deixa de cobrir um cabeçalho já pronto.
   */
  function observarHeader() {
    /*
     * Localiza o ponto de montagem do cabeçalho, que existe antes do fragmento. O observador
     * acompanha a inserção dos filhos nessa região.
     */
    const header = document.getElementById("header-container");
    /*
     * Sem contêiner, encerra a observação. Retirar a verificação causaria erro ao chamar observe
     * com um alvo ausente.
     */
    if (!header) return;

    /*
     * Cria um observador que chama atualizarBotao quando surgirem mutações compatíveis. Não observa
     * nada até a chamada observe abaixo.
     */
    const observador = new MutationObserver(atualizarBotao);

    /*
     * Começa a observar o cabeçalho usando as opções a seguir. Trocar o alvo muda quais inserções
     * provocam a sincronização do botão.
     */
    observador.observe(header, {
      /*
       * Acompanha adição e remoção de filhos. Alterações só em atributos não são observadas com
       * esta configuração.
       */
      childList: true,
      /*
       * Estende a observação aos descendentes internos. Retirar subtree deixa mudanças abaixo do
       * primeiro nível sem acompanhamento.
       */
      subtree: true
    });

    /*
     * Atualiza também o caso em que o fragmento já estava montado antes do observador. Sem isso,
     * seria preciso esperar outra mutação para sincronizar.
     */
    atualizarBotao();
  }

  /*
   * Aguarda DOMContentLoaded se o HTML inicial ainda estiver sendo analisado; caso contrário,
   * começa a observação agora. Esse evento não espera os fetch dos fragmentos, por isso o
   * observador continua necessário.
   */
  if (document.readyState === "loading") {
    /*
     * Espera a análise do HTML inicial antes de procurar o contêiner. DOMContentLoaded não aguarda
     * o fetch do cabeçalho, por isso a observação continua necessária.
     */
    document.addEventListener("DOMContentLoaded", observarHeader);
  } else {
    /*
     * Se o DOM já foi analisado, configura a observação imediatamente. Esperar um evento já
     * ocorrido deixaria o botão sem acompanhamento.
     */
    observarHeader();
  }
})();
