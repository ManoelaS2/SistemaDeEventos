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

/* Identifica a página pública ou do participante e prepara seus controles. Lê data-eventos-pagina e guarda
   as regiões de conteúdo, carregamento e nova tentativa; se o marcador não existir, encerra a execução.
   Executada uma vez ao carregar o script com defer. */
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

  /* Cria um elemento com classe e texto, sem interpretar HTML. Recebe a tag, a classe opcional e o texto e
     devolve o nó; valores dos registros entram por textContent para não serem tratados como marcação. Usada
     na montagem dinâmica das páginas de eventos. */
  function elemento(tag, classe = "", texto = "") {
    const no = document.createElement(tag);
    if (classe) no.className = classe;
    /* Insere os dados como texto para que o conteúdo do JSON não seja interpretado como HTML. */
    no.textContent = texto;
    return no;
  }

  /* Atualiza o texto do elemento indicado dentro da página. Recebe um seletor e o valor que será mostrado,
     procurando apenas dentro da região da página e substituindo seu conteúdo textual. Usada ao preencher
     títulos, descrições e mensagens. */
  function texto(seletor, valor) {
    raiz.querySelector(seletor).textContent = valor;
  }

  /* Cria uma imagem com descrição e caminho resolvido ou a oculta. Recebe caminho, descrição e classe; usa
     E.imagem para resolver a URL e aplica hidden quando o registro não informa uma imagem. Usada na montagem
     de capas e perfis. */
  function imagem(caminho, descricao, classe) {
    const foto = elemento("img", classe);
    foto.alt = descricao || "";
    if (caminho) foto.src = E.imagem(caminho);
    else foto.hidden = true;
    return foto;
  }

  /* Preenche uma lista de rótulos e valores, tratando dados ausentes. Recebe o seletor da lista e pares de
     título e valor; apaga as linhas anteriores e usa A confirmar para valores null ou undefined. Usada na
     ficha de detalhes do evento. */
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

  /* Monta os perfis dos palestrantes ou informa sua ausência. Recebe o seletor de destino e o evento e cria
     uma figura para cada pessoa; inclui cargo e foto quando informados e trata listas vazias. Usada nos
     detalhes e na seleção de atividades. */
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

  /* Monta o carrossel e substitui seus controles anteriores. Recebe o evento e cancela os eventos e o
     temporizador da montagem anterior; registra navegação por botões, teclado, toque e preferências de
     movimento. Usada ao carregar os detalhes do evento. */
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
    /* Identifica cada perfil como slide e informa sua posição. Recebe o perfil e seu índice, atribuindo
       papel de grupo, descrição de slide e posição em relação ao total de palestrantes. Executada ao
       preparar a leitura acessível do carrossel. */
    perfis.forEach((perfil, numero) => {
      perfil.setAttribute("role", "group");
      perfil.setAttribute("aria-roledescription", "slide");
      perfil.setAttribute("aria-label", `${numero + 1} de ${perfis.length}`);
    });

    /* Cancela o temporizador de troca de palestrantes. Usa clearTimeout com o temporizador atual e depois o
       redefine como null, evitando que uma troca já cancelada continue sendo considerada ativa. Usada antes
       de reagendar e ao interromper ou deixar o carrossel. */
    function parar() {
      window.clearTimeout(temporizador);
      temporizador = null;
    }

    /* Agenda a troca em cinco segundos se a aba estiver visível e a rotação permitida. Cancela a agenda
       anterior e ajusta os rótulos; só cria outro timeout com mais de um perfil, sem pausa, aba visível e
       controle ainda ativo. Usada após navegar, pausar ou retomar. */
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
      /* Avança para o próximo palestrante. Chama mostrar com o índice atual mais um; a navegação circular
         decide o perfil e agenda a próxima troca se as condições continuarem válidas. Executada quando
         termina o intervalo de cinco segundos da rotação ativa. */
      temporizador = window.setTimeout(() => mostrar(indice + 1), intervalo);
    }

    /* Calcula o índice circular, mostra o perfil e agenda a próxima troca. Recebe o número desejado, usa o
       resto da divisão para circular e desloca a lista; também atualiza posição, acessibilidade e o
       temporizador. Usada na abertura e nas ações de navegação. */
    function mostrar(numero) {
      /* O resto da divisão permite circular entre o primeiro e o último item nos dois sentidos. */
      indice = (numero + perfis.length) % perfis.length;
      /* Ajusta a leitura assistiva e o foco de cada perfil. Recebe o perfil e seu índice e compara com o
         slide atual; os demais recebem aria-hidden e inert para sair da leitura e da navegação por teclado.
         Executada a cada troca para manter apenas o slide atual acessível. */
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
      /* Alterna a pausa e atualiza o agendamento. Inverte a variável pausado e chama agendar, que atualiza o
         nome do botão e cria ou cancela a próxima troca. Executada ao clicar no botão de rotação dos
         palestrantes. */
      () => {
        pausado = !pausado;
        agendar();
      },
      { signal },
    );
    carrossel.addEventListener(
      "focusin",
      /* Pausa a troca automática ao receber foco fora do botão de rotação. Recebe o evento de foco e ignora
         o próprio controle de rotação; nos outros elementos, ativa a pausa para não trocar o conteúdo
         durante a interação. Executada no evento focusin do carrossel. */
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
      /* Pausa se a preferência por menos movimento for ativada e revisa o agendamento. Consulta
         reduzirMovimento.matches e ativa pausado quando a redução é solicitada; a mudança inversa não força
         a retomada automática. Executada quando essa preferência muda. */
      () => {
        if (reduzirMovimento.matches) pausado = true;
        agendar();
      },
      { signal },
    );
    /* Mostra o palestrante anterior com navegação circular. Passa indice - 1 para mostrar; se o usuário
       estiver no primeiro perfil, o cálculo circular retorna ao último. Executada ao clicar no botão
       anterior. */
    anterior.addEventListener("click", () => mostrar(indice - 1), { signal });
    /* Mostra o próximo palestrante com navegação circular. Passa indice + 1 para mostrar; ao avançar do
       último perfil, a navegação circular volta ao primeiro. Executada ao clicar no botão próximo. */
    proximo.addEventListener("click", () => mostrar(indice + 1), { signal });
    carrossel.addEventListener(
      "keydown",
      /* Traduz setas, Home e End em posições do carrossel. Recebe a tecla, aceita ArrowLeft, ArrowRight,
         Home e End e bloqueia sua ação padrão; outras teclas são ignoradas. Executada ao pressionar uma
         tecla nessa região. */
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
      /* Interrompe a rotação e registra o início de um toque único. Recebe o toque e salva as coordenadas x
         e y somente quando há um dedo na tela; múltiplos toques não iniciam uma navegação. Executada no
         evento touchstart da lista de palestrantes. */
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
      /* Confere a direção e a distância do gesto e troca o slide ou reagenda. Compara o deslocamento
         horizontal e vertical, exigindo pelo menos 40 px e predominância horizontal; gestos menores apenas
         retomam o agendamento. Executada no evento touchend da lista. */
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
      /* Descarta o gesto interrompido e revisa a rotação. Remove as coordenadas salvas e chama agendar,
         evitando reaproveitar um toque que o navegador interrompeu. Executada no evento touchcancel da lista
         de palestrantes. */
      () => {
        inicioToque = null;
        agendar();
      },
      { passive: true, signal },
    );
  }

  /* Preenche o resumo, o ID oculto e o título da página. Recebe o evento escolhido e atualiza todos os
     resumos, os campos ocultos de evento e o título da aba para manter a navegação coerente. Usada após
     selecionar o evento consultado. */
  function resumo(evento) {
    /* Atualiza cada resumo com nome, período e local. Recebe cada elemento data-evento-resumo e escreve
       nome, período e cidade ou local, usando Local a confirmar quando necessário. Executada ao preencher os
       elementos data-evento-resumo. */
    raiz.querySelectorAll("[data-evento-resumo]").forEach((no) => {
      no.textContent = `${evento.nome_evento} · ${E.periodo(evento.data_inicio, evento.data_termino)} · ${evento.cidade || evento.local || "Local a confirmar"}`;
    });
    raiz
      .querySelectorAll('input[type="hidden"][name="evento"]')
      /* Define o ID do evento em cada campo oculto correspondente. Recebe cada input hidden de nome evento e
         define seu value com o ID atual, permitindo levar o evento no envio GET. Executada ao preparar os
         formulários de seleção. */
      .forEach((campo) => {
        campo.value = evento.id;
      });
    document.title = `${evento.nome_evento} | ${document.title.split(" | ")[0]} | EAS`;
  }

  /* Preenche descrição, capa, ficha, carrossel e agenda. Recebe o evento e substitui os elementos reservados
     no HTML, monta sua ficha e reaproveita as funções de palestrantes e agenda. Usada quando a página
     escolhida é detalhes. */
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

  /* Cria as opções de atividades e restaura os IDs recebidos na URL. Recebe o evento, cria um checkbox por
     atividade e marca os IDs presentes nos parâmetros atividades; o envio fica bloqueado se não houver
     opções. Usada nas páginas de inscrição e de edição da seleção. */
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

  /* Cria os filtros por dia e prepara a agenda completa. Recebe o evento, ordena suas atividades, reúne as
     datas sem repetição e cria os botões antes de mostrar a lista completa. Usada ao montar os detalhes do
     evento. */
  function agenda(evento) {
    const atividades = E.atividades(evento);
    const dias = [
      /* Extrai a data de cada atividade. Recebe uma atividade e devolve data_atividade; os valores repetidos
         serão removidos pelo Set que gera os filtros de dia. Usada por map antes de obter os dias distintos
         da agenda com Set. */
      ...new Set(atividades.map((atividade) => atividade.data_atividade)),
    ];
    const filtros = raiz.querySelector("#programacao-dias");
    filtros.replaceChildren();
    /* Filtra e monta a agenda do dia escolhido ou de todos os dias. Recebe uma data ou texto vazio, refaz a
       lista de atividades e ajusta os botões; uma seleção sem itens gera uma mensagem na própria agenda.
       Usada na abertura e nos botões de data. */
    function mostrar(dia) {
      const selecionadas = atividades.filter(
        /* Confere se a atividade pertence ao dia escolhido, aceitando todas sem filtro. Recebe uma atividade
           e retorna true se o filtro estiver vazio ou sua data coincidir com o dia selecionado. Usada por
           filter ao montar a agenda. */
        (atividade) => !dia || atividade.data_atividade === dia,
      );
      texto(
        "#titulo-agenda",
        dia ? `Agenda · ${E.data(dia)}` : "Agenda completa",
      );
      const lista = raiz.querySelector("#programacao-agenda");
      lista.replaceChildren();
      /* Atualiza a aparência e o estado acessível de cada botão de dia. Recebe cada botão e compara data-dia
         com o filtro atual; altera suas classes e aria-pressed para indicar qual opção está selecionada.
         Executada a cada mudança do filtro da agenda. */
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
      /* Mostra a agenda do dia associado ao botão. Usa a data guardada no laço que criou o botão; a opção
         Todos os dias envia texto vazio para remover o filtro. Executada ao clicar em uma das datas ou em
         Todos os dias. */
      botao.addEventListener("click", () => mostrar(dia));
      filtros.append(botao);
    }
    mostrar("");
  }

  /* Monta os cartões e o total de todos os eventos recebidos. Recebe a lista do catálogo e gera capa, datas
     e links com o ID em cada cartão; atualiza o total e o aviso de lista vazia sem consultar inscrições da
     conta. Usada na lista demonstrativa Meus eventos. */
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

  /* Monta o catálogo público, o destaque e os filtros de localização. Recebe os eventos, prepara a navegação
     do destaque e aplica o filtro salvo; só entram no catálogo os registros públicos com inscrição aberta ou
     futura. Usada quando a página escolhida é home. */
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

    /* Cancela o temporizador de troca do destaque. Limpa o timeout atual e zera sua referência, impedindo a
       troca automática enquanto outro agendamento ou montagem assume o controle. Usada antes de reagendar e
       ao interromper ou deixar o carrossel inicial. */
    function parar() {
      window.clearTimeout(temporizador);
      temporizador = null;
    }

    /* Reinicia o temporizador se há vários destaques, a aba está visível e a rotação ativa. Limpa o timeout
       anterior e atualiza os rótulos de pausa; só cria uma nova troca com vários resultados, aba visível e
       controle sem cancelamento. Usada ao revisar o carrossel. */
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
      /* Avança para o próximo destaque. Envia indice + 1 para mostrar, que calcula a próxima posição e
         atualiza a capa, o destino e o nome acessível do destaque. Executada quando termina o intervalo de
         cinco segundos da rotação ativa. */
      temporizador = window.setTimeout(() => mostrar(indice + 1), intervalo);
    }

    /* Atualiza o destaque, seus links e controles ou oculta a área vazia. Usa encontrados[indice] para
       atualizar capa, rótulos e posição; sem registro, remove o href, limpa o conteúdo e interrompe a troca
       automática. Usada ao trocar o índice e após filtrar o catálogo. */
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

    /* Calcula o índice circular e atualiza o destaque. Recebe o número desejado e encerra se a lista estiver
       vazia; caso contrário, calcula uma posição circular e chama atualizarDestaque. Usada pelos botões de
       navegação e pelo temporizador. */
    function mostrar(numero) {
      if (!encontrados.length) return;
      /* O resto da divisão permite circular entre o primeiro e o último destaque nos dois sentidos. */
      indice = (numero + encontrados.length) % encontrados.length;
      atualizarDestaque();
    }

    signal.addEventListener("abort", parar, { once: true });
    /* Mostra o destaque anterior com navegação circular. Passa indice - 1 para mostrar; ao recuar do
       primeiro resultado, a navegação retorna ao último destaque disponível. Executada ao clicar no botão
       anterior do catálogo inicial. */
    anteriores.addEventListener("click", () => mostrar(indice - 1), { signal });
    /* Mostra o próximo destaque com navegação circular. Passa indice + 1 para mostrar; ao avançar do último
       resultado, a navegação retorna ao primeiro destaque disponível. Executada ao clicar no botão próximo
       do catálogo inicial. */
    proximos.addEventListener("click", () => mostrar(indice + 1), { signal });
    rotacao.addEventListener(
      "click",
      /* Alterna a pausa e revisa o temporizador. Inverte pausado e chama agendar, mantendo o texto do
         controle e o comportamento automático de acordo com a escolha do usuário. Executada ao clicar no
         controle de rotação do destaque. */
      () => {
        pausado = !pausado;
        agendar();
      },
      { signal },
    );
    carrossel.addEventListener(
      "focusin",
      /* Pausa a rotação automática para permitir a navegação com foco. Define pausado como true e revisa o
         agendamento, evitando que o destaque mude enquanto alguém interage com os controles pelo teclado.
         Executada no evento focusin do carrossel inicial. */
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
      /* Pausa se a preferência por menos movimento for ativada e revisa a rotação. Quando
         reduzirMovimento.matches é true, ativa a pausa; a preferência inversa apenas revisa a agenda, sem
         forçar a retomada. Executada quando essa preferência muda. */
      () => {
        if (reduzirMovimento.matches) pausado = true;
        agendar();
      },
      { signal },
    );

    /* Filtra por prazo e localização e refaz os cartões e o destaque. Recebe a localização ou null,
       seleciona os eventos elegíveis, refaz os cartões e reinicia o destaque no índice zero; também atualiza
       o aviso de lista vazia. Usada na abertura e ao receber uma nova localização. */
    function filtrar(local) {
      /* Remove acentos, espaços externos e diferença de maiúsculas. Recebe a UF ou a cidade, converte em
         texto e separa os acentos com normalize; devolve o resultado sem marcas, em minúsculas e sem espaços
         externos. Usada ao comparar UFs e cidades no filtro de localização. */
      const normalizar = (valor) =>
        String(valor || "")
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase()
          .trim();
      /* Mantém eventos com inscrições abertas ou futuras. Recebe um evento público e consulta
         E.situacaoInscricoes; só retorna true para abertas ou futuras, retirando inscrições encerradas ou
         indisponíveis. Usada por filter antes de aplicar a localização do catálogo. */
      const disponiveis = publicos.filter((evento) =>
        ["abertas", "futuras"].includes(E.situacaoInscricoes(evento)),
      );
      encontrados = disponiveis.filter(
        /* Compara UF e cidade ou aceita todos sem localização. Recebe um evento e compara UF e cidade após
           normalização; sem localização aceita todos, e sem cidade inclui o estado inteiro. Usada por filter
           ao selecionar os eventos do catálogo. */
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
      /* Aplica a localização recebida em evento.detail. Recebe o evento personalizado enviado por
         componente.js e encaminha seu detail para filtrar, atualizando a tela sem uma nova navegação.
         Executada no evento eas:localizacao emitido pelo cabeçalho. */
      (evento) => filtrar(evento.detail),
      {
        signal,
      },
    );
  }

  const tituloOriginal = document.title;
  /* Aguarda o acesso, consulta os eventos e monta a página, tratando falhas. Oculta o conteúdo durante a
     leitura, escolhe a montagem pelo tipo da página e trata falhas com nova tentativa; finally encerra o
     estado aria-busy. Usada na abertura e no botão Tentar novamente. */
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
