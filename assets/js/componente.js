/*
 * FRAGMENTOS COMPARTILHADOS E INTERAÇÕES GERAIS
 *
 * Responsabilidades: buscar cabeçalho e rodapé, corrigir seus caminhos relativos,
 * integrar os atalhos à autenticação e iniciar os controles comuns usados pelas páginas
 * do protótipo.
 *
 * Carregado ao final do body, monta os fragmentos em paralelo e aguarda
 * EASAutenticacao.pronta antes de ajustar a interface. Depois registra a abertura do
 * menu e o botão que alterna a visibilidade do campo senha quando esses elementos
 * existem.
 *
 * O seletor de localização consulta estados e municípios do IBGE, mantém cidades em
 * cache e evita aplicar uma resposta antiga após a troca de estado. Salva a preferência
 * em localStorage e emite eas:localizacao, usado para filtrar o catálogo.
 *
 * Também abre os modais institucionais do rodapé e permite fechá-los pelo fundo.
 * As consultas exigem HTTP.
 */

/*
 * Define raizComponentes. Inicializa com uma URL resolvida a partir de o texto "../../" e da base
 * document.currentScript.src, evitando depender da subpasta da página.
 * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
 * usado.
 */
const raizComponentes = new URL("../../", document.currentScript.src);

/*
 * Função carregarComponente: Busca um fragmento HTML local, monta-o no ponto indicado, corrige
 * caminhos relativos e aguarda a identificação da aba para aplicar os atalhos.
 *
 * @param id - ID do ponto de montagem que receberá o fragmento HTML, como header-container ou
 * footer-container.
 * @param arquivo - caminho do fragmento HTML relativo à raiz do projeto.
 * async faz a função devolver uma promessa; await suspende somente esta execução até a operação
 * terminar, permitindo que o navegador continue atendendo a interface.
 * @returns promessa da montagem do fragmento; falhas de leitura são propagadas.
 */
