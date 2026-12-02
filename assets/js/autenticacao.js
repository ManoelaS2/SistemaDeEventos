/*
 * LOGIN E PERMISSÕES DO PROTÓTIPO
 *
 * Responsabilidades: consultar as três contas em assets/dados/usuarios.json, validar
 * o formulário de login, restaurar a identificação da aba, conferir a página aberta
 * e atualizar os atalhos dos fragmentos carregados por componente.js e paineladm.js.
 * A sequência é: ler usuarioId da sessão, localizar o registro no JSON, obter seu
 * perfil e comparar as permissões desse perfil com a exigência da página atual.
 *
 * Este arquivo é executado no head, antes da construção do body. Funções que leem
 * campos aguardam DOMContentLoaded; os componentes aguardam a promessa pronta.
 * A função imediata mantém constantes e estado privados, expondo somente a API
 * window.EASAutenticacao necessária à integração com os demais scripts.
 *
 * A sessão guarda somente o ID na aba atual. Cadastro, edição de conta, recuperação
 * de senha, inscrições e a lista informativa do popup não modificam os registros
 * deste arquivo JSON e não atribuem um perfil escolhido pelo visitante.
 *
 * Esta implementação didática funciona no navegador. O JSON e o JavaScript são
 * públicos; para proteger dados reais, autenticação e autorização devem ocorrer
 * em um servidor. O hash SHA-256 evita guardar a senha legível no arquivo de exemplo,
 * mas não substitui armazenamento de senhas e validação adequados em um servidor.
 */
