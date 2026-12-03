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

/* Identifica a tela administrativa e prepara sua montagem. Lê data-admin-pagina e os contêineres de conteúdo
   e estado; sem uma região administrativa, encerra antes de consultar ou montar informações. Executada uma
   vez ao carregar o script com defer. */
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

  /* Cria um elemento com classe e texto, sem interpretar HTML. Recebe a tag, uma classe opcional e o texto;
     aplica textContent e devolve o nó pronto para ser anexado ao painel. Usada na construção dos componentes
     administrativos. */
  function elemento(tag, classe = "", texto = "") {
    const no = document.createElement(tag);
    if (classe) no.className = classe;
    no.textContent = texto;
    return no;
  }

  /* Cria um cartão com título e devolve seu corpo. Recebe o título da seção, cria a estrutura de cartão e a
     adiciona a admin-informacoes; retorna o corpo onde os campos ou linhas serão inseridos. Usada ao montar
     fichas, tabelas e perfis de palestrantes. */
  function painel(titulo) {
    const secao = elemento("section", "cartao");
    const corpo = elemento("div", "cartao-conteudo");
    corpo.append(elemento("h2", "cartao-titulo", titulo));
    secao.append(corpo);
    paineis.append(secao);
    return corpo;
  }

  /* Organiza pares de rótulo e valor em uma ficha. Recebe o título e uma lista de pares, criando termos dt e
     valores dd; campos null ou undefined aparecem como Não informado. Usada na apresentação dos dados do
     evento e da programação. */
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

  /* Monta uma tabela acessível ou mostra a mensagem de lista vazia. Recebe título, colunas, linhas e a
     mensagem vazia; define cabeçalhos e uma região com rolagem para que os dados possam ser lidos por
     teclado. Usada nas consultas com registros tabulares. */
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
      /* Cria cada célula e usa a primeira como cabeçalho da linha. Recebe o valor e sua posição na linha; a
         primeira célula usa th com scope=row e as demais usam td, tratando valores ausentes. Executada ao
         preencher os valores de uma tabela. */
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

  /* Monta cartões de resumo a partir dos totais recebidos. Recebe pares de nome e total e cria um cartão
     para cada um; o conjunto recebe um rótulo acessível de resumo dos registros. Usada nas telas com
     indicadores administrativos. */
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

  /* Calcula totais e apresenta a tabela geral de eventos. Recebe todos os eventos carregados, calcula vagas
     e atividades e conta IDs de palestrantes sem repetição; cada registro também vira uma linha da tabela.
     Usada quando a tela escolhida é gerenciamento. */
  function gerenciamento(eventos) {
    indicadores([
      ["Eventos cadastrados", eventos.length],
      /* Soma as vagas de cada evento, considerando zero quando faltam. Recebe o acumulador e o evento atual
         e devolve o total atualizado; limite_vagas ausente contribui com zero em vez de interromper a soma.
         Usada por reduce no indicador de vagas ofertadas. */
      ["Vagas ofertadas", eventos.reduce((soma, evento) => soma + (evento.limite_vagas || 0), 0)],
      /* Soma a quantidade de atividades de cada evento. Recebe a soma anterior e o evento e acrescenta o
         tamanho de suas atividades; quando a lista não existe, acrescenta zero. Usada por reduce no
         indicador geral de atividades. */
      ["Atividades", eventos.reduce((soma, evento) => soma + (evento.atividades || []).length, 0)],
      /* Reúne os IDs de palestrantes de cada evento. Devolve os IDs das pessoas vinculadas ao evento atual;
         flatMap reúne os resultados e Set remove repetições no total geral. Usada por flatMap antes de
         contar os IDs distintos com Set. */
      ["Palestrantes", new Set(eventos.flatMap((evento) => (evento.palestrantes || []).map(/* Retorna o ID de cada palestrante. Recebe um perfil e devolve apenas pessoa.id, mantendo a contagem
         baseada no identificador mesmo que nomes se repitam. Usada pelo map interno ao calcular o total de
         pessoas distintas. */ (pessoa) => pessoa.id))).size],
    ]);
    tabela(
      "Eventos cadastrados",
      ["Evento", "Período", "Local", "Vagas", "Inscrição", "Situação"],
      /* Prepara as colunas de cada evento. Recebe um registro e retorna um vetor com nome, período, local,
         vagas, preço e situação, na mesma ordem dos títulos da tabela. Usada por map ao montar a tabela de
         eventos cadastrados. */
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

  /* Apresenta a capa e a ficha completa do evento. Recebe o evento selecionado, insere a capa quando
     disponível e organiza seus campos de cadastro, prazos, acesso e certificados em uma ficha. Usada quando
     a tela escolhida é informacoes. */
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

  /* Monta a tabela de atividades do evento em ordem cronológica. Recebe o evento selecionado e reutiliza a
     ordenação de E.atividades; quando não há registros, tabela mostra o aviso definido para essa tela. Usada
     quando a tela escolhida é atividades. */
  function atividades(evento) {
    tabela(
      "Atividades do evento",
      ["Atividade", "Tipo", "Data", "Horário", "Local", "Vagas", "Palestrantes"],
      /* Prepara os valores de cada atividade, incluindo os palestrantes. Recebe uma atividade e devolve as
         colunas de nome, tipo, data, horário, local, vagas e palestrantes, usando as formatações de
         EASEventos. Usada por map ao preencher a tabela de atividades. */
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

  /* Apresenta uma ficha para cada atividade ou informa a ausência delas. Recebe o evento e percorre suas
     atividades por data e horário, montando uma ficha com detalhes; sem atividades, mostra uma mensagem no
     painel. Usada quando a tela escolhida é programacao. */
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

  /* Monta os perfis com foto e informações disponíveis. Recebe o evento e usa somente os campos disponíveis
     de cada pessoa; as fotos carregam sob demanda e uma lista vazia produz o aviso correspondente. Usada
     quando a tela escolhida é palestrantes. */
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

  /* Calcula indicadores e apresenta os integrantes da organização. Recebe o evento e seus registros
     administrativos, usando uma lista vazia quando falta equipe; resume funções e certificados antes de
     montar a tabela. Usada quando a tela escolhida é equipe. */
  function equipe(evento, registros) {
    const membros = registros.equipe || [];
    indicadores([
      ["Integrantes", membros.length],
      /* Extrai a função de cada integrante. Recebe um membro e devolve membro.funcao; a lista resultante é
         convertida em Set para contar cada função apenas uma vez. Usada por map antes de contar as funções
         distintas com Set. */
      ["Funções", new Set(membros.map((membro) => membro.funcao)).size],
      /* Seleciona integrantes com certificado Apto. Recebe um membro e retorna true somente para certificado
         igual a Apto, selecionando os registros que entram nesse indicador. Usada por filter ao calcular o
         indicador de aptos. */
      ["Aptos ao certificado", membros.filter((membro) => membro.certificado === "Apto").length],
      /* Seleciona integrantes com certificado Pendente. Recebe um membro e retorna true somente para
         certificado igual a Pendente, deixando outras situações fora da contagem de pendências. Usada por
         filter ao calcular as pendências da equipe. */
      ["Pendências", membros.filter((membro) => membro.certificado === "Pendente").length],
    ]);
    ficha("Organização", [["Organizador", evento.organizador]]);
    tabela(
      "Integrantes da equipe",
      ["Integrante", "Função", "Permissões", "Certificado"],
      /* Prepara nome, função, permissões e certificado de cada integrante. Recebe o membro e devolve seus
         quatro campos na ordem esperada pelo cabeçalho, mantendo as permissões como descrição dos registros.
         Usada por map ao montar a tabela da equipe. */
      membros.map((membro) => [membro.nome, membro.funcao, membro.permissoes, membro.certificado]),
      "Nenhum integrante de equipe informado para este evento.",
    );
  }

  /* Agrupa presenças e cria uma tabela para cada atividade. Recebe o evento e as frequências cadastradas;
     soma participantes nos indicadores e relaciona cada lista ao ID da atividade que será apresentada. Usada
     quando a tela escolhida é frequencia. */
  function frequencia(evento, registros) {
    const frequencias = registros.frequencias || [];
    /* Retorna os participantes de cada registro ou uma lista vazia. Recebe um registro de frequência e
       devolve sua lista de participantes ou []; flatMap junta essas listas para calcular os indicadores
       gerais. Usada por flatMap para calcular os totais de frequência. */
    const participantes = frequencias.flatMap((registro) => registro.participantes || []);
    indicadores([
      ["Registros de participação", participantes.length],
      /* Seleciona participantes com situação presente. Recebe um participante e retorna true somente se
         status é presente; o tamanho da lista filtrada é o total de presenças. Usada por filter ao calcular
         o indicador de presenças. */
      ["Presenças", participantes.filter((pessoa) => pessoa.status === "presente").length],
      /* Seleciona participantes com situação pendente. Recebe um participante e retorna true somente se
         status é pendente; as demais situações não entram no total de pendências. Usada por filter ao
         calcular as pendências de frequência. */
      ["Pendências", participantes.filter((pessoa) => pessoa.status === "pendente").length],
      ["Atividades", (evento.atividades || []).length],
    ]);
    for ( const atividade of E.atividades(evento)) {
      const pessoas = frequencias
        /* Confere se o registro pertence à atividade atual. Recebe um registro administrativo e compara
           atividade_id com a atividade do laço atual, evitando misturar presenças de atividades diferentes.
           Usada por filter antes de montar sua tabela de frequência. */
        .filter((registro) => registro.atividade_id === atividade.id)
        /* Reúne os participantes dos registros já filtrados. Recebe um registro da atividade escolhida e
           devolve participantes ou []; os resultados são unidos para preencher a tabela dessa atividade.
           Usada por flatMap na tabela de uma atividade específica. */
        .flatMap((registro) => registro.participantes || []);
      tabela(
        `${atividade.nome_atividade} · ${E.data(atividade.data_atividade)} · ${atividade.horario_inicio} às ${atividade.horario_termino}`,
        ["Participante", "E-mail", "Situação"],
        /* Prepara nome, e-mail e situação legível de cada participante. Recebe um participante e devolve
           suas colunas, traduzindo presente para Presente e usando Pendente nos demais casos exibidos. Usada
           por map ao preencher a tabela de frequência. */
        pessoas.map((pessoa) => [pessoa.nome, pessoa.email, pessoa.status === "presente" ? "Presente" : "Pendente"]),
        "Nenhum registro de presença informado para esta atividade.",
      );
    }
  }

  /* Calcula os totais de entrada e monta a lista e o histórico. Recebe o evento e os credenciamentos,
     calcula entradas e percentual e cria duas tabelas; sem registros, mantém os totais em zero e mostra os
     avisos. Usada quando a tela escolhida é credenciamento. */
  function credenciamento(evento, registros) {
    const participantes = registros.credenciamentos || [];
    /* Seleciona quem já está credenciado. Recebe uma pessoa e retorna true para status credenciado; essa
       seleção fornece o numerador da taxa de entrada e as linhas do histórico. Usada por filter nos totais e
       no histórico de entrada. */
    const credenciados = participantes.filter((pessoa) => pessoa.status === "credenciado");
    indicadores([
      ["Inscritos", participantes.length],
      ["Credenciados", credenciados.length],
      /* Seleciona quem ainda está aguardando. Recebe uma pessoa e retorna true para status aguardando; a
         quantidade selecionada aparece no indicador de pessoas que ainda esperam entrada. Usada por filter
         ao calcular a fila de credenciamento. */
      ["Aguardando", participantes.filter((pessoa) => pessoa.status === "aguardando").length],
      ["Taxa de entrada", participantes.length ? `${Math.round(credenciados.length / participantes.length * 100)}%` : "0%"],
    ]);
    tabela(
      "Participantes do evento",
      ["Participante", "Inscrição", "Situação"],
      /* Prepara nome, inscrição e situação legível de cada pessoa. Recebe uma pessoa e devolve as três
         colunas da lista, traduzindo o código credenciado e apresentando Aguardando nos demais casos
         exibidos. Usada por map na lista de participantes do evento. */
      participantes.map((pessoa) => [pessoa.nome, pessoa.inscricao, pessoa.status === "credenciado" ? "Credenciado" : "Aguardando"]),
      "Nenhum participante informado para este evento.",
    );
    tabela(
      "Histórico de credenciamentos",
      ["Horário", "Participante", "Inscrição", "Método"],
      /* Prepara horário, participante, inscrição e método de entrada. Recebe uma pessoa já credenciada e
         devolve as quatro colunas do histórico; horário e método são dados existentes no JSON. Usada por map
         ao preencher o histórico de credenciamento. */
      credenciados.map((pessoa) => [pessoa.horario, pessoa.nome, pessoa.inscricao, pessoa.metodo]),
      "Nenhum credenciamento informado para este evento.",
    );
  }

  /* Busca administracao.json, valida sua lista e devolve os registros. Usa a raiz do projeto para buscar o
     arquivo sem cache; lança erro para resposta HTTP ruim ou quando dados.eventos não é uma lista. Usada nas
     telas de equipe, frequência e credenciamento. */
  async function carregarRegistros() {
    const resposta = await fetch(new URL("assets/dados/administracao.json", raizProjeto), { cache: "no-store" });
    if (!resposta.ok) throw new Error("Não foi possível carregar os registros administrativos.");
    const dados = await resposta.json();
    if (!Array.isArray(dados.eventos)) throw new Error("Os registros administrativos estão em um formato inválido.");
    return dados.eventos;
  }

  /* Aguarda a autenticação, consulta os dados e monta a tela escolhida. Após confirmar o acesso, carrega
     catálogo e registros necessários em paralelo; escolhe a função da tela e apresenta uma mensagem se a
     consulta falhar. Executada uma vez ao iniciar a página administrativa. */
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
        /* Compara cada evento_id com o evento selecionado. Recebe cada registro administrativo e retorna
           true para o evento atual; se nada corresponder, a tela trabalha com um objeto vazio. Usada por
           find ao relacionar os registros administrativos à tela. */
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
