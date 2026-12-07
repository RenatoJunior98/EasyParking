async function checkLogin() {
  const username = document.getElementById('username').value;
  const password = document.getElementById('pass').value;
  if (!username) return swal('Introduza um username', '');
  if (!password) return swal('Introduza uma password', '');

  try {
    // POST with a JSON body: the password never appears in the URL, browser history or server logs.
    await api('/api/auth/login', { method: 'POST', body: { username, password } });
    window.location = 'index.html';
  } catch (err) {
    swal(err.status === 401 ? 'Username ou password incorretos!' : err.message, '');
  }
}

async function addUser() {
  const nome = document.getElementById('nome').value;
  const username = document.getElementById('newUsername').value;
  const password = document.getElementById('newPass').value;
  if (!nome) return swal('Introduza um nome', '');
  if (!username) return swal('Introduza um username', '');
  if (password.length < 8) return swal('A password tem de ter pelo menos 8 caracteres', '');

  try {
    await api('/api/auth/register', { method: 'POST', body: { nome, username, password } });
    swal('Conta criada! Já pode iniciar sessão.', '');
  } catch (err) {
    swal(err.status === 409 ? 'Esse username já está a ser utilizado, escolha outro.' : err.message, '');
  }
}