async function carregarComponente(id, arquivo) {
  /*
   * Define destino. Inicializa com o elemento de id id, necessário ao controle correspondente.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const destino = document.getElementById(id);
  /*
   * Encerra a preparação se o ponto de montagem ou controle não existe; o mesmo script pode ser
   * importado em páginas que não oferecem esse recurso.
   */
  if (!destino) /* Encerra antecipadamente esta execução, sem executar o restante do bloco da função. */ return;
  /*
   * Define resposta. Inicializa com o resultado aguardado de a resposta HTTP da leitura de "new
   * URL(arquivo, raizComponentes)".
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const resposta = await fetch(new URL(arquivo, raizComponentes));
  /*
   * Recusa respostas HTTP de erro antes de interpretar o conteúdo; fetch pode resolver mesmo para
   * uma resposta 404 ou 500.
   */
  if (!resposta.ok) /* Interrompe o fluxo normal com um erro com a mensagem texto interpolado que combina partes fixas com "arquivo", destinada ao tratamento do fluxo; o catch ou a rejeição da promessa leva a falha ao tratamento da interface. A interpolação ${...} combina texto fixo com os valores atuais, sem executar o resultado como HTML. */ throw new Error(`Erro ao carregar ${arquivo}`);
  /*
   * Atualiza destino.innerHTML com o resultado aguardado de o conteúdo textual da resposta para
   * montar o fragmento local; monta a marcação do fragmento local compartilhado; os dados dos JSONs
   * são apresentados por textContent nos controladores.
   */
  destino.innerHTML = await resposta.text();

  /*
   * Operação: a execução de uma função para cada item da coleção, sem produzir uma nova lista.
   *
   * Função de retorno de forEach: Executa as instruções para o item atual; o retorno da função não
   * é usado para formar outra lista.
   *
   * @param elemento - elemento atual da coleção de nós selecionados.
   * A função de seta captura o escopo externo, permitindo acessar os controles e o estado deste
   * fluxo sem variáveis globais adicionais.
   */
  destino.querySelectorAll("[href], [src], [action]").forEach((elemento) => {
    /*
     * Percorre os valores de uma lista na ordem [o texto "href"; o texto "src"; o texto "action"],
     * um por vez; o vínculo const atributo representa o item atual. O laço monta ou valida cada
     * registro mantendo sua ordem.
     */
    for (/* Define atributo. Recebe o item ou os campos desta iteração. const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando usado. */ const atributo of ["href", "src", "action"]) {
      /*
       * Define caminho. Inicializa com o valor atual do atributo atributo, usado para interpretar o
       * estado ou o destino.
       * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
       * quando usado.
       */
      const caminho = elemento.getAttribute(atributo);
      /*
       * Decide este ramo pela expressão caminho && !/^(?:[a-z][a-z\d+.-]*:|\/|#)/i.test(caminho). A
       * combinação usa curto-circuito: a segunda parte só é avaliada quando necessária.
       */
      if (caminho && !/^(?:[a-z][a-z\d+.-]*:|\/|#)/i.test(caminho)) {
        /*
         * Operação: a atualização do atributo atributo para new URL(caminho, raizComponentes).href,
         * conforme o estado da interface.
         */
        elemento.setAttribute(atributo, new URL(caminho, raizComponentes).href);
      }
    }
  });

  /*
   * Operação: o resultado aguardado de window.EASAutenticacao.pronta.
   */
  await window.EASAutenticacao.pronta;
  /*
   * Operação: o resultado de window.EASAutenticacao.atualizarInterface("destino").
   */
  window.EASAutenticacao.atualizarInterface(destino);
}

/*
 * Função iniciarLocalizacao: Integra o diálogo de localização, restaura a preferência válida,
 * consulta o IBGE e registra as ações de seleção e limpeza.
 * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
 * @returns nenhum valor; prepara os controles de localização quando existem.
 */
function iniciarLocalizacao() {

  /*
   * Define botao. Inicializa com o elemento de id "location-toggle"; esse ID permite abrir o
   * diálogo de localização pelo cabeçalho.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const botao = document.getElementById("location-toggle");
  /*
   * Define modal. Inicializa com o elemento de id "modal-localizacao"; esse ID permite abrir,
   * preencher e fechar o diálogo de seleção de local.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const modal = document.getElementById("modal-localizacao");
  /*
   * Encerra a preparação se o ponto de montagem ou controle não existe; o mesmo script pode ser
   * importado em páginas que não oferecem esse recurso.
   */
  if (!botao || !modal) /* Encerra antecipadamente esta execução, sem executar o restante do bloco da função. */ return;

  /*
   * Define rotulo. Inicializa com o elemento de id "location-label"; esse ID recebe a cidade ou o
   * estado escolhido para o cabeçalho.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const rotulo = document.getElementById("location-label");
  /*
   * Define formulario. Inicializa com o elemento de id "location-form"; esse ID permite interceptar
   * o envio e salvar a localização escolhida.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const formulario = document.getElementById("location-form");
  /*
   * Define estado. Inicializa com o elemento de id "location-state"; esse ID permite preencher os
   * estados e consultar cidades após a escolha.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const estado = document.getElementById("location-state");
  /*
   * Define cidade. Inicializa com o elemento de id "location-city"; esse ID permite preencher os
   * municípios e ler a cidade escolhida em componente.js.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const cidade = document.getElementById("location-city");
  /*
   * Define status. Inicializa com o elemento de id "location-status"; esse ID recebe o estado da
   * consulta e fornece uma descrição acessível dos municípios.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const status = document.getElementById("location-status");
  /*
   * Define aplicar. Inicializa com o elemento de id "location-apply"; esse ID permite controlar o
   * envio enquanto as localidades são consultadas.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const aplicar = document.getElementById("location-apply");
  /*
   * Define repetir. Inicializa com o elemento de id "location-retry"; esse ID permite repetir uma
   * consulta de localidades que falhou.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const repetir = document.getElementById("location-retry");

  /*
   * Define chave. Inicializa com o texto "eas-localizacao".
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const chave = "eas-localizacao";
  /*
   * Define cacheCidades: mapa de municípios já consultados, separado por UF. Inicializa com um mapa
   * inicialmente vazio para consultas por chave.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const cacheCidades = new Map();
  /*
   * Reserva o estado estados. Inicializa com uma lista inicialmente vazia.
   * let permite atualizar esse valor conforme o usuário interage ou a consulta avança.
   */
  let estados = [];
  /*
   * Reserva o estado cidades. Inicializa com uma lista inicialmente vazia.
   * let permite atualizar esse valor conforme o usuário interage ou a consulta avança.
   */
  let cidades = [];
  /*
   * Reserva o estado selecionado: preferência de localização atual, inicialmente sem restrição.
   * Inicializa com null.
   * let permite atualizar esse valor conforme o usuário interage ou a consulta avança.
   */
  let selecionado = null;
  /*
   * Reserva o estado consultaAtual: contador que distingue a escolha mais recente de UF das
   * respostas anteriores. Inicializa com 0.
   * let permite atualizar esse valor conforme o usuário interage ou a consulta avança.
   */
  let consultaAtual = 0;

  /*
   * Tenta ler ou atualizar o armazenamento do navegador dentro de uma região tratada, pois acesso
   * bloqueado ou JSON salvo inválido podem lançar uma exceção. O catch abaixo define a resposta
   * adequada sem assumir que a gravação ou leitura ocorreu.
   */
  try {
    /*
     * Define salvo. Inicializa com o valor convertido do texto JSON o texto salvo na chave "chave"
     * do armazenamento, ou null quando a chave não existe; conteúdo inválido gera exceção.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const salvo = JSON.parse(localStorage.getItem(chave));
    /*
     * Decide este ramo pela expressão salvo && /^[A-Z]{2}$/.test(salvo.uf) && typeof salvo.estado
     * === "string" && typeof salvo.cidade === "string". A combinação usa curto-circuito: a segunda
     * parte só é avaliada quando necessária.
     */
    if (salvo && /^[A-Z]{2}$/.test(salvo.uf) &&
        typeof salvo.estado === "string" && typeof salvo.cidade === "string") {
      /*
       * Atualiza selecionado com salvo; mantém esse estado ou resultado disponível às próximas
       * instruções do mesmo fluxo.
       */
      selecionado = salvo;
    }
  } /* Tolera a falha sem criar outra exceção: o fluxo mantém o padrão em memória ou segue para a alternativa definida após este bloco. A ausência de parâmetro indica que o detalhe do erro não é necessário aqui. */ catch {
  }

  /*
   * Função atualizarRotulo: Resume a preferência como cidade/UF, estado/UF ou Todos os lugares e
   * atualiza texto, dica e nome acessível do seletor.
   * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
   * @returns nenhum valor; mantém o cabeçalho coerente com selecionado.
   */
  function atualizarRotulo() {
    /*
     * Define nome. Inicializa com texto interpolado que combina partes fixas com
     * "selecionado.cidade", "selecionado.uf" quando selecionado.cidade, ou texto interpolado que
     * combina partes fixas com "selecionado.estado", "selecionado.uf" no outro caso quando
     * selecionado, ou o texto "Todos os lugares" no outro caso.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     * A interpolação ${...} combina texto fixo com os valores atuais, sem executar o resultado como
     * HTML.
     */
    const nome = selecionado
      ? selecionado.cidade
        ? `${selecionado.cidade} / ${selecionado.uf}`
        : `${selecionado.estado} (${selecionado.uf})`
      : "Todos os lugares";
    /*
     * Atualiza rotulo.textContent com nome; substitui o conteúdo textual, sem interpretar os
     * valores como HTML.
     */
    rotulo.textContent = nome;
    /*
     * Atualiza botao.title com nome; atualiza a dica complementar da interface sem interpretar
     * marcação.
     */
    botao.title = nome;
    /*
     * Operação: a atualização do atributo o texto "aria-label" para texto interpolado que combina
     * partes fixas com "nome", conforme o estado da interface.
     * A interpolação ${...} combina texto fixo com os valores atuais, sem executar o resultado como
     * HTML.
     */
    botao.setAttribute("aria-label", `Selecionar local: ${nome}`);
  }

  /*
   * Função salvar: Atualiza a preferência em memória e no cabeçalho, tenta persistir localmente e
   * notifica o catálogo com eas:localizacao.
   *
   * @param local - preferência com UF, estado e cidade; null representa Todos os lugares.
   * @returns nenhum valor; não solicita geolocalização automática do dispositivo.
   */
  function salvar(local) {
    /*
     * Atualiza selecionado com local; mantém esse estado ou resultado disponível às próximas
     * instruções do mesmo fluxo.
     */
    selecionado = local;
    /*
     * Operação: a chamada de atualizarRotulo; essa função resume a preferência como cidade/UF,
     * estado/UF ou Todos os lugares e atualiza texto, dica e nome acessível do seletor..
     */
    atualizarRotulo();
    /*
     * Tenta ler ou atualizar o armazenamento do navegador dentro de uma região tratada, pois acesso
     * bloqueado ou JSON salvo inválido podem lançar uma exceção. O catch abaixo define a resposta
     * adequada sem assumir que a gravação ou leitura ocorreu.
     */
    try {
      /*
       * Decide este ramo pela expressão local. Quando a condição não é atendida, segue a
       * alternativa ou as instruções seguintes.
       */
      if (local) /* Operação: a gravação de a serialização JSON de "local", necessária porque o armazenamento recebe texto na chave chave do armazenamento do navegador. */ localStorage.setItem(chave, JSON.stringify(local));
      else /* Operação: a remoção da chave chave, descartando essa preferência ou identificação. */ localStorage.removeItem(chave);
    } /* Tolera a falha sem criar outra exceção: o fluxo mantém o padrão em memória ou segue para a alternativa definida após este bloco. A ausência de parâmetro indica que o detalhe do erro não é necessário aqui. */ catch {
    }
    /*
     * Operação: o envio de uma notificação personalizada "\"eas:localizacao\"", com os dados
     * adicionais configurados no objeto de opções aos ouvintes, permitindo que o catálogo reaja sem
     * depender diretamente do diálogo.
     *
     * Propriedade "detail": transporta a preferência de localização no evento personalizado para
     * que o catálogo possa reagir.
     */
    document.dispatchEvent(new CustomEvent("eas:localizacao", { detail: selecionado }));
  }

  /*
   * Função consultarIBGE: Consulta uma rota de localidades com ordenação por nome e limite de
   * quinze segundos e recusa respostas HTTP ou listas inválidas.
   *
   * @param caminho - caminho relativo ou segmento de rota que a função resolve a partir de sua
   * base.
   * async faz a função devolver uma promessa; await suspende somente esta execução até a operação
   * terminar, permitindo que o navegador continue atendendo a interface.
   * @returns promessa de uma lista não vazia de estados ou municípios.
   */
  async function consultarIBGE(caminho) {
    /*
     * Define resposta. Inicializa com o resultado aguardado de a resposta HTTP da leitura de
     * "`https://servicodados.ibge.gov.br/api/v1/localidades/${caminho}?orderBy=nome`", com as
     * opções de cache ou cancelamento recebidas.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     * A interpolação ${...} combina texto fixo com os valores atuais, sem executar o resultado como
     * HTML.
     *
     * Propriedade "signal": vincula a requisição ou o ouvinte ao sinal de cancelamento; abort
     * interrompe o trabalho ou remove os ouvintes associados.
     */
    const resposta = await fetch(
      `https://servicodados.ibge.gov.br/api/v1/localidades/${caminho}?orderBy=nome`,
      { signal: AbortSignal.timeout(15000) },
    );

    /*
     * Recusa respostas HTTP de erro antes de interpretar o conteúdo; fetch pode resolver mesmo para
     * uma resposta 404 ou 500.
     */
    if (!resposta.ok) /* Interrompe o fluxo normal com um erro com a mensagem o texto "Erro ao consultar localidades do IBGE", destinada ao tratamento do fluxo; o catch ou a rejeição da promessa leva a falha ao tratamento da interface. */ throw new Error("Erro ao consultar localidades do IBGE");
    /*
     * Define dados. Inicializa com o resultado aguardado de os dados convertidos de JSON; formato
     * inválido rejeita a promessa.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const dados = await resposta.json();

    /*
     * Confere se o JSON ou a resposta do IBGE possui a lista esperada antes da iteração, tratando
     * dados incompletos como falha de leitura.
     */
    if (!Array.isArray(dados) || !dados.length) /* Interrompe o fluxo normal com um erro com a mensagem o texto "Nenhuma localidade recebida", destinada ao tratamento do fluxo; o catch ou a rejeição da promessa leva a falha ao tratamento da interface. */ throw new Error("Nenhuma localidade recebida");
    /*
     * Encerra esta execução devolvendo dados ao chamador de consultarIBGE.
     */
    return dados;
  }

  /*
   * Função carregarCidades: Reinicia o seletor, busca municípios no cache ou IBGE e ignora
   * respostas de escolhas anteriores usando um contador de consulta.
   *
   * @param uf - sigla do estado cujo conjunto de municípios deve ser consultado.
   * @param cidadeSalva - nome de uma cidade anterior, restaurado apenas se existir nas opções da
   * UF. Padrão "": não tentar restaurar uma cidade quando ela não foi fornecida.
   * async faz a função devolver uma promessa; await suspende somente esta execução até a operação
   * terminar, permitindo que o navegador continue atendendo a interface.
   * @returns promessa da atualização do seletor; uma falha ainda permite escolher o estado.
   */
  async function carregarCidades(uf, cidadeSalva = "") {

    /*
     * Define consulta. Inicializa com ++consultaAtual, atualizando o contador.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const consulta = ++consultaAtual;
    /*
     * Atualiza cidades com uma lista inicialmente vazia; mantém esse estado ou resultado disponível
     * às próximas instruções do mesmo fluxo.
     */
    cidades = [];
    /*
     * Atualiza cidade.disabled com true; sincroniza a possibilidade de interação com a
     * disponibilidade da operação.
     */
    cidade.disabled = true;
    /*
     * Operação: a substituição do conteúdo anterior pelos elementos recebidos, evitando duplicar
     * uma montagem.
     */
    cidade.replaceChildren(new Option("Selecione um estado primeiro", ""));
    /*
     * Atualiza repetir.hidden com true; sincroniza a visibilidade com o estado de acesso,
     * carregamento ou quantidade de resultados.
     */
    repetir.hidden = true;
    /*
     * Atualiza status.textContent com o texto ""; substitui o conteúdo textual, sem interpretar os
     * valores como HTML.
     */
    status.textContent = "";
    /*
     * Atualiza aplicar.disabled com false; sincroniza a possibilidade de interação com a
     * disponibilidade da operação.
     */
    aplicar.disabled = false;

    /*
     * Decide este ramo pela expressão !uf. Quando a condição não é atendida, segue a alternativa ou
     * as instruções seguintes.
     */
    if (!uf) /* Encerra antecipadamente esta execução, sem executar o restante do bloco da função. */ return;

    /*
     * Atualiza aplicar.disabled com true; sincroniza a possibilidade de interação com a
     * disponibilidade da operação.
     */
    aplicar.disabled = true;
    /*
     * Operação: a substituição do conteúdo anterior pelos elementos recebidos, evitando duplicar
     * uma montagem.
     */
    cidade.replaceChildren(new Option("Carregando cidades…", ""));
    /*
     * Atualiza status.textContent com o texto "Carregando cidades do IBGE…"; substitui o conteúdo
     * textual, sem interpretar os valores como HTML.
     */
    status.textContent = "Carregando cidades do IBGE…";
    /*
     * Agrupa as operações que podem falhar, como consultas, interpretação de dados ou construção de
     * URL, para encaminhar a exceção ao tratamento deste fluxo.
     */
    try {

      /*
       * Define dados. Inicializa com cacheCidades.get(uf) || await
       * consultarIBGE(`estados/${uf}/municipios`), usando a alternativa quando o primeiro valor é
       * falso ou vazio.
       * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
       * quando usado.
       * A interpolação ${...} combina texto fixo com os valores atuais, sem executar o resultado
       * como HTML.
       */
      const dados = cacheCidades.get(uf) || await consultarIBGE(`estados/${uf}/municipios`);
      /*
       * Operação: a definição da chave uf com dados, atualizando o contexto ou o cache.
       */
      cacheCidades.set(uf, dados);
      /*
       * Ignora a resposta de uma UF anterior se uma escolha mais recente já alterou o contador,
       * evitando substituir as opções atuais por dados atrasados.
       */
      if (consulta !== consultaAtual) /* Encerra antecipadamente esta execução, sem executar o restante do bloco da função. */ return;
      /*
       * Atualiza cidades com dados; mantém esse estado ou resultado disponível às próximas
       * instruções do mesmo fluxo.
       */
      cidades = dados;

      /*
       * Operação: a substituição do conteúdo anterior pelos elementos recebidos, evitando duplicar
       * uma montagem.
       * ... expande itens ou campos; a cópia é superficial e não duplica profundamente os objetos
       * internos.
       *
       * Função de retorno de map: Transforma cada item no valor retornado pela expressão ou pelo
       * bloco, construindo uma nova lista.
       *
       * @param item - registro atual da coleção consultada.
       * A seta sem bloco devolve implicitamente uma opção do seletor com rótulo item.nome e valor
       * item.nome.
       */
      cidade.replaceChildren(new Option("Todas as cidades", ""),
        ...cidades.map((item) => new Option(item.nome, item.nome)));
      /*
       * Atualiza cidade.disabled com false; sincroniza a possibilidade de interação com a
       * disponibilidade da operação.
       */
      cidade.disabled = false;

      /*
       * Atualiza cidade.value com cidadeSalva quando cidades.some((item) => item.nome ===
       * cidadeSalva), ou o texto "" no outro caso; sincroniza o valor do campo ou seletor com o
       * registro ou a preferência considerada.
       *
       * Função de retorno de some: Verifica a condição de um item para confirmar se existe pelo
       * menos uma correspondência.
       *
       * @param item - registro atual da coleção consultada.
       * A seta sem bloco devolve implicitamente igualdade de valor e tipo entre item.nome e
       * cidadeSalva.
       */
      cidade.value = cidades.some((item) => item.nome === cidadeSalva) ? cidadeSalva : "";
      /*
       * Atualiza status.textContent com texto interpolado que combina partes fixas com
       * cidades.length; substitui o conteúdo textual, sem interpretar os valores como HTML.
       * A interpolação ${...} combina texto fixo com os valores atuais, sem executar o resultado
       * como HTML.
       */
      status.textContent = `${cidades.length} cidades disponíveis. Escolha "Todas as cidades" para selecionar todo o estado.`;
    } /* Trata a exceção sem precisar guardar seu objeto. O tratamento abaixo decide entre informar a falha, permitir nova tentativa ou solicitar identificação, sem considerar a operação anterior como concluída. */ catch {
      /*
       * Ignora a resposta de uma UF anterior se uma escolha mais recente já alterou o contador,
       * evitando substituir as opções atuais por dados atrasados.
       */
      if (consulta !== consultaAtual) /* Encerra antecipadamente esta execução, sem executar o restante do bloco da função. */ return;

      /*
       * Operação: a substituição do conteúdo anterior pelos elementos recebidos, evitando duplicar
       * uma montagem.
       */
      cidade.replaceChildren(new Option("Cidades indisponíveis", ""));
      /*
       * Atualiza status.textContent com o texto "Não foi possível carregar as cidades. Você pode
       * selecionar o estado ou tentar novamente."; substitui o conteúdo textual, sem interpretar os
       * valores como HTML.
       */
      status.textContent = "Não foi possível carregar as cidades. Você pode selecionar o estado ou tentar novamente.";
      /*
       * Atualiza repetir.hidden com false; sincroniza a visibilidade com o estado de acesso,
       * carregamento ou quantidade de resultados.
       */
      repetir.hidden = false;
    } finally /* Bloco finally: Reconsidera a confirmação somente para a consulta de cidade que ainda é atual, sem desbloquear uma escolha mais recente em andamento. */ {
      /*
       * Só libera a confirmação se esta ainda for a consulta atual, preservando o bloqueio de uma
       * escolha mais recente em andamento.
       */
      if (consulta === consultaAtual) /* Atualiza aplicar.disabled com false; sincroniza a possibilidade de interação com a disponibilidade da operação. */ aplicar.disabled = false;
    }
  }

  /*
   * Função carregarEstados: Busca os estados, restaura a UF salva e encadeia a carga das cidades;
   * falhas disponibilizam a ação de nova tentativa.
   * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
   * async faz a função devolver uma promessa; await suspende somente esta execução até a operação
   * terminar, permitindo que o navegador continue atendendo a interface.
   * @returns promessa da preparação das opções de localização.
   */
  async function carregarEstados() {
    /*
     * Atualiza estado.disabled com true; sincroniza a possibilidade de interação com a
     * disponibilidade da operação.
     */
    estado.disabled = true;
    /*
     * Atualiza aplicar.disabled com true; sincroniza a possibilidade de interação com a
     * disponibilidade da operação.
     */
    aplicar.disabled = true;
    /*
     * Atualiza repetir.hidden com true; sincroniza a visibilidade com o estado de acesso,
     * carregamento ou quantidade de resultados.
     */
    repetir.hidden = true;
    /*
     * Atualiza status.textContent com o texto "Carregando estados do IBGE…"; substitui o conteúdo
     * textual, sem interpretar os valores como HTML.
     */
    status.textContent = "Carregando estados do IBGE…";
    /*
     * Agrupa as operações que podem falhar, como consultas, interpretação de dados ou construção de
     * URL, para encaminhar a exceção ao tratamento deste fluxo.
     */
    try {
      /*
       * Atualiza estados com o resultado aguardado de a chamada de consultarIBGE; essa função
       * consulta uma rota de localidades com ordenação por nome e limite de quinze segundos e
       * recusa respostas HTTP ou listas inválidas.; mantém esse estado ou resultado disponível às
       * próximas instruções do mesmo fluxo.
       */
      estados = await consultarIBGE("estados");

      /*
       * Operação: a substituição do conteúdo anterior pelos elementos recebidos, evitando duplicar
       * uma montagem.
       * ... expande itens ou campos; a cópia é superficial e não duplica profundamente os objetos
       * internos.
       *
       * Função de retorno de map: Transforma cada item no valor retornado pela expressão ou pelo
       * bloco, construindo uma nova lista.
       *
       * @param item - registro atual da coleção consultada.
       * A seta sem bloco devolve implicitamente uma opção do seletor com rótulo texto interpolado
       * que combina partes fixas com "item.nome", "item.sigla" e valor item.sigla.
       */
      estado.replaceChildren(new Option("Todos os estados", ""),
        ...estados.map((item) => new Option(`${item.nome} (${item.sigla})`, item.sigla)));
      /*
       * Atualiza estado.disabled com false; sincroniza a possibilidade de interação com a
       * disponibilidade da operação.
       */
      estado.disabled = false;
      /*
       * Atualiza estado.value com selecionado?.uf || "", usando a alternativa quando o primeiro
       * valor é falso ou vazio; sincroniza o valor do campo ou seletor com o registro ou a
       * preferência considerada.
       * ?. evita executar a leitura ou chamada quando a referência opcional está ausente.
       */
      estado.value = selecionado?.uf || "";
      /*
       * Operação: o resultado aguardado de a chamada de carregarCidades; essa função reinicia o
       * seletor, busca municípios no cache ou IBGE e ignora respostas de escolhas anteriores usando
       * um contador de consulta..
       * ?. evita executar a leitura ou chamada quando a referência opcional está ausente.
       */
      await carregarCidades(estado.value, selecionado?.cidade);
    } /* Trata a exceção sem precisar guardar seu objeto. O tratamento abaixo decide entre informar a falha, permitir nova tentativa ou solicitar identificação, sem considerar a operação anterior como concluída. */ catch {
      /*
       * Atualiza status.textContent com o texto "Não foi possível carregar os estados do IBGE.
       * Tente novamente."; substitui o conteúdo textual, sem interpretar os valores como HTML.
       */
      status.textContent = "Não foi possível carregar os estados do IBGE. Tente novamente.";
      /*
       * Atualiza repetir.hidden com false; sincroniza a visibilidade com o estado de acesso,
       * carregamento ou quantidade de resultados.
       */
      repetir.hidden = false;
    }
  }

  /*
   * Operação: o registro do evento "click": uma ativação por ponteiro ou teclado executa a ação do
   * controle.
   *
   * Função de tratamento de evento click: uma ativação por ponteiro ou teclado executa a ação do
   * controle. A função é passada à API agora e executada quando o evento ocorre.
   * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
   * A função de seta captura o escopo externo, permitindo acessar os controles e o estado deste
   * fluxo sem variáveis globais adicionais.
   */
  botao.addEventListener("click", () => {
    /*
     * Operação: a abertura modal do dialog, com gerenciamento nativo de foco e fundo de bloqueio.
     */
    modal.showModal();
    /*
     * Decide este ramo pela expressão !estados.length. Quando a condição não é atendida, segue a
     * alternativa ou as instruções seguintes.
     */
    if (!estados.length) /* Operação: a chamada de carregarEstados; essa função busca os estados, restaura a UF salva e encadeia a carga das cidades; falhas disponibilizam a ação de nova tentativa.. */ carregarEstados();
    else {
      /*
       * Atualiza estado.value com selecionado?.uf || "", usando a alternativa quando o primeiro
       * valor é falso ou vazio; sincroniza o valor do campo ou seletor com o registro ou a
       * preferência considerada.
       * ?. evita executar a leitura ou chamada quando a referência opcional está ausente.
       */
      estado.value = selecionado?.uf || "";
      /*
       * Operação: a chamada de carregarCidades; essa função reinicia o seletor, busca municípios no
       * cache ou IBGE e ignora respostas de escolhas anteriores usando um contador de consulta..
       * ?. evita executar a leitura ou chamada quando a referência opcional está ausente.
       */
      carregarCidades(estado.value, selecionado?.cidade);
    }
  });

  /*
   * Operação: o registro do evento "change": a mudança da seleção ou da preferência observada exige
   * atualizar o estado dependente.
   *
   * Função de tratamento de evento change: a mudança da seleção ou da preferência observada exige
   * atualizar o estado dependente. A função é passada à API agora e executada quando o evento
   * ocorre.
   * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
   * A seta sem bloco devolve implicitamente a chamada de carregarCidades; essa função reinicia o
   * seletor, busca municípios no cache ou IBGE e ignora respostas de escolhas anteriores usando um
   * contador de consulta..
   */
  estado.addEventListener("change", () => carregarCidades(estado.value));

  /*
   * Operação: o registro do evento "click": uma ativação por ponteiro ou teclado executa a ação do
   * controle.
   *
   * Função de tratamento de evento click: uma ativação por ponteiro ou teclado executa a ação do
   * controle. A função é passada à API agora e executada quando o evento ocorre.
   * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
   * A função de seta captura o escopo externo, permitindo acessar os controles e o estado deste
   * fluxo sem variáveis globais adicionais.
   */
  repetir.addEventListener("click", () => {
    /*
     * Decide este ramo pela expressão estados.length. Quando a condição não é atendida, segue a
     * alternativa ou as instruções seguintes.
     */
    if (estados.length) /* Operação: a chamada de carregarCidades; essa função reinicia o seletor, busca municípios no cache ou IBGE e ignora respostas de escolhas anteriores usando um contador de consulta.. */ carregarCidades(estado.value);
    else /* Operação: a chamada de carregarEstados; essa função busca os estados, restaura a UF salva e encadeia a carga das cidades; falhas disponibilizam a ação de nova tentativa.. */ carregarEstados();
  });

  /*
   * Operação: o registro do evento "submit": a confirmação do formulário permite validar e tratar
   * os dados antes da navegação nativa.
   *
   * Função de tratamento de evento submit: a confirmação do formulário permite validar e tratar os
   * dados antes da navegação nativa. A função é passada à API agora e executada quando o evento
   * ocorre.
   *
   * @param evento - objeto do evento submit, usado para consultar alvo, tecla, toque ou dados
   * adicionais e controlar a ação padrão.
   * A função de seta captura o escopo externo, permitindo acessar os controles e o estado deste
   * fluxo sem variáveis globais adicionais.
   */
  formulario.addEventListener("submit", (evento) => {
    /*
     * Operação: o bloqueio da ação padrão deste evento, para o script tratar navegação, formulário
     * ou teclado.
     */
    evento.preventDefault();
    /*
     * Decide este ramo pela expressão aplicar.disabled. Quando a condição não é atendida, segue a
     * alternativa ou as instruções seguintes.
     */
    if (aplicar.disabled) /* Encerra antecipadamente esta execução, sem executar o restante do bloco da função. */ return;
    /*
     * Define uf. Inicializa com o primeiro registro aprovado pela condição da função recebida, ou
     * undefined se não houver correspondência.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     *
     * Função de retorno de find: Avalia a correspondência de um registro e permite interromper a
     * procura no primeiro resultado.
     *
     * @param item - registro atual da coleção consultada.
     * A seta sem bloco devolve implicitamente igualdade de valor e tipo entre item.sigla e
     * estado.value.
     */
    const uf = estados.find((item) => item.sigla === estado.value);
    /*
     * Define municipio. Inicializa com o primeiro registro aprovado pela condição da função
     * recebida, ou undefined se não houver correspondência.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     *
     * Função de retorno de find: Avalia a correspondência de um registro e permite interromper a
     * procura no primeiro resultado.
     *
     * @param item - registro atual da coleção consultada.
     * A seta sem bloco devolve implicitamente igualdade de valor e tipo entre item.nome e
     * cidade.value.
     */
    const municipio = cidades.find((item) => item.nome === cidade.value);
    /*
     * Operação: a chamada de salvar; essa função atualiza a preferência em memória e no cabeçalho,
     * tenta persistir localmente e notifica o catálogo com eas:localizacao..
     * ?. evita executar a leitura ou chamada quando a referência opcional está ausente.
     *
     * Propriedade "uf": mantém a sigla do estado escolhido, usada nas consultas e no filtro do
     * catálogo.
     *
     * Propriedade "estado": mantém o nome do estado escolhido para apresentação e restauração da
     * preferência.
     *
     * Propriedade "cidade": mantém o nome do município, ou texto vazio para representar todas as
     * cidades da UF.
     */
    salvar(uf ? { uf: uf.sigla, estado: uf.nome, cidade: municipio?.nome || "" } : null);
    /*
     * Operação: o fechamento do dialog após concluir ou descartar a ação.
     */
    modal.close();
  });

  /*
   * Operação: o registro do evento "click": uma ativação por ponteiro ou teclado executa a ação do
   * controle.
   *
   * Função de tratamento de evento click: uma ativação por ponteiro ou teclado executa a ação do
   * controle. A função é passada à API agora e executada quando o evento ocorre.
   * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
   * A função de seta captura o escopo externo, permitindo acessar os controles e o estado deste
   * fluxo sem variáveis globais adicionais.
   */
  document.getElementById("location-clear").addEventListener("click", () => {
    /*
     * Operação: a chamada de salvar; essa função atualiza a preferência em memória e no cabeçalho,
     * tenta persistir localmente e notifica o catálogo com eas:localizacao..
     */
    salvar(null);
    /*
     * Atualiza estado.value com o texto ""; sincroniza o valor do campo ou seletor com o registro
     * ou a preferência considerada.
     */
    estado.value = "";
    /*
     * Operação: a chamada de carregarCidades; essa função reinicia o seletor, busca municípios no
     * cache ou IBGE e ignora respostas de escolhas anteriores usando um contador de consulta..
     */
    carregarCidades("");
    /*
     * Operação: o fechamento do dialog após concluir ou descartar a ação.
     */
    modal.close();
  });

  /*
   * Operação: a chamada de atualizarRotulo; essa função resume a preferência como cidade/UF,
   * estado/UF ou Todos os lugares e atualiza texto, dica e nome acessível do seletor..
   */
  atualizarRotulo();
}

/*
 * Função iniciar: Monta cabeçalho e rodapé em paralelo; depois registra localização, menu móvel e
 * alternância de visibilidade da senha.
 * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
 * async faz a função devolver uma promessa; await suspende somente esta execução até a operação
 * terminar, permitindo que o navegador continue atendendo a interface.
 * @returns promessa da configuração das interações compartilhadas.
 */
async function iniciar() {
  /*
   * Operação: o resultado aguardado de uma promessa que aguarda todas as operações de "[
   * carregarComponente(\"header-container\", \"includes/header.html\"),
   * carregarComponente(\"footer-contai…", iniciadas sem esperar uma pela outra.
   */
  await Promise.all([
    carregarComponente("header-container", "includes/header.html"),
    carregarComponente("footer-container", "includes/footer.html"),
  ]);

  /*
   * Operação: a chamada de iniciarLocalizacao; essa função integra o diálogo de localização,
   * restaura a preferência válida, consulta o IBGE e registra as ações de seleção e limpeza..
   */
  iniciarLocalizacao();

  /*
   * Define menuButton. Inicializa com o elemento de id "menu-toggle"; esse ID permite registrar a
   * alternância do menu e do estado aria-expanded.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const menuButton = document.getElementById("menu-toggle");
  /*
   * Define nav. Inicializa com o elemento de id "main-nav"; esse ID é o alvo do botão móvel e
   * recebe a classe open em componente.js.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const nav = document.getElementById("main-nav");

  /*
   * Operação: o registro do evento "click": uma ativação por ponteiro ou teclado executa a ação do
   * controle.
   * ?. evita executar a leitura ou chamada quando a referência opcional está ausente.
   *
   * Função de tratamento de evento click: uma ativação por ponteiro ou teclado executa a ação do
   * controle. A função é passada à API agora e executada quando o evento ocorre.
   * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
   * A função de seta captura o escopo externo, permitindo acessar os controles e o estado deste
   * fluxo sem variáveis globais adicionais.
   */
  menuButton?.addEventListener("click", () => {
    /*
     * Define aberto. Inicializa com igualdade de valor e tipo entre o valor atual do atributo
     * "\"aria-expanded\"", usado para interpretar o estado ou o destino e o texto "true".
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const aberto = menuButton.getAttribute("aria-expanded") === "true";
    /*
     * Operação: a atualização do atributo o texto "aria-expanded" para a conversão explícita para
     * texto, necessária aos atributos ou à normalização, conforme o estado da interface.
     */
    menuButton.setAttribute("aria-expanded", String(!aberto));
    /*
     * Operação: a inclusão ou remoção da classe o texto "open" conforme a negação de "aberto",
     * mantendo o CSS coerente com o estado.
     * ?. evita executar a leitura ou chamada quando a referência opcional está ausente.
     */
    nav?.classList.toggle("open", !aberto);
  });

  /*
   * Operação: o registro do evento "click": uma ativação por ponteiro ou teclado executa a ação do
   * controle.
   * ?. evita executar a leitura ou chamada quando a referência opcional está ausente.
   *
   * Função de tratamento de evento click: uma ativação por ponteiro ou teclado executa a ação do
   * controle. A função é passada à API agora e executada quando o evento ocorre.
   * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
   * A função tradicional é usada porque this, neste ouvinte, é o botão acionado e permite atualizar
   * seu rótulo e símbolo.
   */
  document
    .querySelector(".password-toggle")
    ?.addEventListener("click", function () {
      /*
       * Define senha. Inicializa com o elemento de id "senha"; esse ID associa o label à senha e
       * permite sua leitura ou foco pelos scripts da página.
       * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
       * quando usado.
       */
      const senha = document.getElementById("senha");
      /*
       * Decide este ramo pela expressão !senha. Quando a condição não é atendida, segue a
       * alternativa ou as instruções seguintes.
       */
      if (!senha) /* Encerra antecipadamente esta execução, sem executar o restante do bloco da função. */ return;

      /*
       * Define exibindo. Inicializa com igualdade de valor e tipo entre senha.type e o texto
       * "password".
       * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
       * quando usado.
       */
      const exibindo = senha.type === "password";
      /*
       * Atualiza senha.type com o texto "text" quando exibindo, ou o texto "password" no outro
       * caso; configura o comportamento do campo, como checkbox ou senha visível.
       */
      senha.type = exibindo ? "text" : "password";
      /*
       * Operação: a atualização do atributo o texto "aria-label" para "\"Ocultar senha\"" quando
       * exibindo, ou "\"Mostrar senha\"" no outro caso, conforme o estado da interface.
       */
      this.setAttribute(
        "aria-label",
        exibindo ? "Ocultar senha" : "Mostrar senha",
      );
      /*
       * Operação: a atualização do atributo o texto "name" para "\"eye-outline\"" quando exibindo,
       * ou "\"eye-off-outline\"" no outro caso, conforme o estado da interface.
       * ?. evita executar a leitura ou chamada quando a referência opcional está ausente.
       */
      this.querySelector("ion-icon")?.setAttribute(
        "name",
        exibindo ? "eye-outline" : "eye-off-outline",
      );
    });
}

/*
 * Operação: a chamada de iniciar; essa função monta cabeçalho e rodapé em paralelo; depois registra
 * localização, menu móvel e alternância de visibilidade da senha..
 */
iniciar();

/*
 * Define MODAIS_FOOTER: relação entre as âncoras institucionais e os IDs de seus diálogos.
 * Inicializa com um objeto com os campos #sobre, #contato, #termos.
 * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
 * usado.
 */
const MODAIS_FOOTER = {
  /*
   * Propriedade "#sobre": relaciona a âncora institucional ao ID do diálogo que componente.js deve
   * abrir.
   */
  '#sobre': 'modal-sobre',
  /*
   * Propriedade "#contato": relaciona a âncora institucional ao ID do diálogo que componente.js
   * deve abrir.
   */
  '#contato': 'modal-contato',
  /*
   * Propriedade "#termos": relaciona a âncora institucional ao ID do diálogo que componente.js deve
   * abrir.
   */
  '#termos': 'modal-termos'
};

/*
 * Operação: o registro do evento "click": uma ativação por ponteiro ou teclado executa a ação do
 * controle.
 *
 * Função de tratamento de evento click: uma ativação por ponteiro ou teclado executa a ação do
 * controle. A função é passada à API agora e executada quando o evento ocorre.
 *
 * @param event - objeto do evento click, usado para consultar alvo, tecla, toque ou dados
 * adicionais e controlar a ação padrão.
 * A função de seta captura o escopo externo, permitindo acessar os controles e o estado deste fluxo
 * sem variáveis globais adicionais.
 */
document.addEventListener('click', event => {
  /*
   * Define link. Inicializa com o ancestral mais próximo que corresponde a o texto ".site-footer
   * a[href]", permitindo reconhecer cliques nos símbolos internos de um controle.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const link = event.target.closest('.site-footer a[href]');
  /*
   * Define id. Inicializa com link && MODAIS_FOOTER[link.hash], avaliando a segunda parte somente
   * se a primeira permitir.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const id = link && MODAIS_FOOTER[link.hash];
  /*
   * Define modal. Inicializa com id && document.getElementById(id), avaliando a segunda parte
   * somente se a primeira permitir.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const modal = id && document.getElementById(id);

  /*
   * Decide este ramo pela expressão modal. Quando a condição não é atendida, segue a alternativa ou
   * as instruções seguintes.
   */
  if (modal) {
    /*
     * Operação: o bloqueio da ação padrão deste evento, para o script tratar navegação, formulário
     * ou teclado.
     */
    event.preventDefault();
    /*
     * Operação: a abertura modal do dialog, com gerenciamento nativo de foco e fundo de bloqueio.
     */
    modal.showModal();
    /*
     * Encerra antecipadamente esta execução, sem executar o restante do bloco da função.
     */
    return;
  }

  /*
   * Decide este ramo pela expressão event.target.classList.contains('modal'). Quando a condição não
   * é atendida, segue a alternativa ou as instruções seguintes.
   */
  if (event.target.classList.contains('modal')) /* Operação: o fechamento do dialog após concluir ou descartar a ação. */ event.target.close();
});
