/*
 * COMPONENTES E INTERAÇÕES COMPARTILHADAS — Carrega os fragmentos de cabeçalho e rodapé, conecta
 * localização, menu, senha e modais e ajusta exemplos de navegação. É incluído no fim do body para
 * encontrar o HTML inicial. Os fragmentos dependem de um servidor HTTP e chegam por fetch; alterar
 * IDs ou caminhos exige atualizar HTML e consultas deste arquivo. A localização usa a API do IBGE;
 * eventos e formulários continuam estáticos.
 */

/*
 * Busca um fragmento e insere sua marcação no elemento de destino. id é o ID sem #; arquivo é um
 * caminho relativo à página aberta. A ausência do contêiner encerra a função sem requisição.
 * Alterar o caminho muda o arquivo buscado; sem testar resposta.ok, até uma página de erro HTTP
 * poderia ser inserida. innerHTML interpreta o fragmento como HTML, por isso o conteúdo usado aqui
 * é o arquivo conhecido do projeto.
 * Retorna Promise<void>; erros de rede ou HTTP rejeitam a operação e afetam iniciar().
 */
async function carregarComponente(id, arquivo) {
  /*
   * Localiza o contêiner que receberá o fragmento pelo ID recebido. Se o ID do HTML mudar, atualize
   * o argumento passado a esta função; caso contrário, o destino será null.
   */
  const destino = document.getElementById(id);
  /*
   * Sem contêiner, encerra somente este carregamento. Retirar a proteção faria o acesso a innerHTML
   * falhar e poderia interromper a inicialização compartilhada.
   */
  if (!destino) return;
  /*
   * Envia a requisição do fragmento e aguarda a resposta HTTP. Mudar arquivo altera o recurso
   * buscado; await suspende esta função sem bloquear a interface inteira.
   */
  const resposta = await fetch(arquivo);
  /*
   * Recusa respostas HTTP sem sucesso, como 404. fetch não rejeita esses status sozinho; retirar
   * esta condição pode inserir a página de erro no lugar do componente.
   */
  if (!resposta.ok) throw new Error(`Erro ao carregar ${arquivo}`);
  /*
   * Lê o corpo como texto e o interpreta como HTML dentro do destino. A atribuição substitui os
   * filhos anteriores; trocar por textContent mostraria as tags como texto, sem montar os
   * controles.
   */
  destino.innerHTML = await resposta.text();

  /*
   * A inserção de HTML acima não reaplica automaticamente as permissões. Aguarda a Promise
   * pronta, publicada por autenticacao.js no head, para usar a sessão já conferida no JSON.
   * Cabeçalho e rodapé podem terminar seus fetch antes dessa verificação; a espera evita
   * filtrar seus controles com um estado de usuário ainda incompleto.
   */
  await window.EASAutenticacao.pronta;
  /*
   * Limita a atualização ao contêiner recém-montado. No cabeçalho, ajusta data-permissao,
   * data-autenticado, data-visitante, o destino do painel e o aviso de acesso negado.
   * No rodapé, elementos sem esses marcadores permanecem como estavam. Não recria o
   * fragmento, não altera as contas e não registra listeners duplicados para seus links.
   */
  window.EASAutenticacao.atualizarInterface(destino);
}

/*
 * Configura o diálogo de estado e cidade depois de montar header.html. Os dados provisórios dos
 * selects só viram preferência ao confirmar; fechar com X ou Escape não confirma mudanças. Apenas o
 * local confirmado é guardado em localStorage; os cartões de eventos não são filtrados. Se remover
 * a verificação do botão e do modal, páginas sem esses elementos passam a falhar na inicialização.
 */
