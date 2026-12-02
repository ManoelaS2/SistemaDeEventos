/* Preenche as telas principais com EASEventos, mantendo seus componentes e permissões. */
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

  // Todos os valores do JSON entram por textContent, nunca por innerHTML.
  function elemento(tag, classe = "", texto = "") {
    const no = document.createElement(tag);
    if (classe) no.className = classe;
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
    for (const [titulo, valor] of campos) {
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
    for (const pessoa of evento.palestrantes || []) {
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

  /** Desliza a cada cinco segundos; pausa, teclado e toque mantêm o controle da leitura. */
  function carrosselPalestrantes(evento) {
    // A limpeza também interrompe o temporizador de uma apresentação anterior.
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

    function agendar() {
      parar();
      rotacao.textContent = pausado ? "Retomar" : "Pausar";
      rotacao.setAttribute(
        "aria-label",
        `${pausado ? "Retomar" : "Pausar"} troca automática de palestrantes`,
      );
      // Mudanças automáticas não interrompem a leitura do restante da página.
      lista.setAttribute("aria-live", pausado || !navegavel ? "polite" : "off");
      if (!navegavel || pausado || document.hidden || signal.aborted) return;
      temporizador = window.setTimeout(() => mostrar(indice + 1), intervalo);
    }

    function mostrar(numero) {
      indice = (numero + perfis.length) % perfis.length;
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
    // O foco nos perfis ou na navegação pausa a troca até o usuário escolher Retomar.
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

  function exibirLocais(destino, evento) {
    const lista = raiz.querySelector(destino);
    const locais = E.locais(evento);
    lista.replaceChildren(
      ...(locais.length ? locais : [evento.local || "Local a confirmar"]).map(
        (local) => elemento("li", "", local),
      ),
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
    const selecionadas = new Set(
      new URLSearchParams(location.search).getAll("atividades"),
    );
    lista.replaceChildren();
    for (const atividade of E.atividades(evento)) {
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
    raiz.querySelector('input[name="evento"]').value = evento.id;
    raiz.querySelector('button[type="submit"]').disabled =
      !lista.querySelector("input");
    palestrantes("#inscricao-palestrantes", evento);
  }

  // A mesma agenda é usada nos detalhes públicos e na tela do painel.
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
        botao.className = ativo ? "btn-confirmacao" : "btn-segundario";
        botao.setAttribute("aria-pressed", String(ativo));
      });
      for (const atividade of selecionadas) {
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
    for (const dia of ["", ...dias]) {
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

  function programacao(evento) {
    texto("#titulo-evento", evento.nome_evento);
    agenda(evento);
    exibirLocais("#programacao-locais", evento);
    ficha("#programacao-informacoes", [
      ["Organização", evento.organizador],
      ["Modalidade", E.rotulo(evento.modalidade)],
      ["Inscrição", E.preco(evento)],
      ["Capacidade", `${evento.limite_vagas ?? "A confirmar"} vagas`],
    ]);
  }

  function gerenciamento(eventos, evento) {
    texto("#total-eventos", eventos.length);
    texto(
      "#total-abertos",
      `${eventos.filter(E.inscricoesAbertas).length} com período de inscrição aberto`,
    );
    texto(
      "#total-vagas",
      eventos.reduce((soma, item) => soma + (item.limite_vagas || 0), 0),
    );
    texto(
      "#total-atividades",
      eventos.reduce((soma, item) => soma + (item.atividades || []).length, 0),
    );
    texto(
      "#total-palestrantes",
      new Set(
        eventos.flatMap((item) =>
          (item.palestrantes || []).map((pessoa) => pessoa.id),
        ),
      ).size,
    );
    const tabela = raiz.querySelector("#eventos-cadastrados");
    tabela.replaceChildren();
    for (const item of eventos) {
      const linha = elemento("tr");
      for (const valor of [
        item.nome_evento,
        E.periodo(item.data_inicio, item.data_termino),
        item.limite_vagas ?? "A confirmar",
        E.preco(item),
        E.rotulo(item.status),
      ]) {
        linha.append(elemento("td", "", valor));
      }
      linha.firstElementChild.className = "tabela-destaque";
      const acao = elemento("td");
      const link = elemento("a", "", "Selecionar");
      link.href = E.url("gerenciamento-evento.html", item.id);
      acao.append(link);
      linha.append(acao);
      tabela.append(linha);
    }
    ficha("#gerenciamento-ficha", [
      ["Organização", evento.organizador],
      ["Modalidade", E.rotulo(evento.modalidade)],
      [
        "Período de inscrição",
        E.periodo(evento.inicio_inscricao, evento.prazo_inscricao),
      ],
      ["Inscrição", E.preco(evento)],
    ]);
    texto(
      "#atividades-selecionadas",
      `${(evento.atividades || []).length} atividades programadas`,
    );
    texto(
      "#locais-selecionados",
      `${E.locais(evento).length} locais nas atividades`,
    );
    texto(
      "#palestrantes-selecionados",
      `${(evento.palestrantes || []).length} palestrantes`,
    );
    exibirLocais("#gerenciamento-locais", evento);
  }

  function adicionarAtividade(evento) {
    const lista = raiz.querySelector("#palestrantes-cadastrados");
    lista.replaceChildren();
    for (const pessoa of evento.palestrantes || []) {
      const opcao = elemento("label", "opcao-palestrante");
      const entrada = elemento("input");
      entrada.type = "checkbox";
      entrada.name = "palestrantes[]";
      entrada.value = pessoa.id;
      const dados = elemento("span", "dados-opcao");
      dados.append(
        elemento("strong", "", pessoa.nome),
        elemento("small", "", pessoa.cargo || ""),
      );
      opcao.append(entrada, imagem(pessoa.foto, pessoa.foto_alt, ""), dados);
      lista.append(opcao);
    }
    if (!lista.children.length)
      lista.append(
        elemento(
          "p",
          "texto-auxiliar",
          "Nenhum palestrante disponível para este evento.",
        ),
      );
    const data = raiz.querySelector("#data-atividade");
    data.min = evento.data_inicio || "";
    data.max = evento.data_termino || "";
    raiz.querySelector('input[name="evento"]').value = evento.id;
  }

  function frequencia(evento) {
    const id = new URLSearchParams(location.search).get("atividade");
    const atividades = E.atividades(evento);
    const atividade = id
      ? atividades.find((item) => item.id === id)
      : atividades[0];
    if (id && !atividade)
      throw new Error("Atividade não encontrada neste evento.");
    const selecao = raiz.querySelector("#atividade");
    selecao.replaceChildren();
    for (const item of atividades) {
      const opcao = elemento(
        "option",
        "",
        `${E.rotulo(item.tipo_atividade)}: ${item.nome_atividade}`,
      );
      opcao.value = item.id;
      selecao.append(opcao);
    }
    if (!atividades.length)
      selecao.append(elemento("option", "", "Nenhuma atividade programada"));
    selecao.disabled = atividades.length === 0;
    if (atividade) selecao.value = atividade.id;
    function atualizarHorario() {
      const atual = atividades.find((item) => item.id === selecao.value);
      raiz.querySelector("#horario").value = atual
        ? `${E.data(atual.data_atividade)} · ${atual.horario_inicio} às ${atual.horario_termino}`
        : "A confirmar";
    }
    selecao.onchange = () => {
      atualizarHorario();
      const destino = new URL(window.location.href);
      destino.searchParams.set("evento", evento.id);
      destino.searchParams.set("atividade", selecao.value);
      window.history.replaceState(null, "", destino.href);
    };
    atualizarHorario();
  }

  function home(eventos) {
    const publicos = E.publicos(eventos);
    const lista = raiz.querySelector("#catalogo-eventos");
    const destaque = raiz.querySelector("#evento-destaque");
    const anteriores = raiz.querySelector('[aria-label="Evento anterior"]');
    const proximos = raiz.querySelector('[aria-label="Próximo evento"]');
    let indice = 0;
    function atualizarDestaque() {
      const evento = publicos[indice];
      destaque.hidden = !evento;
      anteriores.disabled = proximos.disabled = publicos.length < 2;
      if (!evento) return;
      destaque.href = E.url("evento.html", evento.id);
      destaque.setAttribute("aria-label", `Conhecer ${evento.nome_evento}`);
      destaque.replaceChildren(
        imagem(evento.imagem_capa, evento.imagem_capa_alt, "evento-imagem"),
        elemento("span", "destaque-legenda", evento.nome_evento),
      );
    }
    anteriores.onclick = () => {
      indice = (indice - 1 + publicos.length) % publicos.length;
      atualizarDestaque();
    };
    proximos.onclick = () => {
      indice = (indice + 1) % publicos.length;
      atualizarDestaque();
    };
    atualizarDestaque();

    function filtrar(local) {
      const busca = new URLSearchParams(location.search).get("busca") || "";
      const normalizar = (valor) =>
        String(valor || "")
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase();
      const encontrados = publicos.filter((evento) => {
        const textoBusca = [
          evento.nome_evento,
          evento.descricao,
          evento.local,
          evento.cidade,
          E.rotulo(evento.categoria),
        ].join(" ");
        return (
          normalizar(textoBusca).includes(normalizar(busca)) &&
          (!local ||
            (evento.estado === local.uf &&
              (!local.cidade ||
                normalizar(evento.cidade) === normalizar(local.cidade))))
        );
      });
      lista.replaceChildren();
      for (const evento of encontrados) {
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
          elemento("span", "cartao-legenda", "Inscreva-se de:"),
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
        publicos.length
          ? "Nenhum evento encontrado para a busca ou localização selecionada."
          : "Nenhum evento publicado no momento.",
      );
      raiz.querySelector("#catalogo-vazio").hidden = encontrados.length > 0;
    }
    let local = null;
    try {
      local = JSON.parse(localStorage.getItem("eas-localizacao"));
    } catch {
      /* Sem preferência válida. */
    }
    if (!local || !/^[A-Z]{2}$/.test(local.uf)) local = null;
    filtrar(local);
    // Substitui o listener no retry, evitando renderizações duplicadas.
    if (home.aoLocalizar)
      document.removeEventListener("eas:localizacao", home.aoLocalizar);
    home.aoLocalizar = (evento) => filtrar(evento.detail);
    document.addEventListener("eas:localizacao", home.aoLocalizar);
  }

  const tituloOriginal = document.title;
  async function iniciar() {
    await window.EASAutenticacao.pronta;
    if (document.documentElement.dataset.acesso !== "liberado") return;
    raiz.setAttribute("aria-busy", "true");
    conteudo.hidden = true;
    estado.hidden = false;
    tentar.hidden = true;
    mensagem.textContent = "Carregando dados do evento…";
    try {
      const eventos = await E.carregar();
      document.title = tituloOriginal;
      if (tipo === "home") home(eventos);
      else {
        const consultaPublica =
          ["detalhes", "inscricao", "editar-inscricao", "programacao"].includes(
            tipo,
          ) && !window.EASAutenticacao.temPermissao("eventos");
        const evento = E.selecionar(
          consultaPublica ? E.publicos(eventos) : eventos,
        );
        resumo(evento);
        if (tipo === "detalhes") detalhes(evento);
        if (["inscricao", "editar-inscricao"].includes(tipo)) inscricao(evento);
        if (tipo === "programacao") programacao(evento);
        if (tipo === "gerenciamento") gerenciamento(eventos, evento);
        if (tipo === "atividade") adicionarAtividade(evento);
        if (tipo === "frequencia") frequencia(evento);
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
