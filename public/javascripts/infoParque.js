window.onload = function () {
  const parqueID = Number(sessionStorage.getItem('parqueID'));
  if (!parqueID) {
    window.location = 'index.html';
    return;
  }
  showInfo(parqueID);
  showReviews(parqueID);
  renderUserMenu();
};

async function showInfo(parqueID) {
  let parque;
  try {
    parque = await api('/api/parques/' + parqueID);
  } catch (err) {
    document.getElementById('info').innerHTML = '<p>Parque não encontrado.</p>';
    return;
  }
  parquesMarkersInfo(parque.Latitude, parque.Longitude);
  mymap.setView([parque.Latitude, parque.Longitude], 16);

  // Reservations can be made from tomorrow onwards (the server enforces this too).
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const minDate = tomorrow.toISOString().substring(0, 10);
  document.getElementById('date').innerHTML =
    "<label for='data'>Escolha o dia para a sua reserva</label> <input type='date' id='data' name='data' min='" + minDate + "'>";

  const atalhos = document.getElementById('atalhos');
  atalhos.innerHTML =
    "<a><button class='material-icons direction-icon' title='Clique no mapa para ver o caminho'>directions</button></a> " +
    "<a><button id='emelButton' class='material-icons emel-icon'>info</button></a> " +
    "<a><button class='material-icons share-icon'>share</button></a> " +
    "<a><button class='material-icons bookmark-icon'>bookmark_border</button></a>";
  document.getElementById('emelButton').addEventListener('click', function () {
    getEmel(parque.Nome);
  });

  document.getElementById('nomeParque').innerHTML =
    '<h1>' + escapeHtml(parque.Nome) + '</h1>' +
    "<input type='button' class='buttonLugares' value='+' title='Simular saída de um carro' onclick='mudaLugaresDisponiveis(1)'>" +
    "<input type='button' class='buttonLugares' value='-' title='Simular entrada de um carro' onclick='mudaLugaresDisponiveis(-1)'>";

  const label = (text) => "<span style='color: #FF5F00'>" + text + ': </span>';
  document.getElementById('info').innerHTML =
    '<p>' + label('Morada') + escapeHtml(parque.Descricao) + '</p>' +
    '<p>' + label('GPS') + Number(parque.Latitude) + ', ' + Number(parque.Longitude) + '</p>' +
    '<p>' + label('Tipologia') + escapeHtml(parque.Tipologia) + '</p>' +
    '<p>' + label('Número de lugares totais') + Number(parque.LugaresTotal) + '</p>' +
    '<p>' + label('Número de lugares disponíveis') + Number(parque.LugaresDisponiveis) + '</p>' +
    '<p>' + label('Número de lugares para deficientes') + Number(parque.LugaresPrioritarios) + '</p>';

  getDirecoes(parque.Latitude, parque.Longitude);
}

async function showReviews(parqueID) {
  let data;
  try {
    data = await api('/api/parques/' + parqueID + '/reviews');
  } catch (err) {
    console.log(err);
    return;
  }
  let html = '';
  for (const review of data.reviews) {
    html +=
      "<section class='review'><h1>" + escapeHtml(review.Nome) + ' ★' + Number(review.Classificacao) + '</h1>' +
      '<p>' + escapeHtml(review.Comentario) + '</p></section>';
  }
  if (data.reviews.length === 0) {
    html = "<section class='review'><h1>O parque selecionado ainda não tem reviews</h1></section>";
  }
  document.getElementById('reviews').innerHTML = html;
  document.getElementById('classificacao').innerHTML =
    "<h1 class='classificacao'>" + (data.classificacaoMedia ? escapeHtml(data.classificacaoMedia) + '☆' : 'N/A') + '</h1>';
}

// Turns a park name into the EMEL website slug, e.g. "Calçada do Combro" -> "calcada-do-combro".
function normalize(str) {
  return str
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, '-');
}

function getEmel(nome) {
  window.open('https://www.emel.pt/pt/parques/' + encodeURIComponent(normalize(nome)), '_blank', 'noopener');
}

async function mudaLugaresDisponiveis(delta) {
  const parqueID = Number(sessionStorage.getItem('parqueID'));
  try {
    await api('/api/parques/' + parqueID + '/lugares', { method: 'PUT', body: { delta } });
    window.location.reload();
  } catch (err) {
    swal(err.status === 401 ? 'Inicie sessão para simular entradas/saídas' : err.message, '');
  }
}

async function verificarLoginReserva() {
  if (!(await getCurrentUser())) {
    swal('Inicie sessão para poder fazer uma reserva', '');
    return;
  }
  const dia = document.getElementById('data').value;
  if (!dia) {
    swal('Escolha o dia da reserva', '');
    return;
  }
  const confirmed = await swal({ title: 'Confirmar reserva para ' + dia + '?', icon: 'info', buttons: true });
  if (confirmed) addReserva(dia);
}

async function addReserva(diaReserva) {
  try {
    const result = await api('/api/reservas', {
      method: 'POST',
      body: { parqueID: Number(sessionStorage.getItem('parqueID')), diaReserva },
    });
    await swal('Reserva feita com sucesso!', 'Código: ' + result.codigo, 'success');
    loadNotificacoes();
  } catch (err) {
    swal('Não foi possível fazer a reserva', err.message, 'error');
  }
}
