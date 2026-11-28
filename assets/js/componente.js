/**
 * Responsabilidade deste arquivo: montar os fragmentos compartilhados e conectar as interações
 * comuns às páginas do protótipo. O conteúdo de includes é HTML do próprio projeto, carregado por
 * HTTP; este script não consulta eventos, autentica usuários ou grava cadastros. As consultas ao
 * DOM dependem dos IDs e das classes existentes nas páginas e nos fragmentos.
 *
 * Como o arquivo é carregado ao final do body, o HTML inicial já foi analisado. O cabeçalho e o
 * rodapé chegam depois, por fetch; por isso os controles contidos nesses fragmentos são procurados
 * após aguardar o carregamento em iniciar.
 */
/**
 * Busca um fragmento HTML e preenche o contêiner indicado.
 * @param {string} id ID do elemento que receberá o fragmento, sem o caractere cerquilha.
 * @param {string} arquivo Caminho do fragmento, relativo ao endereço da página aberta.
 * @returns {Promise<void>} Conclui depois da inserção; uma falha de HTTP rejeita a operação.
 *
 * O retorno antecipado permite compartilhar o script com telas que não têm determinado contêiner.
 * fetch devolve uma resposta HTTP mesmo em erros como 404; a verificação de ok impede inserir uma
 * página de erro como se fosse o fragmento esperado. innerHTML recebe apenas os arquivos estáticos
 * conhecidos do projeto; ele interpreta marcação e não deve receber texto livre de usuários.
 */
async function carregarComponente(id, arquivo) {
  const destino = document.getElementById(id);
  if (!destino) return;
  const resposta = await fetch(arquivo);
  if (!resposta.ok) throw new Error(`Erro ao carregar ${arquivo}`);
  destino.innerHTML = await resposta.text();
}

/**
 * Monta cabeçalho e rodapé e então registra as interações dos elementos recém-inseridos.
 * @returns {Promise<void>} Representa a inicialização assíncrona dos componentes comuns.
 *
 * Promise.all inicia as duas buscas sem aguardar uma para começar a outra. O await só libera as
 * consultas seguintes quando ambas terminam. Se uma falhar, esta função é rejeitada e os ouvintes
 * abaixo não são registrados; não há um tratamento de recuperação neste arquivo.
 */
async function iniciar() {
  await Promise.all([
    carregarComponente("header-container", "includes/header.html"),
    carregarComponente("footer-container", "includes/footer.html"),
  ]);

  /**
   * Referências ao botão de menu móvel e à navegação que ele controla. O botão está no fragmento
   * do cabeçalho, por isso a busca ocorre depois do await. O encadeamento opcional usado abaixo evita
   * registrar ou modificar controles ausentes em uma página que não utilize esse componente.
   */
  const menuButton = document.getElementById("menu-toggle");
  const nav = document.getElementById("main-nav");

  /**
   * Cada clique inverte o estado expandido. getAttribute retorna texto, então a comparação com
   * "true" produz o booleano usado na inversão. aria-expanded comunica o estado a leitores de tela;
   * a classe open aplica o estado visual definido no CSS. Os dois recebem o mesmo valor lógico.
   */
  menuButton?.addEventListener("click", () => {
    const aberto = menuButton.getAttribute("aria-expanded") === "true";
    menuButton.setAttribute("aria-expanded", String(!aberto));
    nav?.classList.toggle("open", !aberto);
  });

  /**
   * Recupera o parâmetro busca da URL, por exemplo index.html?busca=tecnologia, e o mostra no campo.
   * URLSearchParams interpreta a query string sem precisar separar o texto manualmente. A condição
   * exige um campo existente e um termo não vazio. Esta etapa apenas preenche o input: não filtra os
   * cartões estáticos da home nem executa uma consulta de eventos.
   */
  const busca = document.querySelector(".header-search input");
  const termo = new URLSearchParams(window.location.search).get("busca");
  if (busca && termo) busca.value = termo;

  /**
   * Registra a alternância de visibilidade da senha apenas quando existe o botão correspondente.
   * A função tradicional do listener faz this apontar para o próprio botão acionado. O campo senha
   * é localizado no clique; se estiver ausente, o retorno encerra a ação sem tentar acessá-lo.
   */
  document
    .querySelector(".password-toggle")
    ?.addEventListener("click", function () {
      const senha = document.getElementById("senha");
      if (!senha) return;
      /**
       * O booleano identifica se os caracteres estavam ocultos antes do clique. A troca de type altera
       * a apresentação do mesmo valor, sem apagar ou enviar a senha. O rótulo acessível descreve a
       * ação
       * seguinte, e o ícone é atualizado somente quando existe dentro do botão.
       */
      const exibindo = senha.type === "password";
      senha.type = exibindo ? "text" : "password";
      this.setAttribute(
        "aria-label",
        exibindo ? "Ocultar senha" : "Mostrar senha",
      );
      this.querySelector("ion-icon")?.setAttribute(
        "name",
        exibindo ? "eye-outline" : "eye-off-outline",
      );
    });
}

