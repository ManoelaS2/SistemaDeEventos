/*
 * FREQUÊNCIA EM MEMÓRIA — Usado somente em frequencia.html, depois dos controles. Reconstrói a
 * tabela, valida presenças, inclui participantes rápidos e pinta uma ilustração semelhante a QR.
 * Não carrega nem grava presença em servidor ou localStorage; recarregar reinicia os exemplos. Os
 * IDs de tabela, mensagem, contadores, canvas e botões precisam acompanhar as consultas abaixo.
 *
 * Relação com o login: autenticacao.js, carregado no head de frequencia.html, verifica
 * a permissão frequencia antes de liberar visualmente a página para administrador ou
 * colaborador. Este arquivo continua responsável somente pela demonstração de presença.
 * A lista participantes abaixo não é o cadastro de contas de assets/dados/usuarios.json;
 * incluir uma pessoa pela inscrição rápida não cria login, senha ou perfil de acesso.
 * O carregamento do script não recalcula os totais a partir das contas autenticadas.
 */

/*
 * Referências ao tbody e à mensagem de status. São obrigatórias nesta tela: retirar ou renomear os
 * IDs exige adaptar o script, ou as operações de desenho e retorno falham.
 */
const tabela = document.getElementById("tabela-participantes");
/*
 * Região de retorno compartilhada pela validação e pela inscrição rápida. Renomear #mensagem exige
 * atualizar esta consulta e o HTML.
 */
const mensagem = document.getElementById("mensagem");

/*
 * Lista de objetos com nome, email e status. Cada objeto representa uma linha e é compartilhado com
 * seu botão de validação; const impede substituir a lista, mas permite inserir e alterar itens.
 * Adicionar pessoas aqui muda a tabela inicial e a busca, sem recalcular os totais separados.
 */
const participantes = [
  /*
   * Primeiro participante de exemplo, já presente. Mudar nome ou e-mail altera a linha e a busca,
   * enquanto status determina a etiqueta e o botão.
   */
  { nome: "Fulaniho", email: "fulaninho@email.com", status: "presente" },
  /*
   * Participante de exemplo pendente, usado para demonstrar Validar. Trocar status para presente
   * remove sua ação de validação na próxima montagem.
   */
  { nome: "Alguem", email: "alguem2@email.com", status: "pendente" },
  /*
   * Outro exemplo já presente. Os três objetos têm o mesmo formato; acrescentar campos não cria
   * automaticamente novas colunas.
   */
  { nome: "Cidadão", email: "cidadao@email.com", status: "presente" },
];

/*
 * Indicadores independentes da lista demonstrativa: começam em 128 inscritos, 94 presentes e 34
 * ausentes, apesar de só três pessoas serem exibidas. Mudar a lista não muda esses valores; cada
 * validação aplica um incremento. Ao alterar os valores iniciais, mantenha a coerência entre
 * inscritos, presentes e ausentes.
 */
const totais = {
  /*
   * Quantidade inicial demonstrativa de inscritos, independente das três linhas. A inscrição rápida
   * soma aqui; a validação de uma pendência mantém esse total.
   */
  inscritos: 128,
  /*
   * Quantidade inicial de presenças. Validação e inscrição rápida incrementam esse valor, sem
   * recontar a lista inteira.
   */
  presentes: 94,
  /*
   * Quantidade inicial de ausências. Validar uma pendência subtrai uma; a inscrição rápida não
   * altera ausentes.
   */
  ausentes: 34,
};

/*
 * Apaga as linhas antigas e recria nome, status e ação para todos os participantes, registrando
 * novamente os listeners necessários. Chamá-la reflete mudanças já feitas no array, sem alterar
 * dados ou contar pessoas. Nome e rótulos são inseridos com textContent; trocar por HTML
 * interpretado faria nomes digitados serem tratados como marcação.
 */
