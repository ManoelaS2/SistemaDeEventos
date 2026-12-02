/*
 * EDIÇÃO LOCAL DE PERFIL — Usado somente em gerenciamento-conta.html, depois do formulário. Os
 * lápis focam campos e o envio apresenta uma mensagem; nenhum dado de perfil é enviado ou
 * persistido. Recarregar restaura os campos do HTML. O tema continua em tema.js.
 */

/*
 * Referências obrigatórias ao formulário e à região #mensagem. Este script não testa se existem;
 * carregá-lo em outra página ou renomear os IDs sem adaptar as consultas causa falha ao registrar o
 * envio ou escrever o resultado.
 */
const formulario = document.getElementById("form-conta");

/*
 * Referência à região de status do formulário. O mesmo elemento recebe erro de preenchimento ou
 * confirmação local; mudar seu ID exige acompanhar o HTML.
 */
const mensagem = document.getElementById("mensagem");

/*
 * Registra um clique em cada lápis existente no carregamento. data-campo contém o ID do input de
 * destino, como usuario ou nome-tela. Atualize esse valor junto com o ID e label for; o campo já é
 * editável, e o lápis apenas desloca o foco.
 */
document.querySelectorAll(".conta-lapis").forEach(function (lapis) {
  /*
   * Registra um clique para cada lápis encontrado. A função mantém a referência lapis daquele botão
   * para ler seu data-campo correto.
   */
  lapis.addEventListener("click", function () {

    /*
     * Localiza o campo e chama focus() diretamente. Um data-campo sem correspondência retorna null
     * e interrompe o clique com erro; mudar o desenho ou a classe do lápis não altera o vínculo
     * armazenado no atributo.
     */
    const campo = document.getElementById(lapis.dataset.campo);

    /*
     * Move o foco ao input localizado. Não muda seu valor, seu tipo ou sua capacidade de edição; se
     * data-campo não apontar a um elemento, esta chamada falha.
     */
    campo.focus();
  });
});

/*
 * Intercepta botão Salvar e Enter, impedindo o envio nativo. As restrições HTML continuam valendo
 * antes do evento: por exemplo, um e-mail opcional preenchido em formato inválido pode bloquear o
 * submit. Remover preventDefault permite a navegação padrão do formulário.
 */
formulario.addEventListener("submit", function (evento) {

  /*
   * Impede o envio e a navegação nativos do formulário. Retirar deixa o navegador seguir o método e
   * o destino padrão em vez de manter o retorno local.
   */
  evento.preventDefault();

  /*
   * Lê Usuário e remove espaços apenas nas extremidades da string usada na verificação, sem
   * modificar o texto do input. Só esse campo é verificado pelo listener; adicionar regras para os
   * demais exige lê-los e validá-los aqui.
   */
  const usuario = document.getElementById("usuario").value.trim();

  /*
   * Usuário vazio exibe orientação; qualquer valor não vazio exibe Alterações salvas como retorno
   * demonstrativo. Essa mensagem não comprova gravação: nenhuma chamada de servidor ou
   * armazenamento existe. Mudar só o texto não implementa a persistência.
   */
  if (usuario === "") {
    /*
     * Orienta a preencher Usuário quando o texto aparado estiver vazio. Nenhum outro campo é salvo
     * ou alterado neste ramo.
     */
    mensagem.textContent = "Preencha pelo menos o campo Usuário.";
  } else {
    /*
     * Exibe a confirmação demonstrativa para Usuário não vazio. A mensagem não corresponde a
     * gravação, pois não há requisição ou persistência neste script.
     */
    mensagem.textContent = "Alterações salvas.";
  }
});
