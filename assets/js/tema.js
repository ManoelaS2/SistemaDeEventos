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

(() => {
  const chave = "eas-tema";
  const html = document.documentElement;

  function temaAtual() {
    return html.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }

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

  /* O clique é ouvido no documento para alcançar o botão inserido depois pelo cabeçalho. */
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