function desenharTabela() {
  /*
   * Apaga o conteúdo anterior do tbody antes de reconstruí-lo. Isso também remove os botões e
   * listeners dessas linhas; sem limpar, cada atualização duplicaria participantes.
   */
  tabela.innerHTML = "";

  /*
   * Percorre todos os objetos na ordem do array. p referencia a pessoa desta linha; mudar a ordem
   * da lista muda a ordem da tabela.
   */
  participantes.forEach(function (p) {
    /*
     * Cria a linha tr ainda fora do documento. Ela só aparece depois de ser anexada ao tbody ao fim
     * desta repetição.
     */
    const linha = document.createElement("tr");

    /*
     * Cria a primeira célula, destinada ao nome. Alterar a sequência de anexação exige acompanhar
     * os cabeçalhos da tabela no HTML.
     */
    const colunaNome = document.createElement("td");
    /*
     * Insere o nome como texto literal. Trocar por innerHTML interpretaria o conteúdo digitado no
     * prompt como marcação.
     */
    colunaNome.textContent = p.nome;
    /*
     * Aplica negrito diretamente na célula de nome. Esse estilo inline pode prevalecer sobre regras
     * normais da folha; mudar o valor altera só a ênfase visual.
     */
    colunaNome.style.fontWeight = "700";

    /* Cria a segunda célula da linha, que receberá a etiqueta de presença. */
    const colunaStatus = document.createElement("td");
    /*
     * Cria o span da etiqueta para permitir estilização independente da célula. Suas classes e o
     * rótulo são definidos a seguir.
     */
    const etiqueta = document.createElement("span");
    /*
     * Converte o status interno em rótulo e classe. Apenas o valor exato presente vira Presente;
     * qualquer outro vira Pendente. Adicionar estados exige ampliar esta decisão e os estilos em
     * frequencia.css.
     */
    etiqueta.className =
      p.status === "presente" ? "etiqueta" : "etiqueta freq-pendente";
    /*
     * Escolhe o rótulo correspondente ao mesmo teste de status usado nas classes. Acrescentar outro
     * estado exige atualizar texto, classe e ações em conjunto.
     */
    etiqueta.textContent = p.status === "presente" ? "Presente" : "Pendente";
    /*
     * Insere a etiqueta na célula de status. Sem appendChild, o span existe em memória, mas não
     * aparece na linha.
     */
    colunaStatus.appendChild(etiqueta);

    /* Cria a terceira célula da linha, reservada ao controle de ação. */
    const colunaAcao = document.createElement("td");
    /*
     * Cria um botão novo para esta pessoa. Ele está fora de um formulário na estrutura atual e
     * recebe comportamento conforme o status.
     */
    const botaoAcao = document.createElement("button");
    /*
     * Aplica a classe estilizada em frequencia.css. Renomeá-la exige acompanhar o seletor CSS, sem
     * alterar por si só o listener do botão.
     */
    botaoAcao.className = "freq-btn-acao";

    /*
     * Quem já está presente recebe Ver registro, sem ação de consulta implementada. Os demais
     * recebem Validar e um listener ligado ao objeto da linha. Alterar o texto do botão não cria um
     * histórico de registros.
     */
    if (p.status === "presente") {
      /*
       * Mostra Ver registro para quem já está presente. Não há listener instalado neste ramo; mudar
       * o texto não implementa consulta de histórico.
       */
      botaoAcao.textContent = "Ver registro";
    } else {
      /*
       * Mostra a ação de confirmar para uma pessoa pendente. O clique só funciona porque o listener
       * correspondente é registrado abaixo.
       */
      botaoAcao.textContent = "Validar →";

      /*
       * Registra a validação somente no botão pendente desta linha. A função de clique mantém
       * acesso ao objeto p criado na repetição atual.
       */
      botaoAcao.addEventListener("click", function () {
        /*
         * Encaminha exatamente a pessoa desta linha para a rotina comum. Substituir p por outro
         * objeto poderia validar a pessoa errada.
         */
        validarParticipante(p);
      });
    }

    /* Coloca o botão na célula de ação. Criar o botão sem anexá-lo não o torna visível. */
    colunaAcao.appendChild(botaoAcao);

    /*
     * Adiciona o nome como primeira coluna. Trocar a ordem exige mudar também o cabeçalho para
     * manter o significado da tabela.
     */
    linha.appendChild(colunaNome);
    /* Adiciona o status como segunda coluna, imediatamente após o nome. */
    linha.appendChild(colunaStatus);
    /*
     * Adiciona a ação como terceira coluna. A ordem coincide com Participante, Status e Ação no
     * HTML.
     */
    linha.appendChild(colunaAcao);
    /*
     * Publica a linha pronta no tbody. Mudar o destino pode tirar as células da estrutura de tabela
     * esperada.
     */
    tabela.appendChild(linha);
  });
}