function iniciarLocalizacao() {

  /*
   * Referência ao botão de localização do cabeçalho. O ID location-toggle é compartilhado com
   * includes/header.html; renomear só um lado impede o vínculo.
   */
  const botao = document.getElementById("location-toggle");
  /*
   * Referência ao diálogo nativo de localização. showModal() e close() abaixo exigem que esse ID
   * continue associado a um elemento dialog.
   */
  const modal = document.getElementById("modal-localizacao");
  /*
   * Interrompe a configuração quando botão ou diálogo estiverem ausentes. A condição usa OU: basta
   * faltar um deles para evitar acessos inválidos.
   */
  if (!botao || !modal) return;

  /*
   * Referências aos controles de includes/header.html. Os IDs de formulário, listas, mensagem,
   * confirmação e repetição precisam ser mantidos em conjunto com o fragmento. Somente botão e
   * modal têm verificação de ausência; retirar um dos demais controles exige adaptar seus usos
   * abaixo.
   */
  const rotulo = document.getElementById("location-label");
  /*
   * Guarda o formulário de confirmação da localização. Seu evento submit é interceptado abaixo;
   * mudar o ID exige ajustar esta consulta e o fragmento.
   */
  const formulario = document.getElementById("location-form");
  /*
   * Guarda o select de UF. O valor escolhido alimenta a consulta de municípios; trocar seu ID sem
   * acompanhar o script interrompe esse fluxo.
   */
  const estado = document.getElementById("location-state");
  /*
   * Guarda o select de município. disabled, opções e valor são atualizados conforme a UF; não
   * substitua o elemento sem rever esses usos.
   */
  const cidade = document.getElementById("location-city");
  /*
   * Região de mensagens do carregamento de estados e cidades. O role="status" está no HTML;
   * textContent permite anunciar progresso sem mover o foco.
   */
  const status = document.getElementById("location-status");
  /*
   * Botão que confirma a localização. Seu disabled funciona também como estado de bloqueio
   * verificado no submit; retirar essa associação permite confirmações durante a busca.
   */
  const aplicar = document.getElementById("location-apply");
  /*
   * Botão de nova tentativa. hidden controla quando ele aparece; seu clique repete a consulta que
   * ainda precisa ser concluída.
   */
  const repetir = document.getElementById("location-retry");

  /*
   * Estado da seleção: chave identifica a preferência persistida; cacheCidades guarda municípios
   * por UF somente durante esta página; estados e cidades alimentam as listas; selecionado guarda a
   * escolha confirmada. consultaAtual identifica qual resposta ainda pode atualizar a interface.
   * Trocar a chave deixa de ler a preferência antiga; remover o contador permite que uma resposta
   * atrasada sobrescreva a UF mais recente.
   */
  const chave = "eas-localizacao";
  /*
   * Cria um mapa em memória de UF para lista de municípios. Ele evita repetir consultas nesta
   * página; trocar por armazenamento persistente exigiria definir validade e formato dos dados.
   */
  const cacheCidades = new Map();
  /*
   * Lista de UFs recebidas do IBGE, inicialmente vazia. Seu tamanho também distingue a primeira
   * abertura de uma reabertura do diálogo.
   */
  let estados = [];
  /*
   * Lista dos municípios da consulta atual. A confirmação procura a cidade aqui; conservar
   * municípios de outra UF poderia salvar uma combinação incorreta.
   */
  let cidades = [];
  /*
   * Preferência confirmada, inicialmente null para Todos os lugares. Editar um select não modifica
   * esta variável até salvar ou limpar a escolha.
   */
  let selecionado = null;
  /*
   * Contador das consultas de cidades. Cada nova chamada o incrementa para que respostas antigas
   * não atualizem os campos; zerá-lo durante buscas pode eliminar essa proteção.
   */
  let consultaAtual = 0;

  /*
   * Protege a leitura e a conversão da preferência salva. Se o navegador bloquear localStorage ou o
   * JSON estiver inválido, o catch mantém a seleção inicial utilizável.
   */
  try {
    /*
     * Restaura o JSON salvo e aceita apenas UF com duas letras maiúsculas e nomes em formato de
     * string. Esta checagem não consulta o IBGE para validar a existência do local. Alterar o
     * formato salvo exige adaptar esta leitura e salvar(); JSON inválido ou armazenamento bloqueado
     * é ignorado pelo catch.
     */
    const salvo = JSON.parse(localStorage.getItem(chave));
    /*
     * Aceita apenas objeto existente com UF de duas letras maiúsculas e nomes em strings. Ampliar
     * essa condição aceita outros formatos; ela não verifica a existência das localidades no IBGE.
     */
    if (salvo && /^[A-Z]{2}$/.test(salvo.uf) &&
        typeof salvo.estado === "string" && typeof salvo.cidade === "string") {
      /*
       * Adota o objeto salvo como seleção confirmada. Isso permite exibir o rótulo antes de
       * consultar a API; remover a atribuição ignora a preferência anterior.
       */
      selecionado = salvo;
    }
  } catch {
    // Sem JSON utilizável ou acesso ao armazenamento, mantém Todos os lugares nesta inicialização.
  }

  /*
   * Mostra cidade/UF, estado (UF) ou Todos os lugares a partir da escolha confirmada. textContent
   * atualiza somente o span, preservando os ícones; title mantém o nome completo e aria-label
   * descreve o controle. Alterar só o texto visível deixa as versões de tooltip e acessibilidade
   * desatualizadas.
   */
  function atualizarRotulo() {
    /*
     * Calcula o rótulo por três casos: cidade/UF, estado (UF) ou Todos os lugares. Mudar a ordem
     * dos testes pode fazer o estado aparecer mesmo quando uma cidade estiver confirmada.
     */
    const nome = selecionado
      ? selecionado.cidade
        ? `${selecionado.cidade} / ${selecionado.uf}`
        : `${selecionado.estado} (${selecionado.uf})`
      : "Todos os lugares";
    /*
     * Troca somente o texto do span de localização. Os ícones irmãos permanecem no botão; trocar o
     * botão inteiro por esse texto removeria sua estrutura.
     */
    rotulo.textContent = nome;
    /*
     * Mantém o rótulo completo no tooltip do botão. É útil quando o CSS recorta nomes longos com
     * reticências; retirar afeta essa consulta visual.
     */
    botao.title = nome;
    /*
     * Atualiza o nome acessível com a seleção atual. Alterar apenas o texto visível deixaria
     * leitores de tela com uma descrição anterior.
     */
    botao.setAttribute("aria-label", `Selecionar local: ${nome}`);
  }

  /*
   * Aplica a preferência na memória e no cabeçalho antes de persistir. local é {uf, estado,
   * cidade}; cidade vazia representa a UF inteira, e null remove a seleção. Se localStorage falhar,
   * a escolha continua nesta tela, mas pode se perder ao navegar. Trocar o formato do objeto exige
   * atualizar restauração, selects e rótulo.
   */
  function salvar(local) {
    /*
     * Atualiza primeiro a seleção em memória. As rotinas de rótulo e reabertura passam a usar o
     * novo objeto ou null.
     */
    selecionado = local;
    /*
     * Reflete a seleção recém-confirmada no cabeçalho. Retirar esta chamada salva o valor, mas
     * mantém o rótulo antigo até outra atualização.
     */
    atualizarRotulo();
    /*
     * Tenta persistir depois de atualizar a interface. Uma falha de gravação não desfaz a escolha
     * em memória nem impede o uso nesta página.
     */
    try {
      /*
       * Com um local escolhido, converte o objeto em JSON e grava na chave do navegador. Mudar os
       * nomes das propriedades exige adaptar a restauração e o preenchimento dos selects.
       */
      if (local) localStorage.setItem(chave, JSON.stringify(local));
      /*
       * Com null, remove a preferência em vez de gravar um objeto vazio. Retirar esta alternativa
       * faria uma limpeza não ser lembrada na próxima navegação.
       */
      else localStorage.removeItem(chave);
    } catch {
      // O cabeçalho já foi atualizado; a falha afeta apenas a lembrança da escolha em outra página.
    }
  }

  /*
   * Consulta o recurso relativo estados ou estados/UF/municipios, solicita ordem por nome e exige
   * uma lista não vazia. O timeout de 15000ms limita a espera; aumentá-lo deixa o estado de
   * carregamento durar mais em falhas lentas. Mudar a URL ou o formato esperado exige adaptar nome
   * e sigla nas funções consumidoras. Retorna Promise<Array>; seus erros são tratados nos
   * carregamentos de estados e cidades.
   */
  async function consultarIBGE(caminho) {
    /*
     * Consulta o endpoint montado a partir do recurso recebido e espera a resposta. Os parâmetros
     * de URL e de tempo limite ficam nos argumentos a seguir.
     */
    const resposta = await fetch(
      /*
       * Base da API e recurso de estados ou municípios. orderBy=nome solicita ordenação nominal ao
       * serviço; mudar o recurso exige manter o formato esperado de nome e sigla.
       */
      `https://servicodados.ibge.gov.br/api/v1/localidades/${caminho}?orderBy=nome`,
      /*
       * Interrompe a requisição após 15000ms por meio do sinal de cancelamento. Aumentar o valor
       * permite esperar mais; indisponibilidade deste recurso no navegador também gera falha
       * tratada pelo chamador.
       */
      { signal: AbortSignal.timeout(15000) },
    );

    /*
     * Exige sucesso HTTP antes de interpretar o corpo. Sem esta verificação, uma resposta de erro
     * ainda poderia seguir para a leitura de JSON.
     */
    if (!resposta.ok) throw new Error("Erro ao consultar localidades do IBGE");
    /*
     * Converte o corpo recebido em um valor JavaScript. Se o corpo não for JSON válido, await lança
     * uma falha para o tratamento do carregamento.
     */
    const dados = await resposta.json();

    /*
     * Exige uma lista não vazia. Retirar a validação permite que um objeto ou lista vazia chegue às
     * rotinas que chamam map e find.
     */
    if (!Array.isArray(dados) || !dados.length) throw new Error("Nenhuma localidade recebida");
    /*
     * Entrega a lista recebida ao chamador. Como a função é async, o valor chega por uma Promise;
     * não é um retorno síncrono de localidades.
     */
    return dados;
  }

  /*
   * Reconstrói a lista para uf e tenta restaurar cidadeSalva quando esse nome existir na resposta.
   * Cada chamada incrementa consultaAtual, inclusive ao limpar a UF, invalidando atualizações
   * antigas. Limpa os dados e desabilita o select antes de consultar; remover essa limpeza permite
   * manter uma cidade de outro estado. Sem UF, encerra com a confirmação de Todos os lugares
   * disponível.
   */
  async function carregarCidades(uf, cidadeSalva = "") {

    /*
     * Incrementa o contador compartilhado e guarda o número desta chamada. O incremento acontece
     * antes da primeira espera, inclusive quando a UF está vazia.
     */
    const consulta = ++consultaAtual;
    /*
     * Apaga a lista de municípios anterior. Sem isso, a confirmação poderia encontrar um município
     * de outra UF durante a atualização.
     */
    cidades = [];
    /*
     * Bloqueia a edição de cidade enquanto as opções corretas não estiverem disponíveis. O bloqueio
     * visual é nativo do select.
     */
    cidade.disabled = true;
    /*
     * Substitui todas as opções pela orientação inicial. O valor vazio não representa um município;
     * append no lugar de replaceChildren conservaria opções antigas.
     */
    cidade.replaceChildren(new Option("Selecione um estado primeiro", ""));
    /*
     * Esconde a ação de repetir deixada por uma falha anterior. Ela volta a aparecer somente se o
     * carregamento atual falhar.
     */
    repetir.hidden = true;
    /*
     * Limpa a mensagem de uma tentativa anterior. Não limpa a preferência confirmada; altera
     * somente a região de status.
     */
    status.textContent = "";
    /*
     * Libera inicialmente a confirmação do caso sem UF. Se houver estado, a linha seguinte de
     * bloqueio volta a impedir a confirmação durante a consulta.
     */
    aplicar.disabled = false;

    /*
     * Sem UF, encerra sem acessar a API. A cidade permanece desabilitada e o formulário pode
     * confirmar Todos os lugares.
     */
    if (!uf) return;

    /*
     * Bloqueia a confirmação durante a busca de municípios e mostra o andamento. Desabilitar apenas
     * o select, sem bloquear a ação, permitiria confirmar antes de a lista da UF escolhida estar
     * pronta.
     */
    aplicar.disabled = true;
    /*
     * Mostra uma única opção de carregamento enquanto o select está bloqueado. O valor vazio evita
     * conservar a seleção de município anterior.
     */
    cidade.replaceChildren(new Option("Carregando cidades…", ""));
    /*
     * Publica o andamento na região de status. Trocar o texto altera a orientação apresentada, sem
     * mudar a requisição.
     */
    status.textContent = "Carregando cidades do IBGE…";
    /*
     * Agrupa consulta, cache e montagem das opções. Rejeições de rede, tempo limite ou erro de
     * processamento seguem para o catch desta chamada.
     */
    try {

      /*
       * Reutiliza a lista da UF quando já está em memória; caso contrário, aguarda o IBGE. O cache
       * é preenchido mesmo se a resposta ficar obsoleta; o teste seguinte impede apenas a
       * atualização visual e não cancela a requisição. Retirar a comparação com consultaAtual pode
       * misturar respostas quando a UF for trocada rapidamente.
       */
      const dados = cacheCidades.get(uf) || await consultarIBGE(`estados/${uf}/municipios`);
      /*
       * Guarda a lista recebida sob a UF consultada. Isso acontece mesmo se a chamada já estiver
       * antiga, permitindo reutilizar seus dados ao voltar àquela UF.
       */
      cacheCidades.set(uf, dados);
      /*
       * Se outra chamada incrementou o contador, abandona esta atualização visual. Remover o
       * retorno permite que uma resposta mais lenta sobrescreva a escolha recente.
       */
      if (consulta !== consultaAtual) return;
      /*
       * Publica a lista válida da consulta vigente para a confirmação. Usar dados de uma chamada
       * obsoleta misturaria cidades de estados diferentes.
       */
      cidades = dados;

      /*
       * Substitui todas as opções por Todas as cidades e os municípios recebidos. Cada Option usa
       * nome como rótulo e valor, sempre como texto literal. A cidade salva só é restaurada se
       * existir na lista; alterar value para um ID numérico exige mudar também a restauração e a
       * confirmação por nome.
       */
      cidade.replaceChildren(new Option("Todas as cidades", ""),
        /*
         * Cria uma Option por município e espalha os elementos como argumentos de replaceChildren.
         * O nome é texto e value; mudar para ID exige adaptar a restauração e a confirmação.
         */
        ...cidades.map((item) => new Option(item.nome, item.nome)));
      /*
       * Libera o select após inserir as opções da UF atual. Liberá-lo antes da montagem permitiria
       * interagir com uma lista provisória.
       */
      cidade.disabled = false;

      /*
       * Restaura a cidade salva somente quando some encontra o mesmo nome na lista. Caso contrário,
       * usa o valor vazio de Todas as cidades.
       */
      cidade.value = cidades.some((item) => item.nome === cidadeSalva) ? cidadeSalva : "";
      /*
       * Informa a quantidade real de municípios recebidos e a opção de selecionar a UF inteira. O
       * total é calculado pela lista, sem relação com a quantidade de eventos.
       */
      status.textContent = `${cidades.length} cidades disponíveis. Escolha "Todas as cidades" para selecionar todo o estado.`;
    } catch {
      /*
       * Trata falhas da busca ou da montagem de municípios. A proteção seguinte decide se esta
       * chamada ainda pode mostrar uma mensagem de erro.
       */

      /*
       * Ignora também erros de requisições antigas. Uma falha atrasada não deve substituir o
       * resultado ou a mensagem da UF atual.
       */
      if (consulta !== consultaAtual) return;

      /*
       * Em falha da consulta atual, mantém a cidade indisponível e oferece nova tentativa. finally
       * libera a confirmação apenas para a chamada vigente, inclusive após erro: escolher somente a
       * UF continua permitido. Remover essa condição pode liberar o botão enquanto uma consulta
       * mais recente ainda estiver pendente.
       */
      cidade.replaceChildren(new Option("Cidades indisponíveis", ""));
      /*
       * Explica a falha sem impedir a escolha do estado inteiro. A mensagem não garante que uma
       * nova tentativa terá sucesso.
       */
      status.textContent = "Não foi possível carregar as cidades. Você pode selecionar o estado ou tentar novamente.";
      /*
       * Reexibe Tentar novamente para a consulta que falhou. Retirar esta linha elimina o acesso
       * visual à repetição oferecida no cabeçalho.
       */
      repetir.hidden = false;
    } finally {
      /*
       * Executa a liberação após sucesso ou falha da consulta. O teste de identificação abaixo
       * impede liberar a confirmação de uma chamada mais recente.
       */

      /*
       * Reabilita a confirmação apenas se esta ainda for a chamada vigente. O finally roda após
       * sucesso, falha ou retorno dentro do try/catch; o teste evita liberar uma consulta mais
       * recente.
       */
      if (consulta === consultaAtual) aplicar.disabled = false;
    }
  }

  /*
   * Busca as UFs na primeira abertura ou em nova tentativa, bloqueando seleção e confirmação
   * durante a espera. Depois, restaura a UF confirmada e aguarda suas cidades. Em erro, a lista de
   * estado continua bloqueada e Tentar novamente reaparece. Alterar o value das opções de sigla
   * para outro formato exige mudar o caminho usado na consulta dos municípios.
   */
  async function carregarEstados() {
    /*
     * Bloqueia a lista de UFs antes de preenchê-la. Isso evita editar opções provisórias durante a
     * primeira consulta ou a repetição.
     */
    estado.disabled = true;
    /*
     * Impede confirmar enquanto as UFs não estiverem disponíveis. Liberar aqui permitiria salvar
     * uma seleção sem validar sua correspondência na lista.
     */
    aplicar.disabled = true;
    /*
     * Esconde a nova tentativa anterior ao reiniciar a consulta. Em nova falha, o catch volta a
     * mostrá-la.
     */
    repetir.hidden = true;
    /*
     * Anuncia que a consulta de estados começou. O texto é um retorno de interface e não dispara a
     * requisição.
     */
    status.textContent = "Carregando estados do IBGE…";
    /*
     * Protege o carregamento de UFs e o início da lista dependente de cidades. Erros não tratados
     * nas chamadas internas chegam ao catch abaixo.
     */
    try {
      /*
       * Consulta e guarda as UFs antes de preencher o select. A lista também serve de referência
       * para a confirmação e para decidir o que repetir.
       */
      estados = await consultarIBGE("estados");

      /*
       * Recria as opções de estado com uma opção vazia inicial. A UF usa a sigla como value; trocar
       * esse formato afeta a URL de municípios.
       */
      estado.replaceChildren(new Option("Todos os estados", ""),
        /*
         * Converte cada estado em nome completo com sigla visível, mantendo somente a sigla como
         * valor. O espalhamento passa cada Option separadamente ao select.
         */
        ...estados.map((item) => new Option(`${item.nome} (${item.sigla})`, item.sigla)));
      /*
       * Libera a lista depois de inserir as UFs. A liberação não encerra necessariamente o
       * carregamento de cidades da preferência salva.
       */
      estado.disabled = false;
      /*
       * Recupera a sigla confirmada quando há preferência; sem ela, usa vazio. O encadeamento
       * opcional evita acessar uf em null.
       */
      estado.value = selecionado?.uf || "";
      /*
       * Aguarda a montagem de cidades da UF restaurada e passa o nome salvo. Sem UF, a chamada
       * apenas reinicia a lista de municípios.
       */
      await carregarCidades(estado.value, selecionado?.cidade);
    } catch {
      /*
       * Trata a falha de carregar as UFs e apresenta nova tentativa. Os controles bloqueados no
       * início não são liberados neste caminho.
       */

      /*
       * Mostra a indisponibilidade dos estados. Como a confirmação ainda está bloqueada, o usuário
       * precisa repetir a consulta ou limpar o local.
       */
      status.textContent = "Não foi possível carregar os estados do IBGE. Tente novamente.";
      /*
       * Oferece novamente a ação de tentar carregar as UFs. O listener identifica o recurso a
       * repetir pelo conteúdo de estados.
       */
      repetir.hidden = false;
    }
  }

  /*
   * Abre o diálogo imediatamente. Se não houver UFs em memória, busca os estados; nas aberturas
   * seguintes, reaproveita-os e reconstrói cidades a partir da escolha confirmada. Assim, uma
   * edição fechada sem confirmar é descartada. Remover essa restauração faz alterações provisórias
   * reaparecerem ao reabrir.
   */
  botao.addEventListener("click", () => {
    /*
     * Abre o dialog na camada modal do navegador. Trocar por uma simples classe CSS não reproduz
     * automaticamente o bloqueio de interação e o foco modal.
     */
    modal.showModal();
    /*
     * Com a lista de UFs ainda vazia, inicia a consulta. Em caso de falha anterior, abrir novamente
     * também pode tentar carregar esses dados.
     */
    if (!estados.length) carregarEstados();
    /*
     * Quando as UFs já existem em memória, reutiliza a lista e restaura a escolha confirmada em vez
     * de manter alterações descartadas.
     */
    else {
      /*
       * Restaura a UF confirmada ao reabrir a janela. Remover isso pode deixar no select um estado
       * alterado sem confirmação.
       */
      estado.value = selecionado?.uf || "";
      /*
       * Reconstitui os municípios da UF restaurada e tenta repor a cidade salva. O cache pode
       * evitar nova consulta de rede.
       */
      carregarCidades(estado.value, selecionado?.cidade);
    }
  });

  /*
   * Trocar a UF limpa o município anterior e inicia a lista correta. Renomear o ID do select ou
   * remover esse listener deixa a relação estado/cidade sem atualização.
   */
  estado.addEventListener("change", () => carregarCidades(estado.value));

  /*
   * Repete a consulta de municípios quando os estados já existem, ou a consulta de UFs quando ainda
   * não foram recebidas. Alterar esse critério pode repetir o recurso errado após uma falha.
   */
  repetir.addEventListener("click", () => {
    /*
     * Se as UFs já foram recebidas, a repetição busca as cidades da UF atual. Mudar o estado antes
     * do clique muda qual lista será requisitada.
     */
    if (estados.length) carregarCidades(estado.value);
    /*
     * Sem UFs disponíveis, repete o carregamento de estados. Buscar cidades nessa situação não
     * reconstruiria o select de estado.
     */
    else carregarEstados();
  });

  /*
   * Intercepta a confirmação, evita envio HTTP e ignora a ação enquanto o botão estiver
   * desabilitado. Recupera UF e município pelos valores atuais, salva a preferência e fecha o
   * diálogo. Um município vazio confirma toda a UF; UF vazia remove a restrição. Remover
   * preventDefault permite o envio nativo do formulário em vez deste fluxo local.
   */
  formulario.addEventListener("submit", (evento) => {
    /*
     * Cancela o envio nativo do formulário de localização. Sem isso, confirmar poderia navegar e
     * perder o contexto do diálogo.
     */
    evento.preventDefault();
    /*
     * Ignora uma confirmação disparada enquanto o botão está bloqueado. Essa verificação mantém a
     * proteção mesmo se o submit for provocado por outro caminho.
     */
    if (aplicar.disabled) return;
    /*
     * Procura o estado cujo campo sigla corresponde ao valor do select. Sem correspondência, find
     * retorna undefined e a confirmação será tratada como ausência de restrição.
     */
    const uf = estados.find((item) => item.sigla === estado.value);
    /*
     * Procura um município pelo nome selecionado na lista vigente. Valor vazio ou nome inexistente
     * não encontra um município e representa a UF inteira.
     */
    const municipio = cidades.find((item) => item.nome === cidade.value);
    /*
     * Normaliza a preferência em sigla, nome do estado e nome da cidade, ou null sem UF. Renomear
     * essas propriedades exige acompanhar todos os pontos que leem o objeto salvo.
     */
    salvar(uf ? { uf: uf.sigla, estado: uf.nome, cidade: municipio?.nome || "" } : null);
    /*
     * Fecha o diálogo depois de aplicar a preferência. Retirar esta chamada mantém a janela aberta
     * mesmo com o cabeçalho já atualizado.
     */
    modal.close();
  });

  /*
   * Todos os lugares limpa imediatamente a preferência, reinicia as listas e fecha o diálogo.
   * carregarCidades("") também invalida respostas pendentes. O botão é type="button" no HTML;
   * transformá-lo em submit acrescenta uma confirmação de formulário ao clique.
   */
  document.getElementById("location-clear").addEventListener("click", () => {
    /*
     * Limpa a escolha confirmada em memória e no armazenamento. Isso também restaura imediatamente
     * o rótulo Todos os lugares.
     */
    salvar(null);
    /*
     * Reposiciona o select de UF na opção vazia. Alterar só o armazenamento sem este ajuste
     * deixaria a edição visual com o estado anterior.
     */
    estado.value = "";
    /*
     * Reinicia e desabilita as cidades e invalida respostas pendentes pelo contador. A UF vazia
     * evita uma nova consulta de municípios.
     */
    carregarCidades("");
    /*
     * Encerra o diálogo após limpar a preferência. Não há envio do formulário nesta ação de botão.
     */
    modal.close();
  });

  /*
   * Mostra o local restaurado assim que a configuração termina, antes de abrir a janela ou
   * consultar o IBGE.
   */
  atualizarRotulo();
}

