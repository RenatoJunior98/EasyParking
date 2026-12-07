window.onload = async function () {
  if (!(await getCurrentUser())) {
    window.location = 'iniciarSessao.html';
    return;
  }
  showReservas();
};

function reservaHtml(r) {
  return (
    "<section class='reservaItem'>" +
    '<h1>Parque: ' + escapeHtml(r.Nome) + '</h1>' +
    '<p>Reserva ' + escapeHtml(r.Estado) + '</p>' +
    '<p>Código: ' + escapeHtml(r.Codigo) + '</p>' +
    '<p>Dia: ' + escapeHtml(r.DiaReserva) + '</p>' +
    '<p>Reserva feita em: ' + escapeHtml(r.DataHora) + '</p>' +
    '</section>'
  );
}

async function showReservas() {
  let reservas = [];
  try {
    reservas = await api('/api/reservas');
  } catch (err) {
    console.log(err);
  }
  let ativas = '';
  let historico = '';
  for (const r of reservas) {
    if (r.Estado === 'Em espera' || r.Estado === 'Ativa') ativas += reservaHtml(r);
    else historico += reservaHtml(r);
  }
  document.getElementById('listaReservas-ativas').innerHTML = ativas || '<p>Sem reservas ativas.</p>';
  document.getElementById('listaReservas-historico').innerHTML = historico || '<p>Sem histórico.</p>';
}