/*
 * Copia os números de totais para os três elementos strong do HTML. Não deriva valores da lista;
 * renomear os IDs exige acompanhar estas consultas e o HTML.
 */
function atualizarContadores() {
  /*
   * Copia o total de inscritos para seu strong no HTML. Mudar só esse texto não altera o objeto
   * totais usado na próxima atualização.
   */
  document.getElementById("total-inscritos").textContent = totais.inscritos;
  /*
   * Publica o número de presentes a partir do estado em memória. O ID precisa continuar igual no
   * HTML.
   */
  document.getElementById("total-presentes").textContent = totais.presentes;
  /*
   * Publica o número de ausentes. Não calcula diferença nem conta status; a atualização depende das
   * alterações feitas em totais.
   */
  document.getElementById("total-ausentes").textContent = totais.ausentes;
}

/*
 * Recebe um objeto da lista e confirma sua presença uma única vez. Se já estiver presente, só
 * avisa; caso contrário, altera o status, soma um presente, subtrai um ausente e redesenha a
 * interface. Inscritos permanece igual. Retirar o retorno inicial permite contar repetidamente a
 * mesma pessoa; não há limite inferior adicional para ausentes.
 */
function validarParticipante(p) {
  /*
   * Se o objeto já estiver presente, entra somente no aviso. Essa decisão impede aplicar os
   * incrementos outra vez à mesma pessoa.
   */
  if (p.status === "presente") {
    /*
     * Informa que a presença já existia. O texto é o único resultado deste ramo; não altera lista
     * nem indicadores.
     */
    mensagem.textContent = p.nome + " já estava presente.";
    /*
     * Encerra a função antes de mudar status ou contadores. Retirar o return permitiria somar a
     * mesma presença novamente.
     */
    return;
  }

  /*
   * Muda o próprio objeto compartilhado pela lista para presente. A próxima reconstrução lê esse
   * estado e troca etiqueta e ação.
   */
  p.status = "presente";
  /*
   * Soma exatamente uma presença ao total demonstrativo. Alterar o incremento precisa acompanhar a
   * regra de ausentes para manter os indicadores coerentes.
   */
  totais.presentes++;
  /*
   * Retira uma ausência ao confirmar a pendência. Não há limite mínimo adicional aqui; valores
   * iniciais incoerentes podem levar a um número negativo.
   */
  totais.ausentes--;

  /*
   * Reconstrói as linhas para refletir o novo status. Sem esta chamada, o objeto muda, mas a
   * etiqueta e o botão anteriores permanecem visíveis.
   */
  desenharTabela();
  /*
   * Publica os indicadores alterados. Sem isso, a tabela seria atualizada com os números antigos
   * ainda na tela.
   */
  atualizarContadores();
  /*
   * Confirma o resultado com o nome da pessoa. O aviso descreve apenas a alteração local, sem
   * comprovar registro em servidor.
   */
  mensagem.textContent = p.nome + " foi validado(a).";
}

/*
 * Lê o termo no clique, remove espaços das pontas e converte para minúsculas. Um termo vazio é
 * recusado para não corresponder a qualquer pessoa. O campo não está ligado a submit nem possui
 * listener de Enter; a validação manual depende deste botão.
 */