/*
 * Carrega cabeçalho e rodapé em paralelo e só então conecta localização, menu e senha. Promise.all
 * rejeita se qualquer fragmento falhar; não existe recuperação neste fluxo, então os listeners
 * desta função deixam de ser registrados. Mover consultas do cabeçalho para antes do await não
 * encontra os controles inseridos por fetch.
 */
async function iniciar() {
  /*
   * Inicia as duas montagens antes de aguardar o conjunto. Se uma Promise rejeitar, o código
   * posterior desta função não registra os controles compartilhados.
   */
  await Promise.all([
    /*
     * Monta o cabeçalho em header-container. ID e caminho precisam acompanhar o elemento da página
     * e o arquivo do fragmento.
     */
    carregarComponente("header-container", "includes/header.html"),
    /*
     * Monta o rodapé e seus diálogos em footer-container. Falha aqui também impede a continuação
     * após Promise.all.
     */
    carregarComponente("footer-container", "includes/footer.html"),
  ]);

  /*
   * Conecta localização depois que o cabeçalho já foi inserido. Antecipar a chamada faria seus IDs
   * ainda não existirem.
   */
  iniciarLocalizacao();

  /*
   * Conecta o botão do menu ao #main-nav após inserir o cabeçalho. Cada clique sincroniza
   * aria-expanded e a classe open, usada por layout.css até 850px. Renomear open só no script
   * impede a exibição móvel; atualizar apenas a classe visual deixa o estado acessível incorreto.
   */
  const menuButton = document.getElementById("menu-toggle");
  /*
   * Localiza a navegação controlada pelo botão. main-nav também aparece no aria-controls do HTML e
   * nos estilos do menu móvel.
   */
  const nav = document.getElementById("main-nav");

  /*
   * Instala o clique somente se o botão existir, pelo encadeamento opcional (?.). Sem esse cuidado,
   * páginas sem o controle falhariam ao registrar o evento.
   */
  menuButton?.addEventListener("click", () => {
    /*
     * Converte o texto do atributo aria-expanded em booleano pela comparação com "true". Comparar o
     * valor diretamente como booleano seria incorreto, pois até "false" é uma string não vazia.
     */
    const aberto = menuButton.getAttribute("aria-expanded") === "true";
    /*
     * Grava o estado invertido no atributo acessível. String converte o booleano para o texto
     * esperado no HTML; mudar só a classe deixaria esse estado desatualizado.
     */
    menuButton.setAttribute("aria-expanded", String(!aberto));
    /*
     * Adiciona open quando o menu estava fechado e remove quando estava aberto. O segundo argumento
     * impõe o mesmo estado do atributo, evitando uma alternância visual divergente.
     */
    nav?.classList.toggle("open", !aberto);
  });

  /*
   * Lê ?busca=... da URL e repõe o termo no campo compartilhado. O formulário do header usa
   * name="busca"; mudar esse nome exige atualizar esta leitura. Esta etapa não filtra os cartões
   * nem consulta dados de eventos.
   */
  const busca = document.querySelector(".header-search input");
  /*
   * Extrai somente o parâmetro busca da query da página. Alterar o name da busca no HTML exige
   * atualizar essa chave.
   */
  const termo = new URLSearchParams(window.location.search).get("busca");
  /*
   * Preenche apenas se houver campo e termo não vazio. Retirar a verificação do campo pode causar
   * erro em páginas que não montam essa busca.
   */
  if (busca && termo) busca.value = termo;

  /*
   * Registra um controle de visibilidade no primeiro .password-toggle e procura #senha no clique. A
   * função tradicional preserva this como botão; mudar para arrow function exige substituir esse
   * uso. type alterna password/text sem mudar o valor, enquanto aria-label e ícone descrevem a
   * próxima ação. Alterar os IDs ou adicionar outros campos exige ampliar essa associação.
   */
  document
    .querySelector(".password-toggle")
    ?.addEventListener("click", function () {
      /*
       * Procura a entrada #senha no momento do clique. O vínculo é específico ao campo do login;
       * não percorre outras senhas da página.
       */
      const senha = document.getElementById("senha");
      /*
       * Sem entrada correspondente, encerra o clique. Isso permite que o controle exista sem tentar
       * modificar um elemento ausente.
       */
      if (!senha) return;

      /*
       * Verifica se a senha estava oculta antes da troca. Apesar do nome exibindo, true aqui
       * significa que o tipo anterior era password.
       */
      const exibindo = senha.type === "password";
      /*
       * Alterna o mesmo input entre texto visível e password. O valor digitado não muda nem é
       * enviado por esta atribuição.
       */
      senha.type = exibindo ? "text" : "password";
      /*
       * Atualiza a ação anunciada ao leitor de tela: Ocultar após revelar e Mostrar após ocultar. O
       * rótulo precisa acompanhar a troca de type.
       */
      this.setAttribute(
        "aria-label",
        exibindo ? "Ocultar senha" : "Mostrar senha",
      );
      /*
       * Atualiza o primeiro ícone interno quando ele existir. O encadeamento opcional permite um
       * botão sem ion-icon; os nomes correspondem ao estado esperado no próximo uso.
       */
      this.querySelector("ion-icon")?.setAttribute(
        "name",
        exibindo ? "eye-outline" : "eye-off-outline",
      );
    });
}

