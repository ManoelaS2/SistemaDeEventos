/*
 * LOGIN E PERMISSÕES DO PROTÓTIPO
 *
 * Responsabilidades: consultar as três contas em assets/dados/usuarios.json, validar o
 * formulário de login, restaurar a identificação da aba, conferir a página aberta e
 * atualizar os atalhos dos fragmentos carregados por componente.js e paineladm.js. A
 * sequência é: ler usuarioId da sessão, localizar o registro no JSON, obter seu perfil
 * e comparar as permissões desse perfil com a exigência da página atual.
 *
 * Este arquivo é executado no head, antes da construção do body. Funções que leem
 * campos aguardam DOMContentLoaded; os componentes aguardam a promessa pronta. A função
 * imediata mantém constantes e estado privados, expondo somente a API
 * window.EASAutenticacao necessária à integração com os demais scripts.
 *
 * A sessão guarda somente o ID na aba atual. Cadastro, edição de conta, recuperação de
 * senha, inscrições e a lista informativa do popup não modificam os registros deste
 * arquivo JSON e não atribuem um perfil escolhido pelo visitante.
 *
 * Esta implementação didática funciona no navegador. O JSON e o JavaScript são
 * públicos; para proteger dados reais, autenticação e autorização devem ocorrer em um
 * servidor. O hash SHA-256 evita guardar a senha legível no arquivo de exemplo, mas não
 * substitui armazenamento de senhas e validação adequados em um servidor.
 */

/*
 * Inicia este módulo pela função imediata descrita abaixo.
 *
 * Função imediata: cria um escopo privado e executa a inicialização uma vez ao carregar este
 * arquivo. Constantes, funções e estado permanecem locais; somente as APIs atribuídas
 * explicitamente a window ficam disponíveis aos demais scripts.
 * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
 */