document.getElementById("btn-validar").addEventListener("click", function () {
  /*
   * Lê a entrada de busca manual no momento do clique. Alterar seu ID exige acompanhar label for e
   * esta consulta.
   */
  const campoBusca = document.getElementById("busca-manual");

  /*
   * Remove espaços das pontas e transforma o termo em minúsculas. Não retira acentos nem espaços
   * internos; mudar essa normalização altera quais nomes correspondem.
   */
  const termo = campoBusca.value.trim().toLowerCase();

  /*
   * Recusa a string vazia antes de usar includes. Sem a proteção, todo nome contém o termo vazio e
   * a busca encontraria a primeira pessoa.
   */
  if (termo === "") {
    /* Orienta o preenchimento sem procurar participante nem mudar a presença. */
    mensagem.textContent = "Digite um nome ou e-mail para buscar.";
    /*
     * Encerra o clique após o aviso de campo vazio. Retirar deixa a busca continuar com o termo
     * recusado.
     */
    return;
  }

  /*
   * Busca o primeiro nome ou e-mail que contenha o termo, sem distinguir maiúsculas e sem remover
   * acentos. Não pesquisa CPF, pois esse dado não existe na lista. Trocar includes por igualdade
   * exige correspondência completa; manter find significa que só a primeira pessoa encontrada será
   * validada.
   */
  const encontrado = participantes.find(function (p) {
    /*
     * A função de find precisa retornar um booleano para cada pessoa. A primeira parte compara um
     * trecho do nome; || permite também um e-mail correspondente.
     */
    return (
      p.nome.toLowerCase().includes(termo) ||
      /*
       * Segunda alternativa da mesma expressão retornada: compara um trecho do e-mail, também em
       * minúsculas. Não é uma busca adicional depois de encontrar uma pessoa.
       */
      p.email.toLowerCase().includes(termo)
    );
  });

  /*
   * Reutiliza a validação das linhas para manter a proteção contra contagem repetida. Sem
   * resultado, só informa a ausência e não cria uma inscrição automaticamente.
   */
  if (encontrado) {
    /*
     * Usa a mesma rotina dos botões da tabela. Assim, uma pessoa já presente continua protegida
     * contra contagem repetida.
     */
    validarParticipante(encontrado);
  } else {
    /*
     * Informa ausência de correspondência, sem criar uma pessoa nova. A inclusão ocorre apenas pela
     * ação de inscrição rápida.
     */
    mensagem.textContent = "Nenhum participante encontrado.";
  }
});

/*
 * Pede um nome por prompt. Cancelar ou enviar string vazia encerra a ação; uma entrada só com
 * espaços ainda passa pelo teste !nome e vira nome vazio após trim(). Adicionar uma checagem do
 * texto aparado mudaria esse comportamento.
 */
document.getElementById("btn-rapida").addEventListener("click", function () {
  /*
   * Abre o prompt nativo e recebe uma string, ou null se o usuário cancelar. O diálogo pausa esta
   * interação até uma resposta.
   */
  const nome = prompt("Nome do participante:");
  /*
   * Cancela a inclusão para null ou string vazia. Espaços isolados ainda passam neste teste; só
   * depois trim() os transforma em vazio.
   */
  if (!nome) return;

  /*
   * Inclui o nome aparado, e-mail vazio e status presente; soma inscritos e presentes, mantendo
   * ausentes. A tabela e os contadores são reconstruídos em seguida. Como o e-mail fica vazio e não
   * há CPF, a busca posterior dessa pessoa depende do nome.
   */
  participantes.push({
    /*
     * Guarda o nome com espaços das extremidades removidos. trim() cria outra string, sem mudar o
     * texto originalmente retornado pelo prompt.
     */
    nome: nome.trim(),
    /*
     * Define e-mail vazio porque a inscrição rápida não pede esse dado. Essa pessoa não poderá ser
     * localizada por um e-mail que nunca foi informado.
     */
    email: "",
    /*
     * Já inclui a nova pessoa como presente. Trocar para pendente exigiria rever os incrementos
     * seguintes, que hoje somam uma presença.
     */
    status: "presente",
  });
  /*
   * Acrescenta a nova pessoa ao indicador de inscritos. O array já recebeu o objeto pela chamada
   * push acima.
   */
  totais.inscritos++;
  /*
   * Acrescenta também uma presença porque o novo status é presente. Ausentes permanece igual nesta
   * inclusão.
   */
  totais.presentes++;

  /*
   * Reconstrói a tabela com a nova pessoa no fim da lista. Sem isso, o array seria alterado sem
   * mostrar a nova linha.
   */
  desenharTabela();
  /*
   * Atualiza os números de inscritos e presentes na interface. A operação não persiste os valores
   * para outra página.
   */
  atualizarContadores();
  /*
   * Exibe a confirmação com o nome aparado. Recarregar ainda reinicia todos os exemplos, apesar
   * dessa mensagem.
   */
  mensagem.textContent = "Inscrição rápida feita para " + nome.trim() + ".";
});

