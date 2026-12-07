async function addReview() {
  const comentario = document.getElementById('reviewTexto').value;
  const classificacao = parseInt(document.getElementById('classificacao').value, 10);
  if (!Number.isInteger(classificacao) || classificacao < 1 || classificacao > 5) {
    return swal('Introduza uma classificação entre 1 e 5', '');
  }
  try {
    await api('/api/reviews', {
      method: 'POST',
      body: { parqueID: Number(sessionStorage.getItem('parqueID')), classificacao, comentario },
    });
    window.location = 'infoParque.html';
  } catch (err) {
    swal('Não foi possível guardar a review', err.message, 'error');
  }
}

async function verificarLoginReview() {
  if (await getCurrentUser()) window.location = 'review.html';
  else swal('Inicie sessão para poder fazer uma review', '');
}
