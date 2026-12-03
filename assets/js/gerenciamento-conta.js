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

const formulario = document.getElementById("form-conta");

const mensagem = document.getElementById("mensagem");

document.querySelectorAll(".conta-lapis").forEach(function (lapis) {
  lapis.addEventListener("click", function () {
    const campo = document.getElementById(lapis.dataset.campo);

    campo.focus();
  });
});

formulario.addEventListener("submit", function (evento) {
  evento.preventDefault();

  const usuario = document.getElementById("usuario").value.trim();

  if (usuario === "") {
    mensagem.textContent = "Preencha pelo menos o campo Usuário.";
  } else {
    mensagem.textContent = "Alterações salvas.";
  }
});
