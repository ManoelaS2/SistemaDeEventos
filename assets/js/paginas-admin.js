/*
 * CONSULTAS ADMINISTRATIVAS DO PROTÓTIPO
 *
 * Responsabilidades: montar as telas de eventos cadastrados, dados do evento,
 * atividades, programação, palestrantes, equipe, frequência e credenciamento a partir
 * do atributo data-admin-pagina.
 *
 * Executado com defer, aguarda EASAutenticacao.pronta e só apresenta dados após o
 * acesso ser liberado. window.EASEventos fornece o catálogo e as formatações; equipe,
 * frequência e credenciamento consultam também assets/dados/administracao.json.
 *
 * A visão geral usa todos os eventos. As demais telas selecionam o evento da URL e
 * associam registros administrativos por evento_id; as listas de presença usam também
 * atividade_id. Ausência de registros gera indicadores e mensagens correspondentes.
 *
 * Os painéis, fichas e tabelas são criados com elementos do DOM e textContent. Este
 * arquivo apenas apresenta registros: não cria eventos, altera atividades, cadastra
 * pessoas, registra presença ou entrada, emite certificados ou grava os JSONs.
 */

(() => {
  "use strict";
  const E = window.EASEventos;
  const raizProjeto = new URL("../../", document.currentScript.src);
  const raiz = document.querySelector("[data-admin-pagina]");
  if (!raiz) return;
  const tipo = raiz.dataset.adminPagina;
  const estado = raiz.querySelector("[data-admin-estado]");
  const conteudo = raiz.querySelector("[data-admin-conteudo]");
  const paineis = raiz.querySelector("#admin-informacoes");

  function elemento(tag, classe = "", texto = "") {
    const no = document.createElement(tag);
    if (classe) no.className = classe;
    no.textContent = texto;
    return no;
  }

  function painel(titulo) {
    const secao = elemento("section", "cartao");
    const corpo = elemento("div", "cartao-conteudo");
    corpo.append(elemento("h2", "cartao-titulo", titulo));
    secao.append(corpo);
    paineis.append(secao);
    return corpo;
  }

  function ficha(titulo, campos) {
    const corpo = painel(titulo);
    const lista = elemento("dl", "evento-ficha");
    for ( const [nome, valor] of campos) {
      const linha = elemento("div");
      linha.append(
        elemento("dt", "", nome),
        elemento("dd", "", valor ?? "Não informado"),
      );
      lista.append(linha);
    }
    corpo.append(lista);
  }

  /* Cria os cabeçalhos com scope para relacionar as células aos títulos na leitura assistiva. */
  function tabela(titulo, colunas, linhas, vazio) {
    const corpo = painel(titulo);
    if (!linhas.length) {
      corpo.append(elemento("p", "texto-auxiliar", vazio));
      return;
    }
    const regiao = elemento("div", "tabela-rolagem");
    regiao.tabIndex = 0;
    regiao.setAttribute("role", "region");
    regiao.setAttribute("aria-label", titulo);
    const tabela = elemento("table", "tabela-painel");
    const cabecalho = elemento("thead");
    const titulos = elemento("tr");
    for ( const tituloColuna of colunas) {
      const celula = elemento("th", "", tituloColuna);
      celula.scope = "col";
      titulos.append(celula);
    }
    cabecalho.append(titulos);
    const dados = elemento("tbody");
    for ( const valores of linhas) {
      const linha = elemento("tr");
      valores.forEach((valor, indice) => {
        const celula = elemento(indice ? "td" : "th", "", valor ?? "Não informado");
        if (!indice) celula.scope = "row";
        linha.append(celula);
      });
      dados.append(linha);
    }
    tabela.append(cabecalho, dados);
    regiao.append(tabela);
    corpo.append(regiao);
  }

  function indicadores(campos) {
    const resumo = elemento("section", "grade admin-stats");
    resumo.setAttribute("aria-label", "Resumo dos registros");
    for ( const [nome, total] of campos) {
      const cartao = elemento("article", "cartao");
      const corpo = elemento("div", "cartao-conteudo");
      corpo.append(
        elemento("span", "cartao-legenda", nome),
        elemento("strong", "cartao-dado", total),
      );
      cartao.append(corpo);
      resumo.append(cartao);
    }
    paineis.append(resumo);
  }

  function gerenciamento(eventos) {
    indicadores([
      ["Eventos cadastrados", eventos.length],
      ["Vagas ofertadas", eventos.reduce((soma, evento) => soma + (evento.limite_vagas || 0), 0)],
      ["Atividades", eventos.reduce((soma, evento) => soma + (evento.atividades || []).length, 0)],
      /* Reúne os IDs de todos os eventos e remove duplicatas para contar cada palestrante uma única vez. */
      ["Palestrantes", new Set(eventos.flatMap((evento) => (evento.palestrantes || []).map((pessoa) => pessoa.id))).size],
    ]);
    tabela(
      "Eventos cadastrados",
      ["Evento", "Período", "Local", "Vagas", "Inscrição", "Situação"],
      eventos.map((evento) => [
        evento.nome_evento,
        E.periodo(evento.data_inicio, evento.data_termino),
        [evento.cidade, evento.estado].filter(Boolean).join(" / "),
        evento.limite_vagas,
        E.preco(evento),
        E.rotulo(evento.status),
      ]),
      "Nenhum evento cadastrado.",
    );
  }

  function informacoes(evento) {
    if (evento.imagem_capa) {
      const capa = elemento("img", "admin-consulta-capa");
      capa.src = E.imagem(evento.imagem_capa);
      capa.alt = evento.imagem_capa_alt || "";
      paineis.append(capa);
    }
    ficha("Informações do evento", [
      ["Nome", evento.nome_evento],
      ["Descrição", evento.descricao],
      ["Organização", evento.organizador],
      ["Categoria", E.rotulo(evento.categoria)],
      ["Modalidade", E.rotulo(evento.modalidade)],
      ["Período", E.periodo(evento.data_inicio, evento.data_termino)],
      ["Local", [evento.local, evento.cidade, evento.estado].filter(Boolean).join(" · ")],
      ["Fuso horário", evento.fuso_horario],
      ["Período de inscrição", E.periodo(evento.inicio_inscricao, evento.prazo_inscricao)],
      ["Vagas", evento.limite_vagas],
      ["Inscrição", E.preco(evento)],
      ["Visibilidade", evento.visibilidade === "publico" ? "Público" : "Privado"],
      ["Situação", E.rotulo(evento.status)],
      ["Certificados", evento.certificados === "apos-evento" ? "Emissão após o evento" : "Sem emissão"],
    ]);
  }

  function atividades(evento) {
    tabela(
      "Atividades do evento",
      ["Atividade", "Tipo", "Data", "Horário", "Local", "Vagas", "Palestrantes"],
      E.atividades(evento).map((atividade) => [
        atividade.nome_atividade,
        E.rotulo(atividade.tipo_atividade),
        E.data(atividade.data_atividade),
        `${atividade.horario_inicio} às ${atividade.horario_termino}`,
        atividade.local_atividade,
        atividade.limite_vagas,
        E.nomesPalestrantes(evento, atividade),
      ]),
      "Nenhuma atividade cadastrada neste evento.",
    );
  }

  function programacao(evento) {
    for ( const atividade of E.atividades(evento)) {
      ficha(atividade.nome_atividade, [
        ["Tipo", E.rotulo(atividade.tipo_atividade)],
        ["Descrição", atividade.descricao_atividade],
        ["Data", E.data(atividade.data_atividade)],
        ["Horário", `${atividade.horario_inicio} às ${atividade.horario_termino}`],
        ["Local", atividade.local_atividade || evento.local],
        ["Palestrantes", E.nomesPalestrantes(evento, atividade)],
        ["Vagas", atividade.limite_vagas],
        ["Inscrição obrigatória", atividade.exige_inscricao ? "Sim" : "Não"],
      ]);
    }
    if (!E.atividades(evento).length)
      paineis.append(elemento("p", "evento-resumo", "Nenhuma atividade programada neste evento."));
  }

  function palestrantes(evento) {
    for ( const pessoa of evento.palestrantes || []) {
      const corpo = painel(pessoa.nome);
      if (pessoa.foto) {
        const foto = elemento("img", "admin-consulta-retrato");
        foto.src = E.imagem(pessoa.foto);
        foto.alt = pessoa.foto_alt || "";
        foto.loading = "lazy";
        corpo.append(foto);
      }
      for ( const valor of [pessoa.cargo, pessoa.instituicao, pessoa.biografia])
        if (valor) corpo.append(elemento("p", "evento-resumo", valor));
    }
    if (!(evento.palestrantes || []).length)
      paineis.append(elemento("p", "evento-resumo", "Nenhum palestrante cadastrado neste evento."));
  }

  function equipe(evento, registros) {
    const membros = registros.equipe || [];
    indicadores([
      ["Integrantes", membros.length],
      ["Funções", new Set(membros.map((membro) => membro.funcao)).size],
      ["Aptos ao certificado", membros.filter((membro) => membro.certificado === "Apto").length],
      ["Pendências", membros.filter((membro) => membro.certificado === "Pendente").length],
    ]);
    ficha("Organização", [["Organizador", evento.organizador]]);
    tabela(
      "Integrantes da equipe",
      ["Integrante", "Função", "Permissões", "Certificado"],
      membros.map((membro) => [membro.nome, membro.funcao, membro.permissoes, membro.certificado]),
      "Nenhum integrante de equipe informado para este evento.",
    );
  }

  function frequencia(evento, registros) {
    const frequencias = registros.frequencias || [];
    /* Agrupa as presenças de todas as atividades para calcular os indicadores gerais. */
    const participantes = frequencias.flatMap((registro) => registro.participantes || []);
    indicadores([
      ["Registros de participação", participantes.length],
      ["Presenças", participantes.filter((pessoa) => pessoa.status === "presente").length],
      ["Pendências", participantes.filter((pessoa) => pessoa.status === "pendente").length],
      ["Atividades", (evento.atividades || []).length],
    ]);
    for ( const atividade of E.atividades(evento)) {
      const pessoas = frequencias
        .filter((registro) => registro.atividade_id === atividade.id)
        .flatMap((registro) => registro.participantes || []);
      tabela(
        `${atividade.nome_atividade} · ${E.data(atividade.data_atividade)} · ${atividade.horario_inicio} às ${atividade.horario_termino}`,
        ["Participante", "E-mail", "Situação"],
        pessoas.map((pessoa) => [pessoa.nome, pessoa.email, pessoa.status === "presente" ? "Presente" : "Pendente"]),
        "Nenhum registro de presença informado para esta atividade.",
      );
    }
  }

  function credenciamento(evento, registros) {
    const participantes = registros.credenciamentos || [];
    const credenciados = participantes.filter((pessoa) => pessoa.status === "credenciado");
    indicadores([
      ["Inscritos", participantes.length],
      ["Credenciados", credenciados.length],
      ["Aguardando", participantes.filter((pessoa) => pessoa.status === "aguardando").length],
      ["Taxa de entrada", participantes.length ? `${Math.round(credenciados.length / participantes.length * 100)}%` : "0%"],
    ]);
    tabela(
      "Participantes do evento",
      ["Participante", "Inscrição", "Situação"],
      participantes.map((pessoa) => [pessoa.nome, pessoa.inscricao, pessoa.status === "credenciado" ? "Credenciado" : "Aguardando"]),
      "Nenhum participante informado para este evento.",
    );
    tabela(
      "Histórico de credenciamentos",
      ["Horário", "Participante", "Inscrição", "Método"],
      credenciados.map((pessoa) => [pessoa.horario, pessoa.nome, pessoa.inscricao, pessoa.metodo]),
      "Nenhum credenciamento informado para este evento.",
    );
  }

  async function carregarRegistros() {
    const resposta = await fetch(new URL("assets/dados/administracao.json", raizProjeto), { cache: "no-store" });
    if (!resposta.ok) throw new Error("Não foi possível carregar os registros administrativos.");
    const dados = await resposta.json();
    if (!Array.isArray(dados.eventos)) throw new Error("Os registros administrativos estão em um formato inválido.");
    return dados.eventos;
  }

  async function iniciar() {
    await window.EASAutenticacao.pronta;
    if (document.documentElement.dataset.acesso !== "liberado") return;
    try {
      /* Consulta o catálogo e, quando necessário, os registros administrativos em paralelo. */
      const [eventos, registros] = await Promise.all([
        E.carregar(),
        ["equipe", "frequencia", "credenciamento"].includes(tipo) ? carregarRegistros() : Promise.resolve([]),
      ]);
      if (tipo === "gerenciamento") gerenciamento(eventos);
      else if (!eventos.length) {
        paineis.append(elemento("p", "evento-resumo", "Nenhum evento cadastrado."));
      } else {
        const evento = E.selecionar(eventos);
        raiz.querySelector("[data-admin-resumo]").textContent = `${evento.nome_evento} · ${E.periodo(evento.data_inicio, evento.data_termino)} · ${evento.cidade || evento.local || "Local a confirmar"}`;
        /* Relaciona os registros ao evento escolhido na URL; usa um objeto vazio quando não há dados. */
        const registro = registros.find((item) => item.evento_id === evento.id) || {};
        /* Escolhe a função da tela pelo atributo data-admin-pagina, reutilizando este script nas
           consultas. */
        const paginas = { informacoes, atividades, programacao, palestrantes, equipe, frequencia, credenciamento };
        paginas[tipo](evento, registro);
        E.preservarContexto();
      }
      conteudo.hidden = false;
      estado.hidden = true;
    } catch (erro) {
      estado.querySelector("p").textContent = erro instanceof SyntaxError
        ? "Os dados estão em um formato inválido."
        : erro.message;
    } finally {
      raiz.setAttribute("aria-busy", "false");
    }
  }
  iniciar();
})();
