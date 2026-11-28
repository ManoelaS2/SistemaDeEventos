/* =====================================================
   frequencia.js - comportamento SÓ da tela Frequência nas
   atividades (frequencia.html)
   O tema claro/escuro agora é feito pelo tema.js (igual nas outras
   páginas), por isso não tem mais código de tema aqui.
   ===================================================== */

/* =====================================================
   1) LISTA DE PARTICIPANTES
   ===================================================== */

/**
 * Responsabilidade: demonstrar as interações de frequencia.html. O script espera os IDs da
 * tabela, dos contadores, dos botões, da busca, da mensagem e do canvas presentes no HTML.
 * Por isso é carregado ao final da página. Os participantes e os totais ficam apenas em memória;
 * recarregar recria os exemplos, sem consultar ou gravar dados de presença.
 */
const tabela = document.getElementById("tabela-participantes");
const mensagem = document.getElementById("mensagem");

/* Os dados ficam em um ARRAY (lista) de OBJETOS.
   Cada objeto é um participante com nome, e-mail e status.
   A tela é "desenhada" a partir dessa lista: se a lista muda,
   chamamos desenharTabela() e a tela se atualiza. */
/**
 * Estado editável dos participantes de exemplo. const impede atribuir outra lista à variável,
 * mas permite adicionar itens e mudar as propriedades dos objetos. Cada objeto é compartilhado
 * pelos listeners das linhas: atualizar seu status permite reconstruir a tabela com o novo estado.
 * Os exemplos não têm identificador de inscrição nem um campo de CPF.
 */
const participantes = [
  { nome: "Fulaniho", email: "fulaninho@email.com", status: "presente" },
  { nome: "Alguem", email: "alguem2@email.com", status: "pendente" },
  { nome: "Cidadão", email: "cidadao@email.com", status: "presente" }
];

// Números dos cartões (começam iguais ao protótipo)
/**
 * Estado separado dos indicadores visuais. Os valores começam com as quantidades do modelo da
 * tela, maiores que o número de pessoas da lista demonstrativa. Não são recalculados a partir do
 * tamanho do array: as funções abaixo aplicam incrementos às quantidades iniciais do protótipo.
 */
const totais = {
  inscritos: 128,
  presentes: 94,
  ausentes: 34
};

/**
 * Reconstrói todas as linhas a partir do estado atual de participantes. Ao limpar o conteúdo,
 * remove as linhas e os listeners antigos; os controles necessários são criados novamente no
 * mesmo ciclo. A função atualiza a apresentação, sem alterar a lista ou os totais.
 *
 * Os nomes são colocados em textContent para serem exibidos literalmente, inclusive quando vieram
 * do prompt da inscrição rápida. createElement e appendChild montam a estrutura da tabela usando
 * nós do DOM, sem transformar o texto informado pelo visitante em HTML.
 */
