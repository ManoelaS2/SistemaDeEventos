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

/* Calcula a raiz pelo endereço deste script para funcionar também nas páginas de subpastas. */
const raizComponentes = new URL("../../", document.currentScript.src);

async function carregarComponente(id, arquivo) {
  const destino = document.getElementById(id);
  if (!destino) return;
  const resposta = await fetch(new URL(arquivo, raizComponentes));
  if (!resposta.ok) throw new Error(`Erro ao carregar ${arquivo}`);
  destino.innerHTML = await resposta.text();

  /* Corrige apenas caminhos relativos; preserva URLs completas, âncoras e caminhos iniciados por /. */
  destino.querySelectorAll("[href], [src], [action]").forEach((elemento) => {
    for ( const atributo of ["href", "src", "action"]) {
      const caminho = elemento.getAttribute(atributo);
      if (caminho && !/^(?:[a-z][a-z\d+.-]*:|\/|#)/i.test(caminho)) {
        elemento.setAttribute(atributo, new URL(caminho, raizComponentes).href);
      }
    }
  });

  /* Espera a sessão ser restaurada antes de aplicar as permissões aos fragmentos. */
  await window.EASAutenticacao.pronta;
  window.EASAutenticacao.atualizarInterface(destino);
}

function iniciarLocalizacao() {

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

  const chave = "eas-localizacao";
  const cacheCidades = new Map();
  let estados = [];
  let cidades = [];
  let selecionado = null;
  let consultaAtual = 0;

  try {
    const salvo = JSON.parse(localStorage.getItem(chave));
    if (salvo && /^[A-Z]{2}$/.test(salvo.uf) &&
        typeof salvo.estado === "string" && typeof salvo.cidade === "string") {
      selecionado = salvo;
    }
  } catch {
  }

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

  function salvar(local) {
    selecionado = local;
    atualizarRotulo();
    try {
      if (local) localStorage.setItem(chave, JSON.stringify(local));
      else localStorage.removeItem(chave);
    } catch {
    }
    /* Avisa o catálogo da nova localização sem criar uma dependência direta entre os arquivos. */
    document.dispatchEvent(new CustomEvent("eas:localizacao", { detail: selecionado }));
  }

  /* A consulta ao IBGE é interrompida após 15 segundos para evitar uma espera indefinida. */
  async function consultarIBGE(caminho) {
    const resposta = await fetch(
      `https://servicodados.ibge.gov.br/api/v1/localidades/${caminho}?orderBy=nome`,
      { signal: AbortSignal.timeout(15000) },
    );

    if (!resposta.ok) throw new Error("Erro ao consultar localidades do IBGE");
    const dados = await resposta.json();

    if (!Array.isArray(dados) || !dados.length) throw new Error("Nenhuma localidade recebida");
    return dados;
  }

  async function carregarCidades(uf, cidadeSalva = "") {

    /* Numera as consultas para impedir que uma resposta antiga substitua a seleção mais recente. */
    const consulta = ++consultaAtual;
    cidades = [];
    cidade.disabled = true;
    cidade.replaceChildren(new Option("Selecione um estado primeiro", ""));
    repetir.hidden = true;
    status.textContent = "";
    aplicar.disabled = false;

    if (!uf) return;

    aplicar.disabled = true;
    cidade.replaceChildren(new Option("Carregando cidades…", ""));
    status.textContent = "Carregando cidades do IBGE…";
    try {

      /* Reutiliza as cidades já consultadas para evitar uma nova busca pelo mesmo estado. */
      const dados = cacheCidades.get(uf) || await consultarIBGE(`estados/${uf}/municipios`);
      cacheCidades.set(uf, dados);
      if (consulta !== consultaAtual) return;
      cidades = dados;

      cidade.replaceChildren(new Option("Todas as cidades", ""),
        ...cidades.map((item) => new Option(item.nome, item.nome)));
      cidade.disabled = false;

      cidade.value = cidades.some((item) => item.nome === cidadeSalva) ? cidadeSalva : "";
      status.textContent = `${cidades.length} cidades disponíveis. Escolha "Todas as cidades" para selecionar todo o estado.`;
    } catch {
      if (consulta !== consultaAtual) return;

      cidade.replaceChildren(new Option("Cidades indisponíveis", ""));
      status.textContent = "Não foi possível carregar as cidades. Você pode selecionar o estado ou tentar novamente.";
      repetir.hidden = false;
    } finally {
      if (consulta === consultaAtual) aplicar.disabled = false;
    }
  }

  async function carregarEstados() {
    estado.disabled = true;
    aplicar.disabled = true;
    repetir.hidden = true;
    status.textContent = "Carregando estados do IBGE…";
    try {
      estados = await consultarIBGE("estados");

      estado.replaceChildren(new Option("Todos os estados", ""),
        ...estados.map((item) => new Option(`${item.nome} (${item.sigla})`, item.sigla)));
      estado.disabled = false;
      estado.value = selecionado?.uf || "";
      await carregarCidades(estado.value, selecionado?.cidade);
    } catch {
      status.textContent = "Não foi possível carregar os estados do IBGE. Tente novamente.";
      repetir.hidden = false;
    }
  }

  botao.addEventListener("click", () => {
    modal.showModal();
    if (!estados.length) carregarEstados();
    else {
      estado.value = selecionado?.uf || "";
      carregarCidades(estado.value, selecionado?.cidade);
    }
  });

  estado.addEventListener("change", () => carregarCidades(estado.value));

  repetir.addEventListener("click", () => {
    if (estados.length) carregarCidades(estado.value);
    else carregarEstados();
  });

  formulario.addEventListener("submit", (evento) => {
    evento.preventDefault();
    if (aplicar.disabled) return;
    const uf = estados.find((item) => item.sigla === estado.value);
    const municipio = cidades.find((item) => item.nome === cidade.value);
    salvar(uf ? { uf: uf.sigla, estado: uf.nome, cidade: municipio?.nome || "" } : null);
    modal.close();
  });

  document.getElementById("location-clear").addEventListener("click", () => {
    salvar(null);
    estado.value = "";
    carregarCidades("");
    modal.close();
  });

  atualizarRotulo();
}

async function iniciar() {
  /* Carrega cabeçalho e rodapé ao mesmo tempo e só então inicia os controles que dependem deles. */
  await Promise.all([
    carregarComponente("header-container", "includes/header.html"),
    carregarComponente("footer-container", "includes/footer.html"),
  ]);

  iniciarLocalizacao();

  const menuButton = document.getElementById("menu-toggle");
  const nav = document.getElementById("main-nav");

  menuButton?.addEventListener("click", () => {
    const aberto = menuButton.getAttribute("aria-expanded") === "true";
    menuButton.setAttribute("aria-expanded", String(!aberto));
    nav?.classList.toggle("open", !aberto);
  });

  document
    .querySelector(".password-toggle")
    ?.addEventListener("click", function () {
      const senha = document.getElementById("senha");
      if (!senha) return;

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

iniciar();

const MODAIS_FOOTER = {
  '#sobre': 'modal-sobre',
  '#contato': 'modal-contato',
  '#termos': 'modal-termos'
};

document.addEventListener('click', event => {
  const link = event.target.closest('.site-footer a[href]');
  const id = link && MODAIS_FOOTER[link.hash];
  const modal = id && document.getElementById(id);

  if (modal) {
    event.preventDefault();
    modal.showModal();
    return;
  }

  if (event.target.classList.contains('modal')) event.target.close();
});
