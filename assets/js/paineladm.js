/*
 * MENU DO ORGANIZADOR — A função assíncrona imediata carrega includes/painel-adm.html e destaca o
 * destino atual. É usada no fim do body das telas administrativas. Seus nomes ficam isolados; este
 * menu fornece navegação e não verifica autenticação, permissões ou dados de eventos.
 */

(async () => {

  /*
   * Procura o ponto de montagem e encerra sem requisição se ele não existir. Renomear #painel-adm
   * exige atualizar o HTML, este seletor e os CSS que posicionam o menu.
   */
  const painel = document.getElementById('painel-adm');
  /*
   * Sem contêiner, encerra a função imediata sem fazer requisição. Isso permite que o script seja
   * incluído em uma tela que não usa o menu.
   */
  if (!painel) return;

  /*
   * Busca o fragmento por um caminho relativo à página aberta, verifica sucesso HTTP e insere seu
   * HTML conhecido. Mover páginas para outra pasta exige revisar esse caminho e os href do
   * fragmento. Erros rejeitam a função e não são capturados neste arquivo; nesse caso o menu não é
   * montado.
   */
  const resposta = await fetch('includes/painel-adm.html');
  /*
   * Interrompe em status HTTP sem sucesso, como 404. fetch resolve mesmo nesses casos; sem o teste,
   * uma resposta de erro poderia ser tratada como menu.
   */
  if (!resposta.ok) throw new Error('Não foi possível carregar o painel.');
  /*
   * Insere o HTML estático lido da resposta. A atribuição substitui o conteúdo anterior; trocar por
   * textContent exibiria as tags em vez de links navegáveis.
   */
  painel.innerHTML = await resposta.text();

  /*
   * Extrai apenas o nome do arquivo atual, ignorando query e hash. A comparação seguinte espera
   * href com esse mesmo texto, como criar-evento.html; mudar para caminhos com ./, pastas ou
   * parâmetros exige normalizar os dois lados.
   */
  const pagina = location.pathname.split('/').pop();

  /*
   * Marca o link correspondente com painel-selecionado e aria-current="page". A classe produz
   * destaque em layout.css; o atributo informa a posição a leitores de tela. Se a página não
   * estiver entre os destinos do fragmento, como adicionar-atividade.html, nenhum item é
   * selecionado.
   */
  painel.querySelectorAll('a').forEach(a => {
    /*
     * Compara o href original do HTML com o nome do arquivo aberto. É uma igualdade literal;
     * acrescentar ./ ou parâmetros a um destino exige normalizar os dois lados.
     */
    if (a.getAttribute('href') === pagina) {
      /*
       * Aplica a classe de destaque definida em layout.css. Renomear apenas a classe no script
       * mantém o link funcional, mas perde a aparência selecionada.
       */
      a.classList.add('painel-selecionado');
      /*
       * Informa a página atual a leitores de tela. O atributo complementa o destaque visual e
       * precisa acompanhar a mesma decisão de seleção.
       */
      a.setAttribute('aria-current', 'page');
    }
  });
})();