function desenharTabela() {
  tabela.innerHTML = ""; // limpa as linhas antigas antes de desenhar de novo

  participantes.forEach(function(p) {
    // Cria os elementos pelo JS (createElement) em vez de montar texto HTML.
    // Usar textContent (e não innerHTML) com nomes digitados pelo usuário
    // é mais seguro: o navegador trata tudo como texto comum.
    const linha = document.createElement("tr");

    /**
     * Primeira célula da linha: exibe o nome e aplica o peso de fonte previsto na demonstração.
     * A linha ainda está fora do documento nesta etapa; ela será anexada ao tbody depois que todas
     * as células estiverem prontas, mantendo a ordem Nome, Status e Ação.
     */
    const colunaNome = document.createElement("td");
    colunaNome.textContent = p.nome;
    colunaNome.style.fontWeight = "700";

    /**
     * Segunda célula: converte o estado interno em rótulo visível e classes de apresentação.
     * O operador condicional escolhe Presente para esse status exato e Pendente para os demais.
     * A etiqueta é um elemento de texto; ela não executa a validação de presença.
     */
    const colunaStatus = document.createElement("td");
    const etiqueta = document.createElement("span");
    etiqueta.className = p.status === "presente" ? "etiqueta" : "etiqueta freq-pendente";
    etiqueta.textContent = p.status === "presente" ? "Presente" : "Pendente";
    colunaStatus.appendChild(etiqueta);

    /**
     * Terceira célula: oferece a ação correspondente ao estado. Para quem já está presente, o
     * botão mostra Ver registro como exemplo visual, sem listener de consulta. Para quem está
     * pendente,
     * o listener chama validarParticipante com o mesmo objeto usado para construir esta linha.
     */
    const colunaAcao = document.createElement("td");
    const botaoAcao = document.createElement("button");
    botaoAcao.className = "freq-btn-acao";

    if (p.status === "presente") {
      botaoAcao.textContent = "Ver registro";
    } else {
      botaoAcao.textContent = "Validar →";
      // Clicar em "Validar" confirma a presença desse participante
      botaoAcao.addEventListener("click", function() {
        validarParticipante(p);
      });
    }
    /**
     * Conclui a hierarquia de nós: o botão fica na célula de ação, as três células entram na linha
     * e a linha é anexada ao tbody. Cada chamada de desenharTabela repete essa montagem para todos
     * os objetos da lista, refletindo as mudanças de estado realizadas anteriormente.
     */
    colunaAcao.appendChild(botaoAcao);

    // appendChild coloca um elemento dentro de outro
    linha.appendChild(colunaNome);
    linha.appendChild(colunaStatus);
    linha.appendChild(colunaAcao);
    tabela.appendChild(linha);
  });
}

/**
 * Copia o estado de totais para os três elementos strong identificados no HTML. textContent
 * converte cada número em texto visível. Esta função não conta participantes nem muda quantidades;
 * essas alterações acontecem em validarParticipante e no listener da inscrição rápida.
 */
function atualizarContadores() {
  document.getElementById("total-inscritos").textContent = totais.inscritos;
  document.getElementById("total-presentes").textContent = totais.presentes;
  document.getElementById("total-ausentes").textContent = totais.ausentes;
}

/**
 * Registra a presença de um participante da lista em memória.
 * @param {{nome: string, email: string, status: string}} p Objeto existente na lista de participantes.
 *
 * O retorno antecipado para presente evita aumentar os números duas vezes para a mesma pessoa.
 * Ao confirmar uma pendência, muda o próprio objeto, soma um presente e subtrai um ausente.
 * O total de inscritos permanece igual, pois a pessoa já fazia parte da lista. Depois, reconstrói
 * a tabela, publica os totais e informa o resultado na região de mensagem.
 */
function validarParticipante(p) {
  if (p.status === "presente") {
    // já estava presente: só avisa, sem somar de novo nos contadores
    mensagem.textContent = p.nome + " já estava presente.";
    return;
  }

  p.status = "presente";
  totais.presentes++; // ++ soma 1
  totais.ausentes--; // -- subtrai 1

  desenharTabela();
  atualizarContadores();
  mensagem.textContent = p.nome + " foi validado(a).";
}

/* =====================================================
   2) VALIDAÇÃO MANUAL E INSCRIÇÃO RÁPIDA
   ===================================================== */

/**
 * Busca manual acionada pelo botão de validação. O texto é lido no momento do clique, então a
 * busca usa o conteúdo mais recente do input. A verificação de vazio evita procurar um termo
 * que corresponderia a qualquer nome. A mensagem orienta o preenchimento sem alterar a lista.
 */
document.getElementById("btn-validar").addEventListener("click", function() {
  const campoBusca = document.getElementById("busca-manual");

  /* trim() tira espaços das pontas; toLowerCase() deixa tudo em minúsculas.
     Assim "ANA" e "ana" são tratados como iguais na busca. */
  const termo = campoBusca.value.trim().toLowerCase();

  if (termo === "") {
    mensagem.textContent = "Digite um nome ou e-mail para buscar.";
    return;
  }

  /* find: percorre a lista e devolve o PRIMEIRO item que passar no teste.
     includes: verifica se um texto contém o outro. */
  /**
   * Procura o primeiro participante cujo nome ou e-mail contenha o termo. As strings são
   * convertidas para minúsculas para ignorar a diferença de caixa. includes faz correspondência
   * parcial, não exata, e não remove acentos. Apesar da referência visual a CPF no HTML, a lista
   * de exemplo contém apenas nome e e-mail para esta busca.
   */
  const encontrado = participantes.find(function(p) {
    return p.nome.toLowerCase().includes(termo) ||
      p.email.toLowerCase().includes(termo);
  });

  /**
   * Encaminha o objeto localizado à mesma função de validação usada pelos botões da tabela.
   * A reutilização mantém a proteção contra presença repetida. Quando find devolve undefined,
   * apenas apresenta a mensagem de ausência de resultado, sem criar um participante novo.
   */
  if (encontrado) {
    validarParticipante(encontrado);
  } else {
    mensagem.textContent = "Nenhum participante encontrado.";
  }
});

