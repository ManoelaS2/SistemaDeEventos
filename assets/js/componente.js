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

/* Busca um fragmento, corrige os caminhos e aplica as permissões. Recebe o ID do destino e o caminho do
   HTML; encerra se o destino não existe e lança erro se a resposta HTTP indicar falha. Usada na montagem do
   cabeçalho e do rodapé. */
async function carregarComponente(id, arquivo) {
  const destino = document.getElementById(id);
  if (!destino) return;
  const resposta = await fetch(new URL(arquivo, raizComponentes));
  if (!resposta.ok) throw new Error(`Erro ao carregar ${arquivo}`);
  destino.innerHTML = await resposta.text();

  /* Corrige os caminhos relativos de cada elemento, preservando URLs completas e âncoras. Percorre href, src
     e action do elemento e resolve os caminhos pela raiz do projeto; protocolos, caminhos absolutos e
     âncoras são preservados. Executada após inserir um fragmento. */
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

/* Prepara a localização salva, o diálogo e seus controles. Só continua se o botão e o modal existirem;
   restaura a preferência válida, prepara os seletores e registra abertura, confirmação e limpeza. Usada após
   o cabeçalho terminar de carregar. */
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

  /* Atualiza o nome e o rótulo acessível da localização. Mostra cidade e UF, apenas o estado ou Todos os
     lugares; mantém o texto visível, o título e o aria-label coerentes entre si. Usada ao iniciar o seletor
     e quando a preferência muda. */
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

  /* Salva ou remove a localização e avisa o catálogo. Recebe o objeto de localização ou null, atualiza o
     rótulo e tenta persistir a escolha; emite eas:localizacao mesmo se o armazenamento falhar. Usada ao
     confirmar uma escolha ou limpar o filtro. */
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

  /* Consulta o IBGE, valida a lista e limita a espera a 15 segundos. Recebe o trecho da rota de localidades
     e solicita os nomes ordenados; rejeita respostas HTTP ruins, listas vazias e consultas que excedem o
     prazo. Usada para obter estados e cidades. */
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

  /* Carrega as cidades da UF com cache e ignora respostas antigas. Recebe a UF e uma cidade opcional para
     restaurar; desabilita o campo durante a busca e compara o número da consulta antes de aplicar a
     resposta. Usada ao escolher um estado, abrir o diálogo ou tentar novamente. */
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
        /* Cria uma opção com o nome de cada cidade. Recebe uma cidade do IBGE e retorna new Option com o
           nome como texto e valor, criando as entradas que serão inseridas no campo. Usada por map ao
           preencher o seletor após a consulta. */
        ...cidades.map((item) => new Option(item.nome, item.nome)));
      cidade.disabled = false;

      /* Confere se a cidade salva existe na lista recebida. Compara o nome da cidade atual com cidadeSalva e
         retorna um booleano; se nenhuma coincidir, a seleção volta para Todas as cidades. Usada por some
         antes de restaurar a seleção. */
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

  /* Consulta os estados e restaura a localização escolhida. Desabilita os controles durante a consulta,
     preenche as UFs e solicita suas cidades; falhas exibem uma mensagem e permitem repetir a busca. Usada na
     primeira abertura do diálogo e após falhas dessa busca. */
  async function carregarEstados() {
    estado.disabled = true;
    aplicar.disabled = true;
    repetir.hidden = true;
    status.textContent = "Carregando estados do IBGE…";
    try {
      estados = await consultarIBGE("estados");

      estado.replaceChildren(new Option("Todos os estados", ""),
        /* Cria uma opção com nome e sigla para cada estado. Usa o nome e a sigla para formar o texto da
           opção e guarda só a sigla no valor, usado depois na consulta dos municípios. Usada por map ao
           preencher o seletor de UFs. */
        ...estados.map((item) => new Option(`${item.nome} (${item.sigla})`, item.sigla)));
      estado.disabled = false;
      estado.value = selecionado?.uf || "";
      await carregarCidades(estado.value, selecionado?.cidade);
    } catch {
      status.textContent = "Não foi possível carregar os estados do IBGE. Tente novamente.";
      repetir.hidden = false;
    }
  }

  /* Abre o diálogo e carrega ou restaura as opções de localização. Busca os estados apenas se a lista ainda
     estiver vazia; nas próximas aberturas, reaplica a UF e a cidade salvas. Executada ao clicar no seletor
     do cabeçalho. */
  botao.addEventListener("click", () => {
    modal.showModal();
    if (!estados.length) carregarEstados();
    else {
      estado.value = selecionado?.uf || "";
      carregarCidades(estado.value, selecionado?.cidade);
    }
  });

  /* Solicita as cidades da UF selecionada. Envia o valor atual do campo para carregarCidades; uma UF vazia
     limpa as opções e dispensa a consulta ao IBGE. Executada sempre que o campo de estado muda. */
  estado.addEventListener("change", () => carregarCidades(estado.value));

  /* Repete a consulta de cidades ou estados conforme os dados disponíveis. Se os estados já foram
     carregados, repete apenas os municípios; caso contrário, reinicia a busca das UFs. Executada ao clicar
     em tentar novamente. */
  repetir.addEventListener("click", () => {
    if (estados.length) carregarCidades(estado.value);
    else carregarEstados();
  });

  /* Confere a seleção, salva o filtro e fecha o diálogo. Impede o envio nativo e ignora confirmações
     enquanto o botão está bloqueado; encontra os dados selecionados antes de chamar salvar. Executada ao
     enviar o formulário de localização. */
  formulario.addEventListener("submit", (evento) => {
    evento.preventDefault();
    if (aplicar.disabled) return;
    /* Compara cada sigla com a UF selecionada. Recebe cada estado e retorna true para a sigla escolhida,
       recuperando o nome oficial que será incluído na preferência salva. Usada por find ao confirmar o
       formulário de localização. */
    const uf = estados.find((item) => item.sigla === estado.value);
    /* Compara cada nome com a cidade selecionada. Recebe cada município e retorna true para o nome
       escolhido; se não houver correspondência, a preferência considera todo o estado. Usada por find ao
       confirmar o formulário de localização. */
    const municipio = cidades.find((item) => item.nome === cidade.value);
    salvar(uf ? { uf: uf.sigla, estado: uf.nome, cidade: municipio?.nome || "" } : null);
    modal.close();
  });

  /* Remove a preferência, limpa os campos e fecha o diálogo. Chama salvar com null para apagar o filtro,
     redefine a UF e as cidades e fecha o modal, devolvendo o catálogo à seleção geral. Executada ao clicar
     em limpar localização. */
  document.getElementById("location-clear").addEventListener("click", () => {
    salvar(null);
    estado.value = "";
    carregarCidades("");
    modal.close();
  });

  atualizarRotulo();
}

