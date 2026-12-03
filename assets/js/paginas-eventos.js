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

/*
 * Inicia este módulo pela função imediata descrita abaixo.
 *
 * Função imediata: cria um escopo privado e executa a inicialização uma vez ao carregar este
 * arquivo. Constantes, funções e estado permanecem locais; somente as APIs atribuídas
 * explicitamente a window ficam disponíveis aos demais scripts.
 * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
 */
(() => {
  /*
   * Ativa o modo estrito deste escopo para transformar usos incorretos, como atribuições a
   * variáveis não declaradas, em erros detectáveis.
   */
  "use strict";
  /*
   * Define E: referência curta à API compartilhada window.EASEventos. Inicializa com
   * window.EASEventos.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const E = window.EASEventos;
  /*
   * Define raiz. Inicializa com o primeiro elemento que corresponde a o texto
   * "[data-eventos-pagina]", dentro da região consultada.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const raiz = document.querySelector("[data-eventos-pagina]");
  /*
   * Encerra a preparação se o ponto de montagem ou controle não existe; o mesmo script pode ser
   * importado em páginas que não oferecem esse recurso.
   */
  if (!raiz) /* Encerra antecipadamente esta execução, sem executar o restante do bloco da função. */ return;
  /*
   * Define tipo. Inicializa com raiz.dataset.eventosPagina.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const tipo = raiz.dataset.eventosPagina;
  /*
   * Define conteudo. Inicializa com o primeiro elemento que corresponde a o texto
   * "[data-eventos-conteudo]", dentro da região consultada.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const conteudo = raiz.querySelector("[data-eventos-conteudo]");
  /*
   * Define estado. Inicializa com o primeiro elemento que corresponde a o texto
   * "[data-eventos-estado]", dentro da região consultada.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const estado = raiz.querySelector("[data-eventos-estado]");
  /*
   * Define mensagem. Inicializa com o primeiro elemento que corresponde a o texto "p", dentro da
   * região consultada.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const mensagem = estado.querySelector("p");
  /*
   * Define tentar. Inicializa com o primeiro elemento que corresponde a o texto "button", dentro da
   * região consultada.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const tentar = estado.querySelector("button");
  /*
   * Reserva o estado controleCarrossel: controlador que cancela eventos e temporizadores de uma
   * montagem anterior. Inicializa com null.
   * let permite atualizar esse valor conforme o usuário interage ou a consulta avança.
   */
  let controleCarrossel = null;

  /*
   * Função elemento: Cria um nó com classe opcional e texto literal, sem interpretar conteúdo do
   * JSON como marcação HTML.
   *
   * @param tag - nome do elemento HTML que será criado, como p, div, table ou img.
   * @param classe - classes CSS a aplicar ao novo elemento, separadas por espaços. Padrão "": não
   * aplicar classes adicionais quando omitido.
   * @param texto - conteúdo literal do elemento, inserido sem interpretar marcação HTML. Padrão "":
   * criar o elemento sem conteúdo inicial.
   * @returns elemento ainda não inserido no documento.
   */
  function elemento(tag, classe = "", texto = "") {
    /*
     * Define no. Inicializa com um novo elemento HTML do tipo tag, inicialmente fora do documento.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const no = document.createElement(tag);
    /*
     * Aplica classes apenas quando a função recebeu um nome não vazio, mantendo o elemento padrão
     * quando a especialização foi omitida.
     */
    if (classe) /* Atualiza no.className com classe; atribui as classes de apresentação previstas pelos estilos compartilhados. */ no.className = classe;
    /*
     * Atualiza no.textContent com texto; substitui o conteúdo textual, sem interpretar os valores
     * como HTML.
     */
    no.textContent = texto;
    /*
     * Encerra esta execução devolvendo no ao chamador de elemento.
     */
    return no;
  }

  /*
   * Função texto: Localiza um elemento dentro da raiz da tela e substitui seu texto com o valor
   * recebido.
   *
   * @param seletor - seletor CSS usado para localizar o destino dentro da raiz da tela.
   * @param valor - valor da operação, do campo ou do item da coleção processada.
   * @returns nenhum valor; atualiza somente o texto do destino.
   */
  function texto(seletor, valor) {
    /*
     * Atualiza raiz.querySelector(seletor).textContent com valor; substitui o conteúdo textual, sem
     * interpretar os valores como HTML.
     */
    raiz.querySelector(seletor).textContent = valor;
  }

  /*
   * Função imagem: Cria uma imagem, aplica descrição alternativa e resolve seu endereço; sem
   * caminho oculta o recurso provisório.
   *
   * @param caminho - caminho relativo ou segmento de rota que a função resolve a partir de sua
   * base.
   * @param descricao - texto alternativo que descreve a imagem quando informado no catálogo.
   * @param classe - classes CSS a aplicar ao novo elemento, separadas por espaços.
   * @returns elemento img configurado.
   */
  function imagem(caminho, descricao, classe) {
    /*
     * Define foto. Inicializa com a chamada de elemento; essa função cria um nó com classe opcional
     * e texto literal, sem interpretar conteúdo do JSON como marcação HTML..
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const foto = elemento("img", classe);
    /*
     * Atualiza foto.alt com descricao || "", usando a alternativa quando o primeiro valor é falso
     * ou vazio; fornece a descrição alternativa da imagem ou mantém vazio o recurso provisório.
     */
    foto.alt = descricao || "";
    /*
     * Decide este ramo pela expressão caminho. Quando a condição não é atendida, segue a
     * alternativa ou as instruções seguintes.
     */
    if (caminho) /* Atualiza foto.src com a chamada de imagem; essa função cria uma imagem, aplica descrição alternativa e resolve seu endereço; sem caminho oculta o recurso provisório.; aponta a imagem para o endereço resolvido a partir do recurso do catálogo. */ foto.src = E.imagem(caminho);
    else /* Atualiza foto.hidden com true; sincroniza a visibilidade com o estado de acesso, carregamento ou quantidade de resultados. */ foto.hidden = true;
    /*
     * Encerra esta execução devolvendo foto ao chamador de imagem.
     */
    return foto;
  }

  /*
   * Função ficha: Limpa a ficha anterior e monta pares de título e valor em dt e dd, usando A
   * confirmar quando o valor é nulo ou ausente.
   *
   * @param destino - seletor CSS da região que receberá os elementos montados.
   * @param campos - lista de pares com rótulo e valor para a ficha ou os indicadores.
   * @returns nenhum valor; atualiza a ficha da tela.
   */
  function ficha(destino, campos) {
    /*
     * Define lista. Inicializa com o primeiro elemento que corresponde a destino, dentro da região
     * consultada.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const lista = raiz.querySelector(destino);
    /*
     * Operação: a limpeza dos filhos atuais antes de reconstruir a região.
     */
    lista.replaceChildren();
    /*
     * Percorre os valores de campos, um por vez; o vínculo const [titulo, valor] representa o item
     * atual. O laço monta ou valida cada registro mantendo sua ordem.
     * ?? usa a alternativa somente para null ou undefined, preservando valores válidos como zero.
     */
    for (/* Define [titulo, valor]. Recebe o item ou os campos desta iteração. A desestruturação por posição extrai [titulo, valor] do par ou da lista sem repetir acessos por índice. const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando usado. */ const [titulo, valor] of campos) {
      /*
       * Define linha. Inicializa com a chamada de elemento; essa função cria um nó com classe
       * opcional e texto literal, sem interpretar conteúdo do JSON como marcação HTML..
       * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
       * quando usado.
       */
      const linha = elemento("div");
      /*
       * Operação: a inserção de a chamada de elemento; essa função cria um nó com classe opcional e
       * texto literal, sem interpretar conteúdo do JSON como marcação HTML.; a chamada de elemento;
       * essa função cria um nó com classe opcional e texto literal, sem interpretar conteúdo do
       * JSON como marcação HTML. no final do elemento, preservando a ordem dos argumentos.
       * ?? usa a alternativa somente para null ou undefined, preservando valores válidos como zero.
       */
      linha.append(
        elemento("dt", "", titulo),
        elemento("dd", "", valor ?? "A confirmar"),
      );
      /*
       * Operação: a inserção de linha no final do elemento, preservando a ordem dos argumentos.
       */
      lista.append(linha);
    }
  }

  /*
   * Função palestrantes: Substitui os perfis apresentados por figuras com nome, cargo e imagem, ou
   * mostra que ainda não há palestrantes definidos.
   *
   * @param destino - seletor CSS da região que receberá os elementos montados.
   * @param evento - registro do evento usado para obter seus campos, atividades e palestrantes.
   * @returns nenhum valor; preenche a lista do destino.
   */
  function palestrantes(destino, evento) {
    /*
     * Define lista. Inicializa com o primeiro elemento que corresponde a destino, dentro da região
     * consultada.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const lista = raiz.querySelector(destino);
    /*
     * Operação: a limpeza dos filhos atuais antes de reconstruir a região.
     */
    lista.replaceChildren();
    /*
     * Percorre os valores de evento.palestrantes || [], usando a alternativa quando o primeiro
     * valor é falso ou vazio, um por vez; o vínculo const pessoa representa o item atual. O laço
     * monta ou valida cada registro mantendo sua ordem.
     */
    for (/* Define pessoa. Recebe o item ou os campos desta iteração. const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando usado. */ const pessoa of evento.palestrantes || []) {
      /*
       * Define perfil. Inicializa com a chamada de elemento; essa função cria um nó com classe
       * opcional e texto literal, sem interpretar conteúdo do JSON como marcação HTML..
       * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
       * quando usado.
       */
      const perfil = elemento("figure", "perfil");
      /*
       * Define legenda. Inicializa com a chamada de elemento; essa função cria um nó com classe
       * opcional e texto literal, sem interpretar conteúdo do JSON como marcação HTML..
       * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
       * quando usado.
       */
      const legenda = elemento("figcaption", "perfil-nome", pessoa.nome);
      /*
       * Decide este ramo pela expressão pessoa.cargo. Quando a condição não é atendida, segue a
       * alternativa ou as instruções seguintes.
       */
      if (pessoa.cargo)
        /*
         * Operação: a inserção de a chamada de elemento; essa função cria um nó com classe opcional
         * e texto literal, sem interpretar conteúdo do JSON como marcação HTML. no final do
         * elemento, preservando a ordem dos argumentos.
         */
        legenda.append(elemento("span", "perfil-cargo", pessoa.cargo));
      /*
       * Operação: a inserção de a chamada de imagem; essa função cria uma imagem, aplica descrição
       * alternativa e resolve seu endereço; sem caminho oculta o recurso provisório.; legenda no
       * final do elemento, preservando a ordem dos argumentos.
       */
      perfil.append(
        imagem(
          pessoa.foto,
          pessoa.foto_alt,
          "perfil-foto perfil-foto--palestrante",
        ),
        legenda,
      );
      /*
       * Operação: a inserção de perfil no final do elemento, preservando a ordem dos argumentos.
       */
      lista.append(perfil);
    }
    /*
     * Decide este ramo pela expressão !lista.children.length. Quando a condição não é atendida,
     * segue a alternativa ou as instruções seguintes.
     */
    if (!lista.children.length)
      /*
       * Operação: a inserção de a chamada de elemento; essa função cria um nó com classe opcional e
       * texto literal, sem interpretar conteúdo do JSON como marcação HTML. no final do elemento,
       * preservando a ordem dos argumentos.
       */
      lista.append(
        elemento("p", "texto-auxiliar", "Palestrantes a confirmar."),
      );
  }

  /*
   * Função carrosselPalestrantes: Cancela a apresentação anterior, monta os perfis e configura
   * rotação, foco, teclado, toque e preferência por menos movimento.
   *
   * @param evento - registro do evento usado para obter seus campos, atividades e palestrantes.
   * @returns nenhum valor; prepara o carrossel do evento.
   */
  function carrosselPalestrantes(evento) {
    /*
     * Operação: o cancelamento das operações ligadas ao controlador anterior, incluindo ouvintes e
     * a limpeza do temporizador.
     * ?. evita executar a leitura ou chamada quando a referência opcional está ausente.
     */
    controleCarrossel?.abort();
    /*
     * Atualiza controleCarrossel com um controlador com signal para cancelar operações e os
     * ouvintes associados; mantém esse estado ou resultado disponível às próximas instruções do
     * mesmo fluxo.
     */
    controleCarrossel = new AbortController();
    /*
     * Define { signal }. Inicializa com controleCarrossel.
     * A desestruturação por nome extrai { signal } do objeto para reutilizar a mesma referência no
     * fluxo.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const { signal } = controleCarrossel;
    /*
     * Operação: a chamada de palestrantes; essa função substitui os perfis apresentados por figuras
     * com nome, cargo e imagem, ou mostra que ainda não há palestrantes definidos..
     */
    palestrantes("#evento-palestrantes", evento);
    /*
     * Define carrossel. Inicializa com o primeiro elemento que corresponde a o texto
     * "#palestrantes-carrossel", dentro da região consultada.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const carrossel = raiz.querySelector("#palestrantes-carrossel");
    /*
     * Define lista. Inicializa com o primeiro elemento que corresponde a o texto
     * "#evento-palestrantes", dentro da região consultada.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const lista = raiz.querySelector("#evento-palestrantes");
    /*
     * Define perfis. Inicializa com uma lista na ordem [os itens ou campos expandidos de a coleção
     * de elementos que correspondem a "\".perfil\"", dentro da região consultada].
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     * ... expande itens ou campos; a cópia é superficial e não duplica profundamente os objetos
     * internos.
     */
    const perfis = [...lista.querySelectorAll(".perfil")];
    /*
     * Define controles. Inicializa com o primeiro elemento que corresponde a o texto
     * "#palestrantes-controles", dentro da região consultada.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const controles = raiz.querySelector("#palestrantes-controles");
    /*
     * Define anterior. Inicializa com o primeiro elemento que corresponde a o texto
     * "#palestrante-anterior", dentro da região consultada.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const anterior = raiz.querySelector("#palestrante-anterior");
    /*
     * Define proximo. Inicializa com o primeiro elemento que corresponde a o texto
     * "#palestrante-proximo", dentro da região consultada.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const proximo = raiz.querySelector("#palestrante-proximo");
    /*
     * Define posicao. Inicializa com o primeiro elemento que corresponde a o texto
     * "#palestrantes-posicao", dentro da região consultada.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const posicao = raiz.querySelector("#palestrantes-posicao");
    /*
     * Define instrucoes. Inicializa com o primeiro elemento que corresponde a o texto
     * "#palestrantes-instrucoes", dentro da região consultada.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const instrucoes = raiz.querySelector("#palestrantes-instrucoes");
    /*
     * Define rotacao. Inicializa com o primeiro elemento que corresponde a o texto
     * "#palestrantes-rotacao", dentro da região consultada.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const rotacao = raiz.querySelector("#palestrantes-rotacao");
    /*
     * Define reduzirMovimento. Inicializa com a consulta à preferência de menos movimento,
     * acompanhada também por eventos de mudança.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const reduzirMovimento = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    /*
     * Define navegavel. Inicializa com comparação de maior que entre perfis.length e 1.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const navegavel = perfis.length > 1;
    /*
     * Define intervalo: intervalo de cinco segundos usado na rotação automática. Inicializa com
     * 5000.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const intervalo = 5000;
    /*
     * Reserva o estado indice: posição atual da apresentação, começando no primeiro item.
     * Inicializa com 0.
     * let permite atualizar esse valor conforme o usuário interage ou a consulta avança.
     */
    let indice = 0;
    /*
     * Reserva o estado inicioToque: coordenadas de início de um gesto válido, inicialmente
     * ausentes. Inicializa com null.
     * let permite atualizar esse valor conforme o usuário interage ou a consulta avança.
     */
    let inicioToque = null;
    /*
     * Reserva o estado temporizador: identificador da próxima execução agendada, inicialmente
     * ausente. Inicializa com null.
     * let permite atualizar esse valor conforme o usuário interage ou a consulta avança.
     */
    let temporizador = null;
    /*
     * Reserva o estado pausado: estado que impede a rotação automática, iniciado conforme a
     * preferência por menos movimento. Inicializa com reduzirMovimento.matches.
     * let permite atualizar esse valor conforme o usuário interage ou a consulta avança.
     */
    let pausado = reduzirMovimento.matches;

    /*
     * Atualiza controles.hidden com instrucoes.hidden recebendo rotacao.hidden recebendo a negação
     * de "navegavel"; sincroniza a visibilidade com o estado de acesso, carregamento ou quantidade
     * de resultados.
     */
    controles.hidden = instrucoes.hidden = rotacao.hidden = !navegavel;
    /*
     * Atualiza anterior.disabled com proximo.disabled recebendo a negação de navegavel; sincroniza
     * a possibilidade de interação com a disponibilidade da operação.
     */
    anterior.disabled = proximo.disabled = !navegavel;
    /*
     * Operação: a remoção do atributo o texto "tabindex", desfazendo o estado anterior.
     */
    carrossel.removeAttribute("tabindex");
    /*
     * Operação: a remoção do atributo o texto "aria-describedby", desfazendo o estado anterior.
     */
    carrossel.removeAttribute("aria-describedby");
    /*
     * Atualiza posicao.textContent com o texto ""; substitui o conteúdo textual, sem interpretar os
     * valores como HTML.
     */
    posicao.textContent = "";
    /*
     * Operação: a execução de uma função para cada item da coleção, sem produzir uma nova lista.
     *
     * Função de retorno de forEach: Executa as instruções para o item atual; o retorno da função
     * não é usado para formar outra lista.
     *
     * @param perfil - elemento visual de um palestrante na apresentação.
     * @param numero - posição do perfil na coleção, iniciada em zero e convertida para contagem
     * humana no rótulo.
     * A função de seta captura o escopo externo, permitindo acessar os controles e o estado deste
     * fluxo sem variáveis globais adicionais.
     */
    perfis.forEach((perfil, numero) => {
      /*
       * Operação: a atualização do atributo o texto "role" para o texto "group", conforme o estado
       * da interface.
       */
      perfil.setAttribute("role", "group");
      /*
       * Operação: a atualização do atributo o texto "aria-roledescription" para o texto "slide",
       * conforme o estado da interface.
       */
      perfil.setAttribute("aria-roledescription", "slide");
      /*
       * Operação: a atualização do atributo o texto "aria-label" para texto interpolado que combina
       * partes fixas com "numero + 1", "perfis.length", conforme o estado da interface.
       * A interpolação ${...} combina texto fixo com os valores atuais, sem executar o resultado
       * como HTML.
       */
      perfil.setAttribute("aria-label", `${numero + 1} de ${perfis.length}`);
    });

    /*
     * Função parar: Cancela a próxima troca e limpa a referência do temporizador para evitar
     * execuções duplicadas ou após sair da página.
     * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
     * @returns nenhum valor; interrompe o agendamento atual.
     */
    function parar() {
      /*
       * Operação: o cancelamento do temporizador temporizador, evitando uma execução tardia.
       */
      window.clearTimeout(temporizador);
      /*
       * Atualiza temporizador com null; mantém a referência da próxima troca ou marca a ausência de
       * agendamento.
       */
      temporizador = null;
    }

    /*
     * Função agendar: Reinicia o agendamento somente quando há vários itens, a rotação está
     * permitida e a página está visível; atualiza pausa e anúncios acessíveis.
     * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
     * @returns nenhum valor; programa a próxima troca após o intervalo.
     */
    function agendar() {
      /*
       * Operação: a chamada de parar; essa função cancela a próxima troca e limpa a referência do
       * temporizador para evitar execuções duplicadas ou após sair da página..
       */
      parar();
      /*
       * Atualiza rotacao.textContent com o texto "Retomar" quando pausado, ou o texto "Pausar" no
       * outro caso; substitui o conteúdo textual, sem interpretar os valores como HTML.
       */
      rotacao.textContent = pausado ? "Retomar" : "Pausar";
      /*
       * Operação: a atualização do atributo o texto "aria-label" para texto interpolado que combina
       * partes fixas com "pausado ? \"Retomar\" : \"Pausar\"", conforme o estado da interface.
       * A interpolação ${...} combina texto fixo com os valores atuais, sem executar o resultado
       * como HTML.
       */
      rotacao.setAttribute(
        "aria-label",
        `${pausado ? "Retomar" : "Pausar"} troca automática de palestrantes`,
      );
      /*
       * Operação: a atualização do atributo o texto "aria-live" para "\"polite\"" quando pausado ||
       * !navegavel, ou "\"off\"" no outro caso, conforme o estado da interface.
       */
      lista.setAttribute("aria-live", pausado || !navegavel ? "polite" : "off");
      /*
       * Não agenda rotação quando faltam itens, há pausa, a página está oculta ou o controlador foi
       * cancelado; isso respeita leitura e ciclo de vida da tela.
       */
      if (!navegavel || pausado || document.hidden || signal.aborted) /* Encerra antecipadamente esta execução, sem executar o restante do bloco da função. */ return;
      /*
       * Atualiza temporizador com o agendamento de a função de retorno ou tratamento descrita junto
       * de seus parâmetros após intervalo milissegundos; guarda-se o identificador para cancelar
       * depois; mantém a referência da próxima troca ou marca a ausência de agendamento.
       *
       * Função de retorno de setTimeout: Executa a ação depois do atraso informado, caso o
       * temporizador não seja cancelado antes.
       * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
       * A seta sem bloco devolve implicitamente a chamada de mostrar; essa função seleciona a
       * posição solicitada e atualiza a apresentação correspondente ao carrossel ou ao filtro de
       * agenda..
       */
      temporizador = window.setTimeout(() => mostrar(indice + 1), intervalo);
    }

    /*
     * Função mostrar: Converte o índice em posição circular, oculta perfis inativos da navegação
     * assistiva, desloca a faixa e agenda a próxima troca permitida.
     *
     * @param numero - posição solicitada no carrossel; o cálculo circular trata avanço e retorno.
     * @returns nenhum valor; altera os elementos da região controlada.
     */
    function mostrar(numero) {
      /*
       * Atualiza indice com resto da divisão de combinação ou soma de numero e perfis.length e
       * perfis.length; atualiza a posição circular sem deixar o índice fora dos limites da coleção.
       */
      indice = (numero + perfis.length) % perfis.length;
      /*
       * Operação: a execução de uma função para cada item da coleção, sem produzir uma nova lista.
       *
       * Função de retorno de forEach: Executa as instruções para o item atual; o retorno da função
       * não é usado para formar outra lista.
       *
       * @param perfil - elemento visual de um palestrante na apresentação.
       * @param atual - posição do perfil atual, comparada ao índice selecionado.
       * A função de seta captura o escopo externo, permitindo acessar os controles e o estado deste
       * fluxo sem variáveis globais adicionais.
       */
      perfis.forEach((perfil, atual) => {
        /*
         * Operação: a atualização do atributo o texto "aria-hidden" para a conversão explícita para
         * texto, necessária aos atributos ou à normalização, conforme o estado da interface.
         */
        perfil.setAttribute("aria-hidden", String(atual !== indice));
        /*
         * Atualiza perfil.inert com diferença de valor ou tipo entre atual e indice; impede foco e
         * interação com o perfil que não é o slide ativo.
         */
        perfil.inert = atual !== indice;
      });
      /*
       * Atualiza lista.style.transform com texto interpolado que combina partes fixas com produto
       * de -indice e 100; desloca a faixa em múltiplos da largura de um perfil para mostrar o
       * índice escolhido.
       * A interpolação ${...} combina texto fixo com os valores atuais, sem executar o resultado
       * como HTML.
       */
      lista.style.transform = `translateX(${-indice * 100}%)`;
      /*
       * Atualiza posicao.textContent com texto interpolado que combina partes fixas com combinação
       * ou soma de indice e 1, perfis.length; substitui o conteúdo textual, sem interpretar os
       * valores como HTML.
       * A interpolação ${...} combina texto fixo com os valores atuais, sem executar o resultado
       * como HTML.
       */
      posicao.textContent = `${indice + 1} de ${perfis.length}`;
      /*
       * Operação: a chamada de agendar; essa função reinicia o agendamento somente quando há vários
       * itens, a rotação está permitida e a página está visível; atualiza pausa e anúncios
       * acessíveis..
       */
      agendar();
    }
    /*
     * Operação: o registro do evento "abort": o cancelamento do controlador exige limpar o
     * temporizador desta apresentação; as opções do terceiro argumento definem a duração ou o modo
     * desse ouvinte.
     *
     * Propriedade "once": remove este ouvinte depois da primeira execução, pois a limpeza de
     * cancelamento precisa ocorrer uma única vez.
     */
    signal.addEventListener("abort", parar, { once: true });
    /*
     * Interrompe a seleção de slides quando não foi criado nenhum perfil, evitando calcular
     * posições com uma coleção vazia.
     */
    if (!perfis.length) /* Encerra antecipadamente esta execução, sem executar o restante do bloco da função. */ return;
    /*
     * Operação: a chamada de mostrar; essa função seleciona a posição solicitada e atualiza a
     * apresentação correspondente ao carrossel ou ao filtro de agenda..
     */
    mostrar(0);
    /*
     * Evita preparar navegação e troca automática quando não existem vários itens para alternar.
     */
    if (!navegavel) /* Encerra antecipadamente esta execução, sem executar o restante do bloco da função. */ return;

    /*
     * Atualiza carrossel.tabIndex com 0; permite que a região seja alcançada pelo teclado para
     * rolagem ou navegação.
     */
    carrossel.tabIndex = 0;
    /*
     * Operação: a atualização do atributo o texto "aria-describedby" para o texto
     * "palestrantes-instrucoes", conforme o estado da interface.
     */
    carrossel.setAttribute("aria-describedby", "palestrantes-instrucoes");
    /*
     * Operação: o registro do evento "click": uma ativação por ponteiro ou teclado executa a ação
     * do controle; as opções do terceiro argumento definem a duração ou o modo desse ouvinte.
     *
     * Propriedade "signal": vincula a requisição ou o ouvinte ao sinal de cancelamento; abort
     * interrompe o trabalho ou remove os ouvintes associados.
     */
    rotacao.addEventListener(
      "click",
      /*
       * Função de tratamento de evento click: uma ativação por ponteiro ou teclado executa a ação
       * do controle. A função é passada à API agora e executada quando o evento ocorre.
       * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
       * A função de seta captura o escopo externo, permitindo acessar os controles e o estado deste
       * fluxo sem variáveis globais adicionais.
       */
      () => {
        /*
         * Atualiza pausado com a negação de pausado; guarda a decisão de parar ou retomar a
         * apresentação, também usada nos anúncios acessíveis.
         */
        pausado = !pausado;
        /*
         * Operação: a chamada de agendar; essa função reinicia o agendamento somente quando há
         * vários itens, a rotação está permitida e a página está visível; atualiza pausa e anúncios
         * acessíveis..
         */
        agendar();
      },
      { signal },
    );
    /*
     * Operação: o registro do evento "focusin": o foco entra na região e a rotação deve parar para
     * permitir leitura e operação; as opções do terceiro argumento definem a duração ou o modo
     * desse ouvinte.
     *
     * Propriedade "signal": vincula a requisição ou o ouvinte ao sinal de cancelamento; abort
     * interrompe o trabalho ou remove os ouvintes associados.
     */
    carrossel.addEventListener(
      "focusin",
      /*
       * Função de tratamento de evento focusin: o foco entra na região e a rotação deve parar para
       * permitir leitura e operação. A função é passada à API agora e executada quando o evento
       * ocorre.
       *
       * @param foco - objeto do evento focusin, usado para consultar alvo, tecla, toque ou dados
       * adicionais e controlar a ação padrão.
       * A função de seta captura o escopo externo, permitindo acessar os controles e o estado deste
       * fluxo sem variáveis globais adicionais.
       */
      (foco) => {
        /*
         * Não aplica a pausa por foco ao próprio botão de rotação, permitindo que ele retome a
         * apresentação quando acionado.
         */
        if (foco.target === rotacao) /* Encerra antecipadamente esta execução, sem executar o restante do bloco da função. */ return;
        /*
         * Atualiza pausado com true; guarda a decisão de parar ou retomar a apresentação, também
         * usada nos anúncios acessíveis.
         */
        pausado = true;
        /*
         * Operação: a chamada de agendar; essa função reinicia o agendamento somente quando há
         * vários itens, a rotação está permitida e a página está visível; atualiza pausa e anúncios
         * acessíveis..
         */
        agendar();
      },
      { signal },
    );
    /*
     * Operação: o registro do evento "visibilitychange": a mudança de visibilidade deve pausar ou
     * retomar o agendamento permitido; as opções do terceiro argumento definem a duração ou o modo
     * desse ouvinte.
     *
     * Propriedade "signal": vincula a requisição ou o ouvinte ao sinal de cancelamento; abort
     * interrompe o trabalho ou remove os ouvintes associados.
     */
    document.addEventListener("visibilitychange", agendar, { signal });
    /*
     * Operação: o registro do evento "pagehide": a saída da página exige interromper a troca
     * agendada; as opções do terceiro argumento definem a duração ou o modo desse ouvinte.
     *
     * Propriedade "signal": vincula a requisição ou o ouvinte ao sinal de cancelamento; abort
     * interrompe o trabalho ou remove os ouvintes associados.
     */
    window.addEventListener("pagehide", parar, { signal });
    /*
     * Operação: o registro do evento "pageshow": a página volta a ser apresentada, inclusive ao
     * retornar pelo histórico; as opções do terceiro argumento definem a duração ou o modo desse
     * ouvinte.
     *
     * Propriedade "signal": vincula a requisição ou o ouvinte ao sinal de cancelamento; abort
     * interrompe o trabalho ou remove os ouvintes associados.
     */
    window.addEventListener("pageshow", agendar, { signal });
    /*
     * Operação: o registro do evento "change": a mudança da seleção ou da preferência observada
     * exige atualizar o estado dependente; as opções do terceiro argumento definem a duração ou o
     * modo desse ouvinte.
     *
     * Propriedade "signal": vincula a requisição ou o ouvinte ao sinal de cancelamento; abort
     * interrompe o trabalho ou remove os ouvintes associados.
     */
    reduzirMovimento.addEventListener(
      "change",
      /*
       * Função de tratamento de evento change: a mudança da seleção ou da preferência observada
       * exige atualizar o estado dependente. A função é passada à API agora e executada quando o
       * evento ocorre.
       * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
       * A função de seta captura o escopo externo, permitindo acessar os controles e o estado deste
       * fluxo sem variáveis globais adicionais.
       */
      () => {
        /*
         * Decide este ramo pela expressão reduzirMovimento.matches. Quando a condição não é
         * atendida, segue a alternativa ou as instruções seguintes.
         */
        if (reduzirMovimento.matches) /* Atualiza pausado com true; guarda a decisão de parar ou retomar a apresentação, também usada nos anúncios acessíveis. */ pausado = true;
        /*
         * Operação: a chamada de agendar; essa função reinicia o agendamento somente quando há
         * vários itens, a rotação está permitida e a página está visível; atualiza pausa e anúncios
         * acessíveis..
         */
        agendar();
      },
      { signal },
    );
    /*
     * Operação: o registro do evento "click": uma ativação por ponteiro ou teclado executa a ação
     * do controle; as opções do terceiro argumento definem a duração ou o modo desse ouvinte.
     *
     * Função de tratamento de evento click: uma ativação por ponteiro ou teclado executa a ação do
     * controle. A função é passada à API agora e executada quando o evento ocorre.
     * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
     * A seta sem bloco devolve implicitamente a chamada de mostrar; essa função seleciona a posição
     * solicitada e atualiza a apresentação correspondente ao carrossel ou ao filtro de agenda..
     *
     * Propriedade "signal": vincula a requisição ou o ouvinte ao sinal de cancelamento; abort
     * interrompe o trabalho ou remove os ouvintes associados.
     */
    anterior.addEventListener("click", () => mostrar(indice - 1), { signal });
    /*
     * Operação: o registro do evento "click": uma ativação por ponteiro ou teclado executa a ação
     * do controle; as opções do terceiro argumento definem a duração ou o modo desse ouvinte.
     *
     * Função de tratamento de evento click: uma ativação por ponteiro ou teclado executa a ação do
     * controle. A função é passada à API agora e executada quando o evento ocorre.
     * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
     * A seta sem bloco devolve implicitamente a chamada de mostrar; essa função seleciona a posição
     * solicitada e atualiza a apresentação correspondente ao carrossel ou ao filtro de agenda..
     *
     * Propriedade "signal": vincula a requisição ou o ouvinte ao sinal de cancelamento; abort
     * interrompe o trabalho ou remove os ouvintes associados.
     */
    proximo.addEventListener("click", () => mostrar(indice + 1), { signal });
    /*
     * Operação: o registro do evento "keydown": as teclas de navegação escolhem outro item e podem
     * exigir impedir a rolagem padrão; as opções do terceiro argumento definem a duração ou o modo
     * desse ouvinte.
     *
     * Propriedade "signal": vincula a requisição ou o ouvinte ao sinal de cancelamento; abort
     * interrompe o trabalho ou remove os ouvintes associados.
     */
    carrossel.addEventListener(
      "keydown",
      /*
       * Função de tratamento de evento keydown: as teclas de navegação escolhem outro item e podem
       * exigir impedir a rolagem padrão. A função é passada à API agora e executada quando o evento
       * ocorre.
       *
       * @param eventoTeclado - objeto do evento keydown, usado para consultar alvo, tecla, toque ou
       * dados adicionais e controlar a ação padrão.
       * A função de seta captura o escopo externo, permitindo acessar os controles e o estado deste
       * fluxo sem variáveis globais adicionais.
       */
      (eventoTeclado) => {
        /*
         * Define destinos: relação entre teclas de navegação e os índices desejados no carrossel.
         * Inicializa com um objeto com os campos ArrowLeft, ArrowRight, Home, End.
         * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
         * quando usado.
         */
        const destinos = {
          /*
           * Propriedade "ArrowLeft": associa a seta para a esquerda ao item anterior.
           */
          ArrowLeft: indice - 1,
          /*
           * Propriedade "ArrowRight": associa a seta para a direita ao próximo item.
           */
          ArrowRight: indice + 1,
          /*
           * Propriedade "Home": associa Home à primeira posição, de índice zero.
           */
          Home: 0,
          /*
           * Propriedade "End": associa End à última posição disponível, calculada pelo tamanho da
           * coleção.
           */
          End: perfis.length - 1,
        };
        /*
         * Aceita somente as teclas próprias da tabela de navegação e deixa os demais eventos de
         * teclado seguirem seu comportamento normal.
         */
        if (!Object.hasOwn(destinos, eventoTeclado.key)) /* Encerra antecipadamente esta execução, sem executar o restante do bloco da função. */ return;
        /*
         * Operação: o bloqueio da ação padrão deste evento, para o script tratar navegação,
         * formulário ou teclado.
         */
        eventoTeclado.preventDefault();
        /*
         * Operação: a chamada de mostrar; essa função seleciona a posição solicitada e atualiza a
         * apresentação correspondente ao carrossel ou ao filtro de agenda..
         */
        mostrar(destinos[eventoTeclado.key]);
      },
      { signal },
    );
    /*
     * Operação: o registro do evento "touchstart": o início de um toque interrompe a troca e
     * registra coordenadas do gesto; as opções do terceiro argumento definem a duração ou o modo
     * desse ouvinte.
     *
     * Propriedade "passive": informa que o ouvinte não chamará preventDefault, permitindo ao
     * navegador continuar a rolagem de toque sem aguardar esse tratamento.
     *
     * Propriedade "signal": vincula a requisição ou o ouvinte ao sinal de cancelamento; abort
     * interrompe o trabalho ou remove os ouvintes associados.
     */
    lista.addEventListener(
      "touchstart",
      /*
       * Função de tratamento de evento touchstart: o início de um toque interrompe a troca e
       * registra coordenadas do gesto. A função é passada à API agora e executada quando o evento
       * ocorre.
       *
       * @param toque - objeto do evento touchstart, usado para consultar alvo, tecla, toque ou
       * dados adicionais e controlar a ação padrão.
       * A função de seta captura o escopo externo, permitindo acessar os controles e o estado deste
       * fluxo sem variáveis globais adicionais.
       */
      (toque) => {
        /*
         * Operação: a chamada de parar; essa função cancela a próxima troca e limpa a referência do
         * temporizador para evitar execuções duplicadas ou após sair da página..
         */
        parar();
        /*
         * Atualiza inicioToque com um objeto com os campos x, y quando toque.touches.length === 1,
         * ou null no outro caso; guarda ou descarta as coordenadas usadas para interpretar o gesto
         * atual.
         *
         * Propriedade "x": registra a coordenada horizontal inicial do toque para medir o gesto.
         *
         * Propriedade "y": registra a coordenada vertical inicial do toque para preservar a
         * intenção de rolagem.
         */
        inicioToque =
          toque.touches.length === 1
            ? { x: toque.touches[0].clientX, y: toque.touches[0].clientY }
            : null;
      },
      { passive: true, signal },
    );
    /*
     * Operação: o registro do evento "touchend": o fim do gesto permite comparar deslocamentos e
     * decidir a navegação horizontal; as opções do terceiro argumento definem a duração ou o modo
     * desse ouvinte.
     *
     * Propriedade "passive": informa que o ouvinte não chamará preventDefault, permitindo ao
     * navegador continuar a rolagem de toque sem aguardar esse tratamento.
     *
     * Propriedade "signal": vincula a requisição ou o ouvinte ao sinal de cancelamento; abort
     * interrompe o trabalho ou remove os ouvintes associados.
     */
    lista.addEventListener(
      "touchend",
      /*
       * Função de tratamento de evento touchend: o fim do gesto permite comparar deslocamentos e
       * decidir a navegação horizontal. A função é passada à API agora e executada quando o evento
       * ocorre.
       *
       * @param toque - objeto do evento touchend, usado para consultar alvo, tecla, toque ou dados
       * adicionais e controlar a ação padrão.
       * A função de seta captura o escopo externo, permitindo acessar os controles e o estado deste
       * fluxo sem variáveis globais adicionais.
       */
      (toque) => {
        /*
         * Decide este ramo pela expressão !inicioToque || !toque.changedTouches.length. A
         * combinação usa curto-circuito: a segunda parte só é avaliada quando necessária.
         */
        if (!inicioToque || !toque.changedTouches.length) {
          /*
           * Atualiza inicioToque com null; guarda ou descarta as coordenadas usadas para
           * interpretar o gesto atual.
           */
          inicioToque = null;
          /*
           * Operação: a chamada de agendar; essa função reinicia o agendamento somente quando há
           * vários itens, a rotação está permitida e a página está visível; atualiza pausa e
           * anúncios acessíveis..
           */
          agendar();
          /*
           * Encerra antecipadamente esta execução, sem executar o restante do bloco da função.
           */
          return;
        }
        /*
         * Define dx. Inicializa com diferença entre toque.changedTouches[0].clientX e
         * inicioToque.x.
         * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
         * quando usado.
         */
        const dx = toque.changedTouches[0].clientX - inicioToque.x;
        /*
         * Define dy. Inicializa com diferença entre toque.changedTouches[0].clientY e
         * inicioToque.y.
         * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
         * quando usado.
         */
        const dy = toque.changedTouches[0].clientY - inicioToque.y;
        /*
         * Atualiza inicioToque com null; guarda ou descarta as coordenadas usadas para interpretar
         * o gesto atual.
         */
        inicioToque = null;
        /*
         * Só navega quando o gesto horizontal alcança quarenta pixels e supera o deslocamento
         * vertical, distinguindo a troca de perfil da rolagem da página.
         */
        if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          /*
           * Operação: a chamada de mostrar; essa função seleciona a posição solicitada e atualiza a
           * apresentação correspondente ao carrossel ou ao filtro de agenda..
           */
          mostrar(indice + (dx < 0 ? 1 : -1));
        } else /* Operação: a chamada de agendar; essa função reinicia o agendamento somente quando há vários itens, a rotação está permitida e a página está visível; atualiza pausa e anúncios acessíveis.. */ agendar();
      },
      { passive: true, signal },
    );
    /*
     * Operação: o registro do evento "touchcancel": o cancelamento do gesto exige descartar as
     * coordenadas e reconsiderar o agendamento; as opções do terceiro argumento definem a duração
     * ou o modo desse ouvinte.
     *
     * Propriedade "passive": informa que o ouvinte não chamará preventDefault, permitindo ao
     * navegador continuar a rolagem de toque sem aguardar esse tratamento.
     *
     * Propriedade "signal": vincula a requisição ou o ouvinte ao sinal de cancelamento; abort
     * interrompe o trabalho ou remove os ouvintes associados.
     */
    lista.addEventListener(
      "touchcancel",
      /*
       * Função de tratamento de evento touchcancel: o cancelamento do gesto exige descartar as
       * coordenadas e reconsiderar o agendamento. A função é passada à API agora e executada quando
       * o evento ocorre.
       * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
       * A função de seta captura o escopo externo, permitindo acessar os controles e o estado deste
       * fluxo sem variáveis globais adicionais.
       */
      () => {
        /*
         * Atualiza inicioToque com null; guarda ou descarta as coordenadas usadas para interpretar
         * o gesto atual.
         */
        inicioToque = null;
        /*
         * Operação: a chamada de agendar; essa função reinicia o agendamento somente quando há
         * vários itens, a rotação está permitida e a página está visível; atualiza pausa e anúncios
         * acessíveis..
         */
        agendar();
      },
      { passive: true, signal },
    );
  }

  /*
   * Função resumo: Preenche os resumos e os campos ocultos com o evento selecionado e atualiza o
   * título da aba preservando o nome da tela.
   *
   * @param evento - registro do evento usado para obter seus campos, atividades e palestrantes.
   * @returns nenhum valor; mantém identificação e formulário no mesmo contexto.
   */
  function resumo(evento) {
    /*
     * Operação: a execução de uma função para cada item da coleção, sem produzir uma nova lista.
     *
     * Função de retorno de forEach: Executa as instruções para o item atual; o retorno da função
     * não é usado para formar outra lista.
     *
     * @param no - nó do DOM cujo conteúdo será preenchido.
     * A função de seta captura o escopo externo, permitindo acessar os controles e o estado deste
     * fluxo sem variáveis globais adicionais.
     */
    raiz.querySelectorAll("[data-evento-resumo]").forEach((no) => {
      /*
       * Atualiza no.textContent com texto interpolado que combina partes fixas com
       * evento.nome_evento, o resultado de E.periodo("evento.data_inicio", "evento.data_termino"),
       * evento.cidade || evento.local || "Local a confirmar", usando a alternativa quando o
       * primeiro valor é falso ou vazio; substitui o conteúdo textual, sem interpretar os valores
       * como HTML.
       * A interpolação ${...} combina texto fixo com os valores atuais, sem executar o resultado
       * como HTML.
       */
      no.textContent = `${evento.nome_evento} · ${E.periodo(evento.data_inicio, evento.data_termino)} · ${evento.cidade || evento.local || "Local a confirmar"}`;
    });
    /*
     * Operação: a execução de uma função para cada item da coleção, sem produzir uma nova lista.
     *
     * Função de retorno de forEach: Executa as instruções para o item atual; o retorno da função
     * não é usado para formar outra lista.
     *
     * @param campo - campo oculto do formulário que recebe o ID do evento.
     * A função de seta captura o escopo externo, permitindo acessar os controles e o estado deste
     * fluxo sem variáveis globais adicionais.
     */
    raiz
      .querySelectorAll('input[type="hidden"][name="evento"]')
      .forEach((campo) => {
        /*
         * Atualiza campo.value com evento.id; sincroniza o valor do campo ou seletor com o registro
         * ou a preferência considerada.
         */
        campo.value = evento.id;
      });
    /*
     * Atualiza document.title com texto interpolado que combina partes fixas com
     * evento.nome_evento, document.title.split(" | ")[0]; atualiza a dica complementar da interface
     * sem interpretar marcação.
     * A interpolação ${...} combina texto fixo com os valores atuais, sem executar o resultado como
     * HTML.
     */
    document.title = `${evento.nome_evento} | ${document.title.split(" | ")[0]} | EAS`;
  }

  /*
   * Função detalhes: Monta descrição, capa, ficha, carrossel de palestrantes e agenda a partir de
   * um registro de evento.
   *
   * @param evento - registro do evento usado para obter seus campos, atividades e palestrantes.
   * @returns nenhum valor; preenche a consulta pública.
   */
  function detalhes(evento) {
    /*
     * Operação: a chamada de texto; essa função localiza um elemento dentro da raiz da tela e
     * substitui seu texto com o valor recebido..
     */
    texto("#event-detail-name", evento.nome_evento);
    /*
     * Operação: a chamada de texto; essa função localiza um elemento dentro da raiz da tela e
     * substitui seu texto com o valor recebido..
     */
    texto("#evento-descricao", evento.descricao || "Descrição a confirmar.");
    /*
     * Define capa. Inicializa com a chamada de imagem; essa função cria uma imagem, aplica
     * descrição alternativa e resolve seu endereço; sem caminho oculta o recurso provisório..
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const capa = imagem(
      evento.imagem_capa,
      evento.imagem_capa_alt,
      "cartao-imagem detalhe-evento-capa",
    );
    /*
     * Atualiza capa.id com o texto "evento-capa"; mantém esse estado ou resultado disponível às
     * próximas instruções do mesmo fluxo.
     */
    capa.id = "evento-capa";
    /*
     * Operação: a substituição do elemento provisório por capa, já configurado a partir do
     * registro.
     */
    raiz.querySelector("#evento-capa").replaceWith(capa);
    /*
     * Operação: a chamada de carrosselPalestrantes; essa função cancela a apresentação anterior,
     * monta os perfis e configura rotação, foco, teclado, toque e preferência por menos movimento..
     */
    carrosselPalestrantes(evento);
    /*
     * Operação: a chamada de ficha; essa função limpa a ficha anterior e monta pares de título e
     * valor em dt e dd, usando A confirmar quando o valor é nulo ou ausente..
     * A interpolação ${...} combina texto fixo com os valores atuais, sem executar o resultado como
     * HTML.
     */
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
    /*
     * Operação: a chamada de agenda; essa função ordena as atividades, identifica suas datas e
     * monta os filtros de todos os dias e de cada data disponível..
     */
    agenda(evento);
  }

  /*
   * Função inscricao: Monta checkboxes e palestrantes, restaura os parâmetros atividades e preenche
   * o ID do evento; sem opções desabilita a confirmação.
   *
   * @param evento - registro do evento usado para obter seus campos, atividades e palestrantes.
   * @returns nenhum valor; as escolhas continuam demonstrativas, sem persistência.
   */
  function inscricao(evento) {
    /*
     * Define lista. Inicializa com o primeiro elemento que corresponde a o texto
     * "#atividades-inscricao", dentro da região consultada.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const lista = raiz.querySelector("#atividades-inscricao");
    /*
     * Define selecionadas. Inicializa com um conjunto sem duplicatas construído de todos os valores
     * da chave repetida "\"atividades\"", como os IDs de atividades selecionadas.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const selecionadas = new Set(
      new URLSearchParams(location.search).getAll("atividades"),
    );
    /*
     * Operação: a limpeza dos filhos atuais antes de reconstruir a região.
     */
    lista.replaceChildren();
    /*
     * Percorre os valores de o resultado de E.atividades("evento"), um por vez; o vínculo const
     * atividade representa o item atual. O laço monta ou valida cada registro mantendo sua ordem.
     * A interpolação ${...} combina texto fixo com os valores atuais, sem executar o resultado como
     * HTML.
     */
    for (/* Define atividade. Recebe o item ou os campos desta iteração. const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando usado. */ const atividade of E.atividades(evento)) {
      /*
       * Define opcao. Inicializa com a chamada de elemento; essa função cria um nó com classe
       * opcional e texto literal, sem interpretar conteúdo do JSON como marcação HTML..
       * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
       * quando usado.
       */
      const opcao = elemento("label", "checkbox-label opcao-selecao");
      /*
       * Define entrada. Inicializa com a chamada de elemento; essa função cria um nó com classe
       * opcional e texto literal, sem interpretar conteúdo do JSON como marcação HTML..
       * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
       * quando usado.
       */
      const entrada = elemento("input", "checkbox-input");
      /*
       * Atualiza entrada.type com o texto "checkbox"; configura o comportamento do campo, como
       * checkbox ou senha visível.
       */
      entrada.type = "checkbox";
      /*
       * Atualiza entrada.name com o texto "atividades"; define a chave que será enviada pelo
       * formulário, permitindo repetir atividades na URL.
       */
      entrada.name = "atividades";
      /*
       * Atualiza entrada.value com atividade.id; sincroniza o valor do campo ou seletor com o
       * registro ou a preferência considerada.
       */
      entrada.value = atividade.id;
      /*
       * Atualiza entrada.checked com a verificação de existência de atividade.id no conjunto, mapa
       * ou consulta de parâmetros; restaura a seleção do checkbox a partir dos IDs recebidos na
       * URL.
       */
      entrada.checked = selecionadas.has(atividade.id);
      /*
       * Define info. Inicializa com a chamada de elemento; essa função cria um nó com classe
       * opcional e texto literal, sem interpretar conteúdo do JSON como marcação HTML..
       * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
       * quando usado.
       */
      const info = elemento("span", "opcao-info");
      /*
       * Operação: a inserção de a chamada de elemento; essa função cria um nó com classe opcional e
       * texto literal, sem interpretar conteúdo do JSON como marcação HTML.; a chamada de elemento;
       * essa função cria um nó com classe opcional e texto literal, sem interpretar conteúdo do
       * JSON como marcação HTML.; a chamada de elemento; essa função cria um nó com classe opcional
       * e texto literal, sem interpretar conteúdo do JSON como marcação HTML.; a chamada de
       * elemento; essa função cria um nó com classe opcional e texto literal, sem interpretar
       * conteúdo do JSON como marcação HTML. no final do elemento, preservando a ordem dos
       * argumentos.
       * A interpolação ${...} combina texto fixo com os valores atuais, sem executar o resultado
       * como HTML.
       */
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
      /*
       * Operação: a inserção de entrada; info no final do elemento, preservando a ordem dos
       * argumentos.
       */
      opcao.append(entrada, info);
      /*
       * Operação: a inserção de opcao no final do elemento, preservando a ordem dos argumentos.
       */
      lista.append(opcao);
    }
    /*
     * Decide este ramo pela expressão !lista.children.length. Quando a condição não é atendida,
     * segue a alternativa ou as instruções seguintes.
     */
    if (!lista.children.length)
      /*
       * Operação: a inserção de a chamada de elemento; essa função cria um nó com classe opcional e
       * texto literal, sem interpretar conteúdo do JSON como marcação HTML. no final do elemento,
       * preservando a ordem dos argumentos.
       */
      lista.append(
        elemento("p", "texto-auxiliar", "Nenhuma atividade disponível."),
      );
    /*
     * Atualiza raiz.querySelector('button[type="submit"]').disabled com a negação de o primeiro
     * elemento que corresponde a "\"input\"", dentro da região consultada; sincroniza a
     * possibilidade de interação com a disponibilidade da operação.
     */
    raiz.querySelector('button[type="submit"]').disabled =
      !lista.querySelector("input");
    /*
     * Operação: a chamada de palestrantes; essa função substitui os perfis apresentados por figuras
     * com nome, cargo e imagem, ou mostra que ainda não há palestrantes definidos..
     */
    palestrantes("#inscricao-palestrantes", evento);
  }

  /*
   * Função agenda: Ordena as atividades, identifica suas datas e monta os filtros de todos os dias
   * e de cada data disponível.
   *
   * @param evento - registro do evento usado para obter seus campos, atividades e palestrantes.
   * @returns nenhum valor; prepara a agenda navegável.
   */
  function agenda(evento) {
    /*
     * Define atividades. Inicializa com o resultado de E.atividades("evento").
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const atividades = E.atividades(evento);
    /*
     * Define dias. Inicializa com uma lista na ordem [os itens ou campos expandidos de um conjunto
     * sem duplicatas construído de "atividades.map((atividade) => atividade.data_atividade)"].
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     * ... expande itens ou campos; a cópia é superficial e não duplica profundamente os objetos
     * internos.
     *
     * Função de retorno de map: Transforma cada item no valor retornado pela expressão ou pelo
     * bloco, construindo uma nova lista.
     *
     * @param atividade - registro da atividade, incluindo seus IDs de palestrantes.
     * A seta sem bloco devolve implicitamente atividade.data_atividade.
     */
    const dias = [
      ...new Set(atividades.map((atividade) => atividade.data_atividade)),
    ];
    /*
     * Define filtros. Inicializa com o primeiro elemento que corresponde a o texto
     * "#programacao-dias", dentro da região consultada.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const filtros = raiz.querySelector("#programacao-dias");
    /*
     * Operação: a limpeza dos filhos atuais antes de reconstruir a região.
     */
    filtros.replaceChildren();
    /*
     * Função mostrar: Filtra as atividades pela data recebida, atualiza o título e o estado dos
     * botões e reconstrói a lista cronológica; data vazia mostra toda a agenda.
     *
     * @param dia - data usada no filtro; texto vazio representa todos os dias.
     * @returns nenhum valor; altera os elementos da região controlada.
     */
    function mostrar(dia) {
      /*
       * Define selecionadas. Inicializa com uma nova lista que mantém apenas os itens aprovados
       * pela condição da função recebida.
       * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
       * quando usado.
       */
      const selecionadas = atividades.filter(
        /*
         * Função de retorno de filter: Avalia cada item e retorna a condição que determina se ele
         * permanece na lista, sem alterar o registro original.
         *
         * @param atividade - registro da atividade, incluindo seus IDs de palestrantes.
         * A seta sem bloco devolve implicitamente !dia || atividade.data_atividade === dia, usando
         * a alternativa quando o primeiro valor é falso ou vazio.
         */
        (atividade) => !dia || atividade.data_atividade === dia,
      );
      /*
       * Operação: a chamada de texto; essa função localiza um elemento dentro da raiz da tela e
       * substitui seu texto com o valor recebido..
       * A interpolação ${...} combina texto fixo com os valores atuais, sem executar o resultado
       * como HTML.
       */
      texto(
        "#titulo-agenda",
        dia ? `Agenda · ${E.data(dia)}` : "Agenda completa",
      );
      /*
       * Define lista. Inicializa com o primeiro elemento que corresponde a o texto
       * "#programacao-agenda", dentro da região consultada.
       * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
       * quando usado.
       */
      const lista = raiz.querySelector("#programacao-agenda");
      /*
       * Operação: a limpeza dos filhos atuais antes de reconstruir a região.
       */
      lista.replaceChildren();
      /*
       * Operação: a execução de uma função para cada item da coleção, sem produzir uma nova lista.
       *
       * Função de retorno de forEach: Executa as instruções para o item atual; o retorno da função
       * não é usado para formar outra lista.
       *
       * @param botao - controle atual da coleção, atualizado para refletir o filtro ou o estado
       * ativo.
       * A função de seta captura o escopo externo, permitindo acessar os controles e o estado deste
       * fluxo sem variáveis globais adicionais.
       */
      filtros.querySelectorAll("button").forEach((botao) => {
        /*
         * Define ativo. Inicializa com igualdade de valor e tipo entre botao.dataset.dia e dia.
         * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
         * quando usado.
         */
        const ativo = botao.dataset.dia === dia;
        /*
         * Atualiza botao.className com o texto "btn btn-confirmacao" quando ativo, ou o texto "btn
         * btn-segundario" no outro caso; atribui as classes de apresentação previstas pelos estilos
         * compartilhados.
         */
        botao.className = ativo ? "btn btn-confirmacao" : "btn btn-segundario";
        /*
         * Operação: a atualização do atributo o texto "aria-pressed" para a conversão explícita
         * para texto, necessária aos atributos ou à normalização, conforme o estado da interface.
         */
        botao.setAttribute("aria-pressed", String(ativo));
      });
      /*
       * Percorre os valores de selecionadas, um por vez; o vínculo const atividade representa o
       * item atual. O laço monta ou valida cada registro mantendo sua ordem.
       * A interpolação ${...} combina texto fixo com os valores atuais, sem executar o resultado
       * como HTML.
       */
      for (/* Define atividade. Recebe o item ou os campos desta iteração. const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando usado. */ const atividade of selecionadas) {
        /*
         * Define item. Inicializa com a chamada de elemento; essa função cria um nó com classe
         * opcional e texto literal, sem interpretar conteúdo do JSON como marcação HTML..
         * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
         * quando usado.
         */
        const item = elemento("li", "agenda-atividade");
        /*
         * Define horario. Inicializa com a chamada de elemento; essa função cria um nó com classe
         * opcional e texto literal, sem interpretar conteúdo do JSON como marcação HTML..
         * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
         * quando usado.
         * A interpolação ${...} combina texto fixo com os valores atuais, sem executar o resultado
         * como HTML.
         */
        const horario = elemento(
          "span",
          "agenda-horario",
          `${atividade.horario_inicio} – ${atividade.horario_termino}`,
        );
        /*
         * Define descricao. Inicializa com a chamada de elemento; essa função cria um nó com classe
         * opcional e texto literal, sem interpretar conteúdo do JSON como marcação HTML..
         * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
         * quando usado.
         */
        const descricao = elemento("div", "agenda-descricao");
        /*
         * Operação: a inserção de a chamada de elemento; essa função cria um nó com classe opcional
         * e texto literal, sem interpretar conteúdo do JSON como marcação HTML.; a chamada de
         * elemento; essa função cria um nó com classe opcional e texto literal, sem interpretar
         * conteúdo do JSON como marcação HTML.; a chamada de elemento; essa função cria um nó com
         * classe opcional e texto literal, sem interpretar conteúdo do JSON como marcação HTML.; a
         * chamada de elemento; essa função cria um nó com classe opcional e texto literal, sem
         * interpretar conteúdo do JSON como marcação HTML.; a chamada de elemento; essa função cria
         * um nó com classe opcional e texto literal, sem interpretar conteúdo do JSON como marcação
         * HTML. no final do elemento, preservando a ordem dos argumentos.
         * A interpolação ${...} combina texto fixo com os valores atuais, sem executar o resultado
         * como HTML.
         */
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
        /*
         * Operação: a inserção de horario; descricao no final do elemento, preservando a ordem dos
         * argumentos.
         */
        item.append(horario, descricao);
        /*
         * Operação: a inserção de item no final do elemento, preservando a ordem dos argumentos.
         */
        lista.append(item);
      }
      /*
       * Decide este ramo pela expressão !selecionadas.length. Quando a condição não é atendida,
       * segue a alternativa ou as instruções seguintes.
       */
      if (!selecionadas.length)
        /*
         * Operação: a inserção de a chamada de elemento; essa função cria um nó com classe opcional
         * e texto literal, sem interpretar conteúdo do JSON como marcação HTML. no final do
         * elemento, preservando a ordem dos argumentos.
         */
        lista.append(
          elemento("li", "texto-auxiliar", "Nenhuma atividade programada."),
        );
    }
    /*
     * Percorre os valores de uma lista na ordem [o texto ""; os itens ou campos expandidos de
     * dias], um por vez; o vínculo const dia representa o item atual. O laço monta ou valida cada
     * registro mantendo sua ordem.
     * ... expande itens ou campos; a cópia é superficial e não duplica profundamente os objetos
     * internos.
     */
    for (/* Define dia. Recebe o item ou os campos desta iteração. const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando usado. */ const dia of ["", ...dias]) {
      /*
       * Define botao. Inicializa com a chamada de elemento; essa função cria um nó com classe
       * opcional e texto literal, sem interpretar conteúdo do JSON como marcação HTML..
       * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
       * quando usado.
       *
       * Propriedade "day": define a apresentação do dia com dois dígitos no formato da data.
       *
       * Propriedade "month": define a apresentação do mês com dois dígitos no formato da data.
       */
      const botao = elemento(
        "button",
        "",
        dia
          ? E.data(dia, { day: "2-digit", month: "2-digit" })
          : "Todos os dias",
      );
      /*
       * Atualiza botao.type com o texto "button"; configura o comportamento do campo, como checkbox
       * ou senha visível.
       */
      botao.type = "button";
      /*
       * Atualiza botao.dataset.dia com dia; associa a data ao botão para identificar qual filtro
       * está ativo.
       */
      botao.dataset.dia = dia;
      /*
       * Operação: o registro do evento "click": uma ativação por ponteiro ou teclado executa a ação
       * do controle.
       *
       * Função de tratamento de evento click: uma ativação por ponteiro ou teclado executa a ação
       * do controle. A função é passada à API agora e executada quando o evento ocorre.
       * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
       * A seta sem bloco devolve implicitamente a chamada de mostrar; essa função seleciona a
       * posição solicitada e atualiza a apresentação correspondente ao carrossel ou ao filtro de
       * agenda..
       */
      botao.addEventListener("click", () => mostrar(dia));
      /*
       * Operação: a inserção de botao no final do elemento, preservando a ordem dos argumentos.
       */
      filtros.append(botao);
    }
    /*
     * Operação: a chamada de mostrar; essa função seleciona a posição solicitada e atualiza a
     * apresentação correspondente ao carrossel ou ao filtro de agenda..
     */
    mostrar("");
  }

  /*
   * Função meusEventos: Monta os cartões, a contagem e o estado vazio usando todos os eventos
   * recebidos, sem relacionar inscrições reais da conta.
   *
   * @param eventos - lista de registros do catálogo recebida da fonte compartilhada.
   * @returns nenhum valor; apresenta a lista demonstrativa.
   */
  function meusEventos(eventos) {
    /*
     * Define lista. Inicializa com o primeiro elemento que corresponde a o texto
     * "#meus-eventos-lista", dentro da região consultada.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const lista = raiz.querySelector("#meus-eventos-lista");
    /*
     * Operação: a limpeza dos filhos atuais antes de reconstruir a região.
     */
    lista.replaceChildren();
    /*
     * Percorre os valores de eventos, um por vez; o vínculo const evento representa o item atual. O
     * laço monta ou valida cada registro mantendo sua ordem.
     * A interpolação ${...} combina texto fixo com os valores atuais, sem executar o resultado como
     * HTML.
     */
    for (/* Define evento. Recebe o item ou os campos desta iteração. const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando usado. */ const evento of eventos) {
      /*
       * Define cartao. Inicializa com a chamada de elemento; essa função cria um nó com classe
       * opcional e texto literal, sem interpretar conteúdo do JSON como marcação HTML..
       * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
       * quando usado.
       */
      const cartao = elemento("article", "cartao meu-evento");
      /*
       * Define capa. Inicializa com a chamada de elemento; essa função cria um nó com classe
       * opcional e texto literal, sem interpretar conteúdo do JSON como marcação HTML..
       * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
       * quando usado.
       */
      const capa = elemento("div", "cartao-imagem");
      /*
       * Define foto. Inicializa com a chamada de imagem; essa função cria uma imagem, aplica
       * descrição alternativa e resolve seu endereço; sem caminho oculta o recurso provisório..
       * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
       * quando usado.
       */
      const foto = imagem(
        evento.imagem_capa,
        evento.imagem_capa_alt,
        "evento-imagem",
      );
      /*
       * Atualiza foto.loading com o texto "lazy"; solicita carregar a imagem sob demanda ao se
       * aproximar da área visível.
       */
      foto.loading = "lazy";
      /*
       * Operação: a inserção de foto no final do elemento, preservando a ordem dos argumentos.
       */
      capa.append(foto);
      /*
       * Define dados. Inicializa com a chamada de elemento; essa função cria um nó com classe
       * opcional e texto literal, sem interpretar conteúdo do JSON como marcação HTML..
       * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
       * quando usado.
       */
      const dados = elemento("div", "cartao-conteudo");
      /*
       * Operação: a inserção de a chamada de elemento; essa função cria um nó com classe opcional e
       * texto literal, sem interpretar conteúdo do JSON como marcação HTML.; a chamada de elemento;
       * essa função cria um nó com classe opcional e texto literal, sem interpretar conteúdo do
       * JSON como marcação HTML.; a chamada de elemento; essa função cria um nó com classe opcional
       * e texto literal, sem interpretar conteúdo do JSON como marcação HTML.; a chamada de
       * elemento; essa função cria um nó com classe opcional e texto literal, sem interpretar
       * conteúdo do JSON como marcação HTML. no final do elemento, preservando a ordem dos
       * argumentos.
       */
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
      /*
       * Define acoes. Inicializa com a chamada de elemento; essa função cria um nó com classe
       * opcional e texto literal, sem interpretar conteúdo do JSON como marcação HTML..
       * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
       * quando usado.
       */
      const acoes = elemento("div", "meu-evento-acoes");
      /*
       * Define detalhes. Inicializa com a chamada de elemento; essa função cria um nó com classe
       * opcional e texto literal, sem interpretar conteúdo do JSON como marcação HTML..
       * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
       * quando usado.
       */
      const detalhes = elemento("a", "btn btn-segundario", "Ver detalhes");
      /*
       * Atualiza detalhes.href com o resultado de E.url("\"evento.html\"", "evento.id"); atualiza o
       * destino do link com um endereço resolvido e o contexto selecionado.
       */
      detalhes.href = E.url("evento.html", evento.id);
      /*
       * Operação: a atualização do atributo o texto "aria-label" para texto interpolado que combina
       * partes fixas com "evento.nome_evento", conforme o estado da interface.
       * A interpolação ${...} combina texto fixo com os valores atuais, sem executar o resultado
       * como HTML.
       */
      detalhes.setAttribute(
        "aria-label",
        `Ver detalhes de ${evento.nome_evento}`,
      );
      /*
       * Define inscricao. Inicializa com a chamada de elemento; essa função cria um nó com classe
       * opcional e texto literal, sem interpretar conteúdo do JSON como marcação HTML..
       * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
       * quando usado.
       */
      const inscricao = elemento("a", "btn btn-confirmacao", "Minha inscrição");
      /*
       * Atualiza inscricao.href com o resultado de E.url("\"editar-atividade-evento.html\"",
       * "evento.id"); atualiza o destino do link com um endereço resolvido e o contexto
       * selecionado.
       */
      inscricao.href = E.url("editar-atividade-evento.html", evento.id);
      /*
       * Operação: a atualização do atributo o texto "aria-label" para texto interpolado que combina
       * partes fixas com "evento.nome_evento", conforme o estado da interface.
       * A interpolação ${...} combina texto fixo com os valores atuais, sem executar o resultado
       * como HTML.
       */
      inscricao.setAttribute(
        "aria-label",
        `Ver inscrição em ${evento.nome_evento}`,
      );
      /*
       * Operação: a inserção de detalhes; inscricao no final do elemento, preservando a ordem dos
       * argumentos.
       */
      acoes.append(detalhes, inscricao);
      /*
       * Operação: a inserção de acoes no final do elemento, preservando a ordem dos argumentos.
       */
      dados.append(acoes);
      /*
       * Operação: a inserção de capa; dados no final do elemento, preservando a ordem dos
       * argumentos.
       */
      cartao.append(capa, dados);
      /*
       * Operação: a inserção de cartao no final do elemento, preservando a ordem dos argumentos.
       */
      lista.append(cartao);
    }
    /*
     * Operação: a chamada de texto; essa função localiza um elemento dentro da raiz da tela e
     * substitui seu texto com o valor recebido..
     * A interpolação ${...} combina texto fixo com os valores atuais, sem executar o resultado como
     * HTML.
     */
    texto(
      "#meus-eventos-total",
      `${eventos.length} ${eventos.length === 1 ? "evento" : "eventos"}`,
    );
    /*
     * Atualiza raiz.querySelector("#meus-eventos-vazio").hidden com comparação de maior que entre
     * eventos.length e 0; sincroniza a visibilidade com o estado de acesso, carregamento ou
     * quantidade de resultados.
     */
    raiz.querySelector("#meus-eventos-vazio").hidden = eventos.length > 0;
  }

  /*
   * Função home: Prepara catálogo e destaque com eventos publicados e públicos, inscrições abertas
   * ou futuras e filtro de localização.
   *
   * @param eventos - lista de registros do catálogo recebida da fonte compartilhada.
   * @returns nenhum valor; registra também os eventos de pausa e mudança de local.
   */
  function home(eventos) {
    /*
     * Operação: o cancelamento das operações ligadas ao controlador anterior, incluindo ouvintes e
     * a limpeza do temporizador.
     * ?. evita executar a leitura ou chamada quando a referência opcional está ausente.
     */
    controleCarrossel?.abort();
    /*
     * Atualiza controleCarrossel com um controlador com signal para cancelar operações e os
     * ouvintes associados; mantém esse estado ou resultado disponível às próximas instruções do
     * mesmo fluxo.
     */
    controleCarrossel = new AbortController();
    /*
     * Define { signal }. Inicializa com controleCarrossel.
     * A desestruturação por nome extrai { signal } do objeto para reutilizar a mesma referência no
     * fluxo.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const { signal } = controleCarrossel;
    /*
     * Define publicos. Inicializa com o resultado de E.publicos("eventos").
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const publicos = E.publicos(eventos);
    /*
     * Define lista. Inicializa com o primeiro elemento que corresponde a o texto
     * "#catalogo-eventos", dentro da região consultada.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const lista = raiz.querySelector("#catalogo-eventos");
    /*
     * Define secaoDestaque. Inicializa com o primeiro elemento que corresponde a o texto
     * ".destaque", dentro da região consultada.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const secaoDestaque = raiz.querySelector(".destaque");
    /*
     * Define carrossel. Inicializa com o primeiro elemento que corresponde a o texto
     * ".destaque-carrossel", dentro da região consultada.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const carrossel = raiz.querySelector(".destaque-carrossel");
    /*
     * Define destaque. Inicializa com o primeiro elemento que corresponde a o texto
     * "#evento-destaque", dentro da região consultada.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const destaque = raiz.querySelector("#evento-destaque");
    /*
     * Define anteriores. Inicializa com o primeiro elemento que corresponde a o texto
     * "[aria-label=\"Evento anterior\"]", dentro da região consultada.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const anteriores = raiz.querySelector('[aria-label="Evento anterior"]');
    /*
     * Define proximos. Inicializa com o primeiro elemento que corresponde a o texto
     * "[aria-label=\"Próximo evento\"]", dentro da região consultada.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const proximos = raiz.querySelector('[aria-label="Próximo evento"]');
    /*
     * Define controles. Inicializa com o primeiro elemento que corresponde a o texto
     * "#destaque-controles", dentro da região consultada.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const controles = raiz.querySelector("#destaque-controles");
    /*
     * Define rotacao. Inicializa com o primeiro elemento que corresponde a o texto
     * "#destaque-rotacao", dentro da região consultada.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const rotacao = raiz.querySelector("#destaque-rotacao");
    /*
     * Define posicao. Inicializa com o primeiro elemento que corresponde a o texto
     * "#destaque-posicao", dentro da região consultada.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const posicao = raiz.querySelector("#destaque-posicao");
    /*
     * Define reduzirMovimento. Inicializa com a consulta à preferência de menos movimento,
     * acompanhada também por eventos de mudança.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const reduzirMovimento = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    /*
     * Define intervalo: intervalo de cinco segundos usado na rotação automática. Inicializa com
     * 5000.
     * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
     * quando usado.
     */
    const intervalo = 5000;
    /*
     * Reserva o estado encontrados. Inicializa com uma lista inicialmente vazia.
     * let permite atualizar esse valor conforme o usuário interage ou a consulta avança.
     */
    let encontrados = [];
    /*
     * Reserva o estado indice: posição atual da apresentação, começando no primeiro item.
     * Inicializa com 0.
     * let permite atualizar esse valor conforme o usuário interage ou a consulta avança.
     */
    let indice = 0;
    /*
     * Reserva o estado temporizador: identificador da próxima execução agendada, inicialmente
     * ausente. Inicializa com null.
     * let permite atualizar esse valor conforme o usuário interage ou a consulta avança.
     */
    let temporizador = null;
    /*
     * Reserva o estado pausado: estado que impede a rotação automática, iniciado conforme a
     * preferência por menos movimento. Inicializa com reduzirMovimento.matches.
     * let permite atualizar esse valor conforme o usuário interage ou a consulta avança.
     */
    let pausado = reduzirMovimento.matches;

    /*
     * Função parar: Cancela a próxima troca e limpa a referência do temporizador para evitar
     * execuções duplicadas ou após sair da página.
     * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
     * @returns nenhum valor; interrompe o agendamento atual.
     */
    function parar() {
      /*
       * Operação: o cancelamento do temporizador temporizador, evitando uma execução tardia.
       */
      window.clearTimeout(temporizador);
      /*
       * Atualiza temporizador com null; mantém a referência da próxima troca ou marca a ausência de
       * agendamento.
       */
      temporizador = null;
    }

    /*
     * Função agendar: Reinicia o agendamento somente quando há vários itens, a rotação está
     * permitida e a página está visível; atualiza pausa e anúncios acessíveis.
     * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
     * @returns nenhum valor; programa a próxima troca após o intervalo.
     */
    function agendar() {
      /*
       * Operação: a chamada de parar; essa função cancela a próxima troca e limpa a referência do
       * temporizador para evitar execuções duplicadas ou após sair da página..
       */
      parar();
      /*
       * Atualiza rotacao.textContent com o texto "Retomar" quando pausado, ou o texto "Pausar" no
       * outro caso; substitui o conteúdo textual, sem interpretar os valores como HTML.
       */
      rotacao.textContent = pausado ? "Retomar" : "Pausar";
      /*
       * Operação: a atualização do atributo o texto "aria-label" para texto interpolado que combina
       * partes fixas com "pausado ? \"Retomar\" : \"Pausar\"", conforme o estado da interface.
       * A interpolação ${...} combina texto fixo com os valores atuais, sem executar o resultado
       * como HTML.
       */
      rotacao.setAttribute(
        "aria-label",
        `${pausado ? "Retomar" : "Pausar"} troca automática de eventos`,
      );
      /*
       * Operação: a atualização do atributo o texto "aria-live" para "\"polite\"" quando pausado,
       * ou "\"off\"" no outro caso, conforme o estado da interface.
       */
      posicao.setAttribute("aria-live", pausado ? "polite" : "off");
      /*
       * Não agenda rotação quando faltam itens, há pausa, a página está oculta ou o controlador foi
       * cancelado; isso respeita leitura e ciclo de vida da tela.
       */
      if (
        encontrados.length < 2 ||
        pausado ||
        document.hidden ||
        signal.aborted
      )
        /*
         * Encerra antecipadamente esta execução, sem executar o restante do bloco da função.
         */
        return;
      /*
       * Atualiza temporizador com o agendamento de a função de retorno ou tratamento descrita junto
       * de seus parâmetros após intervalo milissegundos; guarda-se o identificador para cancelar
       * depois; mantém a referência da próxima troca ou marca a ausência de agendamento.
       *
       * Função de retorno de setTimeout: Executa a ação depois do atraso informado, caso o
       * temporizador não seja cancelado antes.
       * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
       * A seta sem bloco devolve implicitamente a chamada de mostrar; essa função seleciona a
       * posição solicitada e atualiza a apresentação correspondente ao carrossel ou ao filtro de
       * agenda..
       */
      temporizador = window.setTimeout(() => mostrar(indice + 1), intervalo);
    }

    /*
     * Função atualizarDestaque: Mostra o item atual, configura link e descrição e controla os
     * botões; sem resultados limpa a região e interrompe a troca.
     * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
     * @returns nenhum valor; atualiza o destaque do catálogo.
     */
    function atualizarDestaque() {
      /*
       * Define evento. Inicializa com encontrados[indice].
       * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
       * quando usado.
       */
      const evento = encontrados[indice];
      /*
       * Atualiza secaoDestaque.hidden com a negação de evento; sincroniza a visibilidade com o
       * estado de acesso, carregamento ou quantidade de resultados.
       */
      secaoDestaque.hidden = !evento;
      /*
       * Atualiza destaque.hidden com a negação de evento; sincroniza a visibilidade com o estado de
       * acesso, carregamento ou quantidade de resultados.
       */
      destaque.hidden = !evento;
      /*
       * Atualiza controles.hidden com comparação de menor que entre encontrados.length e 2;
       * sincroniza a visibilidade com o estado de acesso, carregamento ou quantidade de resultados.
       */
      controles.hidden = encontrados.length < 2;
      /*
       * Atualiza anteriores.disabled com proximos.disabled recebendo comparação de menor que entre
       * encontrados.length e 2; sincroniza a possibilidade de interação com a disponibilidade da
       * operação.
       */
      anteriores.disabled = proximos.disabled = encontrados.length < 2;
      /*
       * Atualiza posicao.textContent com texto interpolado que combina partes fixas com combinação
       * ou soma de "indice" e "1", encontrados.length quando evento, ou o texto "" no outro caso;
       * substitui o conteúdo textual, sem interpretar os valores como HTML.
       * A interpolação ${...} combina texto fixo com os valores atuais, sem executar o resultado
       * como HTML.
       */
      posicao.textContent = evento
        ? `${indice + 1} de ${encontrados.length}`
        : "";
      /*
       * Decide este ramo pela expressão !evento. Quando a condição não é atendida, segue a
       * alternativa ou as instruções seguintes.
       */
      if (!evento) {
        /*
         * Operação: a remoção do atributo o texto "href", desfazendo o estado anterior.
         */
        destaque.removeAttribute("href");
        /*
         * Operação: a limpeza dos filhos atuais antes de reconstruir a região.
         */
        destaque.replaceChildren();
        /*
         * Operação: a chamada de parar; essa função cancela a próxima troca e limpa a referência do
         * temporizador para evitar execuções duplicadas ou após sair da página..
         */
        parar();
        /*
         * Encerra antecipadamente esta execução, sem executar o restante do bloco da função.
         */
        return;
      }
      /*
       * Atualiza destaque.href com o resultado de E.url("\"evento.html\"", "evento.id"); atualiza o
       * destino do link com um endereço resolvido e o contexto selecionado.
       */
      destaque.href = E.url("evento.html", evento.id);
      /*
       * Operação: a atualização do atributo o texto "aria-label" para texto interpolado que combina
       * partes fixas com "evento.nome_evento", conforme o estado da interface.
       * A interpolação ${...} combina texto fixo com os valores atuais, sem executar o resultado
       * como HTML.
       */
      destaque.setAttribute("aria-label", `Conhecer ${evento.nome_evento}`);
      /*
       * Operação: a substituição do conteúdo anterior pelos elementos recebidos, evitando duplicar
       * uma montagem.
       */
      destaque.replaceChildren(
        imagem(evento.imagem_capa, evento.imagem_capa_alt, "evento-imagem"),
        elemento("span", "destaque-legenda", evento.nome_evento),
      );
      /*
       * Operação: a chamada de agendar; essa função reinicia o agendamento somente quando há vários
       * itens, a rotação está permitida e a página está visível; atualiza pausa e anúncios
       * acessíveis..
       */
      agendar();
    }

    /*
     * Função mostrar: Converte o índice solicitado em uma posição circular válida e atualiza o
     * destaque, permitindo retornar do primeiro ao último evento.
     *
     * @param numero - posição solicitada no carrossel; o cálculo circular trata avanço e retorno.
     * @returns nenhum valor; altera os elementos da região controlada.
     */
    function mostrar(numero) {
      /*
       * Decide este ramo pela expressão !encontrados.length. Quando a condição não é atendida,
       * segue a alternativa ou as instruções seguintes.
       */
      if (!encontrados.length) /* Encerra antecipadamente esta execução, sem executar o restante do bloco da função. */ return;
      /*
       * Atualiza indice com resto da divisão de combinação ou soma de numero e encontrados.length e
       * encontrados.length; atualiza a posição circular sem deixar o índice fora dos limites da
       * coleção.
       */
      indice = (numero + encontrados.length) % encontrados.length;
      /*
       * Operação: a chamada de atualizarDestaque; essa função mostra o item atual, configura link e
       * descrição e controla os botões; sem resultados limpa a região e interrompe a troca..
       */
      atualizarDestaque();
    }

    /*
     * Operação: o registro do evento "abort": o cancelamento do controlador exige limpar o
     * temporizador desta apresentação; as opções do terceiro argumento definem a duração ou o modo
     * desse ouvinte.
     *
     * Propriedade "once": remove este ouvinte depois da primeira execução, pois a limpeza de
     * cancelamento precisa ocorrer uma única vez.
     */
    signal.addEventListener("abort", parar, { once: true });
    /*
     * Operação: o registro do evento "click": uma ativação por ponteiro ou teclado executa a ação
     * do controle; as opções do terceiro argumento definem a duração ou o modo desse ouvinte.
     *
     * Função de tratamento de evento click: uma ativação por ponteiro ou teclado executa a ação do
     * controle. A função é passada à API agora e executada quando o evento ocorre.
     * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
     * A seta sem bloco devolve implicitamente a chamada de mostrar; essa função seleciona a posição
     * solicitada e atualiza a apresentação correspondente ao carrossel ou ao filtro de agenda..
     *
     * Propriedade "signal": vincula a requisição ou o ouvinte ao sinal de cancelamento; abort
     * interrompe o trabalho ou remove os ouvintes associados.
     */
    anteriores.addEventListener("click", () => mostrar(indice - 1), { signal });
    /*
     * Operação: o registro do evento "click": uma ativação por ponteiro ou teclado executa a ação
     * do controle; as opções do terceiro argumento definem a duração ou o modo desse ouvinte.
     *
     * Função de tratamento de evento click: uma ativação por ponteiro ou teclado executa a ação do
     * controle. A função é passada à API agora e executada quando o evento ocorre.
     * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
     * A seta sem bloco devolve implicitamente a chamada de mostrar; essa função seleciona a posição
     * solicitada e atualiza a apresentação correspondente ao carrossel ou ao filtro de agenda..
     *
     * Propriedade "signal": vincula a requisição ou o ouvinte ao sinal de cancelamento; abort
     * interrompe o trabalho ou remove os ouvintes associados.
     */
    proximos.addEventListener("click", () => mostrar(indice + 1), { signal });
    /*
     * Operação: o registro do evento "click": uma ativação por ponteiro ou teclado executa a ação
     * do controle; as opções do terceiro argumento definem a duração ou o modo desse ouvinte.
     *
     * Propriedade "signal": vincula a requisição ou o ouvinte ao sinal de cancelamento; abort
     * interrompe o trabalho ou remove os ouvintes associados.
     */
    rotacao.addEventListener(
      "click",
      /*
       * Função de tratamento de evento click: uma ativação por ponteiro ou teclado executa a ação
       * do controle. A função é passada à API agora e executada quando o evento ocorre.
       * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
       * A função de seta captura o escopo externo, permitindo acessar os controles e o estado deste
       * fluxo sem variáveis globais adicionais.
       */
      () => {
        /*
         * Atualiza pausado com a negação de pausado; guarda a decisão de parar ou retomar a
         * apresentação, também usada nos anúncios acessíveis.
         */
        pausado = !pausado;
        /*
         * Operação: a chamada de agendar; essa função reinicia o agendamento somente quando há
         * vários itens, a rotação está permitida e a página está visível; atualiza pausa e anúncios
         * acessíveis..
         */
        agendar();
      },
      { signal },
    );
    /*
     * Operação: o registro do evento "focusin": o foco entra na região e a rotação deve parar para
     * permitir leitura e operação; as opções do terceiro argumento definem a duração ou o modo
     * desse ouvinte.
     *
     * Propriedade "signal": vincula a requisição ou o ouvinte ao sinal de cancelamento; abort
     * interrompe o trabalho ou remove os ouvintes associados.
     */
    carrossel.addEventListener(
      "focusin",
      /*
       * Função de tratamento de evento focusin: o foco entra na região e a rotação deve parar para
       * permitir leitura e operação. A função é passada à API agora e executada quando o evento
       * ocorre.
       * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
       * A função de seta captura o escopo externo, permitindo acessar os controles e o estado deste
       * fluxo sem variáveis globais adicionais.
       */
      () => {
        /*
         * Atualiza pausado com true; guarda a decisão de parar ou retomar a apresentação, também
         * usada nos anúncios acessíveis.
         */
        pausado = true;
        /*
         * Operação: a chamada de agendar; essa função reinicia o agendamento somente quando há
         * vários itens, a rotação está permitida e a página está visível; atualiza pausa e anúncios
         * acessíveis..
         */
        agendar();
      },
      { signal },
    );
    /*
     * Operação: o registro do evento "visibilitychange": a mudança de visibilidade deve pausar ou
     * retomar o agendamento permitido; as opções do terceiro argumento definem a duração ou o modo
     * desse ouvinte.
     *
     * Propriedade "signal": vincula a requisição ou o ouvinte ao sinal de cancelamento; abort
     * interrompe o trabalho ou remove os ouvintes associados.
     */
    document.addEventListener("visibilitychange", agendar, { signal });
    /*
     * Operação: o registro do evento "pagehide": a saída da página exige interromper a troca
     * agendada; as opções do terceiro argumento definem a duração ou o modo desse ouvinte.
     *
     * Propriedade "signal": vincula a requisição ou o ouvinte ao sinal de cancelamento; abort
     * interrompe o trabalho ou remove os ouvintes associados.
     */
    window.addEventListener("pagehide", parar, { signal });
    /*
     * Operação: o registro do evento "pageshow": a página volta a ser apresentada, inclusive ao
     * retornar pelo histórico; as opções do terceiro argumento definem a duração ou o modo desse
     * ouvinte.
     *
     * Propriedade "signal": vincula a requisição ou o ouvinte ao sinal de cancelamento; abort
     * interrompe o trabalho ou remove os ouvintes associados.
     */
    window.addEventListener("pageshow", agendar, { signal });
    /*
     * Operação: o registro do evento "change": a mudança da seleção ou da preferência observada
     * exige atualizar o estado dependente; as opções do terceiro argumento definem a duração ou o
     * modo desse ouvinte.
     *
     * Propriedade "signal": vincula a requisição ou o ouvinte ao sinal de cancelamento; abort
     * interrompe o trabalho ou remove os ouvintes associados.
     */
    reduzirMovimento.addEventListener(
      "change",
      /*
       * Função de tratamento de evento change: a mudança da seleção ou da preferência observada
       * exige atualizar o estado dependente. A função é passada à API agora e executada quando o
       * evento ocorre.
       * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
       * A função de seta captura o escopo externo, permitindo acessar os controles e o estado deste
       * fluxo sem variáveis globais adicionais.
       */
      () => {
        /*
         * Decide este ramo pela expressão reduzirMovimento.matches. Quando a condição não é
         * atendida, segue a alternativa ou as instruções seguintes.
         */
        if (reduzirMovimento.matches) /* Atualiza pausado com true; guarda a decisão de parar ou retomar a apresentação, também usada nos anúncios acessíveis. */ pausado = true;
        /*
         * Operação: a chamada de agendar; essa função reinicia o agendamento somente quando há
         * vários itens, a rotação está permitida e a página está visível; atualiza pausa e anúncios
         * acessíveis..
         */
        agendar();
      },
      { signal },
    );

    /*
     * Função filtrar: Aplica período e localização normalizada ao catálogo, reconstrói cartões e
     * reinicia o destaque no primeiro resultado.
     *
     * @param local - preferência com UF, estado e cidade; null representa Todos os lugares.
     * @returns nenhum valor; não altera os registros de eventos.
     */
    function filtrar(local) {
      /*
       * Define normalizar. Inicializa com a função de retorno ou tratamento descrita junto de seus
       * parâmetros.
       * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
       * quando usado.
       *
       * Função normalizar: Converte o valor para texto, decompõe e remove acentos, ignora
       * maiúsculas e espaços nas extremidades para comparar localidades.
       *
       * @param valor - valor da operação, do campo ou do item da coleção processada.
       * A seta sem bloco devolve implicitamente o texto sem espaços nas extremidades, preservando
       * os espaços internos.
       * @returns texto normalizado para comparação.
       */
      const normalizar = (valor) =>
        String(valor || "")
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase()
          .trim();
      /*
       * Define disponiveis. Inicializa com uma nova lista que mantém apenas os itens aprovados pela
       * condição da função recebida.
       * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
       * quando usado.
       *
       * Função de retorno de filter: Avalia cada item e retorna a condição que determina se ele
       * permanece na lista, sem alterar o registro original.
       *
       * @param evento - registro do evento usado para obter seus campos, atividades e palestrantes.
       * A seta sem bloco devolve implicitamente a verificação de que a lista contém exatamente o
       * resultado de E.situacaoInscricoes("evento").
       */
      const disponiveis = publicos.filter((evento) =>
        ["abertas", "futuras"].includes(E.situacaoInscricoes(evento)),
      );
      /*
       * Atualiza encontrados com uma nova lista que mantém apenas os itens aprovados pela condição
       * da função recebida; mantém esse estado ou resultado disponível às próximas instruções do
       * mesmo fluxo.
       */
      encontrados = disponiveis.filter(
        /*
         * Função de retorno de filter: Avalia cada item e retorna a condição que determina se ele
         * permanece na lista, sem alterar o registro original.
         *
         * @param evento - registro do evento usado para obter seus campos, atividades e
         * palestrantes.
         * A seta sem bloco devolve implicitamente !local || (normalizar(evento.estado) ===
         * normalizar(local.uf) && (!local.cidade || normalizar(evento.cidade) ===
         * normalizar(local.cidade))), usando a alternativa quando o primeiro valor é falso ou
         * vazio.
         */
        (evento) =>
          !local ||
          (normalizar(evento.estado) === normalizar(local.uf) &&
            (!local.cidade ||
              normalizar(evento.cidade) === normalizar(local.cidade))),
      );
      /*
       * Operação: a limpeza dos filhos atuais antes de reconstruir a região.
       */
      lista.replaceChildren();
      /*
       * Percorre os valores de encontrados, um por vez; o vínculo const evento representa o item
       * atual. O laço monta ou valida cada registro mantendo sua ordem.
       */
      for (/* Define evento. Recebe o item ou os campos desta iteração. const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando usado. */ const evento of encontrados) {
        /*
         * Define cartao. Inicializa com a chamada de elemento; essa função cria um nó com classe
         * opcional e texto literal, sem interpretar conteúdo do JSON como marcação HTML..
         * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
         * quando usado.
         */
        const cartao = elemento("a", "cartao cartao--evento");
        /*
         * Atualiza cartao.href com o resultado de E.url("\"evento.html\"", "evento.id"); atualiza o
         * destino do link com um endereço resolvido e o contexto selecionado.
         */
        cartao.href = E.url("evento.html", evento.id);
        /*
         * Define capa. Inicializa com a chamada de elemento; essa função cria um nó com classe
         * opcional e texto literal, sem interpretar conteúdo do JSON como marcação HTML..
         * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
         * quando usado.
         */
        const capa = elemento("div", "cartao-imagem");
        /*
         * Operação: a inserção de a chamada de imagem; essa função cria uma imagem, aplica
         * descrição alternativa e resolve seu endereço; sem caminho oculta o recurso provisório.; a
         * chamada de elemento; essa função cria um nó com classe opcional e texto literal, sem
         * interpretar conteúdo do JSON como marcação HTML. no final do elemento, preservando a
         * ordem dos argumentos.
         */
        capa.append(
          imagem(evento.imagem_capa, evento.imagem_capa_alt, "evento-imagem"),
          elemento("span", "etiqueta etiqueta--evento", E.preco(evento)),
        );
        /*
         * Define dados. Inicializa com a chamada de elemento; essa função cria um nó com classe
         * opcional e texto literal, sem interpretar conteúdo do JSON como marcação HTML..
         * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
         * quando usado.
         */
        const dados = elemento("div", "cartao-conteudo");
        /*
         * Operação: a inserção de a chamada de elemento; essa função cria um nó com classe opcional
         * e texto literal, sem interpretar conteúdo do JSON como marcação HTML.; a chamada de
         * elemento; essa função cria um nó com classe opcional e texto literal, sem interpretar
         * conteúdo do JSON como marcação HTML.; a chamada de elemento; essa função cria um nó com
         * classe opcional e texto literal, sem interpretar conteúdo do JSON como marcação HTML.; a
         * chamada de elemento; essa função cria um nó com classe opcional e texto literal, sem
         * interpretar conteúdo do JSON como marcação HTML. no final do elemento, preservando a
         * ordem dos argumentos.
         */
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
        /*
         * Operação: a inserção de capa; dados no final do elemento, preservando a ordem dos
         * argumentos.
         */
        cartao.append(capa, dados);
        /*
         * Operação: a inserção de cartao no final do elemento, preservando a ordem dos argumentos.
         */
        lista.append(cartao);
      }
      /*
       * Operação: a chamada de texto; essa função localiza um elemento dentro da raiz da tela e
       * substitui seu texto com o valor recebido..
       */
      texto(
        "#catalogo-vazio",
        disponiveis.length
          ? "Nenhum evento com inscrições abertas ou futuras para a localização selecionada."
          : "Nenhum evento com inscrições abertas ou futuras no momento.",
      );
      /*
       * Atualiza raiz.querySelector("#catalogo-vazio").hidden com comparação de maior que entre
       * encontrados.length e 0; sincroniza a visibilidade com o estado de acesso, carregamento ou
       * quantidade de resultados.
       */
      raiz.querySelector("#catalogo-vazio").hidden = encontrados.length > 0;
      /*
       * Atualiza indice com 0; atualiza a posição circular sem deixar o índice fora dos limites da
       * coleção.
       */
      indice = 0;
      /*
       * Operação: a chamada de atualizarDestaque; essa função mostra o item atual, configura link e
       * descrição e controla os botões; sem resultados limpa a região e interrompe a troca..
       */
      atualizarDestaque();
    }
    /*
     * Reserva o estado local. Inicializa com null.
     * let permite atualizar esse valor conforme o usuário interage ou a consulta avança.
     */
    let local = null;
    /*
     * Tenta ler ou atualizar o armazenamento do navegador dentro de uma região tratada, pois acesso
     * bloqueado ou JSON salvo inválido podem lançar uma exceção. O catch abaixo define a resposta
     * adequada sem assumir que a gravação ou leitura ocorreu.
     */
    try {
      /*
       * Atualiza local com o valor convertido do texto JSON o texto salvo na chave
       * "\"eas-localizacao\"" do armazenamento, ou null quando a chave não existe; conteúdo
       * inválido gera exceção; mantém esse estado ou resultado disponível às próximas instruções do
       * mesmo fluxo.
       */
      local = JSON.parse(localStorage.getItem("eas-localizacao"));
    } /* Tolera a falha sem criar outra exceção: o fluxo mantém o padrão em memória ou segue para a alternativa definida após este bloco. A ausência de parâmetro indica que o detalhe do erro não é necessário aqui. */ catch {}
    /*
     * Confere a estrutura da preferência salva; valores ausentes ou inválidos são descartados para
     * usar Todos os lugares.
     */
    if (
      !local ||
      !/^[A-Z]{2}$/.test(local.uf) ||
      typeof local.estado !== "string" ||
      typeof local.cidade !== "string"
    )
      /*
       * Atualiza local com null; mantém esse estado ou resultado disponível às próximas instruções
       * do mesmo fluxo.
       */
      local = null;
    /*
     * Operação: a chamada de filtrar; essa função aplica período e localização normalizada ao
     * catálogo, reconstrói cartões e reinicia o destaque no primeiro resultado..
     */
    filtrar(local);
    /*
     * Operação: o registro do evento "eas:localizacao": a nova preferência enviada em detail exige
     * refiltrar o catálogo; as opções do terceiro argumento definem a duração ou o modo desse
     * ouvinte.
     */
    document.addEventListener(
      "eas:localizacao",
      /*
       * Função de tratamento de evento eas:localizacao: a nova preferência enviada em detail exige
       * refiltrar o catálogo. A função é passada à API agora e executada quando o evento ocorre.
       *
       * @param evento - objeto do evento eas:localizacao, usado para consultar alvo, tecla, toque
       * ou dados adicionais e controlar a ação padrão.
       * A seta sem bloco devolve implicitamente a chamada de filtrar; essa função aplica período e
       * localização normalizada ao catálogo, reconstrói cartões e reinicia o destaque no primeiro
       * resultado..
       */
      (evento) => filtrar(evento.detail),
      {
        /*
         * Propriedade "signal": vincula a requisição ou o ouvinte ao sinal de cancelamento; abort
         * interrompe o trabalho ou remove os ouvintes associados.
         */
        signal,
      },
    );
  }

  /*
   * Define tituloOriginal: título original da aba, restaurado antes de uma nova montagem de evento.
   * Inicializa com document.title.
   * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze, quando
   * usado.
   */
  const tituloOriginal = document.title;
  /*
   * Função iniciar: Aguarda a autorização, consulta o catálogo e executa o modo indicado pela
   * página; apresenta carregamento, erros e nova tentativa.
   * Não recebe argumentos; usa as referências capturadas do escopo em que foi definida.
   * async faz a função devolver uma promessa; await suspende somente esta execução até a operação
   * terminar, permitindo que o navegador continue atendendo a interface.
   * @returns promessa da montagem da página pública ou do participante.
   */
  async function iniciar() {
    /*
     * Operação: o resultado aguardado de window.EASAutenticacao.pronta.
     */
    await window.EASAutenticacao.pronta;
    /*
     * Decide este ramo pela expressão document.documentElement.dataset.acesso !== "liberado".
     * Quando a condição não é atendida, segue a alternativa ou as instruções seguintes.
     */
    if (document.documentElement.dataset.acesso !== "liberado") /* Encerra antecipadamente esta execução, sem executar o restante do bloco da função. */ return;
    /*
     * Operação: a atualização do atributo o texto "aria-busy" para o texto "true", conforme o
     * estado da interface.
     */
    raiz.setAttribute("aria-busy", "true");
    /*
     * Atualiza conteudo.hidden com true; sincroniza a visibilidade com o estado de acesso,
     * carregamento ou quantidade de resultados.
     */
    conteudo.hidden = true;
    /*
     * Atualiza estado.hidden com false; sincroniza a visibilidade com o estado de acesso,
     * carregamento ou quantidade de resultados.
     */
    estado.hidden = false;
    /*
     * Atualiza tentar.hidden com true; sincroniza a visibilidade com o estado de acesso,
     * carregamento ou quantidade de resultados.
     */
    tentar.hidden = true;
    /*
     * Atualiza mensagem.textContent com o texto "Carregando seus eventos…" quando tipo ===
     * "meus-eventos", ou o texto "Carregando dados do evento…" no outro caso; substitui o conteúdo
     * textual, sem interpretar os valores como HTML.
     */
    mensagem.textContent =
      tipo === "meus-eventos"
        ? "Carregando seus eventos…"
        : "Carregando dados do evento…";
    /*
     * Agrupa as operações que podem falhar, como consultas, interpretação de dados ou construção de
     * URL, para encaminhar a exceção ao tratamento deste fluxo.
     */
    try {
      /*
       * Define eventos. Inicializa com o resultado aguardado de o resultado de E.carregar().
       * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
       * quando usado.
       */
      const eventos = await E.carregar();
      /*
       * Atualiza document.title com tituloOriginal; atualiza a dica complementar da interface sem
       * interpretar marcação.
       */
      document.title = tituloOriginal;
      /*
       * Seleciona o comportamento correspondente ao tipo de tela informado no HTML, reutilizando os
       * controladores deste arquivo.
       */
      if (tipo === "home") /* Operação: a chamada de home; essa função prepara catálogo e destaque com eventos publicados e públicos, inscrições abertas ou futuras e filtro de localização.. */ home(eventos);
      else /* Seleciona o comportamento correspondente ao tipo de tela informado no HTML, reutilizando os controladores deste arquivo. */ if (tipo === "meus-eventos") /* Operação: a chamada de meusEventos; essa função monta os cartões, a contagem e o estado vazio usando todos os eventos recebidos, sem relacionar inscrições reais da conta.. */ meusEventos(eventos);
      else {
        /*
         * Define consultaPublica: decisão de limitar a seleção a eventos publicados e públicos
         * quando não há permissão de administrador. Inicializa com ["detalhes", "inscricao",
         * "editar-inscricao"].includes(tipo) && !window.EASAutenticacao.temPermissao("eventos"),
         * avaliando a segunda parte somente se a primeira permitir.
         * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
         * quando usado.
         */
        const consultaPublica =
          ["detalhes", "inscricao", "editar-inscricao"].includes(tipo) &&
          !window.EASAutenticacao.temPermissao("eventos");
        /*
         * Define evento. Inicializa com o resultado de E.selecionar("consultaPublica ?
         * E.publicos(eventos) : eventos").
         * const impede reatribuir esse vínculo; o congelamento do objeto depende de Object.freeze,
         * quando usado.
         */
        const evento = E.selecionar(
          consultaPublica ? E.publicos(eventos) : eventos,
        );
        /*
         * Operação: a chamada de resumo; essa função preenche os resumos e os campos ocultos com o
         * evento selecionado e atualiza o título da aba preservando o nome da tela..
         */
        resumo(evento);
        /*
         * Seleciona o comportamento correspondente ao tipo de tela informado no HTML, reutilizando
         * os controladores deste arquivo.
         */
        if (tipo === "detalhes") /* Operação: a chamada de detalhes; essa função monta descrição, capa, ficha, carrossel de palestrantes e agenda a partir de um registro de evento.. */ detalhes(evento);
        /*
         * Seleciona o comportamento correspondente ao tipo de tela informado no HTML, reutilizando
         * os controladores deste arquivo.
         */
        if (["inscricao", "editar-inscricao"].includes(tipo)) /* Operação: a chamada de inscricao; essa função monta checkboxes e palestrantes, restaura os parâmetros atividades e preenche o ID do evento; sem opções desabilita a confirmação.. */ inscricao(evento);
        /*
         * Operação: o resultado de E.preservarContexto().
         */
        E.preservarContexto();
      }
      /*
       * Atualiza conteudo.hidden com false; sincroniza a visibilidade com o estado de acesso,
       * carregamento ou quantidade de resultados.
       */
      conteudo.hidden = false;
      /*
       * Atualiza estado.hidden com true; sincroniza a visibilidade com o estado de acesso,
       * carregamento ou quantidade de resultados.
       */
      estado.hidden = true;
    } /* Trata a exceção recebida em erro, que permite consultar sua mensagem ou categoria. O tratamento abaixo decide entre informar a falha, permitir nova tentativa ou solicitar identificação, sem considerar a operação anterior como concluída. */ catch (erro) {
      /*
       * Atualiza mensagem.textContent com o texto "Os dados dos eventos estão em um formato
       * inválido." quando erro instanceof SyntaxError, ou o texto "Não foi possível carregar os
       * eventos. Confira a conexão e tente novamente." quando erro instanceof TypeError, ou
       * erro.message no outro caso no outro caso; substitui o conteúdo textual, sem interpretar os
       * valores como HTML.
       */
      mensagem.textContent =
        erro instanceof SyntaxError
          ? "Os dados dos eventos estão em um formato inválido."
          : erro instanceof TypeError
            ? "Não foi possível carregar os eventos. Confira a conexão e tente novamente."
            : erro.message;
      /*
       * Atualiza tentar.hidden com false; sincroniza a visibilidade com o estado de acesso,
       * carregamento ou quantidade de resultados.
       */
      tentar.hidden = false;
    } finally /* Bloco finally: Informa que a atualização terminou, tanto em sucesso quanto em falha, para encerrar o estado de processamento da região. */ {
      /*
       * Operação: a atualização do atributo o texto "aria-busy" para o texto "false", conforme o
       * estado da interface.
       */
      raiz.setAttribute("aria-busy", "false");
    }
  }
  /*
   * Operação: o registro do evento "click": uma ativação por ponteiro ou teclado executa a ação do
   * controle.
   */
  tentar.addEventListener("click", iniciar);
  /*
   * Operação: a chamada de iniciar; essa função aguarda a autorização, consulta o catálogo e
   * executa o modo indicado pela página; apresenta carregamento, erros e nova tentativa..
   */
  iniciar();
})();