/**
 * Demonstra a inclusão de um participante na hora. prompt devolve o texto digitado ou null
 * quando cancelado; o teste de valor falso também encerra a ação se a entrada estiver vazia.
 * A inserção ocorre somente na lista desta página, sem cadastrar conta, gerar comprovante ou
 * persistir uma inscrição.
 */
document.getElementById("btn-rapida").addEventListener("click", function() {
  // prompt abre uma caixinha pedindo um texto (simples, só para o exemplo)
  const nome = prompt("Nome do participante:");
  if (!nome) return; // cancelou ou deixou vazio

  /**
   * Acrescenta um objeto com o nome sem espaços nas extremidades, e-mail vazio e presença já
   * confirmada. Como a pessoa acaba de chegar, inscritos e presentes aumentam juntos; ausentes não
   * muda. A lista e os totais são então redesenhados para apresentar a inclusão na interface.
   */
  participantes.push({
    nome: nome.trim(),
    email: "",
    status: "presente" // quem se inscreve na hora já entra como presente
  });
  totais.inscritos++;
  totais.presentes++;

  desenharTabela();
  atualizarContadores();
  mensagem.textContent = "Inscrição rápida feita para " + nome.trim() + ".";
});

/**
 * Primeira montagem da interface a partir dos exemplos definidos acima. Os listeners já estão
 * registrados, e estas chamadas preenchem o tbody inicialmente vazio e sincronizam os indicadores
 * com o objeto totais. As mesmas funções serão reutilizadas após cada alteração local.
 */
desenharTabela(); // primeira vez que a tabela aparece
atualizarContadores();

/* =====================================================
   3) QR CODE DESENHADO NO <canvas>
   =====================================================
   ATENÇÃO: é só uma IMAGEM DE EXEMPLO parecida com um QR Code, para
   a tela ficar igual ao protótipo. Ele NÃO pode ser lido por leitores
   de verdade. Para um QR real, use uma biblioteca (ex.: qrcode.js)
   e gere a partir de um texto/link da atividade. */

/**
 * Referência à área de desenho da tela. getContext retorna a interface 2D usada para pintar
 * a superfície. As dimensões do canvas declaradas no HTML definem sua resolução interna; o CSS
 * pode ajustar o tamanho de apresentação sem mudar as coordenadas usadas por fillRect.
 */
const canvas = document.getElementById("qr");

/* getContext("2d"): devolve o "pincel" do canvas.
   Com ele usamos fillStyle (cor) e fillRect(x, y, largura, altura)
   para pintar retângulos. */
const pincel = canvas.getContext("2d");

/**
 * Define uma malha de 25 colunas e 25 linhas para a ilustração. A divisão da largura transforma
 * uma posição da grade em uma medida de pixels. As funções multiplicam coluna e linha por tamanho
 * para obter as coordenadas reais de pintura no canvas quadrado utilizado nesta página.
 */
const QUADRADOS = 25; // o QR é uma grade 25 x 25
const tamanho = canvas.width / QUADRADOS; // tamanho de cada quadradinho em pixels

