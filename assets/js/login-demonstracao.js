/*
 * POPUP DAS CONTAS DE DEMONSTRAÇÃO
 *
 * Responsabilidade única: ligar o botão #abrir-logins-demo ao dialog #modal-logins-demo,
 * ambos definidos em login.html. A inclusão ocorre no final do body, após o HTML e
 * componente.js, por isso a consulta dos elementos pode ser feita imediatamente.
 *
 * As credenciais são texto de exemplo no HTML e correspondem às contas documentadas
 * no README. Este arquivo não lê ou grava usuários, não calcula hash, não preenche
 * o formulário e não autentica uma conta. autenticacao.js mantém essas responsabilidades.
 *
 * O botão X usa um form com method="dialog"; Escape fecha pelo comportamento nativo;
 * o clique no fundo é atendido pelo listener compartilhado de modais em componente.js.
 * Ao fechar um diálogo aberto pelo botão, o navegador também restaura o foco ao acionador.
 */
(() => {
  // O modo estrito ajuda a detectar atribuições inválidas; a função imediata mantém as referências privadas.
  "use strict";

  /*
   * Obtém os elementos pelos mesmos IDs usados em aria-controls e na marcação da página.
   * Se um ID mudar no HTML, o seletor correspondente deve mudar aqui. botao é o controle
   * de abertura; modal precisa continuar sendo um elemento dialog, que oferece showModal.
   */
  const botao = document.getElementById("abrir-logins-demo");
  const modal = document.getElementById("modal-logins-demo");
  // Em uma inclusão acidental em outra tela, encerra sem registrar eventos em elementos ausentes.
  if (!botao || !modal) return;

  /*
   * O botão tem type="button" no HTML, então o clique não envia #login-form.
   * showModal põe a janela na camada modal do navegador, ativa o backdrop, mantém a
   * navegação por teclado dentro dela e torna o conteúdo ao fundo indisponível à interação.
   * A aparência e a rolagem vêm de componentes.css e dos ajustes locais em login.css.
   */
  botao.addEventListener("click", () => {
    // open reflete o estado nativo do diálogo; evita solicitar novamente uma abertura já realizada.
    if (!modal.open) modal.showModal();
  });
})();
