// Страница вкладов. Все адреса относительные: страница и API на одном origin, поэтому CORS не нужен.
const API = '/api/deposits';
let currentTab = 'active'; // 'active' | 'archive'
let availableReserve = 0;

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

const fromReserveCheckbox = document.getElementById('field-from-reserve');
const reserveAmountField = document.getElementById('reserve-amount-field');
const reserveAmountInput = document.getElementById('field-reserve-used');
const reserveAvailableSpan = document.getElementById('reserve-available');
const reserveLeftSpan = document.getElementById('reserve-left');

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

attachSumInput(reserveAmountInput);

reserveAmountInput.addEventListener('input', updateReserveLeft);

fromReserveCheckbox.addEventListener('change', () => {
    const checked = fromReserveCheckbox.checked;
    reserveAmountField.hidden = !checked;

    if (checked) {
        const sum = parseSumInput(fields.sum.value);
        const suggested = Math.min(availableReserve, sum);
        reserveAmountInput.value = suggested > 0 ? formatSumInput(String(suggested)) : '';
        updateReserveLeft();
    } else {
        reserveAmountInput.value = '';
    }
});

fields.sum.addEventListener('input', () => {
    if (fromReserveCheckbox.checked) {
        const sum = parseSumInput(fields.sum.value);
        // если поле reserveUsed пустое — можно подсказать min(резерв, сумма)
        if (!reserveAmountInput.value) {
            const suggested = Math.min(availableReserve, sum);
            reserveAmountInput.value = suggested > 0 ? formatSumInput(String(suggested)) : '';
        }
        updateReserveLeft();
    }
});

const termField = document.getElementById('term-field');
const formErrors = document.getElementById('form-errors');
const submitButton = document.getElementById('submit-button');
const calculateButton = document.getElementById('calculate-button');
const calcResult = document.getElementById('calc-result');



async function loadReserve() {
    try {
        const [activeRes, archiveRes] = await Promise.all([
            apiFetch(`${API}?isClosed=false`),
            apiFetch(`${API}?isClosed=true`)
        ]);
        const active = activeRes.ok ? await activeRes.json() : [];
        const archive = archiveRes.ok ? await archiveRes.json() : [];

        const payoutSum = archive.reduce((acc, d) => acc + (d.payoutSum ?? 0), 0);
        const usedSum = active.reduce((acc, d) => acc + (d.reserveUsed ?? 0), 0);

        availableReserve = Math.max(0, payoutSum - usedSum);
        reserveAvailableSpan.textContent = money.format(availableReserve);
        updateReserveLeft();
    } catch {
// при ошибке оставляем 0
    }
}
function updateReserveLeft() {
    const used = parseSumInput(reserveAmountInput.value);
    const left = Math.max(0, availableReserve - used);
    reserveLeftSpan.textContent = money.format(left);
}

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
        const isClosed = currentTab === 'archive';
        const response = await apiFetch(`${API}?isClosed=${isClosed}`);
        if (!response.ok) {
            showListMessage(`Список не загрузился: сервер ответил ${response.status}.`);
            return;
        }
        renderDeposits(await response.json());
        await loadReserve();
    } catch {
        showListMessage('Нет связи с сервером. Проверьте, что приложение запущено, и обновите страницу.');
    }
}