/*
 * Dispara as buscas sem aguardar sua conclusão neste nível. Os blocos de evento, formulários de
 * demonstração e modais abaixo podem ser configurados enquanto os fragmentos carregam. Retirar esta
 * chamada impede a montagem do cabeçalho e rodapé.
 */
iniciar();

/*
 * Na página de detalhes, aceita ?evento=A até F, ignorando diferença de maiúsculas; outro valor usa
 * A. Só nome visível e título da aba mudam, enquanto descrição, capa e palestrantes continuam os
 * exemplos do HTML. Ampliar as letras aceitas não cria dados de outros eventos.
 */
const eventName = document.querySelector("#event-detail-name");
/*
 * Limita o ajuste de evento à página que contém seu título. Outras telas que carregam componente.js
 * não entram neste bloco.
 */
if (eventName) {
  /* Lê a letra do exemplo em ?evento=. Sem o parâmetro, URLSearchParams.get retorna null. */
  const key = new URLSearchParams(window.location.search).get("evento");
  /*
   * Aceita uma única letra A a F, sem distinguir caixa, e normaliza para maiúscula. Qualquer outro
   * conteúdo usa A; ampliar a expressão não cria dados de evento.
   */
  const eventId = /^[A-F]$/i.test(key || "") ? key.toUpperCase() : "A";
  /*
   * Atualiza o nome visível como texto literal. Alterar para innerHTML passaria a interpretar
   * marcação em vez de somente exibir o rótulo.
   */
  eventName.textContent = `Evento ${eventId}:`;
  /*
   * Atualiza a aba e o histórico do documento para o mesmo exemplo. Isso não modifica o h1 nem o
   * restante da descrição estática.
   */
  document.title = `Evento ${eventId} | EAS`;
}