/**
 * Inicia as buscas dos fragmentos. Como a função é assíncrona, esta chamada não bloqueia os
 * blocos seguintes: título de evento e formulários já presentes podem ser configurados enquanto
 * os fragmentos carregam. O listener delegado dos modais também pode ser registrado antes deles.
 */
iniciar();

/**
 * Adaptação visual da página de detalhes aos exemplos A a F. A presença do título limita este
 * bloco à tela que o utiliza. O parâmetro evento é aceito apenas quando contém uma única letra
 * de A a F, sem distinção entre maiúsculas e minúsculas; qualquer outro valor usa o exemplo A.
 * textContent insere texto literal e document.title altera a aba. Descrição e perfis permanecem
 * os mesmos exemplos do HTML: não há carregamento de um cadastro associado a essa letra.
 */
const eventName = document.querySelector("#event-detail-name");
if (eventName) {
  const key = new URLSearchParams(window.location.search).get("evento");
  const eventId = /^[A-F]$/i.test(key || "") ? key.toUpperCase() : "A";
  eventName.textContent = `Evento ${eventId}:`;
  document.title = `Evento ${eventId} | EAS`;
}

/**
 * Comportamento opcional de navegação para formulários de demonstração. Só são selecionados os
 * forms com o atributo data-demo-redirect; os demais mantêm seu próprio comportamento. No submit,
 * preventDefault cancela o envio HTTP nativo e reportValidity verifica as restrições HTML e exibe
 * mensagens de preenchimento. Havendo validade, dataset.demoRedirect fornece o destino relativo
 * informado no HTML. Este fluxo não cadastra ou autentica usuários.
 */
document.querySelectorAll("form[data-demo-redirect]").forEach((form) => {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (form.reportValidity()) window.location.href = form.dataset.demoRedirect;
  });
});

// Modais do footer (Sobre, Contato, Termos): abrem na própria página.
/**
 * Mapa dos fragmentos de URL dos links institucionais para os IDs dos diálogos do rodapé.
 * link.hash fornece somente a parte iniciada por cerquilha. Manter essa relação em um objeto
 * permite tratar os três links no mesmo listener sem consultar textos visíveis ou posições.
 */
const MODAIS_FOOTER = {
  '#sobre': 'modal-sobre',
  '#contato': 'modal-contato',
  '#termos': 'modal-termos'
};

/**
 * Delegação dos cliques de modais ao document. Um único listener atende os links mesmo quando
 * footer.html é inserido depois por fetch. closest procura o link também quando o clique atinge
 * um elemento dentro dele. As expressões com && só avançam quando há link, chave e diálogo,
 * evitando procurar um ID que não foi identificado. Links fora do mapa seguem a navegação normal.
 */
document.addEventListener('click', event => {
  const link = event.target.closest('.site-footer a[href]');
  const id = link && MODAIS_FOOTER[link.hash];
  const modal = id && document.getElementById(id);

  /**
   * Quando o diálogo existe, cancela a navegação para informacoes.html e abre a janela nativa
   * com showModal. O navegador apresenta o fundo modal e mantém a interação na janela. O return
   * impede que o mesmo clique continue para o tratamento de fechamento logo abaixo.
   */
  if (modal) {
    event.preventDefault();
    modal.showModal();
    return;
  }

  // Clique no fundo escurecido (o alvo é o próprio <dialog>) fecha o modal.
  /**
   * Fechamento ao clicar diretamente no elemento dialog, usado como fundo ao redor do conteúdo.
   * A comparação considera o alvo original do clique: cliques em títulos, campos ou botões dentro
   * do modal não atendem a esta condição. Os botões de fechar dos formulários method dialog são
   * tratados nativamente pelo navegador, independentemente desta verificação.
   */
  if (event.target.classList.contains('modal')) event.target.close();
});