function renderDeposits(deposits) {
    ledger.replaceChildren();

    const isArchive = currentTab === 'archive';

    // Активные: total = сумма sum; Архив: total = сумма payoutSum (выплачено)
    const totalSum = isArchive
        ? deposits.reduce((acc, d) => acc + (d.payoutSum ?? 0), 0)
        : deposits.reduce((acc, d) => acc + d.sum, 0);
    total.textContent = money.format(totalSum);

    const depositCount = deposits.filter(d => d.type === 'deposit').length;
    const accountCount = deposits.length - depositCount;
    totalNote.textContent = deposits.length === 0
        ? ''
        : `${depositCount} ${plural(depositCount, ['вклад', 'вклада', 'вкладов'])} и ${accountCount} ${plural(accountCount, ['счёт', 'счёта', 'счетов'])}`;

    // Будущий доход — только в активных
    if (isArchive) {
        futureIncome.textContent = '';
        if (futureIncomeWrap) futureIncomeWrap.hidden = true;
    } else {
        const future = deposits.reduce((acc, d) => {
            if (d.type === 'savingsAccount') return acc + (savingsAccountMonthEndSum(d) - d.sum);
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
    }

    // Резерв: в архиве — «Выплачено», в активных — пусто
    const reserveEl = document.getElementById('reserve');
    if (reserveEl) {
        if (isArchive && deposits.length > 0) {
            reserveEl.textContent = `Выплачено: ${money.format(totalSum)}`;
        } else {
            reserveEl.textContent = '';
        }
    }

    if (deposits.length === 0) {
        ledger.append(el('p', 'empty', isArchive
            ? 'В архиве пока пусто. Закрытые вклады и счета появятся здесь.'
            : 'Здесь появятся ваши вклады и счета. Добавьте первый через форму ниже.'));
        return;
    }

    for (const deposit of deposits) {
        ledger.append(createEntry(deposit));
    }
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

    const actions = el('div', 'entry-actions');
    actions.append(deleteButton);

    if (!deposit.isClosed) {
        const editButton = el('button', 'button-danger', 'Изменить');
        editButton.type = 'button';
        editButton.setAttribute('aria-label', `Изменить «${deposit.name}»`);
        editButton.addEventListener('click', () => openEditInline(entry, deposit));

        const closeButton = el('button', 'button-danger', 'Закрыть');
        closeButton.type = 'button';
        closeButton.setAttribute('aria-label', `Закрыть «${deposit.name}»`);
        closeButton.addEventListener('click', () => closeDeposit(entry, deposit));

        actions.append(editButton, closeButton);
    }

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

    if (deposit.isClosed) {
        addFigure(figures, 'Закрыт', deposit.closedAt ? formatDate(deposit.closedAt) : '—');
        addFigure(figures, 'Выплачено', deposit.payoutSum != null ? money.format(deposit.payoutSum) : '—');
    } else if (deposit.type === 'savingsAccount') {
        const monthEnd = savingsAccountMonthEndSum(deposit);
        const income = monthEnd - deposit.sum;
        addFigure(figures, 'Доход', money.format(income));
        addFigure(figures, 'К концу месяца', el('span', 'stamp', money.format(monthEnd)));
    } else if (deposit.estimatedSum === null) {
        addFigure(figures, 'К концу срока', 'Не считается');
    } else {
        const income = deposit.estimatedSum - deposit.sum;
        addFigure(figures, 'Доход', money.format(income));
        addFigure(figures, 'К концу срока', el('span', 'stamp', money.format(deposit.estimatedSum)));
    }
    entry.append(head, figures, actions);
    return entry;
}

// ---------- Inline-редактирование (PATCH) ----------
function openEditInline(entry, deposit) {
    if (entry.querySelector('.edit-form')) return;

    const editForm = el('form', 'form edit-form');
    editForm.noValidate = true;

    const nameField = el('div', 'field');
    const nameLabel = el('label', null, 'Название');
    nameLabel.setAttribute('for', `edit-name-${deposit.id}`);
    const nameInput = el('input');
    nameInput.id = `edit-name-${deposit.id}`;
    nameInput.type = 'text';
    nameInput.maxLength = 50;
    nameInput.value = deposit.name;

    const sumField = el('div', 'field');
    const sumLabel = el('label', null, 'Сумма, ₽');
    sumLabel.setAttribute('for', `edit-sum-${deposit.id}`);
    const sumInput = el('input');
    sumInput.id = `edit-sum-${deposit.id}`;
    sumInput.type = 'text';
    sumInput.inputMode = 'decimal';
    sumInput.autocomplete = 'off';
    sumInput.value = formatSumInput(String(deposit.sum));
    attachSumInput(sumInput);

    const canEditSum = deposit.type === 'savingsAccount';
    if (!canEditSum) {
        sumInput.disabled = true;
        sumInput.title = 'Сумму можно менять только у накопительного счёта';
        const hint = el('p', 'hint', 'У вклада сумму менять нельзя — только название.');
        sumField.append(sumLabel, sumInput, hint);
    } else {
        sumField.append(sumLabel, sumInput);
    }

    const errors = el('div', 'form-errors');
    errors.hidden = true;

    const actions = el('div', 'form-actions');
    const save = el('button', 'submit', 'Сохранить');
    save.type = 'submit';
    const cancel = el('button', 'button-danger', 'Отмена');
    cancel.type = 'button';
    cancel.addEventListener('click', () => editForm.remove());

    actions.append(save, cancel);
    nameField.append(nameLabel, nameInput);
    editForm.append(nameField, sumField, errors, actions);

    editForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const newName = nameInput.value.trim();
        const body = {};
        if (newName.length > 0 && newName !== deposit.name) {
            body.name = newName;
        }
        if (canEditSum) {
            const newSum = parseSumInput(sumInput.value);
            if (newSum > 0 && newSum !== deposit.sum) {
                body.sum = newSum;
            }
        }
        if (Object.keys(body).length === 0) {
            showErrors(errors, ['Измените хотя бы одно поле.']);
            return;
        }
        showErrors(errors, []);

        save.disabled = true;
        try {
            const response = await apiFetch(`${API}/${deposit.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });

            if (response.status === 200) {
                editForm.remove();
                showListMessage(`Вклад «${newName || deposit.name}» обновлён.`);
                await loadDeposits();
            } else if (response.status === 400) {
                const messages = await readProblemMessages(response);
                showErrors(errors, messages.length > 0 ? messages : ['Сервер отклонил данные.']);
            } else if (response.status === 404) {
                showListMessage(`«${deposit.name}» уже удалён, список обновлён.`);
                editForm.remove();
                await loadDeposits();
            } else {
                showErrors(errors, [`Не удалось сохранить: сервер ответил ${response.status}.`]);
            }
        } catch {
            showErrors(errors, ['Нет связи с сервером. Данные не сохранены.']);
        } finally {
            save.disabled = false;
        }
    });

    entry.append(editForm);
    nameInput.focus();
}
// ---------- Ручное закрытие (POST /close) ----------

function closeDeposit(entry, deposit) {
    if (entry.querySelector('.close-form')) return;

    const closeForm = el('form', 'form close-form');
    closeForm.noValidate = true;

    const field = el('div', 'field');
    const label = el('label', null, `Сумма после закрытия (${deposit.name}), ₽`);
    label.setAttribute('for', `close-sum-${deposit.id}`);
    const input = el('input');
    input.id = `close-sum-${deposit.id}`;
    input.type = 'text';
    input.inputMode = 'decimal';
    input.autocomplete = 'off';

    const defaultPayout = deposit.type === 'savingsAccount'
        ? savingsAccountCurrentSum(deposit)
        : (deposit.estimatedSum ?? deposit.sum);
    input.value = formatSumInput(String(defaultPayout));

    attachSumInput(input);

    const errors = el('div', 'form-errors');
    errors.hidden = true;

    const actions = el('div', 'form-actions');
    const confirm = el('button', 'submit', 'Закрыть');
    confirm.type = 'submit';
    const cancel = el('button', 'button-danger', 'Отмена');
    cancel.type = 'button';
    cancel.addEventListener('click', () => closeForm.remove());

    actions.append(confirm, cancel);
    field.append(label, input);
    closeForm.append(field, errors, actions);

    closeForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        const payoutSum = parseSumInput(input.value);
        if (!(payoutSum > 0)) {
            showErrors(errors, ['Укажите сумму после закрытия.']);
            return;
        }
        showErrors(errors, []);

        confirm.disabled = true;
        try {
            const response = await apiFetch(`${API}/${deposit.id}/close`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ payoutSum })
            });

            if (response.status === 200) {
                closeForm.remove();
                showListMessage(`«${deposit.name}» закрыт.`);
                await loadDeposits();
            } else if (response.status === 400) {
                const messages = await readProblemMessages(response);
                showErrors(errors, messages.length > 0 ? messages : ['Сервер отклонил данные.']);
            } else if (response.status === 404) {
                showListMessage(`«${deposit.name}» уже удалён, список обновлён.`);
                closeForm.remove();
                await loadDeposits();
            } else {
                showErrors(errors, [`Не удалось закрыть: сервер ответил ${response.status}.`]);
            }
        } catch {
            showErrors(errors, ['Нет связи с сервером. Вклад не закрыт.']);
        } finally {
            confirm.disabled = false;
        }
    });

    entry.append(closeForm);
    input.focus();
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
    const fromReserve = fromReserveCheckbox.checked;
    return {
        name: fields.name.value.trim(),
        type: type,
        sum: parseSumInput(fields.sum.value),
        startDate: fields.start.value,
        interestRate: Number(fields.rate.value.replace(/[\s\u00A0]/g, '')) || 0,
        term: type === 'deposit' ? fields.term.valueAsNumber : null,
        capitalization: type === 'savingsAccount' ? 'daily' : fields.capitalization.value,
        fromReserve: fromReserve,
        reserveUsed: fromReserve ? parseSumInput(reserveAmountInput.value) : null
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
    if (data.fromReserve) {
        if (!(data.reserveUsed > 0)) {
            errors.push('Укажите сумму из резерва больше нуля.');
        }
        if (data.reserveUsed > availableReserve) {
            errors.push(`Недостаточно средств в резерве. Доступно: ${money.format(availableReserve)}.`);
        }
        if (data.reserveUsed > data.sum) {
            errors.push('Сумма из резерва не может быть больше суммы вклада.');
        }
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

      fromReserveCheckbox.checked = false;
      reserveAmountField.hidden = true;
      reserveAmountInput.value = '';
      updateReserveLeft();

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

const tabActive = document.getElementById('tab-active');
const tabArchive = document.getElementById('tab-archive');

function setTab(tab) {
    currentTab = tab;
    tabActive.setAttribute('aria-selected', tab === 'active' ? 'true' : 'false');
    tabArchive.setAttribute('aria-selected', tab === 'archive' ? 'true' : 'false');
    showListMessage('');
    loadDeposits();
}

tabActive.addEventListener('click', () => setTab('active'));
tabArchive.addEventListener('click', () => setTab('archive'));
if (requireLogin()) {
  setupAccountBar();
  resetFormDefaults();
  loadDeposits();
}
checkHealth();
