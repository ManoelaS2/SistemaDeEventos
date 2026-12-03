/*
 * MONTAGEM DAS PÁGINAS PÚBLICAS E DO PARTICIPANTE
 *
 * Responsabilidades: preencher as telas identificadas por data-eventos-pagina: catálogo
 * inicial, detalhes do evento, seleção de atividades, atualização da seleção e lista
 * Meus eventos.
 *
 * O arquivo é carregado com defer, obtém os dados pela API window.EASEventos e aguarda
 * EASAutenticacao.pronta antes de exibir conteúdo autorizado. Os valores dos registros
 * entram como texto ou atributos, e falhas mostram mensagens com nova tentativa.
 *
 * Na página inicial, filtra eventos públicos com inscrições abertas ou futuras e aplica
 * a localização salva ou recebida pelo evento eas:localizacao. Nos detalhes, monta a
 * ficha e a agenda por dia. Os carrosséis usam intervalos de cinco segundos, pausa,
 * foco e preferência por menos movimento.
 *
 * Nas telas de seleção, marca os IDs recebidos nos parâmetros atividades e mantém o
 * evento no formulário GET. Meus eventos usa todos os registros do JSON como lista
 * demonstrativa; não há vínculo com inscrições da conta nem persistência das escolhas.
 */

(() => {
  "use strict";
  const E = window.EASEventos;
  const raiz = document.querySelector("[data-eventos-pagina]");
  if (!raiz) return;
  const tipo = raiz.dataset.eventosPagina;
  const conteudo = raiz.querySelector("[data-eventos-conteudo]");
  const estado = raiz.querySelector("[data-eventos-estado]");
  const mensagem = estado.querySelector("p");
  const tentar = estado.querySelector("button");
  let controleCarrossel = null;

  function elemento(tag, classe = "", texto = "") {
    const no = document.createElement(tag);
    if (classe) no.className = classe;
    /* Insere os dados como texto para que o conteúdo do JSON não seja interpretado como HTML. */
    no.textContent = texto;
    return no;
  }

  function texto(seletor, valor) {
    raiz.querySelector(seletor).textContent = valor;
  }

  function imagem(caminho, descricao, classe) {
    const foto = elemento("img", classe);
    foto.alt = descricao || "";
    if (caminho) foto.src = E.imagem(caminho);
    else foto.hidden = true;
    return foto;
  }

  function ficha(destino, campos) {
    const lista = raiz.querySelector(destino);
    lista.replaceChildren();
    for ( const [titulo, valor] of campos) {
      const linha = elemento("div");
      linha.append(
        elemento("dt", "", titulo),
        elemento("dd", "", valor ?? "A confirmar"),
      );
      lista.append(linha);
    }
  }

  function palestrantes(destino, evento) {
    const lista = raiz.querySelector(destino);
    lista.replaceChildren();
    for ( const pessoa of evento.palestrantes || []) {
      const perfil = elemento("figure", "perfil");
      const legenda = elemento("figcaption", "perfil-nome", pessoa.nome);
      if (pessoa.cargo)
        legenda.append(elemento("span", "perfil-cargo", pessoa.cargo));
      perfil.append(
        imagem(
          pessoa.foto,
          pessoa.foto_alt,
          "perfil-foto perfil-foto--palestrante",
        ),
        legenda,
      );
      lista.append(perfil);
    }
    if (!lista.children.length)
      lista.append(
        elemento("p", "texto-auxiliar", "Palestrantes a confirmar."),
      );
  }

  function carrosselPalestrantes(evento) {
    /* Cancela os eventos e o temporizador do carrossel anterior antes de montar uma nova versão. */
    controleCarrossel?.abort();
    controleCarrossel = new AbortController();
    const { signal } = controleCarrossel;
    palestrantes("#evento-palestrantes", evento);
    const carrossel = raiz.querySelector("#palestrantes-carrossel");
    const lista = raiz.querySelector("#evento-palestrantes");
    const perfis = [...lista.querySelectorAll(".perfil")];
    const controles = raiz.querySelector("#palestrantes-controles");
    const anterior = raiz.querySelector("#palestrante-anterior");
    const proximo = raiz.querySelector("#palestrante-proximo");
    const posicao = raiz.querySelector("#palestrantes-posicao");
    const instrucoes = raiz.querySelector("#palestrantes-instrucoes");
    const rotacao = raiz.querySelector("#palestrantes-rotacao");
    const reduzirMovimento = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    const navegavel = perfis.length > 1;
    const intervalo = 5000;
    let indice = 0;
    let inicioToque = null;
    let temporizador = null;
    let pausado = reduzirMovimento.matches;

    controles.hidden = instrucoes.hidden = rotacao.hidden = !navegavel;
    anterior.disabled = proximo.disabled = !navegavel;
    carrossel.removeAttribute("tabindex");
    carrossel.removeAttribute("aria-describedby");
    posicao.textContent = "";
    perfis.forEach((perfil, numero) => {
      perfil.setAttribute("role", "group");
      perfil.setAttribute("aria-roledescription", "slide");
      perfil.setAttribute("aria-label", `${numero + 1} de ${perfis.length}`);
    });

    function parar() {
      window.clearTimeout(temporizador);
      temporizador = null;
    }

    /* O temporizador só roda com a aba visível, a rotação ativa e mais de um item. */
    function agendar() {
      parar();
      rotacao.textContent = pausado ? "Retomar" : "Pausar";
      rotacao.setAttribute(
        "aria-label",
        `${pausado ? "Retomar" : "Pausar"} troca automática de palestrantes`,
      );
      /* Evita anunciar mudanças automáticas continuamente; reativa os avisos ao pausar a rotação. */
      lista.setAttribute("aria-live", pausado || !navegavel ? "polite" : "off");
      if (!navegavel || pausado || document.hidden || signal.aborted) return;
      temporizador = window.setTimeout(() => mostrar(indice + 1), intervalo);
    }

    function mostrar(numero) {
      /* O resto da divisão permite circular entre o primeiro e o último item nos dois sentidos. */
      indice = (numero + perfis.length) % perfis.length;
      /* Retira da leitura assistiva e do teclado os perfis fora da tela, mantendo só o slide atual
         acessível. */
      perfis.forEach((perfil, atual) => {
        perfil.setAttribute("aria-hidden", String(atual !== indice));
        perfil.inert = atual !== indice;
      });
      lista.style.transform = `translateX(${-indice * 100}%)`;
      posicao.textContent = `${indice + 1} de ${perfis.length}`;
      agendar();
    }
    signal.addEventListener("abort", parar, { once: true });
    if (!perfis.length) return;
    mostrar(0);
    if (!navegavel) return;

    carrossel.tabIndex = 0;
    carrossel.setAttribute("aria-describedby", "palestrantes-instrucoes");
    rotacao.addEventListener(
      "click",
      () => {
        pausado = !pausado;
        agendar();
      },
      { signal },
    );
    carrossel.addEventListener(
      "focusin",
      (foco) => {
        if (foco.target === rotacao) return;
        pausado = true;
        agendar();
      },
      { signal },
    );
    document.addEventListener("visibilitychange", agendar, { signal });
    window.addEventListener("pagehide", parar, { signal });
    window.addEventListener("pageshow", agendar, { signal });
    reduzirMovimento.addEventListener(
      "change",
      () => {
        if (reduzirMovimento.matches) pausado = true;
        agendar();
      },
      { signal },
    );
    anterior.addEventListener("click", () => mostrar(indice - 1), { signal });
    proximo.addEventListener("click", () => mostrar(indice + 1), { signal });
    carrossel.addEventListener(
      "keydown",
      (eventoTeclado) => {
        const destinos = {
          ArrowLeft: indice - 1,
          ArrowRight: indice + 1,
          Home: 0,
          End: perfis.length - 1,
        };
        if (!Object.hasOwn(destinos, eventoTeclado.key)) return;
        eventoTeclado.preventDefault();
        mostrar(destinos[eventoTeclado.key]);
      },
      { signal },
    );
    lista.addEventListener(
      "touchstart",
      (toque) => {
        parar();
        inicioToque =
          toque.touches.length === 1
            ? { x: toque.touches[0].clientX, y: toque.touches[0].clientY }
            : null;
      },
      { passive: true, signal },
    );
    lista.addEventListener(
      "touchend",
      (toque) => {
        if (!inicioToque || !toque.changedTouches.length) {
          inicioToque = null;
          agendar();
          return;
        }
        const dx = toque.changedTouches[0].clientX - inicioToque.x;
        const dy = toque.changedTouches[0].clientY - inicioToque.y;
        inicioToque = null;
        /* Só troca o slide com um gesto horizontal de pelo menos 40 px, evitando confundir a rolagem
           vertical. */
        if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          mostrar(indice + (dx < 0 ? 1 : -1));
        } else agendar();
      },
      { passive: true, signal },
    );
    lista.addEventListener(
      "touchcancel",
      () => {
        inicioToque = null;
        agendar();
      },
      { passive: true, signal },
    );
  }

  function resumo(evento) {
    raiz.querySelectorAll("[data-evento-resumo]").forEach((no) => {
      no.textContent = `${evento.nome_evento} · ${E.periodo(evento.data_inicio, evento.data_termino)} · ${evento.cidade || evento.local || "Local a confirmar"}`;
    });
    raiz
      .querySelectorAll('input[type="hidden"][name="evento"]')
      .forEach((campo) => {
        campo.value = evento.id;
      });
    document.title = `${evento.nome_evento} | ${document.title.split(" | ")[0]} | EAS`;
  }

  function detalhes(evento) {
    texto("#event-detail-name", evento.nome_evento);
    texto("#evento-descricao", evento.descricao || "Descrição a confirmar.");
    const capa = imagem(
      evento.imagem_capa,
      evento.imagem_capa_alt,
      "cartao-imagem detalhe-evento-capa",
    );
    capa.id = "evento-capa";
    raiz.querySelector("#evento-capa").replaceWith(capa);
    carrosselPalestrantes(evento);
    ficha("#evento-ficha", [
      ["Período do evento", E.periodo(evento.data_inicio, evento.data_termino)],
      [
        "Local",
        [evento.local, evento.cidade, evento.estado]
          .filter(Boolean)
          .join(" · "),
      ],
      ["Categoria", E.rotulo(evento.categoria)],
      ["Modalidade", E.rotulo(evento.modalidade)],
      ["Organização", evento.organizador],
      ["Inscrição", E.preco(evento)],
      [
        "Período de inscrição",
        E.periodo(evento.inicio_inscricao, evento.prazo_inscricao),
      ],
      [
        "Capacidade",
        evento.limite_vagas != null
          ? `${evento.limite_vagas} vagas`
          : "A confirmar",
      ],
      [
        "Certificados",
        evento.certificados === "apos-evento"
          ? "Emissão após o evento"
          : "Sem emissão",
      ],
    ]);
    agenda(evento);
  }

  function inscricao(evento) {
    const lista = raiz.querySelector("#atividades-inscricao");
    /* Lê todos os parâmetros atividades da URL e usa um conjunto para marcar as opções correspondentes. */
    const selecionadas = new Set(
      new URLSearchParams(location.search).getAll("atividades"),
    );
    lista.replaceChildren();
    for ( const atividade of E.atividades(evento)) {
      const opcao = elemento("label", "checkbox-label opcao-selecao");
      const entrada = elemento("input", "checkbox-input");
      entrada.type = "checkbox";
      entrada.name = "atividades";
      entrada.value = atividade.id;
      entrada.checked = selecionadas.has(atividade.id);
      const info = elemento("span", "opcao-info");
      info.append(
        elemento(
          "strong",
          "opcao-titulo",
          `${E.rotulo(atividade.tipo_atividade)}: ${atividade.nome_atividade}`,
        ),
        elemento(
          "span",
          "opcao-detalhe",
          `Palestrantes: ${E.nomesPalestrantes(evento, atividade)}`,
        ),
        elemento(
          "span",
          "opcao-detalhe",
          `${E.data(atividade.data_atividade)} · ${atividade.horario_inicio} às ${atividade.horario_termino}`,
        ),
        elemento(
          "span",
          "opcao-detalhe",
          `Local: ${atividade.local_atividade || evento.local || "A confirmar"}`,
        ),
      );
      opcao.append(entrada, info);
      lista.append(opcao);
    }
    if (!lista.children.length)
      lista.append(
        elemento("p", "texto-auxiliar", "Nenhuma atividade disponível."),
      );
    raiz.querySelector('button[type="submit"]').disabled =
      !lista.querySelector("input");
    palestrantes("#inscricao-palestrantes", evento);
  }

  function agenda(evento) {
    const atividades = E.atividades(evento);
    const dias = [
      ...new Set(atividades.map((atividade) => atividade.data_atividade)),
    ];
    const filtros = raiz.querySelector("#programacao-dias");
    filtros.replaceChildren();
    function mostrar(dia) {
      const selecionadas = atividades.filter(
        (atividade) => !dia || atividade.data_atividade === dia,
      );
      texto(
        "#titulo-agenda",
        dia ? `Agenda · ${E.data(dia)}` : "Agenda completa",
      );
      const lista = raiz.querySelector("#programacao-agenda");
      lista.replaceChildren();
      filtros.querySelectorAll("button").forEach((botao) => {
        const ativo = botao.dataset.dia === dia;
        botao.className = ativo ? "btn btn-confirmacao" : "btn btn-segundario";
        botao.setAttribute("aria-pressed", String(ativo));
      });
      for ( const atividade of selecionadas) {
        const item = elemento("li", "agenda-atividade");
        const horario = elemento(
          "span",
          "agenda-horario",
          `${atividade.horario_inicio} – ${atividade.horario_termino}`,
        );
        const descricao = elemento("div", "agenda-descricao");
        descricao.append(
          elemento("h3", "", atividade.nome_atividade),
          elemento(
            "p",
            "texto-auxiliar",
            `${E.data(atividade.data_atividade)} · ${atividade.local_atividade || evento.local || "A confirmar"}`,
          ),
          elemento(
            "p",
            "texto-auxiliar",
            E.nomesPalestrantes(evento, atividade),
          ),
          elemento(
            "p",
            "evento-atividade-detalhe",
            atividade.descricao_atividade || "",
          ),
          elemento("span", "etiqueta", E.rotulo(atividade.tipo_atividade)),
        );
        item.append(horario, descricao);
        lista.append(item);
      }
      if (!selecionadas.length)
        lista.append(
          elemento("li", "texto-auxiliar", "Nenhuma atividade programada."),
        );
    }
    for ( const dia of ["", ...dias]) {
      const botao = elemento(
        "button",
        "",
        dia
          ? E.data(dia, { day: "2-digit", month: "2-digit" })
          : "Todos os dias",
      );
      botao.type = "button";
      botao.dataset.dia = dia;
      botao.addEventListener("click", () => mostrar(dia));
      filtros.append(botao);
    }
    mostrar("");
  }

  function meusEventos(eventos) {
    const lista = raiz.querySelector("#meus-eventos-lista");
    lista.replaceChildren();
    for ( const evento of eventos) {
      const cartao = elemento("article", "cartao meu-evento");
      const capa = elemento("div", "cartao-imagem");
      const foto = imagem(
        evento.imagem_capa,
        evento.imagem_capa_alt,
        "evento-imagem",
      );
      foto.loading = "lazy";
      capa.append(foto);
      const dados = elemento("div", "cartao-conteudo");
      dados.append(
        elemento("h2", "cartao-titulo", evento.nome_evento),
        elemento(
          "p",
          "cartao-descricao",
          [evento.local, evento.cidade, evento.estado]
            .filter(Boolean)
            .join(" · ") || "Local a confirmar",
        ),
        elemento("span", "cartao-legenda", "Data do evento:"),
        elemento(
          "strong",
          "cartao-dado",
          E.periodo(evento.data_inicio, evento.data_termino),
        ),
      );
      const acoes = elemento("div", "meu-evento-acoes");
      const detalhes = elemento("a", "btn btn-segundario", "Ver detalhes");
      detalhes.href = E.url("evento.html", evento.id);
      detalhes.setAttribute(
        "aria-label",
        `Ver detalhes de ${evento.nome_evento}`,
      );
      const inscricao = elemento("a", "btn btn-confirmacao", "Minha inscrição");
      inscricao.href = E.url("editar-atividade-evento.html", evento.id);
      inscricao.setAttribute(
        "aria-label",
        `Ver inscrição em ${evento.nome_evento}`,
      );
      acoes.append(detalhes, inscricao);
      dados.append(acoes);
      cartao.append(capa, dados);
      lista.append(cartao);
    }
    texto(
      "#meus-eventos-total",
      `${eventos.length} ${eventos.length === 1 ? "evento" : "eventos"}`,
    );
    raiz.querySelector("#meus-eventos-vazio").hidden = eventos.length > 0;
  }

  function home(eventos) {
    /* Cancela os eventos e o temporizador do carrossel anterior antes de montar uma nova versão. */
    controleCarrossel?.abort();
    controleCarrossel = new AbortController();
    const { signal } = controleCarrossel;
    const publicos = E.publicos(eventos);
    const lista = raiz.querySelector("#catalogo-eventos");
    const secaoDestaque = raiz.querySelector(".destaque");
    const carrossel = raiz.querySelector(".destaque-carrossel");
    const destaque = raiz.querySelector("#evento-destaque");
    const anteriores = raiz.querySelector('[aria-label="Evento anterior"]');
    const proximos = raiz.querySelector('[aria-label="Próximo evento"]');
    const controles = raiz.querySelector("#destaque-controles");
    const rotacao = raiz.querySelector("#destaque-rotacao");
    const posicao = raiz.querySelector("#destaque-posicao");
    const reduzirMovimento = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    const intervalo = 5000;
    let encontrados = [];
    let indice = 0;
    let temporizador = null;
    let pausado = reduzirMovimento.matches;

    function parar() {
      window.clearTimeout(temporizador);
      temporizador = null;
    }

    /* O temporizador só roda com a aba visível, a rotação ativa e mais de um item. */
    function agendar() {
      parar();
      rotacao.textContent = pausado ? "Retomar" : "Pausar";
      rotacao.setAttribute(
        "aria-label",
        `${pausado ? "Retomar" : "Pausar"} troca automática de eventos`,
      );
      posicao.setAttribute("aria-live", pausado ? "polite" : "off");
      if (
        encontrados.length < 2 ||
        pausado ||
        document.hidden ||
        signal.aborted
      )
        return;
      temporizador = window.setTimeout(() => mostrar(indice + 1), intervalo);
    }

    function atualizarDestaque() {
      const evento = encontrados[indice];
      secaoDestaque.hidden = !evento;
      destaque.hidden = !evento;
      controles.hidden = encontrados.length < 2;
      anteriores.disabled = proximos.disabled = encontrados.length < 2;
      posicao.textContent = evento
        ? `${indice + 1} de ${encontrados.length}`
        : "";
      if (!evento) {
        destaque.removeAttribute("href");
        destaque.replaceChildren();
        parar();
        return;
      }
      destaque.href = E.url("evento.html", evento.id);
      destaque.setAttribute("aria-label", `Conhecer ${evento.nome_evento}`);
      destaque.replaceChildren(
        imagem(evento.imagem_capa, evento.imagem_capa_alt, "evento-imagem"),
        elemento("span", "destaque-legenda", evento.nome_evento),
      );
      agendar();
    }

    function mostrar(numero) {
      if (!encontrados.length) return;
      /* O resto da divisão permite circular entre o primeiro e o último destaque nos dois sentidos. */
      indice = (numero + encontrados.length) % encontrados.length;
      atualizarDestaque();
    }

    signal.addEventListener("abort", parar, { once: true });
    anteriores.addEventListener("click", () => mostrar(indice - 1), { signal });
    proximos.addEventListener("click", () => mostrar(indice + 1), { signal });
    rotacao.addEventListener(
      "click",
      () => {
        pausado = !pausado;
        agendar();
      },
      { signal },
    );
    carrossel.addEventListener(
      "focusin",
      () => {
        pausado = true;
        agendar();
      },
      { signal },
    );
    document.addEventListener("visibilitychange", agendar, { signal });
    window.addEventListener("pagehide", parar, { signal });
    window.addEventListener("pageshow", agendar, { signal });
    reduzirMovimento.addEventListener(
      "change",
      () => {
        if (reduzirMovimento.matches) pausado = true;
        agendar();
      },
      { signal },
    );

    function filtrar(local) {
      /* Separa letras e acentos e remove as marcas para comparar cidades sem diferença de acentuação. */
      const normalizar = (valor) =>
        String(valor || "")
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase()
          .trim();
      const disponiveis = publicos.filter((evento) =>
        ["abertas", "futuras"].includes(E.situacaoInscricoes(evento)),
      );
      encontrados = disponiveis.filter(
        (evento) =>
          !local ||
          (normalizar(evento.estado) === normalizar(local.uf) &&
            (!local.cidade ||
              normalizar(evento.cidade) === normalizar(local.cidade))),
      );
      lista.replaceChildren();
      for ( const evento of encontrados) {
        const cartao = elemento("a", "cartao cartao--evento");
        cartao.href = E.url("evento.html", evento.id);
        const capa = elemento("div", "cartao-imagem");
        capa.append(
          imagem(evento.imagem_capa, evento.imagem_capa_alt, "evento-imagem"),
          elemento("span", "etiqueta etiqueta--evento", E.preco(evento)),
        );
        const dados = elemento("div", "cartao-conteudo");
        dados.append(
          elemento("h3", "cartao-titulo", evento.nome_evento),
          elemento(
            "p",
            "cartao-descricao",
            [evento.local, evento.cidade, evento.estado]
              .filter(Boolean)
              .join(" · "),
          ),
          elemento(
            "span",
            "cartao-legenda",
            E.inscricoesAbertas(evento)
              ? "Inscrições abertas:"
              : "Inscrições em breve:",
          ),
          elemento(
            "strong",
            "cartao-dado",
            E.periodo(evento.inicio_inscricao, evento.prazo_inscricao),
          ),
        );
        cartao.append(capa, dados);
        lista.append(cartao);
      }
      texto(
        "#catalogo-vazio",
        disponiveis.length
          ? "Nenhum evento com inscrições abertas ou futuras para a localização selecionada."
          : "Nenhum evento com inscrições abertas ou futuras no momento.",
      );
      raiz.querySelector("#catalogo-vazio").hidden = encontrados.length > 0;
      indice = 0;
      atualizarDestaque();
    }
    let local = null;
    try {
      local = JSON.parse(localStorage.getItem("eas-localizacao"));
    } catch {}
    if (
      !local ||
      !/^[A-Z]{2}$/.test(local.uf) ||
      typeof local.estado !== "string" ||
      typeof local.cidade !== "string"
    )
      local = null;
    filtrar(local);
    /* Recebe a localização emitida pelo cabeçalho e refaz o catálogo sem recarregar a página. */
    document.addEventListener(
      "eas:localizacao",
      (evento) => filtrar(evento.detail),
      {
        signal,
      },
    );
  }

  const tituloOriginal = document.title;
  async function iniciar() {
    await window.EASAutenticacao.pronta;
    if (document.documentElement.dataset.acesso !== "liberado") return;
    raiz.setAttribute("aria-busy", "true");
    conteudo.hidden = true;
    estado.hidden = false;
    tentar.hidden = true;
    mensagem.textContent =
      tipo === "meus-eventos"
        ? "Carregando seus eventos…"
        : "Carregando dados do evento…";
    try {
      const eventos = await E.carregar();
      document.title = tituloOriginal;
      if (tipo === "home") home(eventos);
      else if (tipo === "meus-eventos") meusEventos(eventos);
      else {
        /* Perfis sem permissão de gestão consultam apenas eventos públicos nas telas de detalhes e
           inscrição. */
        const consultaPublica =
          ["detalhes", "inscricao", "editar-inscricao"].includes(tipo) &&
          !window.EASAutenticacao.temPermissao("eventos");
        const evento = E.selecionar(
          consultaPublica ? E.publicos(eventos) : eventos,
        );
        resumo(evento);
        if (tipo === "detalhes") detalhes(evento);
        if (["inscricao", "editar-inscricao"].includes(tipo)) inscricao(evento);
        E.preservarContexto();
      }
      conteudo.hidden = false;
      estado.hidden = true;
    } catch (erro) {
      mensagem.textContent =
        erro instanceof SyntaxError
          ? "Os dados dos eventos estão em um formato inválido."
          : erro instanceof TypeError
            ? "Não foi possível carregar os eventos. Confira a conexão e tente novamente."
            : erro.message;
      tentar.hidden = false;
    } finally {
      raiz.setAttribute("aria-busy", "false");
    }
  }
  tentar.addEventListener("click", iniciar);
  iniciar();
})();
