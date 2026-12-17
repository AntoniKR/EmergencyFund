// Страница валют. Все адреса относительные: страница и API на одном origin.
const API = '/api/currencies';

const ledger = document.getElementById('ledger');
const listMessage = document.getElementById('list-message');
const total = document.getElementById('total');
const totalNote = document.getElementById('total-note');

const form = document.getElementById('currency-form');
const fields = {
    name: document.getElementById('field-name'),
    sum: document.getElementById('field-sum')
};
const formErrors = document.getElementById('form-errors');
const submitButton = document.getElementById('submit-button');

const CURRENCY_NAMES = [
    'Австралийский доллар', 'Азербайджанский манат', 'Алжирских динаров',
    'Фунт стерлингов', 'Армянских драмов', 'Бахрейнский динар',
    'Белорусский рубль', 'Боливиано', 'Бразильский реал', 'Форинтов',
    'Донгов', 'Гонконгский доллар', 'Лари', 'Датская крона', 'Дирхам ОАЭ',
    'Доллар США', 'Евро', 'Египетских фунтов', 'Индийских рупий', 'Рупий',
    'Иранских риалов', 'Тенге', 'Канадский доллар', 'Катарский риал',
    'Сомов', 'Юань', 'Кубинских песо', 'Молдавских леев', 'Тугриков',
    'Найр', 'Новозеландский доллар', 'Норвежских крон', 'Оманский риал',
    'Злотый', 'Саудовский риял', 'Румынский лей',
    'СДР (специальные права заимствования)', 'Сингапурский доллар',
    'Сомони', 'Батов', 'Так', 'Турецких лир', 'Новый туркменский манат',
    'Узбекских сумов', 'Гривен', 'Чешских крон', 'Шведских крон',
    'Швейцарский франк', 'Эфиопских быров', 'Сербских динаров',
    'Рэндов', 'Вон', 'Иен', 'Кьятов'
];
function fillCurrencyDatalist() {
    const list = document.getElementById('currency-list');
    if (!list) return;
    list.replaceChildren();
    for (const name of CURRENCY_NAMES) {
        const option = document.createElement('option');
        option.value = name;
        list.append(option);
    }
}

fillCurrencyDatalist();


function showListMessage(text) {
    listMessage.textContent = text;
}

// ---------- Ввод суммы: запятая → точка, разряды пробелом (как в deposits.js) ----------

function formatSumInput(raw) {
    const cleaned = raw.replace(/,/g, '.').replace(/[^\d.]/g, '');
    const hasDot = cleaned.includes('.');
    const parts = cleaned.split('.');
    const intPart = parts[0];
    const fracPart = parts.slice(1).join('').slice(0, 2);
    const intFormatted = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return hasDot ? `${intFormatted}.${fracPart}` : intFormatted;
}

function parseSumInput(formatted) {
    return Number(formatted.replace(/[\s\u00A0]/g, '')) || 0;
}

