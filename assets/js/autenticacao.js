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

  function temPermissao(permissao) {
    return Boolean(usuarioAtual && PERFIS[usuarioAtual.perfil].permissoes.includes(permissao));
  }

  function paginaInicial() {
    if (usuarioAtual?.perfil === "administrador") return "ADM/gerenciamento-evento.html";
    if (usuarioAtual?.perfil === "colaborador") return "ADM/frequencia.html";
    return "index.html";
  }

  /* Reaproveita a consulta em andamento para evitar buscas simultâneas pelo mesmo JSON. */
  async function carregarUsuarios() {
    if (!consultaUsuarios) {
      consultaUsuarios = (async () => {
        /* Interrompe a busca após oito segundos; o finally libera o temporizador mesmo se houver falha. */
        const controle = new AbortController();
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
      })().catch((erro) => {
        /* Apaga a consulta com falha para que o próximo login possa tentar novamente. */
        consultaUsuarios = null;
        throw erro;
      });
    }
    return consultaUsuarios;
  }

  function lerSessao() {
    try {
      const sessao = JSON.parse(sessionStorage.getItem(CHAVE_SESSAO));
      return typeof sessao?.usuarioId === "string" ? sessao.usuarioId : null;
    } catch {
      return null;
    }
  }

  function solicitarLogin(erro) {
    const destino = new URL("login/login.html", raiz);
    destino.searchParams.set("retorno", paginaAtual + location.search + location.hash);
    if (erro) destino.searchParams.set("erro", erro);
    window.location.replace(destino.href);
  }

  /* Restaura o usuário pelo ID da aba e confere o perfil no JSON antes de liberar o acesso. */
  async function restaurarSessao() {
    const usuarioId = lerSessao();
    if (usuarioId) {
      try {
        const usuarios = await carregarUsuarios();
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

  /* Aceita o retorno apenas para páginas do projeto permitidas ao perfil, evitando redirecionamentos
     externos. */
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

  /* Converte a senha em bytes, calcula SHA-256 e transforma o resultado em texto hexadecimal para
     comparação. */
  async function calcularHash(senha) {
    if (!window.crypto?.subtle) {
      throw new Error("Abra o projeto em http://localhost ou em HTTPS para utilizar o login.");
    }
    const resumo = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(senha));
    return Array.from(new Uint8Array(resumo), (byte) => byte.toString(16).padStart(2, "0")).join("");
  }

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

  function atualizarInterface(conteiner = document) {
    conteiner.querySelectorAll("[data-permissao]").forEach((elemento) => {
      elemento.hidden = !temPermissao(elemento.dataset.permissao);
    });
    conteiner.querySelectorAll("[data-visitante]").forEach((elemento) => {
      elemento.hidden = Boolean(usuarioAtual);
    });
    conteiner.querySelectorAll("[data-autenticado]").forEach((elemento) => {
      elemento.hidden = !usuarioAtual;
    });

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

  document.addEventListener("DOMContentLoaded", () => {
    iniciarLogin();
    pronta.then(() => atualizarInterface());
  });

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

  /* Ao voltar pelo histórico, recarrega a página para revalidar o acesso em vez de usar a tela em cache. */
  window.addEventListener("pageshow", (evento) => {
    if (evento.persisted) {
      if (permissaoAtual) document.documentElement.dataset.acesso = "verificando";
      window.location.reload();
    }
  });
})();
