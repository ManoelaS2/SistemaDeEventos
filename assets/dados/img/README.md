# Imagens dos eventos e palestrantes

`img-evento/` guarda as capas e `img-palestrante/` guarda os retratos referenciados
em `assets/dados/eventos.json`.

As cinco novas capas e os cinco novos retratos abaixo foram gerados com a ferramenta
integrada `image_gen`, sem usar o modo CLI. Os arquivos PNG foram copiados para o
projeto preservando os originais gerados. Os retratos são ilustrações de personagens
fictícios, não fotografias de pessoas reais. Os prompts completos estão em
[`prompts.json`](prompts.json).

| Capa | Tema |
| --- | --- |
| `img-evento/oficina-robotica-2027.png` | Robótica e automação |
| `img-evento/design-experiencia-2027.png` | Design e experiência do usuário |
| `img-evento/ciencia-sustentabilidade-2027.png` | Ciência e sustentabilidade |
| `img-evento/empreendedorismo-criativo-2027.png` | Empreendedorismo criativo |
| `img-evento/seguranca-digital-2027.png` | Segurança digital e privacidade |

| Retrato | Palestrante fictício |
| --- | --- |
| `img-palestrante/beatriz-souza.png` | Beatriz Souza |
| `img-palestrante/lucas-fernandes.png` | Lucas Fernandes |
| `img-palestrante/mariana-costa.png` | Mariana Costa |
| `img-palestrante/rafael-mendes.png` | Rafael Mendes |
| `img-palestrante/camila-nunes.png` | Camila Nunes |

As imagens JPEG dos dois primeiros eventos vieram das
[mídias de demonstração anteriores](../../img/demonstracao/README.md).
O JSON usa caminhos relativos à raiz do projeto e inclui descrições acessíveis
em `imagem_capa_alt` e `foto_alt`.