(() => {
  /*
   * Ativa o modo estrito deste escopo para transformar usos incorretos, como atribuições a
   * variáveis não declaradas, em erros detectáveis.
   */
  "use strict";

  /*
   * Define PERFIS: tabela dos três perfis e de suas permissões locais. Inicializa com um objeto com
   * propriedades diretas congeladas; objetos e listas internos não são congelados automaticamente.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const PERFIS = Object.freeze({
    /*
     * Propriedade "usuario": define o perfil comum, que possui a capacidade usuario e não recebe
     * poderes administrativos.
     *
     * Propriedade "nome": guarda o nome legível da conta ou do perfil, conforme o objeto, para a
     * identificação apresentada na interface.
     *
     * Propriedade "permissoes": lista as capacidades desse perfil; a checagem usa a presença da
     * chave exigida pela página.
     */
    usuario: { nome: "Usuário comum", permissoes: ["usuario"] },
    /*
     * Propriedade "administrador": define o perfil com acesso às consultas de eventos, frequência e
     * credenciamento, além das páginas do usuário.
     */
    administrador: {
      /*
       * Propriedade "nome": guarda o nome legível da conta ou do perfil, conforme o objeto, para a
       * identificação apresentada na interface.
       */
      nome: "Administrador de evento",
      /*
       * Propriedade "permissoes": lista as capacidades desse perfil; a checagem usa a presença da
       * chave exigida pela página.
       */
      permissoes: ["usuario", "eventos", "frequencia", "credenciamento"],
    },
    /*
     * Propriedade "colaborador": define o perfil de apoio, com frequência e credenciamento, sem as
     * consultas exclusivas de administrador.
     */
    colaborador: {
      /*
       * Propriedade "nome": guarda o nome legível da conta ou do perfil, conforme o objeto, para a
       * identificação apresentada na interface.
       */
      nome: "Colaborador de evento",
      /*
       * Propriedade "permissoes": lista as capacidades desse perfil; a checagem usa a presença da
       * chave exigida pela página.
       */
      permissoes: ["usuario", "frequencia", "credenciamento"],
    },
  });

  /*
   * Define PAGINAS: tabela que relaciona cada página restrita à permissão exigida. Inicializa com
   * um objeto com propriedades diretas congeladas; objetos e listas internos não são congelados
   * automaticamente.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const PAGINAS = Object.freeze({
    /*
     * Propriedade "meus-eventos.html": relaciona esta página à permissão "usuario"; páginas
     * ausentes da tabela não exigem identificação por essa configuração.
     */
    "meus-eventos.html": "usuario",
    /*
     * Propriedade "inscricao-atividade-evento.html": relaciona esta página à permissão "usuario";
     * páginas ausentes da tabela não exigem identificação por essa configuração.
     */
    "inscricao-atividade-evento.html": "usuario",
    /*
     * Propriedade "editar-atividade-evento.html": relaciona esta página à permissão "usuario";
     * páginas ausentes da tabela não exigem identificação por essa configuração.
     */
    "editar-atividade-evento.html": "usuario",
    /*
     * Propriedade "gerenciamento-conta.html": relaciona esta página à permissão "usuario"; páginas
     * ausentes da tabela não exigem identificação por essa configuração.
     */
    "gerenciamento-conta.html": "usuario",
    /*
     * Propriedade "certificados.html": relaciona esta página à permissão "usuario"; páginas
     * ausentes da tabela não exigem identificação por essa configuração.
     */
    "certificados.html": "usuario",
    /*
     * Propriedade "ADM/programacao-evento.html": relaciona esta página à permissão "usuario";
     * páginas ausentes da tabela não exigem identificação por essa configuração.
     */
    "ADM/programacao-evento.html": "usuario",
    /*
     * Propriedade "ADM/criar-evento.html": relaciona esta página à permissão "eventos"; páginas
     * ausentes da tabela não exigem identificação por essa configuração.
     */
    "ADM/criar-evento.html": "eventos",
    /*
     * Propriedade "ADM/gerenciamento-evento.html": relaciona esta página à permissão "eventos";
     * páginas ausentes da tabela não exigem identificação por essa configuração.
     */
    "ADM/gerenciamento-evento.html": "eventos",
    /*
     * Propriedade "ADM/gerenciamento-equipe.html": relaciona esta página à permissão "eventos";
     * páginas ausentes da tabela não exigem identificação por essa configuração.
     */
    "ADM/gerenciamento-equipe.html": "eventos",
    /*
     * Propriedade "ADM/adicionar-atividade.html": relaciona esta página à permissão "eventos";
     * páginas ausentes da tabela não exigem identificação por essa configuração.
     */
    "ADM/adicionar-atividade.html": "eventos",
    /*
     * Propriedade "ADM/cadastrar-palestrante.html": relaciona esta página à permissão "eventos";
     * páginas ausentes da tabela não exigem identificação por essa configuração.
     */
    "ADM/cadastrar-palestrante.html": "eventos",
    /*
     * Propriedade "ADM/frequencia.html": relaciona esta página à permissão "frequencia"; páginas
     * ausentes da tabela não exigem identificação por essa configuração.
     */
    "ADM/frequencia.html": "frequencia",
    /*
     * Propriedade "ADM/credenciamento.html": relaciona esta página à permissão "credenciamento";
     * páginas ausentes da tabela não exigem identificação por essa configuração.
     */
    "ADM/credenciamento.html": "credenciamento",
  });

  /*
   * Define CHAVE_SESSAO: nome da chave eas-sessao usada somente na sessão desta aba. Inicializa com
   * o texto "eas-sessao".
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const CHAVE_SESSAO = "eas-sessao";
  /*
   * Define raiz. Inicializa com uma URL resolvida a partir de o texto "../../" e da base
   * document.currentScript.src, evitando depender da subpasta da página.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const raiz = new URL("../../", document.currentScript.src);
  /*
   * Define paginaAtual. Inicializa com window.location.pathname.slice(raiz.pathname.length) ||
   * "index.html", usando a alternativa quando o primeiro valor é falso ou vazio.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const paginaAtual = window.location.pathname.slice(raiz.pathname.length) || "index.html";
  /*
   * Define permissaoAtual. Inicializa com PAGINAS[paginaAtual].
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const permissaoAtual = PAGINAS[paginaAtual];
  /*
   * Reserva o estado usuarioAtual: identificação validada da conta, inicialmente ausente.
   * Inicializa com null.
   * let permite atualizar esse valor conforme o usuário interage ou a consulta avança.
   */
  let usuarioAtual = null;
  /*
   * Reserva o estado consultaUsuarios: promessa compartilhada da leitura das contas, inicialmente
   * vazia. Inicializa com null.
   * let permite atualizar esse valor conforme o usuário interage ou a consulta avança.
   */
  let consultaUsuarios = null;

  /*
   * Decide este ramo pela expressão permissaoAtual. Quando a condição não é atendida, segue a
   * alternativa ou as instruções seguintes.
   */
  if (permissaoAtual) /* Atualiza document.documentElement.dataset.acesso com o texto "verificando"; publica o estado de verificação que o CSS e os demais scripts consultam. */ document.documentElement.dataset.acesso = "verificando";

  /*
   * Função temPermissao: Consulta o perfil restaurado e confirma se sua lista contém a permissão
   * pedida; sem conta, retorna falso.
   *
   * @param permissao - chave da capacidade exigida pela página ou pelo atalho, como usuario,
   * eventos ou frequencia.
   * @returns booleano que orienta a exibição dos atalhos e a decisão de acesso.
   */
  function temPermissao(permissao) {
    /*
     * Encerra esta execução devolvendo a conversão explícita do resultado para verdadeiro ou falso
     * ao chamador de temPermissao.
     */
    return Boolean(usuarioAtual && PERFIS[usuarioAtual.perfil].permissoes.includes(permissao));
  }

  /*
   * Função paginaInicial: Escolhe o destino inicial de cada perfil: eventos para administrador,
   * frequência para colaborador e catálogo para usuário comum.
   * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
   * @returns caminho relativo à raiz que esse perfil pode acessar.
   */
  function paginaInicial() {
    /*
     * Decide este ramo pela expressão usuarioAtual?.perfil === "administrador". Quando a condição
     * não é atendida, segue a alternativa ou as instruções seguintes.
     */
    if (usuarioAtual?.perfil === "administrador") /* Encerra esta execução devolvendo o texto "ADM/gerenciamento-evento.html" ao chamador de paginaInicial. */ return "ADM/gerenciamento-evento.html";
    /*
     * Decide este ramo pela expressão usuarioAtual?.perfil === "colaborador". Quando a condição não
     * é atendida, segue a alternativa ou as instruções seguintes.
     */
    if (usuarioAtual?.perfil === "colaborador") /* Encerra esta execução devolvendo o texto "ADM/frequencia.html" ao chamador de paginaInicial. */ return "ADM/frequencia.html";
    /*
     * Encerra esta execução devolvendo o texto "index.html" ao chamador de paginaInicial.
     */
    return "index.html";
  }

  /*
   * Função carregarUsuarios: Compartilha uma consulta a usuarios.json, com limite de oito segundos,
   * validação dos registros e liberação do cache quando há falha.
   * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
   * async faz a função devolver uma promessa; await suspende somente esta execução até a operação
   * terminar, permitindo que o navegador continue atendendo a interface.
   * @returns promessa da lista validada; erros são propagados ao fluxo de login ou restauração.
   */
  async function carregarUsuarios() {
    /*
     * Inicia a leitura apenas quando não existe uma promessa compartilhada; chamadas simultâneas e
     * posteriores podem aguardar a mesma consulta.
     */
    if (!consultaUsuarios) {
      /*
       * Atualiza consultaUsuarios com o tratamento da rejeição da promessa, usando a função de
       * retorno ou tratamento descrita junto de seus parâmetros para limpar o estado ou informar a
       * falha; atualiza a promessa compartilhada; null após falha permite nova tentativa.
       *
       * Função imediata: cria um escopo privado e executa a inicialização uma vez ao carregar este
       * arquivo. Constantes, funções e estado permanecem locais; somente as APIs atribuídas
       * explicitamente a window ficam disponíveis aos demais scripts.
       * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
       * async faz a função devolver uma promessa; await suspende somente esta execução até a
       * operação terminar, permitindo que o navegador continue atendendo a interface.
       *
       * Função de retorno de catch: Recebe a falha da promessa anterior, libera o estado que
       * impediria nova tentativa e propaga ou trata o erro conforme o fluxo.
       *
       * @param erro - falha capturada ou código de falha usado para informar o próximo fluxo.
       * A função de seta captura o escopo externo, permitindo acessar os controles e o estado deste
       * fluxo sem variáveis globais adicionais.
       */
      consultaUsuarios = (async () => {
        /*
         * Define controle. Inicializa com um controlador com signal para cancelar operações e os
         * ouvintes associados.
         * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
         * quando usado.
         */
        const controle = new AbortController();
        /*
         * Define limite. Inicializa com o agendamento de a função de retorno ou tratamento descrita
         * junto de seus parâmetros após 8000 milissegundos; guarda-se o identificador para cancelar
         * depois.
         * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
         * quando usado.
         *
         * Função de retorno de setTimeout: Executa a ação depois do atraso informado, caso o
         * temporizador não seja cancelado antes.
         * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
         * A seta sem bloco devolve implicitamente o cancelamento das operações ligadas ao
         * controlador anterior, incluindo ouvintes e a limpeza do temporizador.
         */
        const limite = window.setTimeout(() => controle.abort(), 8000);
        /*
         * Agrupa as operações que podem falhar, como consultas, interpretação de dados ou
         * construção de URL, para encaminhar a exceção ao tratamento deste fluxo.
         */
        try {
          /*
           * Define resposta. Inicializa com o resultado aguardado de a resposta HTTP da leitura de
           * "new URL(\"assets/dados/usuarios.json\", raiz)", com as opções de cache ou cancelamento
           * recebidas.
           * const impede reatribuir esse vínculo; o congelamento do objeto depende de
           * Object.freeze, quando usado.
           */
          const resposta = await fetch(new URL("assets/dados/usuarios.json", raiz), {
            /*
             * Propriedade "cache": no-store solicita uma leitura atualizada, sem reutilizar uma
             * cópia do cache HTTP.
             */
            cache: "no-store",
            /*
             * Propriedade "signal": vincula a requisição ou o ouvinte ao sinal de cancelamento;
             * abort interrompe o trabalho ou remove os ouvintes associados.
             */
            signal: controle.signal,
          });
          /*
           * Recusa respostas HTTP de erro antes de interpretar o conteúdo; fetch pode resolver
           * mesmo para uma resposta 404 ou 500.
           */
          if (!resposta.ok) /* Interrompe o fluxo normal com um erro com a mensagem o texto "Falha ao carregar os usuários.", destinada ao tratamento do fluxo; o catch ou a rejeição da promessa leva a falha ao tratamento da interface. */ throw new Error("Falha ao carregar os usuários.");
          /*
           * Define dados. Inicializa com o resultado aguardado de os dados convertidos de JSON;
           * formato inválido rejeita a promessa.
           * const impede reatribuir esse vínculo; o congelamento do objeto depende de
           * Object.freeze, quando usado.
           */
          const dados = await resposta.json();
          /*
           * Define ids. Inicializa com um conjunto vazio usado para reconhecer itens já
           * encontrados.
           * const impede reatribuir esse vínculo; o congelamento do objeto depende de
           * Object.freeze, quando usado.
           */
          const ids = new Set();

          /*
           * Confere se o JSON ou a resposta do IBGE possui a lista esperada antes da iteração,
           * tratando dados incompletos como falha de leitura.
           */
          if (!Array.isArray(dados.usuarios) || !dados.usuarios.length) {
            /*
             * Interrompe o fluxo normal com um erro com a mensagem o texto "Arquivo de usuários
             * inválido.", destinada ao tratamento do fluxo; o catch ou a rejeição da promessa leva
             * a falha ao tratamento da interface.
             */
            throw new Error("Arquivo de usuários inválido.");
          }
          /*
           * Percorre os valores de dados.usuarios, um por vez; o vínculo const usuario representa o
           * item atual. O laço monta ou valida cada registro mantendo sua ordem.
           */
          for (/* Define usuario. Recebe o item ou os campos desta iteração. const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando usado. */ const usuario of dados.usuarios) {
            /*
             * Decide este ramo pela expressão !usuario || typeof usuario.id !== "string" ||
             * !usuario.id || typeof usuario.nome !== "string" || typeof usuario.email !== "string"
             * || typeof usuario.cpf !== "string" || !/^\d{11}$/.test(usuario.cpf) ||
             * !Object.prototype.hasOwnProperty.call(PERFIS, u…. A combinação usa curto-circuito: a
             * segunda parte só é avaliada quando necessária.
             */
            if (!usuario || typeof usuario.id !== "string" || !usuario.id ||
                typeof usuario.nome !== "string" || typeof usuario.email !== "string" ||
                typeof usuario.cpf !== "string" || !/^\d{11}$/.test(usuario.cpf) ||
                !Object.prototype.hasOwnProperty.call(PERFIS, usuario.perfil) ||
                !/^[a-f0-9]{64}$/.test(usuario.senhaHash) || ids.has(usuario.id)) {
              /*
               * Interrompe o fluxo normal com um erro com a mensagem o texto "Registro de usuário
               * inválido.", destinada ao tratamento do fluxo; o catch ou a rejeição da promessa
               * leva a falha ao tratamento da interface.
               */
              throw new Error("Registro de usuário inválido.");
            }
            /*
             * Operação: o registro de usuario.id no conjunto, permitindo reconhecer duplicatas.
             */
            ids.add(usuario.id);
          }
          /*
           * Encerra esta execução devolvendo dados.usuarios ao chamador de função imediata.
           */
          return dados.usuarios;
        } finally /* Bloco finally: Libera o temporizador da consulta tanto em sucesso quanto em erro, evitando um cancelamento tardio depois do fim da leitura. */ {
          /*
           * Operação: o cancelamento do temporizador limite, evitando uma execução tardia.
           */
          window.clearTimeout(limite);
        }
      })().catch((erro) => {
        /*
         * Atualiza consultaUsuarios com null; atualiza a promessa compartilhada; null após falha
         * permite nova tentativa.
         */
        consultaUsuarios = null;
        /*
         * Interrompe o fluxo normal com erro; o catch ou a rejeição da promessa leva a falha ao
         * tratamento da interface.
         */
        throw erro;
      });
    }
    /*
     * Encerra esta execução devolvendo consultaUsuarios ao chamador de carregarUsuarios.
     */
    return consultaUsuarios;
  }

  /*
   * Função lerSessao: Lê somente usuarioId da sessão da aba; armazenamento bloqueado, JSON inválido
   * ou formato inesperado resultam em ausência de identificação.
   * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
   * @returns ID da conta em texto ou null.
   */
  function lerSessao() {
    /*
     * Tenta ler ou atualizar o armazenamento do navegador dentro de uma região tratada, pois acesso
     * bloqueado ou JSON salvo inválido podem lançar uma exceção. O catch abaixo define a resposta
     * adequada sem assumir que a gravação ou leitura ocorreu.
     */
    try {
      /*
       * Define sessao. Inicializa com o valor convertido do texto JSON o texto salvo na chave
       * "CHAVE_SESSAO" do armazenamento, ou null quando a chave não existe; conteúdo inválido gera
       * exceção.
       * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
       * quando usado.
       */
      const sessao = JSON.parse(sessionStorage.getItem(CHAVE_SESSAO));
      /*
       * Encerra esta execução devolvendo sessao.usuarioId quando typeof sessao?.usuarioId ===
       * "string", ou null no outro caso ao chamador de lerSessao.
       * ?. evita executar a leitura ou chamada quando a referência opcional está ausente.
       */
      return typeof sessao?.usuarioId === "string" ? sessao.usuarioId : null;
    } /* Trata a exceção sem precisar guardar seu objeto. O tratamento abaixo decide entre informar a falha, permitir nova tentativa ou solicitar identificação, sem considerar a operação anterior como concluída. */ catch {
      /*
       * Encerra esta execução devolvendo null ao chamador de lerSessao.
       */
      return null;
    }
  }

  /*
   * Função solicitarLogin: Monta o endereço do login preservando página, consulta e âncora no
   * parâmetro retorno e acrescenta uma indicação de erro quando recebida.
   *
   * @param erro - falha capturada ou código de falha usado para informar o próximo fluxo.
   * @returns nenhum valor; inicia uma navegação por replace.
   */
  function solicitarLogin(erro) {
    /*
     * Define destino. Inicializa com uma URL resolvida a partir de o texto "login/login.html" e da
     * base raiz, evitando depender da subpasta da página.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const destino = new URL("login/login.html", raiz);
    /*
     * Operação: a definição da chave o texto "retorno" com combinação ou soma de "paginaAtual +
     * location.search" e "location.hash", atualizando o contexto ou o cache.
     */
    destino.searchParams.set("retorno", paginaAtual + location.search + location.hash);
    /*
     * Decide este ramo pela expressão erro. Quando a condição não é atendida, segue a alternativa
     * ou as instruções seguintes.
     */
    if (erro) /* Operação: a definição da chave o texto "erro" com erro, atualizando o contexto ou o cache. */ destino.searchParams.set("erro", erro);
    /*
     * Operação: a navegação para destino.href substituindo a entrada atual do histórico.
     */
    window.location.replace(destino.href);
  }

  /*
   * Função restaurarSessao: Confere o ID salvo contra o JSON atual, recupera nome e perfil e decide
   * entre liberar a página, solicitar login ou negar acesso.
   * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
   * async faz a função devolver uma promessa; await suspende somente esta execução até a operação
   * terminar, permitindo que o navegador continue atendendo a interface.
   * @returns promessa da conclusão da verificação; a interface aguarda esse resultado em pronta.
   */
  async function restaurarSessao() {
    /*
     * Define usuarioId. Inicializa com a chamada de lerSessao; essa função lê somente usuarioId da
     * sessão da aba; armazenamento bloqueado, JSON inválido ou formato inesperado resultam em
     * ausência de identificação..
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const usuarioId = lerSessao();
    /*
     * Decide este ramo pela expressão usuarioId. Quando a condição não é atendida, segue a
     * alternativa ou as instruções seguintes.
     */
    if (usuarioId) {
      /*
       * Tenta ler ou atualizar o armazenamento do navegador dentro de uma região tratada, pois
       * acesso bloqueado ou JSON salvo inválido podem lançar uma exceção. O catch abaixo define a
       * resposta adequada sem assumir que a gravação ou leitura ocorreu.
       */
      try {
        /*
         * Define usuarios. Inicializa com o resultado aguardado de a chamada de carregarUsuarios;
         * essa função compartilha uma consulta a usuarios.json, com limite de oito segundos,
         * validação dos registros e liberação do cache quando há falha..
         * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
         * quando usado.
         */
        const usuarios = await carregarUsuarios();
        /*
         * Define registro. Inicializa com o primeiro registro aprovado pela condição da função
         * recebida, ou undefined se não houver correspondência.
         * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
         * quando usado.
         *
         * Função de retorno de find: Avalia a correspondência de um registro e permite interromper
         * a procura no primeiro resultado.
         *
         * @param usuario - conta atual usada na validação ou procura do identificador.
         * A seta sem bloco devolve implicitamente igualdade de valor e tipo entre usuario.id e
         * usuarioId.
         */
        const registro = usuarios.find((usuario) => usuario.id === usuarioId);
        /*
         * Decide este ramo pela expressão registro. Quando a condição não é atendida, segue a
         * alternativa ou as instruções seguintes.
         */
        if (registro) {
          /*
           * Atualiza usuarioAtual com um objeto com os campos id, nome, perfil; atualiza a
           * identificação validada em memória sem copiar a senha ou confiar em um perfil enviado
           * pelo visitante.
           *
           * Propriedade "id": mantém o identificador da conta validada no estado público de
           * identificação, sem copiar o registro completo.
           *
           * Propriedade "nome": guarda o nome legível da conta ou do perfil, conforme o objeto,
           * para a identificação apresentada na interface.
           *
           * Propriedade "perfil": mantém o perfil obtido do JSON validado, usado para decidir os
           * atalhos e as permissões locais.
           */
          usuarioAtual = { id: registro.id, nome: registro.nome, perfil: registro.perfil };
        } else {
          /*
           * Operação: a remoção da chave CHAVE_SESSAO, descartando essa preferência ou
           * identificação.
           */
          sessionStorage.removeItem(CHAVE_SESSAO);
        }
      } /* Trata a exceção sem precisar guardar seu objeto. O tratamento abaixo decide entre informar a falha, permitir nova tentativa ou solicitar identificação, sem considerar a operação anterior como concluída. */ catch {
        /*
         * Decide este ramo pela expressão permissaoAtual. Quando a condição não é atendida, segue a
         * alternativa ou as instruções seguintes.
         */
        if (permissaoAtual) {
          /*
           * Operação: a chamada de solicitarLogin; essa função monta o endereço do login
           * preservando página, consulta e âncora no parâmetro retorno e acrescenta uma indicação
           * de erro quando recebida..
           */
          solicitarLogin("usuarios");
          /*
           * Encerra antecipadamente esta execução, sem executar o restante do bloco da função.
           */
          return;
        }
      }
    }

    /*
     * Uma página restrita sem conta validada precisa encaminhar ao login preservando o destino
     * solicitado.
     */
    if (permissaoAtual && !usuarioAtual) {
      /*
       * Operação: a chamada de solicitarLogin; essa função monta o endereço do login preservando
       * página, consulta e âncora no parâmetro retorno e acrescenta uma indicação de erro quando
       * recebida..
       */
      solicitarLogin();
      /*
       * Encerra antecipadamente esta execução, sem executar o restante do bloco da função.
       */
      return;
    }
    /*
     * Uma conta identificada ainda pode não possuir a capacidade exigida; nesse caso o fluxo
     * informa a negativa no destino permitido ao perfil.
     */
    if (permissaoAtual && !temPermissao(permissaoAtual)) {
      /*
       * Define destino. Inicializa com uma URL resolvida a partir de a chamada de paginaInicial;
       * essa função escolhe o destino inicial de cada perfil: eventos para administrador,
       * frequência para colaborador e catálogo para usuário comum. e da base raiz, evitando
       * depender da subpasta da página.
       * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
       * quando usado.
       */
      const destino = new URL(paginaInicial(), raiz);
      /*
       * Operação: a definição da chave o texto "acesso" com o texto "negado", atualizando o
       * contexto ou o cache.
       */
      destino.searchParams.set("acesso", "negado");
      /*
       * Operação: a navegação para destino.href substituindo a entrada atual do histórico.
       */
      window.location.replace(destino.href);
      /*
       * Encerra antecipadamente esta execução, sem executar o restante do bloco da função.
       */
      return;
    }
    /*
     * Atualiza document.documentElement.dataset.acesso com o texto "liberado"; publica o estado de
     * verificação que o CSS e os demais scripts consultam.
     */
    document.documentElement.dataset.acesso = "liberado";
  }

  /*
   * Função destinoAposLogin: Aceita o retorno somente dentro da mesma origem e raiz, para uma
   * página conhecida e autorizada; nos demais casos usa o destino inicial do perfil.
   * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
   * @returns URL absoluta de um destino permitido.
   */
  function destinoAposLogin() {
    /*
     * Define retorno. Inicializa com o valor associado à chave o texto "retorno", ou uma ausência
     * quando ela não foi informada.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const retorno = new URLSearchParams(location.search).get("retorno");
    /*
     * Decide este ramo pela expressão retorno. Quando a condição não é atendida, segue a
     * alternativa ou as instruções seguintes.
     */
    if (retorno) {
      /*
       * Agrupa as operações que podem falhar, como consultas, interpretação de dados ou construção
       * de URL, para encaminhar a exceção ao tratamento deste fluxo.
       */
      try {
        /*
         * Define destino. Inicializa com uma URL resolvida a partir de retorno e da base raiz,
         * evitando depender da subpasta da página.
         * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
         * quando usado.
         */
        const destino = new URL(retorno, raiz);
        /*
         * Define pagina. Inicializa com o trecho a partir de raiz.pathname.length, retirando a
         * parte inicial já conhecida.
         * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
         * quando usado.
         */
        const pagina = destino.pathname.slice(raiz.pathname.length);
        /*
         * Limita o retorno à mesma origem e raiz, a uma página restrita conhecida e a uma permissão
         * do perfil, antes de aceitar a URL.
         */
        if (destino.origin === raiz.origin && destino.pathname.startsWith(raiz.pathname) &&
            Object.prototype.hasOwnProperty.call(PAGINAS, pagina) &&
            temPermissao(PAGINAS[pagina])) {
          /*
           * Encerra esta execução devolvendo destino.href ao chamador de destinoAposLogin.
           */
          return destino.href;
        }
      } /* Tolera a falha sem criar outra exceção: o fluxo mantém o padrão em memória ou segue para a alternativa definida após este bloco. A ausência de parâmetro indica que o detalhe do erro não é necessário aqui. */ catch {
      }
    }
    /*
     * Encerra esta execução devolvendo new URL(paginaInicial(), raiz).href ao chamador de
     * destinoAposLogin.
     */
    return new URL(paginaInicial(), raiz).href;
  }

  /*
   * Função calcularHash: Converte a senha exata em bytes UTF-8, calcula SHA-256 com Web Crypto e
   * transforma cada byte em dois dígitos hexadecimais.
   *
   * @param senha - senha digitada sem remover espaços nem alterar maiúsculas, preservando a
   * comparação exata.
   * async faz a função devolver uma promessa; await suspende somente esta execução até a operação
   * terminar, permitindo que o navegador continue atendendo a interface.
   * @returns promessa do resumo hexadecimal comparado a senhaHash do JSON.
   */
  async function calcularHash(senha) {
    /*
     * Verifica a disponibilidade de Web Crypto antes de calcular o resumo; a ausência interrompe o
     * login com uma orientação de execução em localhost ou HTTPS.
     */
    if (!window.crypto?.subtle) {
      /*
       * Interrompe o fluxo normal com um erro com a mensagem o texto "Abra o projeto em
       * http://localhost ou em HTTPS para utilizar o login.", destinada ao tratamento do fluxo; o
       * catch ou a rejeição da promessa leva a falha ao tratamento da interface.
       */
      throw new Error("Abra o projeto em http://localhost ou em HTTPS para utilizar o login.");
    }
    /*
     * Define resumo. Inicializa com o resultado aguardado de a promessa do resumo "\"SHA-256\"" dos
     * bytes "new TextEncoder().encode(senha)", sem armazenar a senha digitada.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const resumo = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(senha));
    /*
     * Encerra esta execução devolvendo os itens reunidos em texto com o separador o texto "" ao
     * chamador de calcularHash.
     *
     * Função de retorno de from: Converte cada byte ou item da coleção no formato desejado pelo
     * resultado.
     *
     * @param byte - valor de um byte do resumo SHA-256 convertido para hexadecimal com dois
     * caracteres.
     * A seta sem bloco devolve implicitamente o texto completado à esquerda até 2 caracteres com o
     * texto "0", preservando dois dígitos por byte.
     */
    return Array.from(new Uint8Array(resumo), (byte) => byte.toString(16).padStart(2, "0")).join("");
  }

  /*
   * Função iniciarLogin: Localiza o formulário apenas na tela de login, informa o contexto do
   * acesso e registra um envio assíncrono sem tentativas concorrentes.
   * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
   * @returns nenhum valor; os eventos registrados executam as tentativas posteriores.
   */
  function iniciarLogin() {
    /*
     * Define formulario. Inicializa com o elemento de id "login-form"; esse ID permite que
     * autenticacao.js intercepte e valide a tentativa de login.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const formulario = document.getElementById("login-form");
    /*
     * Decide este ramo pela expressão !formulario. Quando a condição não é atendida, segue a
     * alternativa ou as instruções seguintes.
     */
    if (!formulario) /* Encerra antecipadamente esta execução, sem executar o restante do bloco da função. */ return;
    /*
     * Define campoUsuario. Inicializa com o elemento de id "usuario"; esse ID associa o label ao
     * campo; o script da página lê seu valor por este ID.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const campoUsuario = document.getElementById("usuario");
    /*
     * Define campoSenha. Inicializa com o elemento de id "senha"; esse ID associa o label à senha e
     * permite sua leitura ou foco pelos scripts da página.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const campoSenha = document.getElementById("senha");
    /*
     * Define mensagem. Inicializa com o elemento de id "login-estado"; esse ID recebe mensagens do
     * login e descreve o resultado do formulário.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const mensagem = document.getElementById("login-estado");
    /*
     * Define botao. Inicializa com o primeiro elemento que corresponde a o texto
     * "[type=\"submit\"]", dentro da região consultada.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const botao = formulario.querySelector('[type="submit"]');
    /*
     * Reserva o estado enviando: trava que evita dois envios de login enquanto a tentativa anterior
     * está pendente. Inicializa com false.
     * let permite atualizar esse valor conforme o usuário interage ou a consulta avança.
     */
    let enviando = false;

    /*
     * Define parametros. Inicializa com um leitor dos parâmetros da consulta location.search.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const parametros = new URLSearchParams(location.search);
    /*
     * Decide este ramo pela expressão parametros.get("erro") === "usuarios". Quando a condição não
     * é atendida, segue a alternativa ou as instruções seguintes.
     */
    if (parametros.get("erro") === "usuarios") {
      /*
       * Atualiza mensagem.textContent com o texto "Não foi possível carregar os usuários. Verifique
       * o servidor e tente novamente."; substitui o conteúdo textual, sem interpretar os valores
       * como HTML.
       */
      mensagem.textContent = "Não foi possível carregar os usuários. Verifique o servidor e tente novamente.";
    } else /* Decide este ramo pela expressão parametros.has("retorno"). Quando a condição não é atendida, segue a alternativa ou as instruções seguintes. */ if (parametros.has("retorno")) {
      /*
       * Atualiza mensagem.textContent com o texto "Entre para acessar a página solicitada.";
       * substitui o conteúdo textual, sem interpretar os valores como HTML.
       */
      mensagem.textContent = "Entre para acessar a página solicitada.";
    }

    /*
     * Operação: o registro do evento "submit": a confirmação do formulário permite validar e tratar
     * os dados antes da navegação nativa.
     *
     * Função de tratamento de evento submit: a confirmação do formulário permite validar e tratar
     * os dados antes da navegação nativa. A função é passada à API agora e executada quando o
     * evento ocorre.
     *
     * @param evento - objeto do evento submit, usado para consultar alvo, tecla, toque ou dados
     * adicionais e controlar a ação padrão.
     * async faz a função devolver uma promessa; await suspende somente esta execução até a operação
     * terminar, permitindo que o navegador continue atendendo a interface.
     * A função de seta captura o escopo externo, permitindo acessar os controles e o estado deste
     * fluxo sem variáveis globais adicionais.
     */
    formulario.addEventListener("submit", async (evento) => {
      /*
       * Operação: o bloqueio da ação padrão deste evento, para o script tratar navegação,
       * formulário ou teclado.
       */
      evento.preventDefault();
      /*
       * Interrompe tentativas concorrentes ou formulários inválidos antes de marcar o envio e
       * consultar os usuários.
       */
      if (enviando || !formulario.reportValidity()) /* Encerra antecipadamente esta execução, sem executar o restante do bloco da função. */ return;
      /*
       * Atualiza enviando com true; controla a trava de concorrência da tentativa de login.
       */
      enviando = true;
      /*
       * Atualiza botao.disabled com true; sincroniza a possibilidade de interação com a
       * disponibilidade da operação.
       */
      botao.disabled = true;
      /*
       * Operação: a atualização do atributo o texto "aria-busy" para o texto "true", conforme o
       * estado da interface.
       */
      formulario.setAttribute("aria-busy", "true");
      /*
       * Atualiza mensagem.textContent com o texto "Verificando acesso..."; substitui o conteúdo
       * textual, sem interpretar os valores como HTML.
       */
      mensagem.textContent = "Verificando acesso...";
      /*
       * Operação: a remoção do atributo o texto "aria-invalid", desfazendo o estado anterior.
       */
      campoUsuario.removeAttribute("aria-invalid");
      /*
       * Operação: a remoção do atributo o texto "aria-invalid", desfazendo o estado anterior.
       */
      campoSenha.removeAttribute("aria-invalid");

      /*
       * Tenta ler ou atualizar o armazenamento do navegador dentro de uma região tratada, pois
       * acesso bloqueado ou JSON salvo inválido podem lançar uma exceção. O catch abaixo define a
       * resposta adequada sem assumir que a gravação ou leitura ocorreu.
       */
      try {
        /*
         * Operação: o resultado aguardado de pronta.
         */
        await pronta;
        /*
         * Define usuarios. Inicializa com o resultado aguardado de a chamada de carregarUsuarios;
         * essa função compartilha uma consulta a usuarios.json, com limite de oito segundos,
         * validação dos registros e liberação do cache quando há falha..
         * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
         * quando usado.
         */
        const usuarios = await carregarUsuarios();
        /*
         * Define identificador: e-mail ou CPF sem espaços nas extremidades e sem distinção de
         * maiúsculas. Inicializa com o texto em minúsculas para comparar sem distinguir maiúsculas.
         * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
         * quando usado.
         */
        const identificador = campoUsuario.value.trim().toLowerCase();
        /*
         * Define cpf: variante do identificador sem pontos, hífen e espaços para comparar onze
         * dígitos. Inicializa com o texto com as ocorrências de a expressão regular /[.\-\s]/g
         * substituídas por o texto "".
         * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
         * quando usado.
         */
        const cpf = identificador.replace(/[.\-\s]/g, "");
        /*
         * Define senhaHash: resumo SHA-256 da senha digitada, comparado ao registro da conta.
         * Inicializa com o resultado aguardado de a chamada de calcularHash; essa função converte a
         * senha exata em bytes UTF-8, calcula SHA-256 com Web Crypto e transforma cada byte em dois
         * dígitos hexadecimais..
         * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
         * quando usado.
         */
        const senhaHash = await calcularHash(campoSenha.value);
        /*
         * Define registro. Inicializa com o primeiro registro aprovado pela condição da função
         * recebida, ou undefined se não houver correspondência.
         * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
         * quando usado.
         *
         * Função de retorno de find: Avalia a correspondência de um registro e permite interromper
         * a procura no primeiro resultado.
         *
         * @param usuario - conta atual usada na validação ou procura do identificador.
         * A seta sem bloco devolve implicitamente (usuario.email.toLowerCase() === identificador ||
         * (/^\d{11}$/.test(cpf) && usuario.cpf === cpf)) && usuario.senhaHash === senhaHash,
         * avaliando a segunda parte somente se a primeira permitir.
         */
        const registro = usuarios.find((usuario) =>
          (usuario.email.toLowerCase() === identificador ||
            (/^\d{11}$/.test(cpf) && usuario.cpf === cpf)) && usuario.senhaHash === senhaHash,
        );

        /*
         * Trata a ausência de conta correspondente sem criar uma sessão ou conceder um perfil ao
         * visitante.
         */
        if (!registro) {
          /*
           * Atualiza mensagem.textContent com o texto "E-mail/CPF ou senha incorretos."; substitui
           * o conteúdo textual, sem interpretar os valores como HTML.
           */
          mensagem.textContent = "E-mail/CPF ou senha incorretos.";
          /*
           * Operação: a atualização do atributo o texto "aria-invalid" para o texto "true",
           * conforme o estado da interface.
           */
          campoUsuario.setAttribute("aria-invalid", "true");
          /*
           * Operação: a atualização do atributo o texto "aria-invalid" para o texto "true",
           * conforme o estado da interface.
           */
          campoSenha.setAttribute("aria-invalid", "true");
          /*
           * Operação: o envio do foco ao campo para permitir edição ou correção imediata.
           */
          campoSenha.focus();
          /*
           * Encerra antecipadamente esta execução, sem executar o restante do bloco da função.
           */
          return;
        }

        /*
         * Tenta ler ou atualizar o armazenamento do navegador dentro de uma região tratada, pois
         * acesso bloqueado ou JSON salvo inválido podem lançar uma exceção. O catch abaixo define a
         * resposta adequada sem assumir que a gravação ou leitura ocorreu.
         */
        try {
          /*
           * Operação: a gravação de a serialização JSON de "{ usuarioId: registro.id }", necessária
           * porque o armazenamento recebe texto na chave CHAVE_SESSAO do armazenamento do
           * navegador.
           *
           * Propriedade "usuarioId": guarda somente o identificador na sessão; nome e perfil são
           * recuperados do JSON na próxima página.
           */
          sessionStorage.setItem(CHAVE_SESSAO, JSON.stringify({ usuarioId: registro.id }));
        } /* Trata a exceção sem precisar guardar seu objeto. O tratamento abaixo decide entre informar a falha, permitir nova tentativa ou solicitar identificação, sem considerar a operação anterior como concluída. */ catch {
          /*
           * Atualiza mensagem.textContent com o texto "Permita o armazenamento nesta aba para
           * manter o login."; substitui o conteúdo textual, sem interpretar os valores como HTML.
           */
          mensagem.textContent = "Permita o armazenamento nesta aba para manter o login.";
          /*
           * Encerra antecipadamente esta execução, sem executar o restante do bloco da função.
           */
          return;
        }
        /*
         * Atualiza usuarioAtual com um objeto com os campos id, nome, perfil; atualiza a
         * identificação validada em memória sem copiar a senha ou confiar em um perfil enviado pelo
         * visitante.
         *
         * Propriedade "id": mantém o identificador da conta validada no estado público de
         * identificação, sem copiar o registro completo.
         *
         * Propriedade "nome": guarda o nome legível da conta ou do perfil, conforme o objeto, para
         * a identificação apresentada na interface.
         *
         * Propriedade "perfil": mantém o perfil obtido do JSON validado, usado para decidir os
         * atalhos e as permissões locais.
         */
        usuarioAtual = { id: registro.id, nome: registro.nome, perfil: registro.perfil };
        /*
         * Atualiza campoSenha.value com o texto ""; sincroniza o valor do campo ou seletor com o
         * registro ou a preferência considerada.
         */
        campoSenha.value = "";
        /*
         * Operação: a navegação para a chamada de destinoAposLogin; essa função aceita o retorno
         * somente dentro da mesma origem e raiz, para uma página conhecida e autorizada; nos demais
         * casos usa o destino inicial do perfil., mantendo a página anterior no histórico.
         */
        window.location.assign(destinoAposLogin());
      } /* Trata a exceção recebida em erro, que permite consultar sua mensagem ou categoria. O tratamento abaixo decide entre informar a falha, permitir nova tentativa ou solicitar identificação, sem considerar a operação anterior como concluída. */ catch (erro) {
        /*
         * Atualiza mensagem.textContent com erro.message quando !window.crypto?.subtle, ou o texto
         * "Não foi possível carregar os usuários. Verifique o servidor e tente novamente." no outro
         * caso; substitui o conteúdo textual, sem interpretar os valores como HTML.
         * ?. evita executar a leitura ou chamada quando a referência opcional está ausente.
         */
        mensagem.textContent = !window.crypto?.subtle
          ? erro.message
          : "Não foi possível carregar os usuários. Verifique o servidor e tente novamente.";
      } finally /* Bloco finally: Restaura a possibilidade de tentar o login e remove o estado de processamento mesmo quando houve erro ou retorno antecipado. */ {
        /*
         * Atualiza enviando com false; controla a trava de concorrência da tentativa de login.
         */
        enviando = false;
        /*
         * Atualiza botao.disabled com false; sincroniza a possibilidade de interação com a
         * disponibilidade da operação.
         */
        botao.disabled = false;
        /*
         * Operação: a remoção do atributo o texto "aria-busy", desfazendo o estado anterior.
         */
        formulario.removeAttribute("aria-busy");
      }
    });
  }

  /*
   * Função atualizarInterface: Aplica os marcadores de visitante, conta e permissão aos elementos
   * já presentes, adapta o painel ao perfil e mantém o contexto do evento.
   *
   * @param conteiner - documento ou fragmento já montado onde os seletores devem atuar. Padrão
   * document: atuar no documento inteiro quando nenhum fragmento é indicado.
   * @returns nenhum valor; modifica a interface dentro do contêiner recebido.
   */
  function atualizarInterface(conteiner = document) {
    /*
     * Operação: a execução de uma função para cada item da coleção, sem produzir uma nova lista.
     *
     * Função de retorno de forEach: Executa as instruções para o item atual; o retorno da função
     * não é usado para formar outra lista.
     *
     * @param elemento - elemento atual da coleção de nós selecionados.
     * A função de seta captura o escopo externo, permitindo acessar os controles e o estado deste
     * fluxo sem variáveis globais adicionais.
     */
    conteiner.querySelectorAll("[data-permissao]").forEach((elemento) => {
      /*
       * Atualiza elemento.hidden com a negação de a chamada de temPermissao; essa função consulta o
       * perfil restaurado e confirma se sua lista contém a permissão pedida; sem conta, retorna
       * falso.; sincroniza a visibilidade com o estado de acesso, carregamento ou quantidade de
       * resultados.
       */
      elemento.hidden = !temPermissao(elemento.dataset.permissao);
    });
    /*
     * Operação: a execução de uma função para cada item da coleção, sem produzir uma nova lista.
     *
     * Função de retorno de forEach: Executa as instruções para o item atual; o retorno da função
     * não é usado para formar outra lista.
     *
     * @param elemento - elemento atual da coleção de nós selecionados.
     * A função de seta captura o escopo externo, permitindo acessar os controles e o estado deste
     * fluxo sem variáveis globais adicionais.
     */
    conteiner.querySelectorAll("[data-visitante]").forEach((elemento) => {
      /*
       * Atualiza elemento.hidden com a conversão explícita do resultado para verdadeiro ou falso;
       * sincroniza a visibilidade com o estado de acesso, carregamento ou quantidade de resultados.
       */
      elemento.hidden = Boolean(usuarioAtual);
    });
    /*
     * Operação: a execução de uma função para cada item da coleção, sem produzir uma nova lista.
     *
     * Função de retorno de forEach: Executa as instruções para o item atual; o retorno da função
     * não é usado para formar outra lista.
     *
     * @param elemento - elemento atual da coleção de nós selecionados.
     * A função de seta captura o escopo externo, permitindo acessar os controles e o estado deste
     * fluxo sem variáveis globais adicionais.
     */
    conteiner.querySelectorAll("[data-autenticado]").forEach((elemento) => {
      /*
       * Atualiza elemento.hidden com a negação de usuarioAtual; sincroniza a visibilidade com o
       * estado de acesso, carregamento ou quantidade de resultados.
       */
      elemento.hidden = !usuarioAtual;
    });

    /*
     * Operação: a execução de uma função para cada item da coleção, sem produzir uma nova lista.
     *
     * Função de retorno de forEach: Executa as instruções para o item atual; o retorno da função
     * não é usado para formar outra lista.
     *
     * @param painel - atalho do painel cuja visibilidade e destino são ajustados conforme o perfil.
     * A função de seta captura o escopo externo, permitindo acessar os controles e o estado deste
     * fluxo sem variáveis globais adicionais.
     */
    conteiner.querySelectorAll("[data-painel-evento]").forEach((painel) => {
      /*
       * Atualiza painel.hidden com a negação de a chamada de temPermissao; essa função consulta o
       * perfil restaurado e confirma se sua lista contém a permissão pedida; sem conta, retorna
       * falso.; sincroniza a visibilidade com o estado de acesso, carregamento ou quantidade de
       * resultados.
       */
      painel.hidden = !temPermissao("frequencia");
      /*
       * Atualiza painel.href com new URL(paginaInicial(), raiz).href; atualiza o destino do link
       * com um endereço resolvido e o contexto selecionado.
       */
      painel.href = new URL(paginaInicial(), raiz).href;
    });
    /*
     * Define conta. Inicializa com o primeiro elemento que corresponde a o texto
     * "[data-conta-usuario]", dentro da região consultada.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const conta = conteiner.querySelector("[data-conta-usuario]");
    /*
     * Decide este ramo pela expressão conta && usuarioAtual. A combinação usa curto-circuito: a
     * segunda parte só é avaliada quando necessária.
     */
    if (conta && usuarioAtual) {
      /*
       * Atualiza conta.title com texto interpolado que combina partes fixas com usuarioAtual.nome,
       * PERFIS[usuarioAtual.perfil].nome; atualiza a dica complementar da interface sem interpretar
       * marcação.
       * A interpolação ${...} combina texto fixo com os valores atuais, sem executar o resultado
       * como HTML.
       */
      conta.title = `${usuarioAtual.nome} — ${PERFIS[usuarioAtual.perfil].nome}`;
    }

    /*
     * Define aviso. Inicializa com o primeiro elemento que corresponde a o texto "#acesso-estado",
     * dentro da região consultada.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const aviso = conteiner.querySelector("#acesso-estado");
    /*
     * Decide este ramo pela expressão aviso && new URLSearchParams(location.search).get("acesso")
     * === "negado". A combinação usa curto-circuito: a segunda parte só é avaliada quando
     * necessária.
     */
    if (aviso && new URLSearchParams(location.search).get("acesso") === "negado") {
      /*
       * Atualiza aviso.textContent com o texto "Seu perfil não tem permissão para acessar a página
       * solicitada."; substitui o conteúdo textual, sem interpretar os valores como HTML.
       */
      aviso.textContent = "Seu perfil não tem permissão para acessar a página solicitada.";
      /*
       * Atualiza aviso.hidden com false; sincroniza a visibilidade com o estado de acesso,
       * carregamento ou quantidade de resultados.
       */
      aviso.hidden = false;
    }

    /*
     * Define titulo. Inicializa com o primeiro elemento que corresponde a o texto
     * "[data-titulo-painel]", dentro da região consultada.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const titulo = conteiner.querySelector("[data-titulo-painel]");
    /*
     * Decide este ramo pela expressão titulo. Quando a condição não é atendida, segue a alternativa
     * ou as instruções seguintes.
     */
    if (titulo) {
      /*
       * Atualiza titulo.textContent com o texto "PAINEL DO COLABORADOR" quando usuarioAtual?.perfil
       * === "colaborador", ou o texto "PROGRAMAÇÃO DO EVENTO" quando usuarioAtual?.perfil ===
       * "usuario", ou o texto "PAINEL DO ORGANIZADOR" no outro caso no outro caso; substitui o
       * conteúdo textual, sem interpretar os valores como HTML.
       * ?. evita executar a leitura ou chamada quando a referência opcional está ausente.
       */
      titulo.textContent = usuarioAtual?.perfil === "colaborador"
        ? "PAINEL DO COLABORADOR" : usuarioAtual?.perfil === "usuario"
          ? "PROGRAMAÇÃO DO EVENTO" : "PAINEL DO ORGANIZADOR";
    }
    /*
     * Operação: o resultado de window.EASEventos?.preservarContexto("conteiner").
     * ?. evita executar a leitura ou chamada quando a referência opcional está ausente.
     */
    window.EASEventos?.preservarContexto(conteiner);
  }

  /*
   * Define pronta: promessa da verificação inicial de sessão que os componentes devem aguardar.
   * Inicializa com a chamada de restaurarSessao; essa função confere o ID salvo contra o JSON
   * atual, recupera nome e perfil e decide entre liberar a página, solicitar login ou negar
   * acesso..
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const pronta = restaurarSessao();
  /*
   * Atualiza window.EASAutenticacao com um objeto com propriedades diretas congeladas; objetos e
   * listas internos não são congelados automaticamente; mantém esse estado ou resultado disponível
   * às próximas instruções do mesmo fluxo.
   *
   * Propriedade "pronta": associa a chave à referência de mesmo nome, permitindo escolher o
   * controlador ou compartilhar a operação sem executá-la agora.
   *
   * Propriedade temPermissao: publica a referência da função na API compartilhada, sem executá-la
   * neste ponto. Consulta o perfil restaurado e confirma se sua lista contém a permissão pedida;
   * sem conta, retorna falso.
   *
   * Propriedade atualizarInterface: publica a referência da função na API compartilhada, sem
   * executá-la neste ponto. Aplica os marcadores de visitante, conta e permissão aos elementos já
   * presentes, adapta o painel ao perfil e mantém o contexto do evento.
   */
  window.EASAutenticacao = Object.freeze({ pronta, temPermissao, atualizarInterface });

  /*
   * Operação: o registro do evento "DOMContentLoaded": o HTML já foi construído e os elementos
   * podem ser consultados.
   *
   * Função de tratamento de evento DOMContentLoaded: o HTML já foi construído e os elementos podem
   * ser consultados. A função é passada à API agora e executada quando o evento ocorre.
   * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
   * A função de seta captura o escopo externo, permitindo acessar os controles e o estado deste
   * fluxo sem variáveis globais adicionais.
   */
  document.addEventListener("DOMContentLoaded", () => {
    /*
     * Operação: a chamada de iniciarLogin; essa função localiza o formulário apenas na tela de
     * login, informa o contexto do acesso e registra um envio assíncrono sem tentativas
     * concorrentes..
     */
    iniciarLogin();
    /*
     * Operação: a continuação executada quando a promessa anterior resolve, usando a função de
     * retorno ou tratamento descrita junto de seus parâmetros.
     *
     * Função de retorno de then: Executa a continuação apenas depois que a promessa anterior
     * estiver resolvida.
     * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
     * A seta sem bloco devolve implicitamente a chamada de atualizarInterface; essa função aplica
     * os marcadores de visitante, conta e permissão aos elementos já presentes, adapta o painel ao
     * perfil e mantém o contexto do evento..
     */
    pronta.then(() => atualizarInterface());
  });

  /*
   * Operação: o registro do evento "click": uma ativação por ponteiro ou teclado executa a ação do
   * controle.
   *
   * Função de tratamento de evento click: uma ativação por ponteiro ou teclado executa a ação do
   * controle. A função é passada à API agora e executada quando o evento ocorre.
   *
   * @param evento - objeto do evento click, usado para consultar alvo, tecla, toque ou dados
   * adicionais e controlar a ação padrão.
   * A função de seta captura o escopo externo, permitindo acessar os controles e o estado deste
   * fluxo sem variáveis globais adicionais.
   */
  document.addEventListener("click", (evento) => {
    /*
     * Decide este ramo pela expressão !evento.target.closest?.("[data-sair]"). Quando a condição
     * não é atendida, segue a alternativa ou as instruções seguintes.
     */
    if (!evento.target.closest?.("[data-sair]")) /* Encerra antecipadamente esta execução, sem executar o restante do bloco da função. */ return;
    /*
     * Operação: o bloqueio da ação padrão deste evento, para o script tratar navegação, formulário
     * ou teclado.
     */
    evento.preventDefault();
    /*
     * Tenta ler ou atualizar o armazenamento do navegador dentro de uma região tratada, pois acesso
     * bloqueado ou JSON salvo inválido podem lançar uma exceção. O catch abaixo define a resposta
     * adequada sem assumir que a gravação ou leitura ocorreu.
     */
    try {
      /*
       * Operação: a remoção da chave CHAVE_SESSAO, descartando essa preferência ou identificação.
       */
      sessionStorage.removeItem(CHAVE_SESSAO);
    } /* Tolera a falha sem criar outra exceção: o fluxo mantém o padrão em memória ou segue para a alternativa definida após este bloco. A ausência de parâmetro indica que o detalhe do erro não é necessário aqui. */ catch {
    }
    /*
     * Atualiza usuarioAtual com null; atualiza a identificação validada em memória sem copiar a
     * senha ou confiar em um perfil enviado pelo visitante.
     */
    usuarioAtual = null;
    /*
     * Operação: a navegação para new URL("login/login.html", raiz).href substituindo a entrada
     * atual do histórico.
     */
    window.location.replace(new URL("login/login.html", raiz).href);
  });

  /*
   * Operação: o registro do evento "pageshow": a página volta a ser apresentada, inclusive ao
   * retornar pelo histórico.
   *
   * Função de tratamento de evento pageshow: a página volta a ser apresentada, inclusive ao
   * retornar pelo histórico. A função é passada à API agora e executada quando o evento ocorre.
   *
   * @param evento - objeto do evento pageshow, usado para consultar alvo, tecla, toque ou dados
   * adicionais e controlar a ação padrão.
   * A função de seta captura o escopo externo, permitindo acessar os controles e o estado deste
   * fluxo sem variáveis globais adicionais.
   */
  window.addEventListener("pageshow", (evento) => {
    /*
     * Detecta restauração da página pelo cache de navegação; a verificação é repetida para não
     * reutilizar uma identificação desatualizada.
     */
    if (evento.persisted) {
      /*
       * Decide este ramo pela expressão permissaoAtual. Quando a condição não é atendida, segue a
       * alternativa ou as instruções seguintes.
       */
      if (permissaoAtual) /* Atualiza document.documentElement.dataset.acesso com o texto "verificando"; publica o estado de verificação que o CSS e os demais scripts consultam. */ document.documentElement.dataset.acesso = "verificando";
      /*
       * Operação: o recarregamento da página para repetir a validação de acesso após restauração
       * pelo histórico.
       */
      window.location.reload();
    }
  });
})();
