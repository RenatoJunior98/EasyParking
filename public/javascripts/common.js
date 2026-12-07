// Shared helpers for all pages.
// Identity lives in an httpOnly session cookie set by the server; the browser only
// keeps non-sensitive UI state (the selected car park) in sessionStorage.

/** Escape text before putting it into HTML, so data from the database can't inject markup (XSS). */
function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** fetch wrapper: JSON in/out, sends the session cookie, throws {status, message} on errors. */
async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : {},
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const err = new Error((data && data.error) || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

let currentUserPromise;
/** Returns {nome} for the logged-in user, or null. Cached per page load. */
function getCurrentUser() {
  if (!currentUserPromise) {
    currentUserPromise = api('/api/auth/me').catch(() => null);
  }
  return currentUserPromise;
}

async function logOut() {
  try {
    await api('/api/auth/logout', { method: 'POST' });
  } finally {
    window.location = 'index.html';
  }
}

async function reservasLogin() {
  window.location = (await getCurrentUser()) ? 'reserva.html' : 'iniciarSessao.html';
}

/** Fills the top-right user menu (name, Reservas, Log Out) when logged in. */
async function renderUserMenu() {
  const user = await getCurrentUser();
  if (!user) return null;
  const nome = document.getElementById('iconNome');
  if (nome) nome.innerHTML = '<a id="nomeUser">' + escapeHtml(user.nome) + '</a>';
  const reservas = document.getElementById('reservasButton');
  if (reservas) reservas.innerHTML = "<input type='button' class='reservasB' value='Reservas' onclick='reservasLogin()'>";
  const sair = document.getElementById('sairButton');
  if (sair) sair.innerHTML = "<input type='button' class='sairB' id='logOutB' value='Log Out' onclick='logOut()'>";
  loadNotificacoes();
  return user;
}

// ---- notifications ----

function verNotificacoes() {
  const section = document.getElementById('notificacoes');
  section.style.display = section.style.display === 'block' ? 'none' : 'block';
}

async function loadNotificacoes() {
  try {
    showNotificacoes(await api('/api/reservas/notificacoes'));
  } catch (err) {
    console.log(err);
  }
}

function showNotificacoes(data) {
  const button = document.getElementById('verNotificacoesB');
  const section = document.getElementById('notificacoes');
  if (!button || !section) return;
  button.innerHTML =
    "<input type='button' class='verNotificacoesB' onclick='verNotificacoes()' value='🕭 " +
    Number(data.reservasCount) +
    "'>";
  let html = "<section class='notificacoes'><h2>Novas notificações:</h2>";
  for (const r of data.reservas) {
    const id = Number(r.ReservaID);
    html +=
      "<section class='sectionNotificacao'>" +
      "<input type='button' class='apagarNotificacao' value='✘' onclick='fecharNotificacao(" + id + ")'>" +
      '<h3>' + escapeHtml(r.Nome) + '</h3>';
    if (r.Estado === 'Ativa') {
      html += '<p>Tem uma reserva ativa para hoje</p><p>Código: ' + escapeHtml(r.Codigo) + '</p>';
    } else {
      html += '<p>Tem uma reserva em espera no dia: ' + escapeHtml(r.DiaReserva) + '</p>';
    }
    html += '</section>';
  }
  section.innerHTML = html + '</section>';
}

async function fecharNotificacao(reservaID) {
  try {
    await api('/api/reservas/' + Number(reservaID) + '/notificacao', { method: 'PUT' });
    loadNotificacoes();
  } catch (err) {
    console.log(err);
  }
}