/*
 * Primeira montagem a partir dos exemplos em memória. Preenche o tbody vazio e publica os totais
 * antes da primeira interação; retirar estas chamadas deixa os dados visíveis incompletos até
 * alguma ação redesenhar a interface.
 */
desenharTabela();
/*
 * Publica os valores iniciais dos indicadores na primeira montagem. Eles vêm de totais, e não do
 * número de linhas desenhadas.
 */
atualizarContadores();

/*
 * Obtém a área de desenho e o contexto 2D. width e height no HTML definem a resolução interna de
 * 200x200; o CSS mostra 160x160. Alterar só o CSS escala o resultado; alterar o canvas muda as
 * coordenadas disponíveis.
 */
const canvas = document.getElementById("qr");

/*
 * Obtém o contexto de desenho 2D do canvas. fillStyle e fillRect dependem dessa referência; um
 * elemento ausente ou um contexto indisponível não é tratado aqui.
 */
const pincel = canvas.getContext("2d");

/*
 * Divide a largura em 25 células; com 200px cada célula mede 8px. A ilustração usa a largura para
 * as duas direções e espera um canvas quadrado. Mudar a grade muda tamanho e posição dos
 * marcadores; uma grade pequena demais faz os cantos se sobreporem.
 */
const QUADRADOS = 25;
/*
 * Converte uma célula da grade em pixels dividindo a largura pelo número de colunas. Com 200/25,
 * cada célula mede 8px.
 */
const tamanho = canvas.width / QUADRADOS;

/*
 * Pinta um marcador no ponto da grade indicado por coluna e linha. Retângulos preto 7x7, branco 5x5
 * e preto 3x3 formam bordas concêntricas; todas as medidas são multiplicadas pelo tamanho da
 * célula. Mudar só uma medida quebra a proporção visual do marcador.
 */
function desenharOlho(coluna, linha) {
  /*
   * Seleciona preto para os próximos preenchimentos. Trocar fillStyle afeta retângulos desenhados
   * depois, sem recolorir pixels já pintados.
   */
  pincel.fillStyle = "#000";
  /*
   * Pinta o quadrado externo de 7x7 células a partir da coluna e linha recebidas. Mudar o fator 7
   * exige conferir os dois retângulos internos.
   */
  pincel.fillRect(coluna * tamanho, linha * tamanho, 7 * tamanho, 7 * tamanho);

  /*
   * Seleciona branco para abrir a área interna do marcador. Sem esta troca, o próximo retângulo
   * continuaria preto.
   */
  pincel.fillStyle = "#fff";
  /*
   * Pinta o interior de 5x5 células deslocado uma célula para dentro, deixando uma borda preta ao
   * redor.
   */
  pincel.fillRect(
    (coluna + 1) * tamanho,
    (linha + 1) * tamanho,
    5 * tamanho,
    5 * tamanho,
  );

  /*
   * Retoma preto para o núcleo do marcador. A escolha de cor permanece ativa até outra atribuição a
   * fillStyle.
   */
  pincel.fillStyle = "#000";
  /*
   * Pinta o núcleo de 3x3 células, deslocado duas células a partir do início. Alterar o
   * deslocamento quebra a centralização do desenho.
   */
  pincel.fillRect(
    (coluna + 2) * tamanho,
    (linha + 2) * tamanho,
    3 * tamanho,
    3 * tamanho,
  );
}

/*
 * Reserva áreas de oito células nos cantos superior esquerdo, superior direito e inferior esquerdo.
 * Retorna true quando a célula estiver em uma delas; o canto inferior direito fica livre. Alterar
 * essa margem sem acompanhar os marcadores pode permitir quadrados aleatórios junto das bordas dos
 * olhos.
 */
