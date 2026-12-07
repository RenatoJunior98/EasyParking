window.onload = function () {
  loadParques();
  renderUserMenu();
};

async function loadParques(nome) {
  const elemAside = document.getElementById('listaParques');
  try {
    const query = nome ? '?nome=' + encodeURIComponent(nome) : '';
    showParques(await api('/api/parques' + query));
  } catch (err) {
    console.log(err);
    elemAside.innerHTML = '<h1>Página não está disponível</h1><h2>Por favor tente mais tarde</h2>';
  }
}

function showParques(parques) {
  const elemAside = document.getElementById('listaParques');
  let html = '';
  clearMarker();
  for (const parque of parques) {
    const id = Number(parque.ParqueID);
    parquesMarkers(parque.Latitude, parque.Longitude, parque.Nome, id);
    const cssClass = parque.LugaresDisponiveis !== 0 ? 'button1' : 'buttonIndisponivel';
    html +=
      "<section class='" + cssClass + "' onclick='selecionarParque(" + id + ")'>" +
      '<h1>' + escapeHtml(parque.Nome) + '</h1>' +
      '<p>Lugares Disponíveis: ' + Number(parque.LugaresDisponiveis) + '</p>' +
      '<p>Preço diário: ' + escapeHtml(parque.PrecoDiario) + '€</p></section>';
  }
  elemAside.innerHTML = html;
}

function selecionarParque(parqueID) {
  sessionStorage.setItem('parqueID', parqueID);
  window.location = 'infoParque.html';
}

function filtrar() {
  loadParques(document.getElementById('search').value);
}
