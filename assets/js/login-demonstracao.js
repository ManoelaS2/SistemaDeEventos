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

(() => {
  "use strict";

  const botao = document.getElementById("abrir-logins-demo");
  const modal = document.getElementById("modal-logins-demo");
  if (!botao || !modal) return;

  botao.addEventListener("click", () => {
    if (!modal.open) modal.showModal();
  });
})();
