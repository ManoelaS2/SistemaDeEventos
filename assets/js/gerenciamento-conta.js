/* =====================================================
   gerenciamento-conta.js - comportamento SÓ da tela
   Gerenciamento de Conta
   =====================================================
   O tema claro/escuro agora é feito pelo tema.js (igual nas outras
   páginas), então aqui só ficam o lápis e o salvar. */

/**
 * Interações exclusivas de gerenciamento-conta.html. Este script espera o formulário form-conta,
 * a região mensagem, os campos de perfil e os botões conta-lapis já presentes no DOM. Deve ser
 * carregado depois desses elementos, como ocorre na página atual. A preferência visual é tratada
 * separadamente em tema.js; aqui não existe envio para servidor ou persistência de perfil.
 */
const formulario = document.getElementById("form-conta");
/**
 * Guarda a referência à região de status usada pelos dois resultados do envio. Atribuir
 * textContent muda apenas o texto exibido, permitindo reutilizar o mesmo elemento a cada tentativa.
 * O papel acessível da região é declarado no HTML e não precisa ser recriado neste arquivo.
 */
const mensagem = document.getElementById("mensagem");

/* =====================================================
   1) LÁPIS: LEVA O CURSOR ATÉ O CAMPO
   ===================================================== */

/* querySelectorAll: pega TODOS os lápis da página.
   forEach: repete o código para cada lápis encontrado. */
/**
 * Configura cada lápis individualmente. querySelectorAll retorna os controles encontrados no
 * momento da execução e forEach registra um listener em cada um. A variável lapis é preservada
 * na função de clique, permitindo ler a referência de campo específica daquele botão.
 */
document.querySelectorAll(".conta-lapis").forEach(function (lapis) {
  lapis.addEventListener("click", function () {
    /* lapis.dataset.campo lê o atributo data-campo do HTML
       (ex.: data-campo="usuario"). Ele guarda o id do campo ligado ao lápis. */
    /**
     * O atributo data-campo no botão contém o ID do input, por exemplo usuario ou nome-tela.
     * dataset expõe atributos data-* como propriedades JavaScript. Os IDs e os valores de data-campo
     * devem permanecer coerentes no HTML, pois o código utiliza o elemento encontrado diretamente.
     * O foco auxilia a edição, mas não altera o valor digitado nem ativa uma gravação.
     */
    const campo = document.getElementById(lapis.dataset.campo);

    // focus(): coloca o cursor dentro do campo, pronto para digitar
    campo.focus();
  });
});


/* =====================================================
   2) SALVAR
   ===================================================== */

/* "submit" acontece quando o formulário é enviado
   (clicando no botão ou apertando Enter). */
/**
 * Intercepta o envio tanto pelo botão Salvar quanto pela tecla Enter. preventDefault preserva
 * a página atual em vez de executar a navegação nativa do formulário. O processamento é imediato
 * e local: não existe requisição de cadastro, armazenamento ou recuperação de uma conta.
 */
formulario.addEventListener("submit", function (evento) {
  /* Por padrão, enviar um formulário recarrega a página e apaga o que foi
     digitado. preventDefault() cancela isso, para o JS cuidar de tudo. */
  evento.preventDefault();

  // .value é o texto que está dentro do campo agora
  /**
   * Lê o texto atual do campo Usuário e remove espaços das extremidades para a verificação.
   * trim produz outra string; não modifica automaticamente o valor que continua no input. Os outros
   * campos permanecem editáveis na tela, mas não são validados ou salvos por este listener.
   */
  const usuario = document.getElementById("usuario").value.trim();

  /**
   * A string vazia leva à orientação de preenchimento; um usuário não vazio leva à confirmação
   * visual já prevista no protótipo. A mensagem de alterações salvas é apenas um retorno de interface:
   * nenhum valor é persistido e recarregar a página restaura o estado inicial do formulário.
   */
  if (usuario === "") {
    mensagem.textContent = "Preencha pelo menos o campo Usuário.";
  } else {
    mensagem.textContent = "Alterações salvas.";
  }
});
