// Страница входа и регистрации. Эти запросы идут без токена: его ещё нет.

const loginSection = document.getElementById('login-section');
const registerSection = document.getElementById('register-section');

const loginForm = document.getElementById('login-form');
const loginEmail = document.getElementById('login-email');
const loginPassword = document.getElementById('login-password');
const loginErrors = document.getElementById('login-errors');
const loginSubmit = document.getElementById('login-submit');

const registerForm = document.getElementById('register-form');
const registerName = document.getElementById('register-name');
const registerEmail = document.getElementById('register-email');
const registerPassword = document.getElementById('register-password');
const registerErrors = document.getElementById('register-errors');
const registerSubmit = document.getElementById('register-submit');

function showSection(name) {
  const showRegister = name === 'register';
  registerSection.hidden = !showRegister;
  loginSection.hidden = showRegister;
  showErrors(loginErrors, []);
  showErrors(registerErrors, []);
  (showRegister ? registerName : loginEmail).focus();
}

document.getElementById('show-register').addEventListener('click', () => showSection('register'));
document.getElementById('show-login').addEventListener('click', () => showSection('login'));

// Вход: 200 — сохранить токен и перейти к вкладам. 401 — неверный email или пароль (один текст на оба случая).
async function logIn(email, password, errorsContainer) {
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });

  if (response.status === 200) {
    const session = await response.json();
    if (!saveSession(session.token, session.expiresAt, email)) {
      showErrors(errorsContainer, ['Браузер не даёт сохранить вход. Проверьте, не запрещено ли хранение данных сайтов.']);
      return;
    }
    location.replace('/dashboard.html');
    return;
  }

  const messages = await readProblemMessages(response);
  showErrors(errorsContainer, messages.length > 0 ? messages : [`Не удалось войти: сервер ответил ${response.status}.`]);
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const email = loginEmail.value.trim();
  const password = loginPassword.value;
  const errors = [];
  if (email.length === 0) {
    errors.push('Укажите email.');
  }
  if (password.length === 0) {
    errors.push('Укажите пароль.');
  }
  if (errors.length > 0) {
    showErrors(loginErrors, errors);
    return;
  }
  showErrors(loginErrors, []);

  loginSubmit.disabled = true;
  try {
    await logIn(email, password, loginErrors);
  } catch {
    showErrors(loginErrors, ['Нет связи с сервером.']);
  } finally {
    loginSubmit.disabled = false;
  }
});

// Регистрация: 201 — сразу входим с теми же данными, чтобы не вводить их второй раз. 409 — email занят.
registerForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const name = registerName.value.trim();
  const email = registerEmail.value.trim();
  const password = registerPassword.value;

  // Те же правила, что в контракте. Сервер всё равно проверит их сам.
  const errors = [];
  if (name.length === 0) {
    errors.push('Укажите имя.');
  }
  if (!registerEmail.validity.valid || email.length === 0) {
    errors.push('Укажите email в правильном формате.');
  }
  if (password.length < 8 || password.length > 128) {
    errors.push('Пароль должен быть от 8 до 128 символов.');
  }
  if (errors.length > 0) {
    showErrors(registerErrors, errors);
    return;
  }
  showErrors(registerErrors, []);

  registerSubmit.disabled = true;
  try {
    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, name, password })
    });

    if (response.status === 201) {
      await logIn(email, password, registerErrors);
      return;
    }

    const messages = await readProblemMessages(response);
    showErrors(registerErrors, messages.length > 0 ? messages : [`Не удалось зарегистрироваться: сервер ответил ${response.status}.`]);
  } catch {
    showErrors(registerErrors, ['Нет связи с сервером.']);
  } finally {
    registerSubmit.disabled = false;
  }
});

// Уже вошли и токен действует — на страницу входа незачем.
if (readToken() !== null) {
    location.replace('/dashboard.html');
}
checkHealth();
