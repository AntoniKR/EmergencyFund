// Страница вкладов. Все адреса относительные: страница и API на одном origin, поэтому CORS не нужен.
const API = '/api/deposits';

const typeLabels = {
  deposit: 'Вклад',
  savingsAccount: 'Накопительный счёт'
};

const capitalizationLabels = {
  none: 'без капитализации',
  daily: 'ежедневная капитализация',
  weekly: 'еженедельная капитализация',
    monthly: 'ежемесячная капитализация'
};

const sumInput = document.getElementById('sum');

const ledger = document.getElementById('ledger');
const listMessage = document.getElementById('list-message');
const total = document.getElementById('total');
const totalNote = document.getElementById('total-note');
const futureIncome = document.getElementById('future-income');
const futureIncomeWrap = document.getElementById('future-income-wrap');




const form = document.getElementById('deposit-form');
const fields = {
  name: document.getElementById('field-name'),
  type: document.getElementById('field-type'),
  capitalization: document.getElementById('field-capitalization'),
  sum: document.getElementById('field-sum'),
  rate: document.getElementById('field-rate'),
  start: document.getElementById('field-start'),
  term: document.getElementById('field-term')
};

// ---------- Ввод суммы: запятая → точка, разряды пробелом ----------

// "1 000 000,50" → "1 000 000.50"
function formatSumInput(raw) {
    const cleaned = raw.replace(/,/g, '.').replace(/[^\d.]/g, '');
    const dotIndex = cleaned.indexOf('.');
    const hasDot = dotIndex !== -1;

    const parts = cleaned.split('.');
    const intPart = parts[0];
    const fracPart = parts.slice(1).join('').slice(0, 2);

    const intFormatted = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

    if (hasDot) {
        // сохраняем точку, даже если после неё ещё ничего не ввели
        return `${intFormatted}.${fracPart}`;
    }
    return intFormatted;
}

// "1 000 000.50" → 1000000.5 (число для отправки)
function parseSumInput(formatted) {
    return Number(formatted.replace(/[\s\u00A0]/g, '')) || 0;
}

function attachSumInput(input) {
    input.addEventListener('input', () => {
        const pos = input.selectionStart;
        const before = input.value;
        const after = formatSumInput(before);

        if (after === before) return;

        // сохраняем курсор по количеству «значащих» символов (цифр и точки)
        const significantBefore = before.slice(0, pos).replace(/\s/g, '').length;
        let newPos = 0;
        let count = 0;
        while (newPos < after.length && count < significantBefore) {
            if (!/\s/.test(after[newPos])) count++;
            newPos++;
        }

        input.value = after;
        input.setSelectionRange(newPos, newPos);
    });
}

attachSumInput(fields.sum);

// Ставка: тоже text + запятая → точка, но без разрядов (ставка маленькая) и до 2 знаков.
function formatRateInput(raw) {
    const cleaned = raw.replace(/,/g, '.').replace(/[^\d.]/g, '');
    const hasDot = cleaned.includes('.');
    const parts = cleaned.split('.');
    const intPart = parts[0];
    const fracPart = parts.slice(1).join('').slice(0, 2);
    return hasDot ? `${intPart}.${fracPart}` : intPart;
}

function attachRateInput(input) {
    input.addEventListener('input', () => {
        const pos = input.selectionStart;
        const before = input.value;
        const after = formatRateInput(before);
        if (after === before) return;

        const significantBefore = before.slice(0, pos).replace(/\s/g, '').length;
        let newPos = 0;
        let count = 0;
        while (newPos < after.length && count < significantBefore) {
            if (!/\s/.test(after[newPos])) count++;
            newPos++;
        }
        input.value = after;
        input.setSelectionRange(newPos, newPos);
    });
}

attachRateInput(fields.rate);

const termField = document.getElementById('term-field');
const formErrors = document.getElementById('form-errors');
const submitButton = document.getElementById('submit-button');
const calculateButton = document.getElementById('calculate-button');
const calcResult = document.getElementById('calc-result');

