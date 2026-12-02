/*
 * MENU DO ORGANIZADOR — A função assíncrona imediata carrega includes/painel-adm.html e destaca o
 * destino atual. É usada no fim do body das telas administrativas. Seus nomes ficam isolados; este
 * menu fornece navegação; autenticacao.js confere a sessão e filtra os acessos por perfil.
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
   * A autorização começa no head e pode depender de um fetch ao JSON. pronta é a Promise
   * dessa decisão, não um booleano que sinaliza a permissão. Aguardá-la evita atualizar
   * o menu antes de o perfil ter sido restaurado. Os grupos do fragmento começam com
   * hidden para que os atalhos restritos não apareçam durante essa espera.
   */
  await window.EASAutenticacao.pronta;
  /*
   * Lê data-permissao de cada grupo e mantém ocultos os que o perfil não possui.
   * O colaborador recebe Frequência, Programação e Credenciamento; o administrador
   * recebe todos os grupos; o usuário comum pode consultar somente Programação aqui.
   * Também adapta o título do painel. A marcação permanece no DOM para reutilização,
   * e o destaque da página atual continua sendo aplicado pelo laço abaixo.
   */
  window.EASAutenticacao.atualizarInterface(painel);

  /*
   * Extrai apenas o nome do arquivo atual, ignorando query e hash. A comparação seguinte espera
   * href com esse mesmo texto, como criar-evento.html; mudar para caminhos com ./, pastas ou
   * parâmetros exige normalizar os dois lados.
   */
  const pagina = location.pathname.split('/').pop();

  /*
   * Marca o link correspondente com painel-selecionado e aria-current="page". A classe produz
   * destaque em admin.css; o atributo informa a posição a leitores de tela. Todas as telas
   * administrativas têm um destino no fragmento, incluindo adicionar-atividade.html.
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

      // No menu horizontal, mantém o destino atual visível sem rolar a página.
      const menu = a.closest('.admin-menu');
      if (menu && menu.scrollWidth > menu.clientWidth) {
        menu.scrollLeft += a.getBoundingClientRect().left - menu.getBoundingClientRect().left;
      }
    }
  });
})();
