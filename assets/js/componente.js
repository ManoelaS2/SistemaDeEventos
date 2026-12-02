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
 * Configura a seleção de cidade e estado do cabeçalho depois que seu HTML foi inserido.
 * As funções internas compartilham as referências e o estado desta inicialização, sem expor
 * essas variáveis aos demais scripts. Os estados são consultados ao abrir o diálogo; as cidades
 * são buscadas por UF e mantidas em memória durante a permanência nesta página.
 *
 * localStorage guarda apenas o local confirmado, compartilhado entre páginas da mesma origem.
 * Alterar as listas é uma edição provisória até confirmar o formulário. A seleção atualiza o
 * cabeçalho; os cartões de eventos do protótipo continuam sendo o conteúdo estático do HTML.
 * @returns {void} Registra os eventos e restaura o rótulo, sem aguardar consultas à API.
 */
function iniciarLocalizacao() {
  /**
   * O botão e o diálogo pertencem ao fragmento header.html. A ausência de um deles encerra esta
   * inicialização, permitindo compartilhar componente.js com páginas que não tenham esse header.
   * Os demais controles são procurados somente depois dessa verificação.
   */
  const botao = document.getElementById("location-toggle");
  const modal = document.getElementById("modal-localizacao");
  if (!botao || !modal) return;

  const rotulo = document.getElementById("location-label");
  const formulario = document.getElementById("location-form");
  const estado = document.getElementById("location-state");
  const cidade = document.getElementById("location-city");
  const status = document.getElementById("location-status");
  const aplicar = document.getElementById("location-apply");
  const repetir = document.getElementById("location-retry");

  /**
   * chave identifica exclusivamente a preferência de localização no armazenamento do navegador.
   * cacheCidades relaciona cada sigla de UF à lista já recebida, evitando repetir a mesma consulta
   * nesta página; esse Map é recriado quando outra página é aberta ou a atual é recarregada.
   * estados e cidades guardam os dados disponíveis para preencher e confirmar as listas.
   * selecionado contém o local confirmado ou null, que representa Todos os lugares.
   * consultaAtual é um contador para identificar qual carregamento de cidades ainda pode atualizar
   * a interface quando o usuário troca de estado antes de uma resposta chegar.
   */
  const chave = "eas-localizacao";
  const cacheCidades = new Map();
  let estados = [];
  let cidades = [];
  let selecionado = null;
  let consultaAtual = 0;

  /**
   * Restaura a preferência sem consultar a API neste momento. JSON.parse transforma o texto salvo
   * em objeto; getItem retorna null se ainda não houver preferência. A verificação faz uma validação
   * básica do formato: UF com duas letras maiúsculas e nomes representados por strings. Ela não
   * confirma que a UF ou a cidade existem no IBGE; a restauração dos campos usa as listas recebidas.
   * O catch cobre tanto um JSON inválido quanto o bloqueio do localStorage pelo navegador.
   */
  try {
    const salvo = JSON.parse(localStorage.getItem(chave));
    if (salvo && /^[A-Z]{2}$/.test(salvo.uf) &&
        typeof salvo.estado === "string" && typeof salvo.cidade === "string") {
      selecionado = salvo;
    }
  } catch {
    // A busca também funciona quando o navegador bloqueia o armazenamento.
  }

  /**
   * Sincroniza o botão com a escolha confirmada: cidade / UF, estado (UF) ou Todos os lugares.
   * textContent escreve texto literal apenas no span, mantendo os ícones do botão. title permite
   * consultar o texto completo quando houver reticências e aria-label atualiza seu nome acessível.
   * A função lê selecionado; editar os selects não altera esse rótulo antes da confirmação.
   * @returns {void}
   */
  function atualizarRotulo() {
    const nome = selecionado
      ? selecionado.cidade
        ? `${selecionado.cidade} / ${selecionado.uf}`
        : `${selecionado.estado} (${selecionado.uf})`
      : "Todos os lugares";
    rotulo.textContent = nome;
    botao.title = nome;
    botao.setAttribute("aria-label", `Selecionar local: ${nome}`);
  }

  /**
   * Confirma um local na memória e no cabeçalho antes de tentar persistir a preferência. O objeto
   * é convertido em JSON para o localStorage; null remove a entrada e restaura Todos os lugares.
   * Se o armazenamento falhar, a escolha ainda funciona nesta página porque a atualização visual
   * já ocorreu, mas poderá não ser lembrada na próxima navegação.
   * @param {{uf: string, estado: string, cidade: string}|null} local Local confirmado; cidade
   * vazia representa todas as cidades da UF e null representa ausência de restrição de local.
   * @returns {void}
   */
  function salvar(local) {
    selecionado = local;
    atualizarRotulo();
    try {
      if (local) localStorage.setItem(chave, JSON.stringify(local));
      else localStorage.removeItem(chave);
    } catch {
      // A seleção continua válida nesta página se não puder ser salva.
    }
  }

  /**
   * Executa uma consulta JSON na API de Localidades. O caminho é montado pelas funções deste
   * componente: estados ou estados/UF/municipios. orderBy=nome pede ao serviço a ordenação por nome;
   * AbortSignal.timeout interrompe a requisição após 15 segundos para não deixar a tela aguardando
   * indefinidamente. Falhas de rede, tempo limite e JSON inválido rejeitam a Promise.
   * @param {string} caminho Recurso relativo à base da API, sem barra inicial nem parâmetros.
   * @returns {Promise<Array>} Lista não vazia de localidades; os chamadores tratam as falhas.
   */
  async function consultarIBGE(caminho) {
    const resposta = await fetch(
      `https://servicodados.ibge.gov.br/api/v1/localidades/${caminho}?orderBy=nome`,
      { signal: AbortSignal.timeout(15000) },
    );
    // fetch também resolve em erros HTTP; ok exige sucesso antes de interpretar o corpo como JSON.
    if (!resposta.ok) throw new Error("Erro ao consultar localidades do IBGE");
    const dados = await resposta.json();
    // Impede que uma resposta vazia ou fora do formato de lista seja usada para preencher os selects.
    if (!Array.isArray(dados) || !dados.length) throw new Error("Nenhuma localidade recebida");
    return dados;
  }

  /**
   * Recria a lista de cidades para a UF escolhida. Também é usada ao reabrir o diálogo, restaurar
   * uma cidade confirmada, repetir uma consulta e limpar a seleção de estado.
   * @param {string} uf Sigla selecionada; uma string vazia apenas limpa e desabilita a lista.
   * @param {string} [cidadeSalva=""] Nome a restaurar se estiver entre os municípios recebidos.
   * @returns {Promise<void>} Conclui a atualização ou apresenta a mensagem de falha na interface.
   */
  async function carregarCidades(uf, cidadeSalva = "") {
    /**
     * Cada chamada recebe um número novo, inclusive quando não há UF. Isso torna obsoletas as
     * respostas de consultas anteriores. Limpar os dados e substituir as opções também remove
     * qualquer cidade que pertencia ao estado anterior; nenhum município antigo pode ser confirmado
     * enquanto a lista é carregada. A opção vazia mantém o estado inicial explicativo do select.
     */
    const consulta = ++consultaAtual;
    cidades = [];
    cidade.disabled = true;
    cidade.replaceChildren(new Option("Selecione um estado primeiro", ""));
    repetir.hidden = true;
    status.textContent = "";
    aplicar.disabled = false;
    // Sem UF, a escolha Todos os lugares já pode ser confirmada e não há consulta de municípios.
    if (!uf) return;

    // Bloqueia a confirmação até terminar a atualização da lista correspondente ao estado escolhido.
    aplicar.disabled = true;
    cidade.replaceChildren(new Option("Carregando cidades…", ""));
    status.textContent = "Carregando cidades do IBGE…";
    try {
      /**
       * Reaproveita os municípios da UF quando estiverem no Map; caso contrário, aguarda o IBGE.
       * A resposta é armazenada mesmo que a escolha do usuário tenha mudado, pois pode ser útil
       * ao voltar a essa UF. A comparação seguinte descarta apenas a atualização visual obsoleta;
       * o contador não cancela a requisição que já foi enviada.
       */
      const dados = cacheCidades.get(uf) || await consultarIBGE(`estados/${uf}/municipios`);
      cacheCidades.set(uf, dados);
      if (consulta !== consultaAtual) return;
      cidades = dados;
      /**
       * replaceChildren troca todas as opções de uma vez. A primeira, de valor vazio, permite
       * escolher o estado inteiro; map cria uma Option por cidade e o operador de espalhamento
       * passa esses elementos separadamente para replaceChildren. Cada nome é texto e value da
       * opção, mantendo o mesmo formato utilizado na preferência salva. Option recebe texto literal.
       */
      cidade.replaceChildren(new Option("Todas as cidades", ""),
        ...cidades.map((item) => new Option(item.nome, item.nome)));
      cidade.disabled = false;
      // Só restaura o nome salvo se ele existir nesta UF; nos demais casos, seleciona Todas as cidades.
      cidade.value = cidades.some((item) => item.nome === cidadeSalva) ? cidadeSalva : "";
      status.textContent = `${cidades.length} cidades disponíveis. Escolha "Todas as cidades" para selecionar todo o estado.`;
    } catch {
      // Uma falha de uma consulta antiga também não deve sobrescrever o estado da interface atual.
      if (consulta !== consultaAtual) return;
      // Mantém a cidade desabilitada, informa a falha e oferece uma nova tentativa da mesma consulta.
      cidade.replaceChildren(new Option("Cidades indisponíveis", ""));
      status.textContent = "Não foi possível carregar as cidades. Você pode selecionar o estado ou tentar novamente.";
      repetir.hidden = false;
    } finally {
      /**
       * Reabilita a confirmação apenas para a chamada ainda vigente. Isso evita que uma resposta
       * antiga libere o botão enquanto outra UF está carregando. Mesmo após uma falha dos municípios,
       * o estado pode ser confirmado, já que a escolha de cidade é opcional.
       */
      if (consulta === consultaAtual) aplicar.disabled = false;
    }
  }

  /**
   * Carrega as UFs para a primeira abertura ou para uma nova tentativa após falha. Durante a
   * consulta, bloqueia a lista e a confirmação, oculta a tentativa anterior e informa o andamento.
   * Os estados ficam em memória para as próximas aberturas do diálogo nesta página.
   * @returns {Promise<void>} Preenche as listas ou apresenta a falha sem propagá-la ao clique.
   */
  async function carregarEstados() {
    estado.disabled = true;
    aplicar.disabled = true;
    repetir.hidden = true;
    status.textContent = "Carregando estados do IBGE…";
    try {
      estados = await consultarIBGE("estados");
      /**
       * Exibe o nome completo com a sigla, mas utiliza apenas a sigla como value. O valor vazio
       * corresponde a Todos os estados. Após liberar o campo, tenta restaurar a UF confirmada
       * e passa a cidade salva ao carregamento de municípios; sem UF, esse carregamento apenas
       * mantém o seletor de cidades desabilitado.
       */
      estado.replaceChildren(new Option("Todos os estados", ""),
        ...estados.map((item) => new Option(`${item.nome} (${item.sigla})`, item.sigla)));
      estado.disabled = false;
      estado.value = selecionado?.uf || "";
      await carregarCidades(estado.value, selecionado?.cidade);
    } catch {
      // A seleção de UF permanece bloqueada; o botão de nova tentativa permite refazer esta busca.
      status.textContent = "Não foi possível carregar os estados do IBGE. Tente novamente.";
      repetir.hidden = false;
    }
  }

  /**
   * Mostra o diálogo imediatamente e só então inicia o carregamento necessário. Na primeira
   * abertura busca as UFs; nas seguintes reutiliza os estados recebidos e reconstrói as cidades
   * da seleção confirmada. Assim, alterações provisórias descartadas ao fechar não reaparecem
   * como uma escolha confirmada quando a janela for aberta novamente.
   */
  botao.addEventListener("click", () => {
    modal.showModal();
    if (!estados.length) carregarEstados();
    else {
      estado.value = selecionado?.uf || "";
      carregarCidades(estado.value, selecionado?.cidade);
    }
  });

  // Trocar a UF limpa a cidade anterior e carrega somente os municípios do novo estado.
  estado.addEventListener("change", () => carregarCidades(estado.value));

  /**
   * Decide qual consulta repetir com base nas UFs já disponíveis. Se elas foram carregadas,
   * a falha pertence à lista de municípios; caso contrário, tenta obter novamente os estados.
   */
  repetir.addEventListener("click", () => {
    if (estados.length) carregarCidades(estado.value);
    else carregarEstados();
  });

  /**
   * Confirma a escolha sem enviar o formulário por HTTP. preventDefault impede a navegação
   * padrão e a verificação de disabled evita confirmar enquanto uma consulta estiver em andamento.
   * find recupera os objetos das listas pelos valores dos selects. Uma cidade vazia salva apenas
   * a UF; um estado vazio salva null. O objeto persistido contém sigla, nome do estado e nome da
   * cidade. Depois de atualizar e salvar o local, close encerra o diálogo nativo.
   */
  formulario.addEventListener("submit", (evento) => {
    evento.preventDefault();
    if (aplicar.disabled) return;
    const uf = estados.find((item) => item.sigla === estado.value);
    const municipio = cidades.find((item) => item.nome === cidade.value);
    salvar(uf ? { uf: uf.sigla, estado: uf.nome, cidade: municipio?.nome || "" } : null);
    modal.close();
  });

  /**
   * Limpa imediatamente a preferência confirmada e o campo de estado. Chamar carregarCidades
   * sem UF restaura a opção explicativa, desabilita a cidade e invalida eventuais respostas
   * pendentes pelo contador. O fechamento finaliza a ação sem disparar o submit do formulário.
   */
  document.getElementById("location-clear").addEventListener("click", () => {
    salvar(null);
    estado.value = "";
    carregarCidades("");
    modal.close();
  });

  // Exibe o local restaurado logo após montar o header, sem depender de abrir o diálogo ou da API.
  atualizarRotulo();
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
   * Conecta a seleção de local depois que o await terminou de inserir os fragmentos. Executar
   * antes disso não encontraria os IDs de header.html. Esta chamada registra os eventos e restaura
   * o rótulo; as consultas ao IBGE só começam quando o usuário abre a janela de localização.
   */
  iniciarLocalizacao();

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
