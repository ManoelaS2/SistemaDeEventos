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

/* Inicializa a autenticação e expõe sua API, mantendo o estado privado. A conta e as regras ficam no escopo
   da função; os demais scripts acessam window.EASAutenticacao para aguardar a sessão e consultar permissões.
   Executada uma vez ao carregar este script. */
(() => {
  "use strict";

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

  const CHAVE_SESSAO = "eas-sessao";
  const raiz = new URL("../../", document.currentScript.src);
  const paginaAtual = window.location.pathname.slice(raiz.pathname.length) || "index.html";
  const permissaoAtual = PAGINAS[paginaAtual];
  let usuarioAtual = null;
  let consultaUsuarios = null;

  /* O CSS oculta a página restrita enquanto a sessão e as permissões ainda estão sendo verificadas. */
  if (permissaoAtual) document.documentElement.dataset.acesso = "verificando";

  /* Informa se o perfil atual possui a permissão solicitada. Recebe o nome da permissão e só retorna true
     quando existe uma conta ativa cujo perfil inclui esse acesso. Usada ao validar páginas e mostrar os
     atalhos autorizados. */
  function temPermissao(permissao) {
    return Boolean(usuarioAtual && PERFIS[usuarioAtual.perfil].permissoes.includes(permissao));
  }

  /* Retorna a página inicial adequada ao perfil. Administradores seguem para eventos cadastrados,
     colaboradores para frequência e os demais para index.html. Usada após o login e quando o acesso a uma
     tela é negado. */
  function paginaInicial() {
    if (usuarioAtual?.perfil === "administrador") return "ADM/gerenciamento-evento.html";
    if (usuarioAtual?.perfil === "colaborador") return "ADM/frequencia.html";
    return "index.html";
  }

  /* Carrega os usuários e reaproveita a mesma consulta. Devolve uma Promise com as contas validadas;
     chamadas simultâneas aguardam o mesmo resultado, evitando buscas repetidas. Usada na restauração da
     sessão e nas tentativas de login. */
  async function carregarUsuarios() {
    if (!consultaUsuarios) {
      /* Busca e valida os registros de usuarios.json com limite de oito segundos. Exige uma lista não vazia,
         IDs únicos, perfis conhecidos, CPF com 11 dígitos e hash de 64 caracteres hexadecimais; dados fora
         desse formato geram erro. Executada ao iniciar uma consulta ainda não salva. */
      consultaUsuarios = (async () => {
        /* Interrompe a busca após oito segundos; o finally libera o temporizador mesmo se houver falha. */
        const controle = new AbortController();
        /* Cancela a busca de usuários quando o prazo de oito segundos termina. Aciona o AbortController
           ligado ao fetch, fazendo a busca interrompida seguir para o tratamento de falha. Executada pelo
           temporizador da consulta. */
        const limite = window.setTimeout(() => controle.abort(), 8000);
        try {
          const resposta = await fetch(new URL("assets/dados/usuarios.json", raiz), {
            cache: "no-store",
            signal: controle.signal,
          });
          if (!resposta.ok) throw new Error("Falha ao carregar os usuários.");
          const dados = await resposta.json();
          const ids = new Set();

          if (!Array.isArray(dados.usuarios) || !dados.usuarios.length) {
            throw new Error("Arquivo de usuários inválido.");
          }
          /* Confere os campos, o perfil, o formato do CPF e do hash e a ausência de IDs repetidos. */
          for ( const usuario of dados.usuarios) {
            if (!usuario || typeof usuario.id !== "string" || !usuario.id ||
                typeof usuario.nome !== "string" || typeof usuario.email !== "string" ||
                typeof usuario.cpf !== "string" || !/^\d{11}$/.test(usuario.cpf) ||
                !Object.prototype.hasOwnProperty.call(PERFIS, usuario.perfil) ||
                !/^[a-f0-9]{64}$/.test(usuario.senhaHash) || ids.has(usuario.id)) {
              throw new Error("Registro de usuário inválido.");
            }
            ids.add(usuario.id);
          }
          return dados.usuarios;
        } finally {
          window.clearTimeout(limite);
        }
      })().catch(/* Libera a consulta salva e repassa o erro quando a busca falha. Recebe a falha da Promise, zera
         consultaUsuarios e lança o mesmo erro para a tela apresentar a mensagem adequada. Usada para
         permitir uma nova tentativa de login. */ (erro) => {
        /* Apaga a consulta com falha para que o próximo login possa tentar novamente. */
        consultaUsuarios = null;
        throw erro;
      });
    }
    return consultaUsuarios;
  }

  /* Lê o ID da conta em sessionStorage e retorna null se não for válido. Interpreta o JSON da chave
     eas-sessao e aceita apenas usuarioId como texto; armazenamento bloqueado ou conteúdo inválido resulta em
     null. Usada ao restaurar a sessão da aba. */
  function lerSessao() {
    try {
      const sessao = JSON.parse(sessionStorage.getItem(CHAVE_SESSAO));
      return typeof sessao?.usuarioId === "string" ? sessao.usuarioId : null;
    } catch {
      return null;
    }
  }

  /* Abre o login preservando a página de retorno e um possível erro. Inclui caminho, parâmetros e âncora
     atuais em retorno; quando recebe um código de erro, também o acrescenta ao endereço do login. Usada
     quando a tela exige autenticação. */
  function solicitarLogin(erro) {
    const destino = new URL("login/login.html", raiz);
    destino.searchParams.set("retorno", paginaAtual + location.search + location.hash);
    if (erro) destino.searchParams.set("erro", erro);
    window.location.replace(destino.href);
  }

  /* Restaura a conta pelo ID e verifica as permissões antes de liberar a página. Confere no JSON o ID salvo
     na aba e remove sessões sem conta correspondente; redireciona quando falta login ou permissão e libera o
     CSS ao concluir. Executada ao carregar o script. */
  async function restaurarSessao() {
    const usuarioId = lerSessao();
    if (usuarioId) {
      try {
        const usuarios = await carregarUsuarios();
        /* Compara cada ID com o salvo na aba. Recebe uma conta por vez e retorna true somente para o
           usuarioId da sessão; a primeira correspondência será usada como registro autenticado. Usada por
           find até localizar a conta durante a restauração da sessão. */
        const registro = usuarios.find((usuario) => usuario.id === usuarioId);
        if (registro) {
          usuarioAtual = { id: registro.id, nome: registro.nome, perfil: registro.perfil };
        } else {
          sessionStorage.removeItem(CHAVE_SESSAO);
        }
      } catch {
        if (permissaoAtual) {
          solicitarLogin("usuarios");
          return;
        }
      }
    }

    if (permissaoAtual && !usuarioAtual) {
      solicitarLogin();
      return;
    }
    if (permissaoAtual && !temPermissao(permissaoAtual)) {
      const destino = new URL(paginaInicial(), raiz);
      destino.searchParams.set("acesso", "negado");
      window.location.replace(destino.href);
      return;
    }
    document.documentElement.dataset.acesso = "liberado";
  }

  /* Valida o retorno interno e permitido ao perfil ou escolhe a página inicial. Só aceita endereços da mesma
     origem, dentro da raiz e presentes na lista de páginas autorizadas; um retorno inválido usa o destino do
     perfil. Usada após um login válido. */
  function destinoAposLogin() {
    const retorno = new URLSearchParams(location.search).get("retorno");
    if (retorno) {
      try {
        const destino = new URL(retorno, raiz);
        const pagina = destino.pathname.slice(raiz.pathname.length);
        if (destino.origin === raiz.origin && destino.pathname.startsWith(raiz.pathname) &&
            Object.prototype.hasOwnProperty.call(PAGINAS, pagina) &&
            temPermissao(PAGINAS[pagina])) {
          return destino.href;
        }
      } catch {
      }
    }
    return new URL(paginaInicial(), raiz).href;
  }

  /* Calcula o hash SHA-256 da senha e devolve o texto hexadecimal. Recebe a senha digitada e usa Web Crypto
     para gerar o resumo em hexadecimal; lança erro se o navegador não oferecer esse recurso. Usada em cada
     tentativa válida de login. */
  async function calcularHash(senha) {
    if (!window.crypto?.subtle) {
      throw new Error("Abra o projeto em http://localhost ou em HTTPS para utilizar o login.");
    }
    const resumo = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(senha));
    /* Converte cada byte do hash em dois dígitos hexadecimais. Recebe um número de 0 a 255 e mantém o zero à
       esquerda quando necessário, preservando o tamanho do hash usado na comparação. Usada por Array.from ao
       preparar a comparação da senha. */
    return Array.from(new Uint8Array(resumo), (byte) => byte.toString(16).padStart(2, "0")).join("");
  }

  /* Prepara o formulário e suas mensagens, encerrando se ele não existir. Localiza usuário, senha, botão e
     mensagem, além de mostrar avisos recebidos pela URL; nenhuma ação é registrada se o formulário estiver
     ausente. Usada quando o HTML termina de carregar. */
  function iniciarLogin() {
    const formulario = document.getElementById("login-form");
    if (!formulario) return;
    const campoUsuario = document.getElementById("usuario");
    const campoSenha = document.getElementById("senha");
    const mensagem = document.getElementById("login-estado");
    const botao = formulario.querySelector('[type="submit"]');
    let enviando = false;

    const parametros = new URLSearchParams(location.search);
    if (parametros.get("erro") === "usuarios") {
      mensagem.textContent = "Não foi possível carregar os usuários. Verifique o servidor e tente novamente.";
    } else if (parametros.has("retorno")) {
      mensagem.textContent = "Entre para acessar a página solicitada.";
    }

    /* Valida os campos, confere a conta e salva a sessão antes de navegar. Bloqueia envios duplicados,
       aguarda a sessão e procura as credenciais; salva apenas o ID da conta e reativa o formulário no
       finally. Executada a cada envio do formulário de login. */
    formulario.addEventListener("submit", async (evento) => {
      evento.preventDefault();
      if (enviando || !formulario.reportValidity()) return;
      enviando = true;
      botao.disabled = true;
      formulario.setAttribute("aria-busy", "true");
      mensagem.textContent = "Verificando acesso...";
      campoUsuario.removeAttribute("aria-invalid");
      campoSenha.removeAttribute("aria-invalid");

      try {
        /* Aguarda a restauração da sessão para não disputar o estado do usuário com o envio do login. */
        await pronta;
        const usuarios = await carregarUsuarios();
        const identificador = campoUsuario.value.trim().toLowerCase();
        const cpf = identificador.replace(/[.\-\s]/g, "");
        const senhaHash = await calcularHash(campoSenha.value);
        /* Confere e-mail ou CPF junto com o hash da senha. Retorna true quando o e-mail normalizado ou o CPF
           corresponde à entrada e o senhaHash também coincide; contas diferentes são ignoradas. Usada por
           find até localizar uma conta válida na tentativa de login. */
        const registro = usuarios.find((usuario) =>
          (usuario.email.toLowerCase() === identificador ||
            (/^\d{11}$/.test(cpf) && usuario.cpf === cpf)) && usuario.senhaHash === senhaHash,
        );

        if (!registro) {
          mensagem.textContent = "E-mail/CPF ou senha incorretos.";
          campoUsuario.setAttribute("aria-invalid", "true");
          campoSenha.setAttribute("aria-invalid", "true");
          campoSenha.focus();
          return;
        }

        try {
          sessionStorage.setItem(CHAVE_SESSAO, JSON.stringify({ usuarioId: registro.id }));
        } catch {
          mensagem.textContent = "Permita o armazenamento nesta aba para manter o login.";
          return;
        }
        usuarioAtual = { id: registro.id, nome: registro.nome, perfil: registro.perfil };
        campoSenha.value = "";
        window.location.assign(destinoAposLogin());
      } catch (erro) {
        mensagem.textContent = !window.crypto?.subtle
          ? erro.message
          : "Não foi possível carregar os usuários. Verifique o servidor e tente novamente.";
      } finally {
        enviando = false;
        botao.disabled = false;
        formulario.removeAttribute("aria-busy");
      }
    });
  }

  /* Ajusta atalhos, permissões e informações do perfil. Recebe a região que será atualizada, usando document
     por padrão; ajusta elementos data-*, título do painel e contexto do evento. Usada após restaurar a
     sessão e ao inserir os fragmentos compartilhados. */
  function atualizarInterface(conteiner = document) {
    /* Mostra ou oculta cada elemento conforme sua permissão. Lê o acesso exigido em data-permissao e altera
       hidden; esconder o atalho não substitui a verificação ao abrir a página. Executada ao atualizar os
       controles marcados com data-permissao. */
    conteiner.querySelectorAll("[data-permissao]").forEach((elemento) => {
      elemento.hidden = !temPermissao(elemento.dataset.permissao);
    });
    /* Oculta cada atalho de visitante quando há uma conta ativa. Define hidden conforme a existência de
       usuarioAtual, retirando da interface os links de cadastro e entrada quando a conta está ativa.
       Executada durante a atualização da interface. */
    conteiner.querySelectorAll("[data-visitante]").forEach((elemento) => {
      elemento.hidden = Boolean(usuarioAtual);
    });
    /* Mostra cada atalho reservado a quem entrou na conta. Define hidden como true quando não há usuário;
       assim, os controles marcados com data-autenticado aparecem somente após a restauração da conta.
       Executada durante a atualização da interface. */
    conteiner.querySelectorAll("[data-autenticado]").forEach((elemento) => {
      elemento.hidden = !usuarioAtual;
    });

    /* Ajusta a visibilidade e o destino de cada atalho do painel ao perfil. Consulta a permissão frequencia
       para decidir a visibilidade e usa paginaInicial para definir o destino adequado ao perfil. Executada
       durante a atualização dos fragmentos. */
    conteiner.querySelectorAll("[data-painel-evento]").forEach((painel) => {
      painel.hidden = !temPermissao("frequencia");
      painel.href = new URL(paginaInicial(), raiz).href;
    });
    const conta = conteiner.querySelector("[data-conta-usuario]");
    if (conta && usuarioAtual) {
      conta.title = `${usuarioAtual.nome} — ${PERFIS[usuarioAtual.perfil].nome}`;
    }

    const aviso = conteiner.querySelector("#acesso-estado");
    if (aviso && new URLSearchParams(location.search).get("acesso") === "negado") {
      aviso.textContent = "Seu perfil não tem permissão para acessar a página solicitada.";
      aviso.hidden = false;
    }

    const titulo = conteiner.querySelector("[data-titulo-painel]");
    if (titulo) {
      titulo.textContent = usuarioAtual?.perfil === "colaborador"
        ? "PAINEL DO COLABORADOR" : usuarioAtual?.perfil === "usuario"
          ? "PROGRAMAÇÃO DO EVENTO" : "PAINEL DO ORGANIZADOR";
    }
    window.EASEventos?.preservarContexto(conteiner);
  }

  const pronta = restaurarSessao();
  window.EASAutenticacao = Object.freeze({ pronta, temPermissao, atualizarInterface });

  /* Prepara o login e agenda a atualização dos atalhos. Executa iniciarLogin somente após os campos
     existirem e conecta a atualização dos atalhos à conclusão da sessão, sem bloquear a construção do HTML.
     Executada uma vez no evento DOMContentLoaded. */
  document.addEventListener("DOMContentLoaded", () => {
    iniciarLogin();
    /* Atualiza os atalhos com a conta restaurada. Só chama atualizarInterface depois que pronta é resolvida,
       evitando desenhar os atalhos com o estado anterior da conta. Executada quando a promessa pronta
       termina com sucesso. */
    pronta.then(() => atualizarInterface());
  });

  /* Limpa a sessão e abre o login ao reconhecer o botão de saída. Ignora cliques fora de data-sair; ao
     reconhecer a saída, impede a navegação padrão, tenta apagar o armazenamento e limpa usuarioAtual.
     Executada nos cliques recebidos pelo documento. */
  document.addEventListener("click", (evento) => {
    if (!evento.target.closest?.("[data-sair]")) return;
    evento.preventDefault();
    try {
      sessionStorage.removeItem(CHAVE_SESSAO);
    } catch {
    }
    usuarioAtual = null;
    window.location.replace(new URL("login/login.html", raiz).href);
  });

  /* Recarrega a tela se ela vier do cache do histórico, revalidando o acesso. Verifica evento.persisted para
     detectar uma tela restaurada pelo navegador; aberturas normais não provocam outra recarga. Executada no
     evento pageshow. */
  window.addEventListener("pageshow", (evento) => {
    if (evento.persisted) {
      if (permissaoAtual) document.documentElement.dataset.acesso = "verificando";
      window.location.reload();
    }
  });
})();
