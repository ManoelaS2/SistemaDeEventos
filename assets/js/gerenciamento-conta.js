/*
 * INTERAÇÕES LOCAIS DO FORMULÁRIO DE PERFIL
 *
 * Responsabilidades: focar o campo associado a cada botão de lápis e apresentar o
 * resultado demonstrativo do envio do formulário em gerenciamento-conta.html.
 *
 * Carregado após o formulário, usa form-conta, mensagem e os IDs indicados em
 * data-campo. Os campos já são editáveis; os botões apenas deslocam o foco, e os
 * vínculos precisam acompanhar eventuais mudanças nesses identificadores.
 *
 * O envio é interceptado e verifica apenas se o campo usuario contém texto após remover
 * espaços das extremidades. As demais restrições nativas do HTML, como o formato de
 * e-mail preenchido, continuam sob controle do navegador.
 *
 * A mensagem Alterações salvas é local: o script não carrega o perfil autenticado,
 * grava dados, altera senha ou atualiza assets/dados/usuarios.json. Recarregar a página
 * descarta as edições; a verificação de acesso é feita por autenticacao.js.
 */

/*
 * Define formulario. Inicializa com o elemento de id "form-conta"; esse ID permite que
 * gerenciamento-conta.js intercepte a confirmação local de perfil.
 * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
 * usado.
 */
const formulario = document.getElementById("form-conta");

/*
 * Define mensagem. Inicializa com o elemento de id "mensagem"; esse ID recebe a confirmação ou a
 * orientação local de gerenciamento-conta.js.
 * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
 * usado.
 */
const mensagem = document.getElementById("mensagem");

/*
 * Operação: a execução de uma função para cada item da coleção, sem produzir uma nova lista.
 *
 * Função de retorno de forEach: Executa as instruções para o item atual; o retorno da função não é
 * usado para formar outra lista.
 *
 * @param lapis - botão de edição cujo data-campo identifica a entrada que deve receber foco.
 */
document.querySelectorAll(".conta-lapis").forEach(function (lapis) {
  /*
   * Operação: o registro do evento "click": uma ativação por ponteiro ou teclado executa a ação do
   * controle.
   *
   * Função de tratamento de evento click: uma ativação por ponteiro ou teclado executa a ação do
   * controle. A função é passada à API agora e executada quando o evento ocorre.
   * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
   */
  lapis.addEventListener("click", function () {
    /*
     * Define campo. Inicializa com o elemento de id lapis.dataset.campo, necessário ao controle
     * correspondente.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const campo = document.getElementById(lapis.dataset.campo);

    /*
     * Operação: o envio do foco ao campo para permitir edição ou correção imediata.
     */
    campo.focus();
  });
});

/*
 * Operação: o registro do evento "submit": a confirmação do formulário permite validar e tratar os
 * dados antes da navegação nativa.
 *
 * Função de tratamento de evento submit: a confirmação do formulário permite validar e tratar os
 * dados antes da navegação nativa. A função é passada à API agora e executada quando o evento
 * ocorre.
 *
 * @param evento - objeto do evento submit, usado para consultar alvo, tecla, toque ou dados
 * adicionais e controlar a ação padrão.
 */
formulario.addEventListener("submit", function (evento) {
  /*
   * Operação: o bloqueio da ação padrão deste evento, para o script tratar navegação, formulário ou
   * teclado.
   */
  evento.preventDefault();

  /*
   * Define usuario. Inicializa com o texto sem espaços nas extremidades, preservando os espaços
   * internos.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const usuario = document.getElementById("usuario").value.trim();

  /*
   * Confere se o campo Usuário ficou vazio após retirar espaços das extremidades; nesse caso
   * apresenta a orientação em vez de confirmar a edição local.
   */
  if (usuario === "") {
    /*
     * Atualiza mensagem.textContent com o texto "Preencha pelo menos o campo Usuário."; substitui o
     * conteúdo textual, sem interpretar os valores como HTML.
     */
    mensagem.textContent = "Preencha pelo menos o campo Usuário.";
  } else {
    /*
     * Atualiza mensagem.textContent com o texto "Alterações salvas."; substitui o conteúdo textual,
     * sem interpretar os valores como HTML.
     */
    mensagem.textContent = "Alterações salvas.";
  }
});