/*
 * Suporte opcional a formulários com data-demo-redirect: cancela o envio, verifica as restrições
 * HTML e navega para o destino do atributo. Os HTML atuais não usam esse atributo; seus formulários
 * mantêm o envio nativo ou o listener específico de conta. Adicioná-lo muda o fluxo e descarta o
 * envio dos campos, sem cadastrar ou autenticar.
 */
document.querySelectorAll("form[data-demo-redirect]").forEach((form) => {
  /*
   * Registra o submit para cada formulário com o atributo de demonstração encontrado no
   * carregamento. Formulários inseridos depois exigiriam outro registro ou delegação.
   */
  form.addEventListener("submit", (event) => {
    /*
     * Cancela o envio original antes da navegação demonstrativa. Nenhum campo é gravado em servidor
     * por este listener.
     */
    event.preventDefault();
    /*
     * Exibe as restrições HTML e navega apenas se o formulário for válido. O destino vem de
     * data-demo-redirect; mudar esse atributo troca a tela aberta.
     */
    if (form.reportValidity()) window.location.href = form.dataset.demoRedirect;
  });
});

/*
 * Relaciona os hashes #sobre, #contato e #termos aos IDs dos diálogos de footer.html. Alterar um
 * hash ou ID exige atualizar mapa e fragmento. Somente links dentro de .site-footer são
 * interceptados; links institucionais em outras áreas seguem seus href normalmente.
 */