(() => {
  // O modo estrito transforma alguns usos incorretos, como atribuições sem declaração, em erros.
  "use strict";

  /*
   * Mapa dos perfis reconhecidos. nome identifica a conta no título acessível do link;
   * permissoes contém as chaves usadas em PAGINAS e nos atributos data-permissao.
   * A herança é explícita: todos possuem usuario, o administrador possui os quatro
   * acessos e o colaborador recebe somente frequencia e credenciamento como adicionais.
   * Object.freeze impede substituir as entradas do mapa; não congela profundamente
   * os arrays internos, que são mantidos privados e não são modificados pelo script.
   */
  const PERFIS = Object.freeze({
    usuario: { nome: "Usuário comum", permissoes: ["usuario"] },
    administrador: {
      nome: "Administrador de evento",
      permissoes: ["usuario", "eventos", "frequencia", "credenciamento"],
    },
    colaborador: {
      nome: "Colaborador de evento",
      permissoes: ["usuario", "frequencia", "credenciamento"],
    },
  });

  /*
   * Mapa de autorização das telas existentes, usado também no acesso direto pela URL.
   * A chave é o caminho do HTML a partir da raiz do projeto e o valor é uma permissão do mapa PERFIS.
   * Páginas ausentes deste mapa, como login, cadastro e informações, são públicas.
   * editar-atividade-evento.html edita a inscrição do participante e por isso exige
   * usuario; a administração do evento exige eventos. A programação é uma consulta
   * disponível aos três perfis, mesmo usando o mesmo fragmento de menu do organizador.
   */
  const PAGINAS = Object.freeze({
    "meus-eventos.html": "usuario",
    "inscricao-atividade-evento.html": "usuario",
    "editar-atividade-evento.html": "usuario",
    "gerenciamento-conta.html": "usuario",
    "certificados.html": "usuario",
    "ADM/programacao-evento.html": "usuario",
    "ADM/criar-evento.html": "eventos",
    "ADM/gerenciamento-evento.html": "eventos",
    "ADM/gerenciamento-equipe.html": "eventos",
    "ADM/adicionar-atividade.html": "eventos",
    "ADM/cadastrar-palestrante.html": "eventos",
    "ADM/frequencia.html": "frequencia",
    "ADM/credenciamento.html": "credenciamento",
  });

  /*
   * Identifica a entrada da sessão sem compartilhar a chave com tema ou localização.
   * Seu valor serializado tem apenas o formato {"usuarioId":"usuario-1"}; não há
   * senha, CPF, perfil ou lista de permissões armazenados na sessão desta aplicação.
   */
  const CHAVE_SESSAO = "eas-sessao";
  // A localização deste script mantém a mesma raiz nas páginas públicas, em ADM e em login.
  const raiz = new URL("../../", document.currentScript.src);
  // Preserva a subpasta do HTML para conferir permissões e retornar à página após o login.
  const paginaAtual = window.location.pathname.slice(raiz.pathname.length) || "index.html";
  // undefined significa página pública; uma chave de permissão ativa a verificação de acesso.
  const permissaoAtual = PAGINAS[paginaAtual];
  // Depois da validação, contém somente id, nome e perfil; null representa um visitante.
  let usuarioAtual = null;
  // Compartilha a Promise de leitura do JSON entre restauração e envio do login nesta página.
  let consultaUsuarios = null;

  /*
   * O atributo é aplicado antes do body. base.css usa visibility: hidden enquanto
   * a consulta está em andamento; restaurarSessao libera a tela ou inicia uma navegação.
   * Isto controla a apresentação da interface e não impede baixar o HTML de um site estático.
   */
  if (permissaoAtual) document.documentElement.dataset.acesso = "verificando";

  /**
   * Verifica uma chave de acesso usando o perfil localizado no JSON.
   * @param {string} permissao Chave como usuario, eventos, frequencia ou credenciamento.
   * @returns {boolean} false para visitante ou permissão ausente; true quando o perfil a possui.
   * Boolean normaliza o resultado do curto-circuito: sem usuário, a expressão não deve retornar null.
   * O perfil em usuarioAtual já passou pela validação de carregarUsuarios antes desta consulta.
   */
  function temPermissao(permissao) {
    return Boolean(usuarioAtual && PERFIS[usuarioAtual.perfil].permissoes.includes(permissao));
  }

  /**
   * Escolhe o destino padrão após o login ou após uma tentativa de acesso sem permissão.
   * @returns {string} Nome relativo de uma página existente: gerência, frequência ou home.
   * O encadeamento opcional permite consultar a função também sem um usuário restaurado.
   * Não navega por si só; o chamador constrói a URL e decide entre assign e replace.
   */
  function paginaInicial() {
    if (usuarioAtual?.perfil === "administrador") return "ADM/gerenciamento-evento.html";
    if (usuarioAtual?.perfil === "colaborador") return "ADM/frequencia.html";
    return "index.html";
  }

  /**
   * Lê e valida a lista de contas demonstrativas, sem escrever no arquivo JSON.
   * @returns {Promise<Array<Object>>} Lista com os campos do JSON, incluindo senhaHash para comparar.
   * A Promise é reutilizada nesta página, inclusive se dois fluxos pedirem os dados juntos.
   * Em falha HTTP, JSON inválido, registro inválido ou cancelamento, a operação rejeita
   * e a referência é limpa para permitir uma nova tentativa. A leitura limita-se a 8 segundos.
   */
  async function carregarUsuarios() {
    if (!consultaUsuarios) {
      // A função assíncrona imediata reúne a consulta, a validação e a limpeza do temporizador.
      consultaUsuarios = (async () => {
        // O mesmo signal conecta o temporizador à requisição; abort cancela uma leitura demorada.
        const controle = new AbortController();
        const limite = window.setTimeout(() => controle.abort(), 8000);
        try {
          // no-store pede uma leitura atualizada do arquivo; ao navegar, mudanças de perfil são relidas.
          const resposta = await fetch(new URL("assets/dados/usuarios.json", raiz), {
            cache: "no-store",
            signal: controle.signal,
          });
          // fetch resolve respostas 404/500; ok é conferido antes de tentar interpretar o corpo.
          if (!resposta.ok) throw new Error("Falha ao carregar os usuários.");
          // json converte o texto em objetos; um arquivo com comentários ou sintaxe inválida rejeita.
          const dados = await resposta.json();
          // Set registra IDs já vistos e permite recusar duas contas com a mesma identificação.
          const ids = new Set();

          // O contrato exige um objeto com usuarios como array não vazio, não um array solto na raiz.
          if (!Array.isArray(dados.usuarios) || !dados.usuarios.length) {
            throw new Error("Arquivo de usuários inválido.");
          }
          /*
           * Confere cada conta antes de usar PERFIS[perfil]: id textual não vazio, nome/e-mail
           * textuais, CPF com 11 dígitos, perfil próprio do mapa e hash hexadecimal de 64 posições.
           * hasOwnProperty evita aceitar nomes herdados, como constructor, como se fossem perfis.
           * Esta checagem verifica o formato do CPF, não seus dígitos verificadores.
           */
          for (const usuario of dados.usuarios) {
            if (!usuario || typeof usuario.id !== "string" || !usuario.id ||
                typeof usuario.nome !== "string" || typeof usuario.email !== "string" ||
                typeof usuario.cpf !== "string" || !/^\d{11}$/.test(usuario.cpf) ||
                !Object.prototype.hasOwnProperty.call(PERFIS, usuario.perfil) ||
                !/^[a-f0-9]{64}$/.test(usuario.senhaHash) || ids.has(usuario.id)) {
              throw new Error("Registro de usuário inválido.");
            }
            // Somente o registro válido reserva o ID para a próxima passagem do laço.
            ids.add(usuario.id);
          }
          return dados.usuarios;
        } finally {
          // O limite deixa de ser necessário após sucesso ou erro; evita um abort tardio sem uso.
          window.clearTimeout(limite);
        }
      })().catch((erro) => {
        // Não mantém uma Promise rejeitada em cache, pois isso impediria repetir o login após falha.
        consultaUsuarios = null;
        throw erro;
      });
    }
    // Tanto chamadas simultâneas quanto chamadas posteriores aguardam a mesma consulta validada.
    return consultaUsuarios;
  }

  /**
   * Extrai somente a identificação salva nesta aba.
   * @returns {string|null} usuarioId textual, ou null quando ausente, ilegível ou indisponível.
   * JSON.parse(null) resulta em null; ?. evita acessar usuarioId nesse caso.
   * Um ID lido ainda precisa existir no arquivo de contas, verificado por restaurarSessao.
   * Campos extras de perfil ou permissões na sessão não são usados. O ID não é uma
   * assinatura confiável: neste protótipo, alguém com controle do navegador pode adulterá-lo.
   */
  function lerSessao() {
    try {
      const sessao = JSON.parse(sessionStorage.getItem(CHAVE_SESSAO));
      return typeof sessao?.usuarioId === "string" ? sessao.usuarioId : null;
    } catch {
      // Abrange tanto JSON malformado quanto bloqueio de acesso ao sessionStorage pelo navegador.
      return null;
    }
  }

  /**
   * Encaminha uma visita sem acesso ao formulário de entrada, preservando seu destino.
   * @param {string} [erro] Código opcional; usuarios indica falha na leitura das contas.
   * searchParams codifica o retorno, incluindo consulta e fragmento, sem concatenar uma URL à mão.
   * replace substitui a entrada atual no histórico para evitar voltar imediatamente ao bloqueio.
   * O parâmetro retorno é apenas uma intenção; destinoAposLogin ainda confere se pode utilizá-lo.
   */
  function solicitarLogin(erro) {
    const destino = new URL("login/login.html", raiz);
    destino.searchParams.set("retorno", paginaAtual + location.search + location.hash);
    if (erro) destino.searchParams.set("erro", erro);
    window.location.replace(destino.href);
  }

  /**
   * Reconstrói a identificação da interface e decide se a página atual pode ser apresentada.
   * @returns {Promise<void>} Resolve depois da decisão; um redirecionamento pode já estar iniciado.
   * Sua Promise será publicada como pronta. Usuário sem sessão vai ao login em uma tela restrita;
   * conta autenticada sem a permissão volta à área de seu perfil com acesso=negado.
   * Nas páginas públicas, uma falha na leitura das contas mantém a interface como visitante.
   */
  async function restaurarSessao() {
    const usuarioId = lerSessao();
    if (usuarioId) {
      try {
        const usuarios = await carregarUsuarios();
        // find aceita apenas um ID que esteja na lista atual; não lê o perfil salvo por terceiros na aba.
        const registro = usuarios.find((usuario) => usuario.id === usuarioId);
        if (registro) {
          // Copia somente os dados de apresentação/autorização; não coloca senhaHash no estado público.
          usuarioAtual = { id: registro.id, nome: registro.nome, perfil: registro.perfil };
        } else {
          // A conta removida ou com ID trocado no arquivo não pode continuar identificada nesta aba.
          sessionStorage.removeItem(CHAVE_SESSAO);
        }
      } catch {
        // Sem validar o registro, uma área restrita não é liberada; o login exibirá a falha de leitura.
        if (permissaoAtual) {
          solicitarLogin("usuarios");
          return;
        }
      }
    }

    // A primeira condição trata ausência de autenticação; a segunda trata falta de autorização.
    if (permissaoAtual && !usuarioAtual) {
      solicitarLogin();
      return;
    }
    if (permissaoAtual && !temPermissao(permissaoAtual)) {
      const destino = new URL(paginaInicial(), raiz);
      destino.searchParams.set("acesso", "negado");
      // O aviso será apresentado pelo cabeçalho compartilhado da página de destino.
      window.location.replace(destino.href);
      return;
    }
    // Retira a ocultação aplicada por base.css apenas após concluir a decisão de acesso.
    document.documentElement.dataset.acesso = "liberado";
  }

  /**
   * Resolve o endereço usado depois de autenticar a conta.
   * @returns {string} URL absoluta autorizada ou URL da página inicial do perfil.
   * O retorno precisa ter a mesma origem, estar na pasta do projeto, corresponder exatamente
   * a uma chave de PAGINAS e exigir uma permissão do usuário. A lista limita os destinos;
   * um nome com subpastas ou prefixo parecido não basta para passar pela checagem.
   * Consulta e fragmento do retorno aceito são preservados para retomar o contexto da visita.
   */
  function destinoAposLogin() {
    const retorno = new URLSearchParams(location.search).get("retorno");
    if (retorno) {
      try {
        const destino = new URL(retorno, raiz);
        // A parte relativa é comparada ao nome completo do HTML conhecido, não apenas ao último segmento.
        const pagina = destino.pathname.slice(raiz.pathname.length);
        if (destino.origin === raiz.origin && destino.pathname.startsWith(raiz.pathname) &&
            Object.prototype.hasOwnProperty.call(PAGINAS, pagina) &&
            temPermissao(PAGINAS[pagina])) {
          return destino.href;
        }
      } catch {
        // Um endereço que o construtor URL não consiga interpretar segue para o destino padrão abaixo.
      }
    }
    return new URL(paginaInicial(), raiz).href;
  }

  /**
   * Calcula o resumo da senha com o mesmo formato salvo em senhaHash nas contas de exemplo.
   * @param {string} senha Valor exato do campo; espaços e diferenças de caixa são significativos.
   * @returns {Promise<string>} SHA-256 com 64 caracteres hexadecimais em letras minúsculas.
   * TextEncoder gera bytes UTF-8; digest retorna ArrayBuffer; cada byte vira dois caracteres hex.
   * Não criptografa a senha de forma reversível e não altera o JSON. Este hash simples é didático
   * e não substitui uma função de armazenamento de senhas apropriada em um servidor.
   */
  async function calcularHash(senha) {
    if (!window.crypto?.subtle) {
      // Web Crypto depende de um contexto seguro; localhost é aceito para a demonstração local.
      throw new Error("Abra o projeto em http://localhost ou em HTTPS para utilizar o login.");
    }
    const resumo = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(senha));
    return Array.from(new Uint8Array(resumo), (byte) => byte.toString(16).padStart(2, "0")).join("");
  }

  /**
   * Conecta os campos da tela de entrada e registra um único fluxo de submit.
   * É chamada em DOMContentLoaded. Se #login-form não existir, retorna sem buscar contas
   * ou registrar um listener nos formulários de cadastro, recuperação ou gerenciamento de conta.
   * Efeitos do envio: mensagem acessível, bloqueio temporário do botão, comparação das credenciais,
   * gravação do ID em sessionStorage e navegação apenas quando os dados forem aceitos.
   */
  function iniciarLogin() {
    const formulario = document.getElementById("login-form");
    // Todas as páginas importam este script, mas somente login.html fornece os campos usados abaixo.
    if (!formulario) return;
    // IDs correspondem aos labels do HTML; preservá-los mantém o vínculo com o controle de mostrar senha.
    const campoUsuario = document.getElementById("usuario");
    const campoSenha = document.getElementById("senha");
    // role=status e aria-live no HTML anunciam o texto sem obrigar o usuário a mover o foco.
    const mensagem = document.getElementById("login-estado");
    const botao = formulario.querySelector('[type="submit"]');
    // Protege contra dois submits enquanto o fetch, o hash ou a gravação ainda estão em andamento.
    let enviando = false;

    /*
     * Mensagem inicial para quem chegou após um bloqueio. O código de falha tem prioridade
     * sobre retorno: falhar ao ler o JSON exige explicar a consulta, não apenas pedir credenciais.
     */
    const parametros = new URLSearchParams(location.search);
    if (parametros.get("erro") === "usuarios") {
      mensagem.textContent = "Não foi possível carregar os usuários. Verifique o servidor e tente novamente.";
    } else if (parametros.has("retorno")) {
      mensagem.textContent = "Entre para acessar a página solicitada.";
    }

    formulario.addEventListener("submit", async (evento) => {
      // Intercepta antes de qualquer espera, para nunca incluir credenciais na URL.
      evento.preventDefault();
      // Mantém as restrições required do HTML e não inicia uma segunda tentativa concorrente.
      if (enviando || !formulario.reportValidity()) return;
      enviando = true;
      botao.disabled = true;
      // aria-busy informa o processamento; os indicadores de erro anteriores deixam de valer na tentativa.
      formulario.setAttribute("aria-busy", "true");
      mensagem.textContent = "Verificando acesso...";
      campoUsuario.removeAttribute("aria-invalid");
      campoSenha.removeAttribute("aria-invalid");

      try {
        // Evita disputar usuarioAtual com uma restauração ainda pendente ao trocar de conta no login.
        await pronta;
        const usuarios = await carregarUsuarios();
        // E-mail ignora caixa e espaços nas pontas. A variável cpf também remove ponto, hífen e espaços.
        const identificador = campoUsuario.value.trim().toLowerCase();
        const cpf = identificador.replace(/[.\-\s]/g, "");
        // A senha permanece exata: não aplica trim ou conversão de maiúsculas ao valor informado.
        const senhaHash = await calcularHash(campoSenha.value);
        // A mesma conta precisa satisfazer um identificador (e-mail ou CPF) e o hash da senha.
        const registro = usuarios.find((usuario) =>
          (usuario.email.toLowerCase() === identificador ||
            (/^\d{11}$/.test(cpf) && usuario.cpf === cpf)) && usuario.senhaHash === senhaHash,
        );

        /*
         * Usa uma mensagem única para e-mail/CPF desconhecido ou senha diferente. aria-invalid
         * marca o conjunto de credenciais como incorreto; focar a senha facilita tentar novamente.
         * O return ainda executa finally e, por isso, não deixa o botão permanentemente bloqueado.
         */
        if (!registro) {
          mensagem.textContent = "E-mail/CPF ou senha incorretos.";
          campoUsuario.setAttribute("aria-invalid", "true");
          campoSenha.setAttribute("aria-invalid", "true");
          campoSenha.focus();
          return;
        }

        /*
         * sessionStorage armazena strings; JSON.stringify serializa apenas a identificação.
         * A gravação precisa funcionar antes de navegar, pois a próxima página restaura esse ID.
         * Uma política do navegador pode recusar armazenamento e deve produzir uma mensagem visível.
         */
        try {
          sessionStorage.setItem(CHAVE_SESSAO, JSON.stringify({ usuarioId: registro.id }));
        } catch {
          mensagem.textContent = "Permita o armazenamento nesta aba para manter o login.";
          return;
        }
        // O estado em memória passa a usar o perfil validado; a senha é limpa antes da navegação.
        usuarioAtual = { id: registro.id, nome: registro.nome, perfil: registro.perfil };
        campoSenha.value = "";
        // assign permite voltar à tela de entrada; o destino já foi limitado pela checagem do retorno.
        window.location.assign(destinoAposLogin());
      } catch (erro) {
        // Diferencia indisponibilidade de Web Crypto de falhas na consulta ou no formato do JSON.
        mensagem.textContent = !window.crypto?.subtle
          ? erro.message
          : "Não foi possível carregar os usuários. Verifique o servidor e tente novamente.";
      } finally {
        // Executa em sucesso, exceção ou return: restaura o botão e remove o estado acessível de espera.
        enviando = false;
        botao.disabled = false;
        formulario.removeAttribute("aria-busy");
      }
    });
  }

  /**
   * Ajusta a apresentação de um documento ou de um fragmento após restaurar a sessão.
   * @param {Document|Element} [conteiner=document] Raiz em que serão procurados os controles.
   * data-permissao exige uma chave do mapa; data-visitante e data-autenticado separam
   * navegação sem/com sessão; hidden retira os controles não liberados do layout e do teclado.
   * Também atualiza o atalho do painel, a identificação da conta, o aviso e o título lateral.
   * Não remove elementos do DOM, não altera registros e não substitui a checagem da página.
   */
  function atualizarInterface(conteiner = document) {
    // O valor do atributo é a mesma chave usada em PERFIS, inclusive quando o marcador está em um ul.
    conteiner.querySelectorAll("[data-permissao]").forEach((elemento) => {
      elemento.hidden = !temPermissao(elemento.dataset.permissao);
    });
    // Links de entrada/cadastro aparecem apenas quando não há uma conta restaurada nesta página.
    conteiner.querySelectorAll("[data-visitante]").forEach((elemento) => {
      elemento.hidden = Boolean(usuarioAtual);
    });
    // Minha conta e Sair dependem de sessão, mas não de uma permissão administrativa específica.
    conteiner.querySelectorAll("[data-autenticado]").forEach((elemento) => {
      elemento.hidden = !usuarioAtual;
    });

    /*
     * Os dois perfis de operação têm frequencia; por isso essa chave decide a presença do atalho.
     * O href é substituído pelo destino de cada perfil: gerência para administrador e frequência
     * para colaborador. O usuário comum recebe o elemento oculto, sem um novo painel criado.
     */
    // Cabeçalho e trilha administrativa podem conter o mesmo atalho por perfil.
    conteiner.querySelectorAll("[data-painel-evento]").forEach((painel) => {
      painel.hidden = !temPermissao("frequencia");
      painel.href = new URL(paginaInicial(), raiz).href;
    });
    // title complementa Minha conta com nome e perfil; atribuição textual não interpreta HTML do JSON.
    const conta = conteiner.querySelector("[data-conta-usuario]");
    if (conta && usuarioAtual) {
      conta.title = `${usuarioAtual.nome} — ${PERFIS[usuarioAtual.perfil].nome}`;
    }

    /*
     * A página de destino recebe acesso=negado após uma recusa de autorização. Só então
     * a região inicialmente vazia/oculta do cabeçalho ganha texto e aparece como status acessível.
     */
    const aviso = conteiner.querySelector("#acesso-estado");
    if (aviso && new URLSearchParams(location.search).get("acesso") === "negado") {
      aviso.textContent = "Seu perfil não tem permissão para acessar a página solicitada.";
      aviso.hidden = false;
    }

    // O marcador data-titulo-painel mantém um único fragmento com um título adequado a cada contexto.
    const titulo = conteiner.querySelector("[data-titulo-painel]");
    if (titulo) {
      titulo.textContent = usuarioAtual?.perfil === "colaborador"
        ? "PAINEL DO COLABORADOR" : usuarioAtual?.perfil === "usuario"
          ? "PROGRAMAÇÃO DO EVENTO" : "PAINEL DO ORGANIZADOR";
    }
    // Mantém o evento selecionado nos links dos fragmentos, inclusive após ajustar o painel por perfil.
    window.EASEventos?.preservarContexto(conteiner);
  }

  /*
   * Inicia a restauração uma vez e publica somente a integração usada pelos componentes.
   * pronta é Promise<void>, não um indicador booleano de autorização: aguardar sua conclusão
   * garante que a decisão foi tomada, e atualizarInterface consulta o estado privado resultante.
   * Object.freeze impede trocar os membros desta API; dados completos das contas não são expostos nela.
   */
  const pronta = restaurarSessao();
  window.EASAutenticacao = Object.freeze({ pronta, temPermissao, atualizarInterface });

  /*
   * O evento garante a presença dos campos estáticos. O cabeçalho/painel podem chegar depois
   * por fetch; seus carregadores também chamam atualizarInterface para tratar os novos elementos.
   * O .then permite atualizar o documento somente após a restauração em andamento terminar.
   */
  document.addEventListener("DOMContentLoaded", () => {
    iniciarLogin();
    pronta.then(() => atualizarInterface());
  });

  /*
   * Delegação: um listener no documento encontra data-sair mesmo se o link veio de um fetch.
   * closest também reconhece cliques no ícone ou texto interno; o encadeamento opcional ignora
   * alvos sem esse método. A sessão de tema/localização e o arquivo JSON permanecem intactos.
   */
  document.addEventListener("click", (evento) => {
    if (!evento.target.closest?.("[data-sair]")) return;
    // O logout usa replace em vez da navegação padrão do href, após tentar remover a sessão da aba.
    evento.preventDefault();
    try {
      sessionStorage.removeItem(CHAVE_SESSAO);
    } catch {
      // Sem armazenamento disponível, a próxima página também não restaura a sessão.
    }
    usuarioAtual = null;
    window.location.replace(new URL("login/login.html", raiz).href);
  });

  /*
   * persisted identifica uma página restaurada pelo cache de navegação do navegador (bfcache).
   * Essa cópia poderia mostrar o usuário de antes de Sair. Recarregar executa novamente a leitura
   * da sessão e a autorização; em tela restrita, a ocultação visual volta antes do recarregamento.
   * Uma abertura normal não satisfaz a condição e não provoca ciclos de reload.
   */
  window.addEventListener("pageshow", (evento) => {
    if (evento.persisted) {
      if (permissaoAtual) document.documentElement.dataset.acesso = "verificando";
      window.location.reload();
    }
  });
})();
