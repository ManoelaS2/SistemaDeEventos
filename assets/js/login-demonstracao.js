/*
 * ABERTURA DA LISTA DE LOGINS DE DEMONSTRAÇÃO
 *
 * Responsabilidades: abrir o diálogo informativo de contas de teste na página
 * login/login.html ao clicar em Logins de demonstração.
 *
 * A função imediata procura abrir-logins-demo e modal-logins-demo e encerra se algum
 * deles não existir. O diálogo só é aberto quando ainda está fechado, usando showModal.
 *
 * As credenciais exibidas pertencem ao HTML e não são carregadas por este script. O
 * fechamento usa o formulário com method dialog e o comportamento compartilhado de
 * componente.js.
 *
 * Este arquivo não preenche o login, autentica a conta, salva sessão ou concede um
 * perfil. A validação do formulário e das permissões permanece em autenticacao.js.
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
   * Define botao. Inicializa com o elemento de id "abrir-logins-demo"; esse ID permite que
   * login-demonstracao.js registre a abertura da lista de contas.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const botao = document.getElementById("abrir-logins-demo");
  /*
   * Define modal. Inicializa com o elemento de id "modal-logins-demo"; esse ID permite abrir e
   * controlar o diálogo das contas de teste.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const modal = document.getElementById("modal-logins-demo");
  /*
   * Encerra a preparação se o ponto de montagem ou controle não existe; o mesmo script pode ser
   * importado em páginas que não oferecem esse recurso.
   */
  if (!botao || !modal) /* Encerra antecipadamente esta execução, sem executar o restante do bloco da função. */ return;

  /*
   * Operação: o registro do evento "click": uma ativação por ponteiro ou teclado executa a ação do
   * controle.
   *
   * Função de tratamento de evento click: uma ativação por ponteiro ou teclado executa a ação do
   * controle. A função é passada à API agora e executada quando o evento ocorre.
   * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
   * A função de seta captura o escopo externo, permitindo acessar os controles e o estado deste
   * fluxo sem variáveis globais adicionais.
   */
  botao.addEventListener("click", () => {
    /*
     * Decide este ramo pela expressão !modal.open. Quando a condição não é atendida, segue a
     * alternativa ou as instruções seguintes.
     */
    if (!modal.open) /* Operação: a abertura modal do dialog, com gerenciamento nativo de foco e fundo de bloqueio. */ modal.showModal();
  });
})();