// Desenha um "olho" do QR (os 3 quadrados grandes dos cantos): 7x7 quadradinhos
/**
 * Desenha um dos três marcadores de canto que dão aparência de QR Code à ilustração.
 * @param {number} coluna Coluna inicial do marcador na grade, antes da conversão para pixels.
 * @param {number} linha Linha inicial do marcador na grade, antes da conversão para pixels.
 *
 * Três retângulos sobrepostos criam o desenho: base preta de 7 por 7, interior branco de 5 por 5
 * e núcleo preto de 3 por 3. Os deslocamentos de uma e duas células mantêm as bordas concêntricas.
 * O resultado é apenas gráfico; não codifica informações de presença.
 */
function desenharOlho(coluna, linha) {
  pincel.fillStyle = "#000";
  pincel.fillRect(coluna * tamanho, linha * tamanho, 7 * tamanho, 7 * tamanho);

  pincel.fillStyle = "#fff";
  pincel.fillRect((coluna + 1) * tamanho, (linha + 1) * tamanho, 5 * tamanho, 5 * tamanho);

  pincel.fillStyle = "#000";
  pincel.fillRect((coluna + 2) * tamanho, (linha + 2) * tamanho, 3 * tamanho, 3 * tamanho);
}

// Confere se a posição (coluna, linha) cai dentro de um dos 3 cantos
// (para não pintar quadradinhos aleatórios por cima dos "olhos")
/**
 * Identifica as áreas reservadas aos marcadores para preservar seu desenho e uma margem clara.
 * @param {number} coluna Posição horizontal da célula examinada na grade.
 * @param {number} linha Posição vertical da célula examinada na grade.
 * @returns {boolean} true nas regiões de oito células dos cantos superior esquerdo, superior
 * direito ou inferior esquerdo.
 *
 * O operador || combina as três regiões: basta estar em uma delas. O canto inferior direito
 * não tem marcador e permanece disponível para os quadrados aleatórios.
 */
function estaNoCanto(coluna, linha) {
  const noTopoEsquerdo = coluna < 8 && linha < 8;
  const noTopoDireito = coluna >= QUADRADOS - 8 && linha < 8;
  const noFundoEsquerdo = coluna < 8 && linha >= QUADRADOS - 8;
  return noTopoEsquerdo || noTopoDireito || noFundoEsquerdo;
}

/**
 * Redesenha integralmente o padrão ilustrativo. Primeiro cobre a superfície de branco para
 * apagar a versão anterior. Os dois laços percorrem linhas e colunas, e continue pula as células
 * dos cantos reservados. Nas demais posições, Math.random decide aproximadamente metade das
 * pinturas pretas, criando um padrão diferente a cada chamada.
 *
 * Ao final, os marcadores são pintados nos três cantos. Não há conteúdo codificado, leitura de
 * câmera ou validação de inscrição; o desenho serve apenas à apresentação do protótipo.
 */
function gerarQrCode() {
  // Fundo branco (também apaga o desenho anterior)
  pincel.fillStyle = "#fff";
  pincel.fillRect(0, 0, canvas.width, canvas.height);

  // Percorre a grade inteira: um laço dentro de outro laço
  // (o de fora anda pelas linhas, o de dentro pelas colunas)
  pincel.fillStyle = "#000";
  for (let linha = 0; linha < QUADRADOS; linha++) {
    for (let coluna = 0; coluna < QUADRADOS; coluna++) {
      if (estaNoCanto(coluna, linha)) continue; // pula os cantos

      // Math.random() sorteia um número entre 0 e 1.
      // Se for maior que 0.5 (50% de chance), pinta o quadradinho de preto.
      if (Math.random() > 0.5) {
        pincel.fillRect(coluna * tamanho, linha * tamanho, tamanho, tamanho);
      }
    }
  }

  desenharOlho(0, 0); // canto de cima à esquerda
  desenharOlho(QUADRADOS - 7, 0); // canto de cima à direita
  desenharOlho(0, QUADRADOS - 7); // canto de baixo à esquerda
}

/**
 * Passa a referência da função ao listener, sem executá-la neste registro. Cada clique posterior
 * solicita um novo desenho. A chamada direta logo abaixo produz a imagem inicial antes de qualquer
 * interação, usando a mesma função e a mesma área de canvas.
 */
document.getElementById("btn-qr").addEventListener("click", gerarQrCode);
gerarQrCode(); // desenha um QR assim que a página abre
