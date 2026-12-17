// Страница металлов. Все адреса относительные: страница и API на одном origin.
const API = '/api/metals';

const ledger = document.getElementById('ledger');
const listMessage = document.getElementById('list-message');
const total = document.getElementById('total');
const totalNote = document.getElementById('total-note');

const form = document.getElementById('metal-form');
const fields = {
    name: document.getElementById('field-name'),   // <select>
    amount: document.getElementById('field-sum')
};
const formErrors = document.getElementById('form-errors');
const submitButton = document.getElementById('submit-button');

function showListMessage(text) {
    listMessage.textContent = text;
}

// ---------- Ввод массы: запятая → точка, разряды пробелом ----------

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

attachSumInput(fields.amount);

// ---------- Список ----------

async function loadMetals() {
    try {
        const response = await apiFetch(API);
        if (!response.ok) {
            showListMessage(`Список не загрузился: сервер ответил ${response.status}.`);
            return;
        }
        renderMetals(await response.json());
    } catch {
        showListMessage('Нет связи с сервером. Проверьте, что приложение запущено, и обновите страницу.');
    }
}

function renderMetals(metals) {
    ledger.replaceChildren();

    const totalRubles = metals.reduce((acc, m) => acc + m.sumInRubles, 0);
    total.textContent = money.format(totalRubles);

    totalNote.textContent = metals.length === 0
        ? ''
        : `${metals.length} ${plural(metals.length, ['металл', 'металла', 'металлов'])}`;

    if (metals.length === 0) {
        ledger.append(el('p', 'empty', 'Здесь появятся ваши металлы. Добавьте первый через форму ниже.'));
        return;
    }

    for (const metal of metals) {
        ledger.append(createEntry(metal));
    }
}

function createEntry(metal) {
    const entry = el('article', 'entry');

    const head = el('div');
    head.append(el('h3', 'entry-name', metal.name));
    head.append(el('p', 'entry-kind', `Цена за грамм: ${money.format(metal.priceNow)}`));

    const deleteButton = el('button', 'button-danger', 'Удалить');
    deleteButton.type = 'button';
    deleteButton.setAttribute('aria-label', `Удалить «${metal.name}»`);
    deleteButton.addEventListener('click', () => deleteMetal(metal));

    const figures = el('dl', 'figures');
    addFigure(figures, 'Масса', `${percent.format(metal.amount)} г`);
    addFigure(figures, 'В рублях', money.format(metal.sumInRubles));
    addFigure(figures, 'Цена за грамм', money.format(metal.priceNow));

    const editButton = el('button', 'button-danger', 'Изменить массу');
    editButton.type = 'button';
    editButton.setAttribute('aria-label', `Изменить массу «${metal.name}»`);
    editButton.addEventListener('click', () => openEditInline(entry, metal));

    entry.append(head, deleteButton, figures, editButton);
    return entry;
}

// ---------- Inline-редактирование массы (PATCH) ----------

function openEditInline(entry, metal) {
    if (entry.querySelector('.edit-form')) return;

    const editForm = el('form', 'form edit-form');
    editForm.noValidate = true;

    const field = el('div', 'field');
    const label = el('label', null, `Новая масса (${metal.name}), г`);
    label.setAttribute('for', `edit-sum-${metal.id}`);
    const input = el('input');
    input.id = `edit-sum-${metal.id}`;
    input.type = 'text';
    input.inputMode = 'decimal';
    input.autocomplete = 'off';
    input.value = formatSumInput(String(metal.amount));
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
        const amount = parseSumInput(input.value);
        if (!(amount > 0)) {
            showErrors(errors, ['Масса должна быть больше нуля.']);
            return;
        }
        showErrors(errors, []);

        save.disabled = true;
        try {
            const response = await apiFetch(`${API}/${metal.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ amount })
            });

            if (response.status === 200) {
                editForm.remove();
                showListMessage(`Масса «${metal.name}» обновлена.`);
                await loadMetals();
            } else if (response.status === 400) {
                const messages = await readProblemMessages(response);
                showErrors(errors, messages.length > 0 ? messages : ['Сервер отклонил данные.']);
            } else if (response.status === 404) {
                showListMessage(`«${metal.name}» уже удалён, список обновлён.`);
                editForm.remove();
                await loadMetals();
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

async function deleteMetal(metal) {
    if (!confirm(`Удалить «${metal.name}»?`)) {
        return;
    }
    try {
        const response = await apiFetch(`${API}/${metal.id}`, { method: 'DELETE' });
        if (response.status === 204) {
            showListMessage(`Удалено: «${metal.name}».`);
        } else if (response.status === 404) {
            showListMessage(`«${metal.name}» уже удалён, список обновлён.`);
        } else {
            showListMessage(`Не удалось удалить: сервер ответил ${response.status}.`);
        }
        await loadMetals();
    } catch {
        showListMessage('Нет связи с сервером. Ничего не удалено.');
    }
}

// ---------- Форма создания ----------

function readForm() {
    return {
        name: fields.name.value,                    // значение из <select>
        amount: parseSumInput(fields.amount.value)
    };
}

function validate(data) {
    const errors = [];
    if (!data.name) {
        errors.push('Выберите металл.');
    }
    if (!(data.amount > 0)) {
        errors.push('Масса должна быть больше нуля.');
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
            showListMessage(`Добавлено: «${created.name}».`);
            await loadMetals();
        } else if (response.status === 400) {
            const messages = await readProblemMessages(response);
            showErrors(formErrors, messages.length > 0 ? messages : ['Сервер отклонил данные. Проверьте поля формы.']);
        } else if (response.status === 500) {
            showErrors(formErrors, ['Не удалось получить цену металла из ЦБ. Повторите позже.']);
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
    loadMetals();
}
checkHealth();