/* Carrega os fragmentos em paralelo e ativa seus controles. Espera Promise.all concluir cabeçalho e rodapé
   antes de preparar localização, menu móvel e visibilidade da senha, quando esses controles existem.
   Executada uma vez ao final deste script. */
async function iniciar() {
  /* Carrega cabeçalho e rodapé ao mesmo tempo e só então inicia os controles que dependem deles. */
  await Promise.all([
    carregarComponente("header-container", "includes/header.html"),
    carregarComponente("footer-container", "includes/footer.html"),
  ]);

  iniciarLocalizacao();

  const menuButton = document.getElementById("menu-toggle");
  const nav = document.getElementById("main-nav");

  /* Alterna a abertura do menu e seu estado acessível. Lê aria-expanded, inverte seu valor e aplica ou
     remove a classe open da navegação, mantendo o estado visual e acessível sincronizado. Executada a cada
     clique no botão do menu móvel. */
  menuButton?.addEventListener("click", () => {
    const aberto = menuButton.getAttribute("aria-expanded") === "true";
    menuButton.setAttribute("aria-expanded", String(!aberto));
    nav?.classList.toggle("open", !aberto);
  });

  document
    .querySelector(".password-toggle")
    /* Alterna a visibilidade da senha e atualiza ícone e rótulo. Troca o campo entre password e text e
       ajusta seu ícone e aria-label; se o campo senha não existir, encerra sem modificar a tela. Executada a
       cada clique no controle de exibir senha. */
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

/* Abre o modal institucional ou o fecha pelo fundo. Localiza o link do rodapé e consulta seu hash na lista
   de modais; fora desses links, apenas o clique direto no fundo do modal o fecha. Executada nos cliques do
   documento, inclusive após carregar o rodapé. */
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
