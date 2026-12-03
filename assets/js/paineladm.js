/*
 * CARREGAMENTO E DESTAQUE DO MENU DO PAINEL
 *
 * Responsabilidades: montar includes/painel-adm.html no elemento painel-adm, resolver
 * seus links em relação à raiz do projeto e destacar a página atualmente aberta.
 *
 * A função assíncrona imediata encerra quando o ponto de montagem não existe. Após o
 * fetch, aguarda EASAutenticacao.pronta e solicita atualizarInterface para aplicar o
 * título, as permissões e o contexto do evento.
 *
 * O link correspondente ao nome do arquivo atual recebe painel-selecionado e
 * aria-current. Quando o menu possui rolagem horizontal, ajusta sua posição para manter
 * o destino atual visível.
 *
 * O menu apresenta apenas atalhos; a exigência de acesso de cada página pertence a
 * autenticacao.js. O script não consulta registros administrativos nem altera dados ou
 * permissões.
 */

/* Busca o menu, aplica permissões e destaca a página atual. Encerra se o ponto de montagem estiver ausente;
   busca o fragmento por HTTP, espera a autenticação e identifica o arquivo da página aberta. Executada uma
   vez ao carregar o script, se houver painel-adm. */
(async () => {
  const painel = document.getElementById("painel-adm");
  if (!painel) return;

  const raiz = new URL("../../", document.currentScript.src);
  const resposta = await fetch(new URL("includes/painel-adm.html", raiz));
  if (!resposta.ok) throw new Error("Não foi possível carregar o painel.");
  painel.innerHTML = await resposta.text();
  /* Resolve cada destino pela raiz do projeto. Recebe cada âncora, lê seu href e o resolve contra a raiz,
     para que os atalhos funcionem mesmo a partir das páginas da pasta ADM. Executada para cada link após
     inserir o fragmento do painel. */
  painel.querySelectorAll("a[href]").forEach((link) => {
    link.href = new URL(link.getAttribute("href"), raiz).href;
  });

  /* Aguarda a sessão para aplicar o título e as permissões antes de destacar o link ativo. */
  await window.EASAutenticacao.pronta;
  window.EASAutenticacao.atualizarInterface(painel);

  const pagina = location.pathname.split("/").pop();

  /* Destaca o link da página atual e o mantém visível na rolagem horizontal. Compara o nome do arquivo do
     link com a página aberta; na correspondência, aplica painel-selecionado, aria-current e o ajuste de
     rolagem. Executada para cada item após aplicar as permissões. */
  painel.querySelectorAll("a").forEach((a) => {
    if (new URL(a.href, location.href).pathname.split("/").pop() === pagina) {
      a.classList.add("painel-selecionado");
      a.setAttribute("aria-current", "page");

      const menu = a.closest(".admin-menu");
      if (menu && menu.scrollWidth > menu.clientWidth) {
        /* Calcula a distância até o link ativo e desloca o menu horizontal para deixá-lo visível. */
        menu.scrollLeft +=
          a.getBoundingClientRect().left - menu.getBoundingClientRect().left;
      }
    }
  });
})();
