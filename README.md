# EAS — protótipo estático

Projeto de interface em HTML, CSS e JavaScript. Eventos, atividades, participantes
e certificados são exemplos definidos diretamente nas páginas. Os formulários
servem para demonstrar a interface. O login consulta três usuários predefinidos
em JSON e mantém uma sessão por aba. Cadastros, edições de usuários, recuperação
de senha e inscrições continuam estáticos e não alteram esse arquivo.

## Executar

Abra a pasta pelo Live Server ou execute, na raiz do projeto:

```sh
py -m http.server 8000 --bind 127.0.0.1
```

Em sistemas que usam o comando `python`, substitua `py` por `python`.
Abra **http://localhost:8000/login.html**. O uso de HTTP é necessário para carregar
os fragmentos e o JSON com `fetch`; o cálculo do hash funciona em `localhost` ou HTTPS.

- Os arquivos HTML na raiz contêm o conteúdo estático de cada tela.
- `includes/` reúne cabeçalho, rodapé e menu do organizador.
- `assets/css/` contém os estilos compartilhados e os ajustes de cada página.
- `assets/img/` contém marcas, ícones e imagens ilustrativas.
- `assets/js/componente.js` carrega os fragmentos e controla menu, senha e modais.
- No cabeçalho, **Todos os lugares** consulta estados e cidades na
  [API de Localidades do IBGE](https://servicodados.ibge.gov.br/api/docs/localidades).
  A cidade é opcional e aparece em uma lista após escolher o estado.
  A seleção fica salva neste navegador; os cartões de eventos continuam estáticos,
  pois ainda não possuem cidades e estados cadastrados.
- `assets/js/paineladm.js` carrega o menu do organizador e destaca a página atual.
- `assets/js/autenticacao.js` valida o login, restaura a sessão, confere o acesso às
  páginas e adapta os links do cabeçalho e do painel conforme as permissões.
- `assets/js/tema.js` alterna o tema e lembra a preferência visual.
- Os scripts de conta e frequência demonstram interações locais da interface;
  alterações são descartadas ao recarregar a página.

Para mudar os eventos da home, edite os cartões em `index.html`. Para alterar
atividades, participantes ou certificados, edite o HTML da tela correspondente.
Ícones e fontes são carregados de CDN.

## Interfaces de administração

As telas de eventos, equipe, criação de evento, atividades, palestrantes,
frequência, credenciamento e programação compartilham `assets/css/admin.css`. Carregue essa
folha depois de `layout.css` e antes do CSS específico da página.

- `page-admin`, `admin-layout` e `admin-content` definem o contexto e a estrutura.
- `admin-breadcrumb` e `admin-header` padronizam a localização, o título e as ações.
- `cartao`, `cabecalho-painel`, `campo-formulario` e `grupo-acoes` mantêm a mesma
  aparência de painéis, campos e botões.
- `admin-stats`, `admin-panel-grid` e `admin-form-grid` organizam os indicadores,
  painéis e formulários; os ajustes particulares ficam em `assets/css/paginas/`.
- `tabela-painel` fica dentro de `tabela-rolagem`, com região nomeada e acessível
  pelo teclado, para consultar todas as colunas em telas menores.

O menu compartilhado usa uma lista de links em `includes/painel-adm.html`,
respeita as permissões e destaca a página atual. Até 900px, aparece acima do
conteúdo com rolagem horizontal. Os temas claro e escuro usam a paleta existente,
com destaque e contraste próprios para os componentes administrativos.

## Contas de exemplo

O mesmo formulário aceita o e-mail ou o CPF, com ou sem pontuação. O perfil é
obtido da conta; não é escolhido pelo usuário ao entrar.

| Perfil | E-mail | CPF fictício | Senha |
| --- | --- | --- | --- |
| Usuário comum | usuario@eas.com | 111.444.777-35 | Usuario123 |
| Administrador de evento | admin@eas.com | 529.982.247-25 | Admin123 |
| Colaborador de evento | colaborador@eas.com | 123.456.789-09 | Colaborador123 |

As senhas diferenciam letras maiúsculas e minúsculas. Os e-mails aceitam diferenças
de maiúsculas e espaços nas pontas; a senha é comparada sem remover espaços.

Na tela de login, **Logins de demonstração** abre um popup com os e-mails e senhas
desses três perfis. A lista é informativa e não preenche ou envia o formulário.
Fechar pelo X ou por Escape usa o comportamento do elemento `dialog`; clicar no
fundo é tratado pelo controle compartilhado de modais.

## Permissões

| Acesso às telas existentes | Usuário comum | Administrador | Colaborador |
| --- | --- | --- | --- |
| Consultar eventos e programação | Sim | Sim | Sim |
| Inscrição, atualizar a própria inscrição, conta e certificados | Sim | Sim | Sim |
| Criar e gerenciar eventos, equipe, atividades e palestrantes | Não | Sim | Não |
| Realizar frequência | Não | Sim | Sim |
| Credenciamento | Não | Sim | Sim |

Eventos e informações públicas podem ser consultados sem login. A programação e
as telas do participante exigem a permissão comum, herdada pelos outros perfis.
Após entrar, o usuário comum abre a página inicial, o administrador abre Gerenciar
eventos e o colaborador abre Frequência. **Meus Eventos** continua abrindo a
atualização da inscrição do participante. **Painel do evento** abre a área de
trabalho de administradores e colaboradores.

Um acesso direto sem sessão redireciona para o login e preserva o destino; o
retorno só é utilizado se a conta tiver permissão. Se já estiver autenticado sem
permissão, o usuário volta à sua área inicial com uma mensagem. O botão **Sair**
encerra a sessão da aba. As ações já existentes de eventos e credenciamento
continuam com seu comportamento original; este trabalho acrescenta login e
controle de acesso às telas, sem implementar novos cadastros ou edições.

## Dados em JSON

`assets/dados/usuarios.json` contém um objeto na raiz com a propriedade `usuarios`,
que é uma lista não vazia de contas predefinidas. `carregarUsuarios()` interpreta
esse objeto com `resposta.json()` e confere cada registro antes de usar seu perfil.

| Campo | Tipo e formato esperado | Responsabilidade e uso |
| --- | --- | --- |
| `id` | Texto não vazio, sem repetição entre registros | Identifica a conta. É o único dado copiado para `sessionStorage`; na próxima navegação, o script procura esse ID no JSON atual. |
| `nome` | Texto | Identifica a conta no atributo `title` de Minha conta. Não é usado como credencial de entrada. |
| `email` | Texto | Identificador do login. A comparação ignora maiúsculas/minúsculas e remove espaços nas pontas do valor digitado. |
| `cpf` | Texto com exatamente 11 dígitos | Segundo identificador aceito no mesmo campo de login. O valor salvo não tem pontuação; o script retira pontos, hífens e espaços da entrada. A checagem do arquivo valida o formato, sem calcular os dígitos verificadores. |
| `perfil` | `usuario`, `administrador` ou `colaborador` | Seleciona a entrada do mapa `PERFIS` em `autenticacao.js`. A lista efetiva de permissões fica nesse mapa, não no armazenamento da sessão nem no popup. |
| `senhaHash` | Texto com 64 caracteres hexadecimais minúsculos | Guarda o SHA-256 da senha fictícia. O script converte a senha digitada em bytes UTF-8, calcula o resumo e compara os dois textos. Não há operação de recuperar a senha a partir desse hash. |

JSON não aceita comentários; por isso, o significado de seus campos está
documentado aqui, sem acrescentar propriedades artificiais aos registros. O arquivo
mantém o formato JSON padrão, com chaves e textos entre aspas duplas, sem comentários
ou vírgulas após o último item. A documentação não altera os três usuários salvos.
O código HTML, CSS e JavaScript acrescentado está comentado nos próprios arquivos.
Não há formulário ou rotina para cadastrar, editar ou excluir usuários, nem
para redefinir senhas. As páginas existentes dessas interfaces foram preservadas.

A chave `eas-sessao` em `sessionStorage` guarda apenas
`{"usuarioId":"usuario-1"}`. A sessão não contém senha ou hash, e o perfil sempre
é relido do JSON ao navegar. Atualizar o perfil nesse arquivo afeta o próximo
carregamento. O armazenamento da sessão não modifica o JSON de usuários.

## Como acompanhar o funcionamento pelos comentários

| Arquivo ou grupo | O que os comentários explicam |
| --- | --- |
| `assets/js/autenticacao.js` | Mapas de perfis e páginas; entrada e retorno de cada função; leitura e validação do JSON; tratamento de falhas; hash; sessão; retorno autorizado; atualização dos controles e saída. |
| `assets/js/login-demonstracao.js` | Relação entre o botão e o diálogo; momento da execução; abertura por `showModal()`; responsabilidades do navegador e do script compartilhado no fechamento. |
| `login.html` | Campos e validação nativa; prevenção de envio de credenciais na URL; mensagens acessíveis; atributos do botão e do popup; origem fixa das credenciais de exemplo. |
| Demais HTML na raiz | No `head`, a permissão ou o caráter público de cada tela, a ordem de carregamento e a preservação dos formulários demonstrativos existentes. |
| `includes/header.html` e `includes/painel-adm.html` | Significado dos marcadores `data-*`, visibilidade inicial por `hidden`, destino do painel, aviso de recusa e identificação de perfil. |
| `assets/js/componente.js` e `assets/js/paineladm.js` | Por que os fragmentos aguardam a promessa `pronta` e por que suas permissões são aplicadas depois da inserção do HTML por `fetch`. |
| `assets/css/base.css` e `assets/css/paginas/login.css` | Ocultação durante a consulta, respeito ao atributo `hidden`, apresentação do aviso, dimensões do popup, rolagem e alinhamento das credenciais. |
| `assets/js/frequencia.js` e `includes/footer.html` | Distinção entre contas do login, participantes de exemplo e armazenamento temporário; ações que permanecem somente na memória da tela. |

O percurso principal de leitura é:

1. O HTML carrega `autenticacao.js` no `head`. Uma tela restrita recebe
   `data-acesso="verificando"`, que `base.css` usa para ocultar seu conteúdo.
2. `restaurarSessao()` lê o ID salvo na aba, procura a conta no JSON e verifica a
   permissão exigida por `PAGINAS`. Sem acesso, redireciona; com acesso, libera a tela.
3. Os carregadores de cabeçalho e painel aguardam `EASAutenticacao.pronta` e chamam
   `atualizarInterface()` no fragmento inserido. Os marcadores do HTML determinam
   quais links devem continuar com `hidden`.
4. Em `login.html`, `DOMContentLoaded` conecta o formulário. O envio compara e-mail
   ou CPF e hash da senha na mesma conta, salva somente o ID e usa o retorno permitido
   ou a página inicial do perfil.
5. O popup apenas mostra as contas fictícias. Se uma credencial de exemplo for
   alterada manualmente, seus dados no JSON, o texto do popup e esta documentação
   precisam continuar correspondentes; nenhum deles é sincronizado automaticamente.

Os blocos `/** ... */` dos scripts usam `@param` para descrever argumentos e
`@returns` para descrever resultados. Comentários internos esclarecem decisões,
efeitos na interface e dependências de IDs/atributos. Eles não são executados pelo
navegador e não acrescentam cadastro, edição de usuários ou recuperação real de senha.

Este é um controle de interface para um protótipo estático: o JSON é público e o
JavaScript pode ser alterado pelo visitante. O hash não torna esta autenticação
adequada para dados reais. Uma aplicação em produção precisa validar senhas,
sessões e permissões no servidor, com armazenamento apropriado para senhas.