async function calculateDeposit() {
    const data = readForm();
    const errors = validate(data);
    if (errors.length > 0) {
        showErrors(formErrors, errors);
        return;
    }
    showErrors(formErrors, []);

    calculateButton.disabled = true;
    try {
        const response = await apiFetch(`${API}/calculate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        if (response.status === 200) {
            const result = await response.json();
            renderCalcResult(result, data);
        } else if (response.status === 400) {
            const messages = await readProblemMessages(response);
            showErrors(formErrors, messages.length > 0 ? messages : ['Сервер отклонил данные. Проверьте поля формы.']);
        } else {
            showErrors(formErrors, [`Не удалось рассчитать: сервер ответил ${response.status}.`]);
        }
    } catch {
        showErrors(formErrors, ['Нет связи с сервером. Расчёт не выполнен.']);
    } finally {
        calculateButton.disabled = false;
    }
}

function renderCalcResult(result, data) {
    calcResult.replaceChildren();
    calcResult.hidden = false;

    if (result.estimatedSum === null) {
        // накопительный счёт — срока нет, estimatedSum = null
        calcResult.append(el('p', null, 'Для накопительного счёта срок и доход к концу срока не считаются.'));
        return;
    }

    const income = result.estimatedSum - data.sum;

    const figures = el('dl', 'figures');
    addFigure(figures, 'Срок', `${data.term} ${plural(data.term, ['месяц', 'месяца', 'месяцев'])}`);
    addFigure(figures, 'Дата окончания', formatDate(result.endDate));
    addFigure(figures, 'Доход', money.format(income));
    addFigure(figures, 'К концу срока', el('span', 'stamp', money.format(result.estimatedSum)));

    calcResult.append(figures);
}
calculateButton.addEventListener('click', calculateDeposit);

form.addEventListener('input', () => {
    if (!calcResult.hidden) {
        calcResult.hidden = true;
        calcResult.replaceChildren();
    }
});

function showListMessage(text) {
  listMessage.textContent = text;
}

// ---------- Список ----------

async function loadDeposits() {
  try {
    const response = await apiFetch(API);
    if (!response.ok) {
      showListMessage(`Список не загрузился: сервер ответил ${response.status}.`);
      return;
    }
    renderDeposits(await response.json());
  } catch {
    showListMessage('Нет связи с сервером. Проверьте, что приложение запущено, и обновите страницу.');
  }
}

function renderDeposits(deposits) {
  ledger.replaceChildren();

  const totalSum = deposits.reduce((acc, deposit) => acc + deposit.sum, 0);
  total.textContent = money.format(totalSum);

  const depositCount = deposits.filter(d => d.type === 'deposit').length;
  const accountCount = deposits.length - depositCount;
  totalNote.textContent = deposits.length === 0
    ? ''
    : `${depositCount} ${plural(depositCount, ['вклад', 'вклада', 'вкладов'])} и ${accountCount} ${plural(accountCount, ['счёт', 'счёта', 'счетов'])}`;

    // Будущий доход: для счёта — savingsAccountIncome (от startDate до конца месяца),
    // для вклада — estimatedSum - sum (из API)
    const future = deposits.reduce((acc, d) => {
        if (d.type === 'savingsAccount') return acc + savingsAccountIncome(d);
        if (d.estimatedSum !== null) return acc + (d.estimatedSum - d.sum);
        return acc;
    }, 0);

    if (future > 0) {
        futureIncome.textContent = money.format(future);
        if (futureIncomeWrap) futureIncomeWrap.hidden = false;
    } else {
        futureIncome.textContent = '';
        if (futureIncomeWrap) futureIncomeWrap.hidden = true;
    }

  if (deposits.length === 0) {
    ledger.append(el('p', 'empty', 'Здесь появятся ваши вклады и счета. Добавьте первый через форму ниже.'));
    return;
  }

  // Порядок приходит с сервера: по дате открытия, при равенстве по id (так записано в контракте).
  for (const deposit of deposits) {
    ledger.append(createEntry(deposit));
  }
}
// Доход по накопительному счёту: с даты открытия до конца текущего месяца
function savingsAccountIncome(deposit) {
    const start = new Date(deposit.startDate + 'T00:00:00');
    const now = new Date();
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);   // последний день текущего месяца
    endOfMonth.setHours(23, 59, 59, 999);

    // если счёт открыт в будущем (не должно быть) — 0
    if (start > endOfMonth) return 0;

    const days = Math.max(0, Math.ceil((endOfMonth - start) / 86400000));
    const dailyRate = deposit.interestRate / 100 / 365;
    // ежедневная капитализация
    return deposit.sum * (Math.pow(1 + dailyRate, days) - 1);
}
function createEntry(deposit) {
  const entry = el('article', 'entry');

  const head = el('div');
  head.append(el('h3', 'entry-name', deposit.name));
  const typeLabel = typeLabels[deposit.type] ?? deposit.type;
  const capitalizationLabel = capitalizationLabels[deposit.capitalization] ?? deposit.capitalization;
  head.append(el('p', 'entry-kind', `${typeLabel}, ${capitalizationLabel}`));

  const deleteButton = el('button', 'button-danger', 'Удалить');
  deleteButton.type = 'button';
  deleteButton.setAttribute('aria-label', `Удалить «${deposit.name}»`);
  deleteButton.addEventListener('click', () => deleteDeposit(deposit));

  const figures = el('dl', 'figures');
  addFigure(figures, 'Сумма', money.format(deposit.sum));
  addFigure(figures, 'Ставка', `${percent.format(deposit.interestRate)} % годовых`);
  addFigure(figures, 'Открыт', formatDate(deposit.startDate));

  if (deposit.term === null) {
    addFigure(figures, 'Срок', 'Без срока');
  } else {
    const months = `${deposit.term} ${plural(deposit.term, ['месяц', 'месяца', 'месяцев'])}`;
    addFigure(figures, 'Срок', `${months}, до ${formatDate(deposit.endDate)}`);
  }

    // Для счёта — «До конца месяца», для вклада — «К концу срока»
    const estimatedLabel = deposit.type === 'savingsAccount' ? 'До конца месяца' : 'К концу срока';

    if (deposit.type === 'savingsAccount') {
        const income = savingsAccountIncome(deposit);
        const estimated = deposit.sum + income;
        addFigure(figures, 'Доход', money.format(income));
        addFigure(figures, 'До конца месяца', el('span', 'stamp', money.format(estimated)));
    } else if (deposit.estimatedSum === null) {
        addFigure(figures, 'К концу срока', 'Не считается');
    } else {
        const income = deposit.estimatedSum - deposit.sum;
        addFigure(figures, 'Доход', money.format(income));
        addFigure(figures, 'К концу срока', el('span', 'stamp', money.format(deposit.estimatedSum)));
    }

  entry.append(head, deleteButton, figures);
  return entry;
}

async function deleteDeposit(deposit) {
  if (!confirm(`Удалить «${deposit.name}»?`)) {
    return;
  }
  try {
    const response = await apiFetch(`${API}/${deposit.id}`, { method: 'DELETE' });
    if (response.status === 204) {
      showListMessage(`Удалено: «${deposit.name}».`);
    } else if (response.status === 404) {
      showListMessage(`«${deposit.name}» уже удалён, список обновлён.`);
    } else {
      showListMessage(`Не удалось удалить: сервер ответил ${response.status}.`);
    }
    await loadDeposits();
  } catch {
    showListMessage('Нет связи с сервером. Ничего не удалено.');
  }
}

// ---------- Форма ----------

function updateTermVisibility() {
    termField.hidden = fields.type.value !== 'deposit';
    updateCapitalizationForType();  
}

// Накопительный счёт: капитализация всегда ежедневная и не выбирается.
// Вклад: капитализация снова доступна, по умолчанию ежемесячная.
function updateCapitalizationForType() {
    const isSavings = fields.type.value === 'savingsAccount';

    fields.capitalization.disabled = isSavings;
    if (isSavings) {
        fields.capitalization.value = 'daily';
    } else if (fields.capitalization.value === 'daily' && fields.capitalization.dataset.autoDaily === '1') {
        // вернулись к вкладу после счёта — вернём дефолт
        fields.capitalization.value = 'monthly';
    }

    // запоминаем, что daily был выставлен автоматически, а не пользователем
    fields.capitalization.dataset.autoDaily = isSavings ? '1' : '0';

    const hint = document.getElementById('capitalization-hint');
    if (hint) {
        hint.hidden = !isSavings;
    }
}

function resetFormDefaults() {
  const today = todayIso();
  fields.start.value = today;
  fields.start.max = today;
  fields.type.value = 'deposit';
  fields.capitalization.value = 'monthly';
  fields.capitalization.dataset.autoDaily = '0';   // ← сброс флага
  updateTermVisibility();                         
}

// Тело запроса строго по контракту: те же имена полей, перечисления строками, term = null у счёта.
function readForm() {
  const type = fields.type.value;
  return {
    name: fields.name.value.trim(),
    type: type,
    sum: parseSumInput(fields.sum.value),
    startDate: fields.start.value,
    interestRate: Number(fields.rate.value.replace(/[\s\u00A0]/g, '')) || 0,    startDate: fields.start.value,
    term: type === 'deposit' ? fields.term.valueAsNumber : null,
    capitalization: type === 'savingsAccount' ? 'daily' : fields.capitalization.value
  };
}

// Те же правила, что в контракте. Это удобство для пользователя, а не защита:
// запрос можно отправить в обход страницы, поэтому сервер обязан проверять всё сам.
function validate(data) {
  const errors = [];
  if (data.name.length === 0) {
    errors.push('Укажите название.');
  }
  if (!(data.sum > 0)) {
    errors.push('Сумма должна быть больше нуля.');
  }
  if (!(data.interestRate > 0 && data.interestRate <= 100)) {
    errors.push('Ставка должна быть больше 0 и не больше 100 %.');
  }
  if (!data.startDate) {
    errors.push('Укажите дату открытия.');
  } else if (data.startDate > todayIso()) {
    errors.push('Дата открытия не может быть в будущем.');
  }
  if (data.type === 'deposit' && !(Number.isInteger(data.term) && data.term > 0)) {
    errors.push('Для вклада укажите срок: целое число месяцев больше нуля.');
  }
  return errors;
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const data = readForm();
  const errors = validate(data);
  if (errors.length > 0) {
    showErrors(formErrors, errors);
    return;
  }
  showErrors(formErrors, []);

  submitButton.disabled = true;
  try {
    const response = await apiFetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });

    if (response.status === 201) {
      const created = await response.json();
      form.reset();
      resetFormDefaults();

      calcResult.hidden = true;
      calcResult.replaceChildren();

      showListMessage(`Добавлено: «${created.name}».`);
      await loadDeposits();
    } else if (response.status === 400) {
      const messages = await readProblemMessages(response);
      showErrors(formErrors, messages.length > 0 ? messages : ['Сервер отклонил данные. Проверьте поля формы.']);
    } else {
      showErrors(formErrors, [`Не удалось сохранить: сервер ответил ${response.status}.`]);
    }
  } catch {
    showErrors(formErrors, ['Нет связи с сервером. Данные не сохранены.']);
  } finally {
    submitButton.disabled = false;
  }
});

fields.type.addEventListener('change', updateTermVisibility);

if (requireLogin()) {
  setupAccountBar();
  resetFormDefaults();
  loadDeposits();
}
checkHealth();
