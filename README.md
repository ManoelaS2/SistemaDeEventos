# EAS — protótipo estático

Projeto de interface em HTML, CSS e JavaScript. Eventos, atividades, participantes
e certificados são exemplos definidos diretamente nas páginas. Os formulários
servem para demonstrar a interface; cadastros, autenticação e inscrições não são
armazenados.

## Executar

Abra a raiz no Live Server ou execute:

```powershell
py -3 -m http.server 8000 --bind 127.0.0.1
```

Acesse `http://127.0.0.1:8000`. Use um servidor HTTP para carregar os fragmentos
compartilhados de cabeçalho, rodapé e menu do organizador.

## Organização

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
- `assets/js/tema.js` alterna o tema e lembra a preferência visual.
- Os scripts de conta e frequência demonstram interações locais da interface;
  alterações são descartadas ao recarregar a página.

Para mudar os eventos da home, edite os cartões em `index.html`. Para alterar
atividades, participantes ou certificados, edite o HTML da tela correspondente.
Ícones e fontes são carregados de CDN.

O [guia para iniciantes](docs/GUIA-PARA-INICIANTES.md) explica como navegar pelo código.