function attachSumInput(input) {
    input.addEventListener('input', () => {
        const pos = input.selectionStart;
        const before = input.value;
        const after = formatSumInput(before);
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

attachSumInput(fields.sum);

// ---------- Список ----------

async function loadCurrencies() {
    try {
        const response = await apiFetch(API);
        if (!response.ok) {
            showListMessage(`Список не загрузился: сервер ответил ${response.status}.`);
            return;
        }
        renderCurrencies(await response.json());
    } catch {
        showListMessage('Нет связи с сервером. Проверьте, что приложение запущено, и обновите страницу.');
    }
}

function renderCurrencies(currencies) {
    ledger.replaceChildren();

    const totalRubles = currencies.reduce((acc, c) => acc + c.sumInRubles, 0);
    total.textContent = money.format(totalRubles);

    totalNote.textContent = currencies.length === 0
        ? ''
        : `${currencies.length} ${plural(currencies.length, ['валюта', 'валюты', 'валют'])}`;

    if (currencies.length === 0) {
        ledger.append(el('p', 'empty', 'Здесь появятся ваши валюты. Добавьте первую через форму ниже.'));
        return;
    }

    for (const currency of currencies) {
        ledger.append(createEntry(currency));
    }
}

function createEntry(currency) {
    const entry = el('article', 'entry');

    const head = el('div');
    head.append(el('h3', 'entry-name', `${currency.name} (${currency.charCode})`));
    head.append(el('p', 'entry-kind', `Номинал: ${percent.format(currency.nominal)}`));

    const deleteButton = el('button', 'button-danger', 'Удалить');
    deleteButton.type = 'button';
    deleteButton.setAttribute('aria-label', `Удалить «${currency.charCode}»`);
    deleteButton.addEventListener('click', () => deleteCurrency(currency));

    const figures = el('dl', 'figures');
    addFigure(figures, 'В валюте', percent.format(currency.sum));
    addFigure(figures, 'В рублях', money.format(currency.sumInRubles));
    addFigure(figures, 'Курс за 1', `${percent.format(currency.sumInRubles / currency.sum)} ₽`);

    // Кнопка «Изменить сумму» — открывает inline-редактор (PATCH)
    const editButton = el('button', 'button-danger', 'Изменить сумму');
    editButton.type = 'button';
    editButton.setAttribute('aria-label', `Изменить сумму «${currency.charCode}»`);
    editButton.addEventListener('click', () => openEditInline(entry, currency));

    entry.append(head, deleteButton, figures, editButton);
    return entry;
}

// ---------- Inline-редактирование суммы (PATCH) ----------

function openEditInline(entry, currency) {
    // Если уже открыт редактор — не плодим
    if (entry.querySelector('.edit-form')) return;

    const editForm = el('form', 'form edit-form');
    editForm.noValidate = true;

    const field = el('div', 'field');
    const label = el('label', null, `Новая сумма (${currency.charCode})`);
    label.setAttribute('for', `edit-sum-${currency.id}`);
    const input = el('input');
    input.id = `edit-sum-${currency.id}`;
    input.type = 'text';
    input.inputMode = 'decimal';
    input.autocomplete = 'off';
    input.value = formatSumInput(String(currency.sum));
    attachSumInput(input);

    const errors = el('div', 'form-errors');
    errors.hidden = true;

    const actions = el('div', 'form-actions');
    const save = el('button', 'submit', 'Сохранить');
    save.type = 'submit';
    const cancel = el('button', 'button-danger', 'Отмена');
    cancel.type = 'button';
    cancel.addEventListener('click', () => editForm.remove());

    actions.append(save, cancel);
    field.append(label, input);
    editForm.append(field, errors, actions);

    editForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        const sum = parseSumInput(input.value);
        if (!(sum > 0)) {
            showErrors(errors, ['Сумма должна быть больше нуля.']);
            return;
        }
        showErrors(errors, []);

        save.disabled = true;
        try {
            const response = await apiFetch(`${API}/${currency.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ sum })
            });

            if (response.status === 200) {
                editForm.remove();
                showListMessage(`Сумма «${currency.charCode}» обновлена.`);
                await loadCurrencies();
            } else if (response.status === 400) {
                const messages = await readProblemMessages(response);
                showErrors(errors, messages.length > 0 ? messages : ['Сервер отклонил данные.']);
            } else if (response.status === 404) {
                showListMessage(`«${currency.charCode}» уже удалена, список обновлён.`);
                editForm.remove();
                await loadCurrencies();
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
    input.focus();
}

// ---------- Удаление ----------

async function deleteCurrency(currency) {
    if (!confirm(`Удалить «${currency.charCode}»?`)) {
        return;
    }
    try {
        const response = await apiFetch(`${API}/${currency.id}`, { method: 'DELETE' });
        if (response.status === 204) {
            showListMessage(`Удалено: «${currency.charCode}».`);
        } else if (response.status === 404) {
            showListMessage(`«${currency.charCode}» уже удалена, список обновлён.`);
        } else {
            showListMessage(`Не удалось удалить: сервер ответил ${response.status}.`);
        }
        await loadCurrencies();
    } catch {
        showListMessage('Нет связи с сервером. Ничего не удалено.');
    }
}

// ---------- Форма создания ----------

function resetFormDefaults() {
    // ничего особенного: поля пустые, код — заглавными
}

function readForm() {
    return {
        name: fields.name.value.trim(),   // код валюты: USD, EUR…
        sum: parseSumInput(fields.sum.value)
    };
}

function validate(data) {
    const errors = [];
    if (data.name.length === 0) {
        errors.push('Укажите название валюты (например, Доллар США).');
    }
    // Убрать проверку length !== 3 — она была для кода
    if (!(data.sum > 0)) {
        errors.push('Сумма должна быть больше нуля.');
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
            showListMessage(`Добавлено: «${created.charCode}».`);
            await loadCurrencies();
        } else if (response.status === 400) {
            const messages = await readProblemMessages(response);
            showErrors(formErrors, messages.length > 0 ? messages : ['Сервер отклонил данные. Проверьте поля формы.']);
        } else if (response.status === 500) {
            // CurrencyCalculator бросает Exception, если валюты нет в ЦБ — сейчас это 500
            showErrors(formErrors, ['Не удалось получить курс валюты. Проверьте код (USD, EUR…) или повторите позже.']);
        } else {
            showErrors(formErrors, [`Не удалось сохранить: сервер ответил ${response.status}.`]);
        }
    } catch {
        showErrors(formErrors, ['Нет связи с сервером. Данные не сохранены.']);
    } finally {
        submitButton.disabled = false;
    }
});

if (requireLogin()) {
    setupAccountBar();
    resetFormDefaults();
    loadCurrencies();
}
checkHealth();