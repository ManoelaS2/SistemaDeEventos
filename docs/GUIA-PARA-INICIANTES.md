# Como estudar o projeto EAS

Comece por `index.html`, leia os estilos que ele importa e depois examine
`assets/js/componente.js`. O projeto é um protótipo sem servidor de aplicação:
o HTML define as telas e `assets/dados/eventos.json` fornece os eventos.

## A responsabilidade de cada parte

| Parte      | O que faz                                 | Exemplo                           |
| ---------- | ----------------------------------------- | --------------------------------- |
| HTML       | Define estrutura, links e controles       | Região da listagem de eventos     |
| JSON       | Guarda os dados de demonstração           | Evento, atividades e palestrantes |
| CSS        | Define cores, disposição e responsividade | Grade dos eventos                 |
| JavaScript | Controla interações da interface          | Menu, tema e modais               |

## HTML e conteúdo das páginas

- `head` reúne metadados e referências; `body` contém a interface.
- `main` identifica o conteúdo principal; `nav` agrupa links de navegação.
- Títulos organizam o conteúdo. Use CSS para controlar seu tamanho visual.
- `label for="campo"` identifica o controle com `id="campo"`.
- Links navegam entre páginas; botões executam ações ou enviam formulários.
- Tabelas usam `thead`, `tbody`, `tr`, `th` e `td` para organizar seus dados.
- `alt` descreve imagens informativas; imagens decorativas podem usar `alt=""`.

Para alterar os eventos exibidos, edite `assets/dados/eventos.json`.
`assets/js/eventos.js` lê a lista e resolve datas, imagens e links;
`assets/js/paginas-eventos.js` cria os cartões, detalhes, atividades e palestrantes
nas regiões marcadas com `data-eventos-*`. Participantes e certificados ainda são
exemplos separados dos eventos.

Os fragmentos em `includes/` são partes compartilhadas. `componente.js` carrega
cabeçalho e rodapé; `paineladm.js` carrega o menu do organizador.

## CSS e aparência

Os estilos são carregados nesta ordem: variáveis, base, componentes, layout e
ajustes exclusivos da página. Procure cores em `assets/css/variaveis.css` e regras
específicas em `assets/css/paginas/`.

`.cartao` seleciona uma classe; `#form-conta` seleciona um identificador.
`var(--texto-principal)` lê uma variável. Grid e Flexbox organizam os elementos;
`gap`, `padding` e `margin` definem espaçamentos. `@media` adapta o layout ao tamanho
da tela.

## JavaScript da interface

- `querySelector` e `getElementById` localizam elementos do HTML.
- `addEventListener` reage a cliques, digitação e envio de formulários.
- `textContent` insere texto sem interpretá-lo como marcação HTML.
- `fetch` carrega os fragmentos de `includes/` e os dados dos arquivos JSON.
- `?evento=evento-teste-1` identifica o registro usado em cada página do evento.
- `tema.js` usa `localStorage` somente para lembrar a preferência de tema.
- `paginas-admin.js` lê os dados administrativos dos JSON e apresenta fichas e
  tabelas de consulta, sem ações de alteração.
- `gerenciamento-conta.js` demonstra foco nos campos e mensagens do formulário.

As interações de conta não persistem alterações. O painel administrativo apenas
consulta os registros estáticos de `eventos.json` e `administracao.json`.

## Conferir uma alteração

Abra pelo Live Server ou pelo servidor HTTP indicado no README. Confira os links,
os fragmentos compartilhados, o tema e o layout em telas largas e pequenas.
Recarregue para confirmar que os dados do JSON e as imagens continuam aparecendo.