function estaNoCanto(coluna, linha) {
  /*
   * Reserva as oito primeiras colunas e linhas do topo esquerdo. O && exige que a célula esteja
   * dentro dos dois limites.
   */
  const noTopoEsquerdo = coluna < 8 && linha < 8;
  /*
   * Reserva as oito últimas colunas nas oito primeiras linhas. QUADRADOS mantém o cálculo relativo
   * à dimensão da grade.
   */
  const noTopoDireito = coluna >= QUADRADOS - 8 && linha < 8;
  /*
   * Reserva as oito primeiras colunas nas oito últimas linhas. A região preserva o marcador
   * inferior esquerdo.
   */
  const noFundoEsquerdo = coluna < 8 && linha >= QUADRADOS - 8;
  /*
   * Retorna true se a célula pertencer a qualquer uma das três regiões. Trocar || por && exigiria
   * uma interseção que esses cantos não compartilham.
   */
  return noTopoEsquerdo || noTopoDireito || noFundoEsquerdo;
}

/*
 * Apaga o canvas com branco, percorre a grade e pinta cerca de metade das células livres em preto
 * usando Math.random(). Por fim desenha os três marcadores. Alterar 0.5 muda a densidade, e cada
 * chamada cria outro padrão. Não há texto codificado, correção de erros ou vínculo com atividade; o
 * resultado é somente uma ilustração e não deve ser tratado como QR válido.
 */
function gerarQrCode() {
  /*
   * Escolhe branco para apagar a versão anterior da ilustração. Não representa uma informação
   * codificada.
   */
  pincel.fillStyle = "#fff";
  /*
   * Preenche toda a resolução interna do canvas, do ponto 0,0 até sua largura e altura. Sem apagar,
   * pixels da versão anterior poderiam permanecer.
   */
  pincel.fillRect(0, 0, canvas.width, canvas.height);

  /* Prepara preto para as células aleatórias. A troca não afeta o fundo branco já pintado. */
  pincel.fillStyle = "#000";
  /*
   * Percorre cada linha de índice 0 até QUADRADOS-1. Alterar o limite muda quantas faixas
   * horizontais são examinadas.
   */
  for (let linha = 0; linha < QUADRADOS; linha++) {
    /*
     * Para cada linha, percorre todas as colunas. Os dois laços juntos visitam as 25x25 posições da
     * grade atual.
     */
    for (let coluna = 0; coluna < QUADRADOS; coluna++) {
      /*
       * Pula a célula se ela estiver em uma região reservada aos marcadores. Sem continue, o padrão
       * aleatório poderia ocupar essas margens.
       */
      if (estaNoCanto(coluna, linha)) continue;

      /*
       * Pinta somente quando o sorteio entre 0 e 1 supera 0.5, em aproximadamente metade das
       * posições livres. Aumentar o limite reduz a quantidade de células pretas.
       */
      if (Math.random() > 0.5) {
        /*
         * Converte linha e coluna em coordenadas de pixels e pinta uma célula quadrada. Mudar a
         * medida sem acompanhar a grade cria espaços ou sobreposições.
         */
        pincel.fillRect(coluna * tamanho, linha * tamanho, tamanho, tamanho);
      }
    }
  }

  /* Desenha o marcador superior esquerdo na primeira célula da grade. */
  desenharOlho(0, 0);
  /*
   * Coloca o marcador superior direito a sete células da borda final. O 7 precisa acompanhar a
   * largura usada em desenharOlho().
   */
  desenharOlho(QUADRADOS - 7, 0);
  /*
   * Coloca o marcador inferior esquerdo a sete células da base. Manter o canvas quadrado conserva a
   * proporção esperada.
   */
  desenharOlho(0, QUADRADOS - 7);
}

/*
 * Passa a função como callback para redesenhar no clique. Usar gerarQrCode() neste argumento
 * executaria a rotina no registro, sem instalar a mesma ação como listener. A chamada direta abaixo
 * cria a ilustração inicial ao abrir a página.
 */
document.getElementById("btn-qr").addEventListener("click", gerarQrCode);
/*
 * Cria o padrão inicial assim que o script chega a este ponto. Retirar deixa o canvas sem esta
 * ilustração até o primeiro clique.
 */
gerarQrCode();
