// Общие функции для обеих страниц. Подключается раньше скрипта страницы.

const money = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB' });
const percent = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });

// API отдаёт дату строкой "YYYY-MM-DD". new Date("2026-11-03") считает её полуночью по UTC,
// и западнее Гринвича дата съехала бы на день назад. Поэтому разбираем строку вручную.
function formatDate(isoDate) {
  const [year, month, day] = isoDate.split('-');
  return `${day}.${month}.${year}`;
}

// Сегодня по местному времени в формате "YYYY-MM-DD".
// toISOString() не подходит: он переводит в UTC, и в первые часы после полуночи по Москве вернёт вчера.
function todayIso() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

// Русские окончания: 1 месяц, 2 месяца, 5 месяцев.
function plural(count, forms) {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) {
    return forms[0];
  }
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return forms[1];
  }
  return forms[2];
}

// Создаёт элемент и кладёт текст через textContent, а не innerHTML.
// Название вклада вводит пользователь: через innerHTML строка вида <img onerror=...> выполнилась бы как код (XSS).
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) {
    node.className = className;
  }
  if (text !== undefined) {
    node.textContent = text;
  }
  return node;
}

// Пара «подпись — значение» в списке <dl>. Значение — строка или готовый элемент.
function addFigure(list, label, value) {
  const wrapper = el('div');
  const description = el('dd');
  if (typeof value === 'string') {
    description.textContent = value;
  } else {
    description.append(value);
  }
  wrapper.append(el('dt', null, label), description);
  list.append(wrapper);
}

// Показывает список ошибок в блоке под формой; пустой список прячет блок.
function showErrors(container, messages) {
  container.replaceChildren();
  if (messages.length === 0) {
    container.hidden = true;
    return;
  }
  const list = el('ul');
  for (const message of messages) {
    list.append(el('li', null, message));
  }
  container.append(list);
  container.hidden = false;
}

// На 400 ASP.NET Core отвечает ProblemDetails: { title, errors: { "Поле": ["сообщение"] } }.
async function readProblemMessages(response) {
  try {
    const problem = await response.json();
    if (problem.errors) {
      return Object.values(problem.errors).flat();
    }
    if (problem.detail) {
      return [problem.detail];
    }
    if (problem.title) {
      return [problem.title];
    }
  } catch {
    // тело не JSON — покажем общее сообщение
  }
  return [];
}

// ---------- Вход и токен ----------
// Токен хранится в sessionStorage: он живёт, пока открыта вкладка, и не переживает её закрытие.
// Любой скрипт на странице может его прочитать, поэтому главная защита — не допускать XSS
// (весь пользовательский текст выводится через textContent, см. el()).

const TOKEN_KEY = 'emergencyFund.token';
const EXPIRES_KEY = 'emergencyFund.expiresAt';
const EMAIL_KEY = 'emergencyFund.email';

function saveSession(token, expiresAt, email) {
  try {
    sessionStorage.setItem(TOKEN_KEY, token);
    sessionStorage.setItem(EXPIRES_KEY, expiresAt);
    sessionStorage.setItem(EMAIL_KEY, email);
    return true;
  } catch {
    return false;
  }
}

function clearSession() {
  try {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(EXPIRES_KEY);
    sessionStorage.removeItem(EMAIL_KEY);
  } catch {
    // хранилище недоступно — удалять нечего
  }
}

// Токен, если он есть и ещё не истёк по expiresAt; иначе null.
function readToken() {
  try {
    const token = sessionStorage.getItem(TOKEN_KEY);
    const expiresAt = sessionStorage.getItem(EXPIRES_KEY);
    if (!token || !expiresAt) {
      return null;
    }
    if (new Date(expiresAt) <= new Date()) {
      clearSession();
      return null;
    }
    return token;
  } catch {
    return null;
  }
}

function readEmail() {
  try {
    return sessionStorage.getItem(EMAIL_KEY) ?? '';
  } catch {
    return '';
  }
}

function goToLogin() {
  location.replace('/login.html');
}

// Для защищённых страниц: без действующего токена отправляет на вход.
function requireLogin() {
  if (readToken() === null) {
    goToLogin();
    return false;
  }
  return true;
}

// fetch с заголовком Authorization. На 401 (токен истёк или неверен) — снова на вход.
async function apiFetch(url, options = {}) {
  const token = readToken();
  if (token === null) {
    goToLogin();
    throw new Error('Нет действующего токена');
  }
  const headers = new Headers(options.headers);
  headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(url, { ...options, headers });
  if (response.status === 401) {
    clearSession();
    goToLogin();
    throw new Error('Сессия истекла');
  }
  return response;
}

// Имя вошедшего и кнопка выхода в шапке. Выход — это удаление токена в браузере:
// сервер выданные токены не хранит, отзывать на нём нечего.
function setupAccountBar() {
  const email = document.getElementById('account-email');
  if (email) {
    email.textContent = readEmail();
  }
  const logout = document.getElementById('logout');
  if (logout) {
    logout.addEventListener('click', () => {
      clearSession();
      goToLogin();
    });
  }
}

async function checkHealth() {
  const status = document.getElementById('api-status');
  try {
    const response = await fetch('/api/health');
    const data = await response.json();
    status.textContent = data.status === 'ok' ? 'Сервер на связи.' : 'Сервер ответил, но статус не «ok».';
  } catch {
    status.textContent = 'Сервер не отвечает.';
  }
}

// Доход по накопительному счёту: с даты открытия по сегодня (включительно)
// (ежедневная капитализация)
function savingsAccountIncome(deposit) {
    const start = new Date(deposit.startDate + 'T00:00:00');
    const today = new Date();
    today.setHours(23, 59, 59, 999);

    if (start > today) return 0;

    const days = Math.max(0, Math.ceil((today - start) / 86400000));
    const dailyRate = deposit.interestRate / 100 / 365;
    return deposit.sum * (Math.pow(1 + dailyRate, days) - 1);
}

// Текущая сумма по счёту на сегодня: sum + доход с даты открытия по сегодня (ежедневная капитализация)
function savingsAccountCurrentSum(deposit) {
    const start = new Date(deposit.startDate + 'T00:00:00');
    const today = new Date();
    today.setHours(23, 59, 59, 999);

    if (start > today) return deposit.sum;

    const days = Math.max(0, Math.ceil((today - start) / 86400000));
    const dailyRate = deposit.interestRate / 100 / 365;
    return deposit.sum * Math.pow(1 + dailyRate, days);
}

// Сумма по счёту к концу текущего месяца (прогноз): sum + доход до конца месяца
function savingsAccountMonthEndSum(deposit) {
    const start = new Date(deposit.startDate + 'T00:00:00');
    const now = new Date();
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    endOfMonth.setHours(23, 59, 59, 999);

    if (start > endOfMonth) return deposit.sum;

    const days = Math.max(0, Math.ceil((endOfMonth - start) / 86400000));
    const dailyRate = deposit.interestRate / 100 / 365;
    return deposit.sum * Math.pow(1 + dailyRate, days);
}