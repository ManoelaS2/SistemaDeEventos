/**
 * Menu do organizador: esta função autoexecutável cria um escopo próprio, evitando nomes
 * globais em conflito. Carrega os links e destaca a página atual.
 */
/**
 * Inicialização imediata do menu compartilhado do organizador. A função assíncrona é declarada
 * e executada na mesma expressão; seu escopo mantém constantes internas isoladas das variáveis
 * dos outros scripts. O await permite aguardar o fragmento sem interromper a análise da página.
 *
 * Este arquivo depende do contêiner painel-adm e de includes/painel-adm.html. Seu papel é navegação
 * e indicação da tela atual; não carrega dados de eventos nem verifica permissões de usuário.
 */
(async () => {
  /**
   * Localiza o ponto de inserção no HTML. O retorno antecipado torna o script compatível com
   * páginas sem menu administrativo e evita uma busca de rede desnecessária nesse caso.
   */
  const painel = document.getElementById('painel-adm');
  if (!painel) return;
  /**
   * Carrega o fragmento estático pelo mesmo servidor da página. fetch não considera um status
   * como 404 uma rejeição automática; ok verifica se o status pertence à faixa de sucesso. O erro
   * interrompe esta inicialização antes da inserção e não é capturado por outro bloco neste arquivo.
   * innerHTML interpreta somente a marcação conhecida desse fragmento do projeto.
   */
  const resposta = await fetch('includes/painel-adm.html');
  if (!resposta.ok) throw new Error('Não foi possível carregar o painel.');
  painel.innerHTML = await resposta.text();
  /**
   * Obtém apenas o nome do arquivo aberto: de /pasta/criar-evento.html resulta criar-evento.html.
   * pathname não inclui parâmetros de consulta ou âncoras, então esses trechos não interferem na
   * seleção. A comparação seguinte espera href relativo com o mesmo nome usado no fragmento.
   */
  const pagina = location.pathname.split('/').pop();
  /**
   * Percorre apenas os links inseridos no menu. getAttribute lê o href como está no HTML, sem
   * convertê-lo em URL absoluta. O item correspondente recebe a classe que destaca sua aparência
   * e aria-current=page, que comunica a posição atual às tecnologias assistivas. Os destinos de
   * todos os links continuam sendo os definidos no fragmento.
   */
  painel.querySelectorAll('a').forEach(a => {
    if (a.getAttribute('href') === pagina) {
      a.classList.add('painel-selecionado');
      a.setAttribute('aria-current', 'page');
    }
  });
})();