const MODAIS_FOOTER = {
  /*
   * Relaciona o hash Sobre ao ID do seu diálogo. Ao renomear qualquer lado, ajuste também o href ou
   * o fragmento do rodapé.
   */
  '#sobre': 'modal-sobre',
  /*
   * Relaciona o hash Contato ao diálogo institucional de contato. Sem essa entrada, o link segue
   * sua navegação normal.
   */
  '#contato': 'modal-contato',
  /*
   * Relaciona o hash Termos ao diálogo de termos. O texto do modal permanece separado da seção em
   * informacoes.html.
   */
  '#termos': 'modal-termos'
};

/*
 * Usa delegação no document para atender links mesmo quando o rodapé chega depois por fetch. Quando
 * encontra um diálogo mapeado, cancela a navegação para informacoes.html e chama showModal(). Sem
 * diálogo correspondente, preserva o destino do link; retirar preventDefault também navegaria após
 * abrir a janela.
 */
document.addEventListener('click', event => {
  /*
   * Procura um link do rodapé a partir do alvo ou de um ancestral. Assim, clicar em um filho do
   * link também identifica seu destino.
   */
  const link = event.target.closest('.site-footer a[href]');
  /*
   * Consulta o mapa somente quando há link. && interrompe a expressão sem tentar ler hash de null;
   * hashes fora do mapa não abrem modal.
   */
  const id = link && MODAIS_FOOTER[link.hash];
  /*
   * Procura o dialog somente quando o mapa forneceu um ID. Se o fragmento não tiver esse elemento,
   * o destino original do link é preservado.
   */
  const modal = id && document.getElementById(id);

  /*
   * Intercepta o clique apenas quando o diálogo correspondente existe. Sem correspondência, o link
   * continua com o comportamento nativo.
   */
  if (modal) {
    /*
     * Impede navegar para informacoes.html ao abrir o conteúdo local. Retirar esta linha pode fazer
     * a navegação ocorrer após a abertura.
     */
    event.preventDefault();
    /*
     * Abre o diálogo com fundo e comportamento modal nativos. A classe modal fornece aparência e
     * transições, mas não substitui showModal().
     */
    modal.showModal();
    /*
     * Encerra este listener após abrir o diálogo. Evita que o mesmo clique prossiga para o teste de
     * fechamento abaixo.
     */
    return;
  }

  /*
   * Fecha quando o alvo direto do clique é o próprio dialog.modal, incluindo o espaço vazio de sua
   * caixa. Não calcula se a posição está fora do retângulo do diálogo; filhos internos não acionam
   * esta condição. X e Escape usam o comportamento nativo. Alterar a classe modal exige acompanhar
   * este teste e o CSS.
   */
  if (event.target.classList.contains('modal')) event.target.close();
});
