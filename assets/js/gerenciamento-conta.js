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

/* Registra o clique de edição em cada botão de lápis. Recebe cada elemento conta-lapis da página e associa
   seu data-campo à ação de edição, sem alterar os valores já digitados. Executada uma vez por botão ao
   carregar este script. */
document.querySelectorAll(".conta-lapis").forEach(function (lapis) {
  /* Foca o campo indicado no data-campo do botão. Localiza o input pelo ID guardado no botão e chama focus
     para posicionar a edição no campo escolhido. Executada a cada clique no lápis correspondente. */
  lapis.addEventListener("click", function () {
    const campo = document.getElementById(lapis.dataset.campo);

    campo.focus();
  });
});

/* Valida o campo Usuário e exibe uma confirmação local, sem gravar dados. Impede a navegação padrão, remove
   os espaços externos do usuário e escolhe entre o aviso de preenchimento e Alterações salvas; a confirmação
   é apenas visual. Executada ao enviar o formulário do perfil. */
formulario.addEventListener("submit", function (evento) {
  evento.preventDefault();

  const usuario = document.getElementById("usuario").value.trim();

  if (usuario === "") {
    mensagem.textContent = "Preencha pelo menos o campo Usuário.";
  } else {
    mensagem.textContent = "Alterações salvas.";
  }
});
