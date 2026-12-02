/*
 * Formulários demonstrativos: a validação nativa ocorre antes de submit.
 * O cancelamento preserva a tela sem enviar dados, iniciar a câmera ou registrar presença.
 * Não interfere nos formulários de busca do cabeçalho e nos diálogos compartilhados.
 */
document.querySelectorAll('form[data-formulario-credenciamento]').forEach((formulario) => {
  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
  });
});
