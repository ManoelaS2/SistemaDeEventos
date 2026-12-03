/*
 * PREFERÊNCIA DE TEMA CLARO E ESCURO
 *
 * Responsabilidades: aplicar a aparência do protótipo pelo atributo data-theme do
 * elemento html e manter o rótulo e o símbolo do botão de tema coerentes com a seleção
 * atual.
 *
 * Lê a chave eas-tema em localStorage e usa o tema claro quando não há uma preferência
 * válida ou o armazenamento não pode ser consultado. A troca é aplicada imediatamente e
 * tenta salvar a escolha para as próximas navegações.
 *
 * O clique é tratado por delegação, permitindo que o botão funcione depois da montagem
 * assíncrona do cabeçalho. Um MutationObserver acompanha header-container para
 * atualizar o controle quando o fragmento chega.
 *
 * Os estilos de variaveis.css definem as paletas. A função imediata mantém o estado
 * privado e aguarda DOMContentLoaded somente para observar o cabeçalho, caso o
 * documento ainda esteja em construção.
 */

/* Restaura a preferência e prepara os controles de aparência. Consulta eas-tema, usa o tema claro como
   alternativa e registra o clique por delegação; o estado fica privado e o cabeçalho é observado quando o
   HTML está pronto. Executada uma vez ao carregar este script. */
(() => {
  const chave = "eas-tema";
  const html = document.documentElement;

  /* Retorna dark para o tema escuro e light nos demais casos. Lê data-theme diretamente no elemento html e
     devolve apenas dark ou light, mantendo o resultado dentro das duas paletas disponíveis. Usada ao
     sincronizar o botão e escolher o próximo tema. */
  function temaAtual() {
    return html.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }

  /* Sincroniza o símbolo e o rótulo do botão sem repetir alterações. Procura theme-button, encerra se ele
     não existir e atualiza o símbolo apenas quando mudar, evitando ciclos no observador do cabeçalho. Usada
     ao aplicar o tema e quando o cabeçalho muda. */
  function atualizarBotao() {
    const botao = document.querySelector(".theme-button");
    if (!botao) return;

    const escuro = temaAtual() === "dark";

    const simbolo = escuro ? "☀" : "☾";
    /* Só altera o símbolo quando necessário para evitar ciclos no observador do cabeçalho. */
    if (botao.textContent !== simbolo) botao.textContent = simbolo;

    botao.setAttribute(
      "aria-label",
      escuro ? "Ativar tema claro" : "Ativar tema escuro",
    );
  }

  /* Altera data-theme e sincroniza o controle disponível. Recebe dark ou light e altera o atributo que ativa
     a paleta CSS; a gravação da preferência fica a cargo do tratamento de clique. Usada na abertura da
     página e nas trocas de aparência. */
  function aplicarTema(tema) {
    html.setAttribute("data-theme", tema);
    atualizarBotao();
  }

  let salvo = "light";

  try {
    salvo = localStorage.getItem(chave) || "light";
  } catch {
  }

  aplicarTema(salvo === "dark" ? "dark" : "light");

  /* Alterna e tenta salvar o tema ao reconhecer seu botão. Recebe qualquer clique do documento, ignora alvos
     fora do botão de tema e aplica a escolha mesmo se localStorage não puder ser atualizado. Executada nos
     cliques do documento, inclusive após montar o cabeçalho. */
  document.addEventListener("click", (evento) => {
    const botao = evento.target.closest?.(".theme-button");

    if (!botao) return;

    const novoTema = temaAtual() === "dark" ? "light" : "dark";

    aplicarTema(novoTema);

    try {
      localStorage.setItem(chave, novoTema);
    } catch {
    }
  });

  /* Observa a montagem do cabeçalho para atualizar seu botão. Só cria o MutationObserver se header-container
     existir; acompanha a inclusão dos elementos e sincroniza o botão assim que o cabeçalho chega. Usada após
     o HTML ficar disponível. */
  function observarHeader() {
    const header = document.getElementById("header-container");
    if (!header) return;

    /* Observa a chegada do cabeçalho, carregado por outro script, para sincronizar o botão de tema. */
    const observador = new MutationObserver(atualizarBotao);

    observador.observe(header, {
      childList: true,
      subtree: true,
    });

    atualizarBotao();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", observarHeader);
  } else {
    observarHeader();
  }
})();
