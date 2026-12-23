// Главная: общая сумма, разбивка, диаграммы. Данные — из существующих API.
const totalAssets = document.getElementById('total-assets');
const totalNote = document.getElementById('total-note');
const goalSummary = document.getElementById('goal-summary');
const breakdown = document.getElementById('breakdown');
const allocationChart = document.getElementById('allocation-chart');
const allocationLegend = document.getElementById('allocation-legend');
const goalChart = document.getElementById('goal-chart');
const goalChartNote = document.getElementById('goal-chart-note');

// Палитра для диаграмм — фиолетовый «штамп» + производные
const COLORS = ['#5a3d9a', '#8a6fd1', '#b9a5f2', '#d9cdf7', '#a3333d'];

// Источники активов. Металлы и облигации — заготовки на будущее:
// когда появятся API, добавь сюда { key, label, url, sumOf } и всё заработает.
const SOURCES = [
    {
        key: 'deposits',
        label: 'Вклады и счета',
        url: '/api/deposits',
        countLabel: (items) => `${items.length} ${plural(items.length, ['вклад', 'вклада', 'вкладов'])}`,
        sumOf: (items) => {
            const total = items.reduce((acc, d) => {
                if (d.isClosed) return acc + (d.payoutSum ?? 0);
                return acc + d.sum;
            }, 0);
            const usedReserve = items.reduce((acc, d) => {
                if (d.isClosed) return acc;
                return acc + (d.reserveUsed ?? 0);
            }, 0);
            return total - usedReserve;
        },
        extraOf: (items) => items.reduce((acc, d) => {
            if (d.isClosed) return acc;
            if (d.type === 'savingsAccount') return acc + (savingsAccountMonthEndSum(d) - d.sum);
            if (d.estimatedSum !== null) return acc + (d.estimatedSum - d.sum);
            return acc;
        }, 0)
    },
    {
        key: 'currencies',
        label: 'Валюта (в рублях)',
        url: '/api/currencies',
        countLabel: (items) => `${items.length} ${plural(items.length, ['валюта', 'валюты', 'валют'])}`,
        sumOf: (items) => items.reduce((acc, c) => acc + c.sumInRubles, 0)
    },
    {
        key: 'metals',
        label: 'Металлы',
        url: '/api/metals',
        countLabel: (items) => `${items.length} ${plural(items.length, ['металл', 'металла', 'металлов'])}`,
        sumOf: (items) => items.reduce((acc, m) => acc + m.sumInRubles, 0)
    }
    // { key: 'bonds',  label: 'Облигации', url: '/api/bonds', ... }
];

async function loadDashboard() {
    const results = await Promise.allSettled(
        SOURCES.map(s => apiFetch(s.url).then(r => r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    );

    const assets = [];          // { key, label, count, sum, color }
    let total = 0;

    SOURCES.forEach((source, i) => {
        const r = results[i];
        if (r.status !== 'fulfilled') {
            // Раздел не загрузился — не валим всю страницу, просто пропускаем
            assets.push({ key: source.key, label: source.label, count: 0, sum: 0, extra: 0, color: COLORS[i], error: true });
            return;
        }
        const items = r.value;
        const sum = source.sumOf(items);
        const extra = source.extraOf ? source.extraOf(items) : 0;
        total += sum;
        assets.push({
            key: source.key,
            label: source.label,
            count: items.length,
            countText: source.countLabel(items),
            sum,
            extra,
            color: COLORS[i % COLORS.length]
        });
    });

    totalAssets.textContent = money.format(total);
    totalNote.textContent = total === 0
        ? 'Пока ничего не добавлено — начните с вкладов или валюты.'
        : `${assets.filter(a => a.sum > 0).length} ${plural(assets.filter(a => a.sum > 0).length, ['раздел', 'раздела', 'разделов'])} с активами`;

    renderAllocation(assets.filter(a => a.sum > 0), total);
    renderBreakdown(assets);
    const futureIncome = document.getElementById('future-income');
    const futureIncomeWrap = document.getElementById('future-income-wrap');
    const depositsAsset = assets.find(a => a.key === 'deposits');
    if (depositsAsset && depositsAsset.extra > 0) {
        futureIncome.textContent = money.format(depositsAsset.extra);
        futureIncomeWrap.hidden = false;
    } else {
        futureIncomeWrap.hidden = true;
    }
    await loadGoal(total);
}

// ---------- Диаграмма 1: разделение активов (donut) ----------

function renderAllocation(assets, total) {
    allocationChart.replaceChildren();
    allocationLegend.replaceChildren();

    if (total === 0 || assets.length === 0) {
        allocationChart.append(el('p', 'empty', 'Нет активов для диаграммы.'));
        return;
    }

    const size = 200;
    const stroke = 28;
    const radius = (size - stroke) / 2;
    const circumference = 2 * Math.PI * radius;

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
    svg.setAttribute('width', size);
    svg.setAttribute('height', size);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Разделение активов по разделам');

    // фон
    const bg = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    bg.setAttribute('cx', size / 2);
    bg.setAttribute('cy', size / 2);
    bg.setAttribute('r', radius);
    bg.setAttribute('fill', 'none');
    bg.setAttribute('stroke', 'var(--rule)');
    bg.setAttribute('stroke-width', stroke);
    svg.append(bg);

    let offset = 0;
    for (const a of assets) {
        const fraction = a.sum / total;
        const length = circumference * fraction;

        const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circle.setAttribute('cx', size / 2);
        circle.setAttribute('cy', size / 2);
        circle.setAttribute('r', radius);
        circle.setAttribute('fill', 'none');
        circle.setAttribute('stroke', a.color);
        circle.setAttribute('stroke-width', stroke);
        circle.setAttribute('stroke-dasharray', `${length} ${circumference - length}`);
        circle.setAttribute('stroke-dashoffset', -offset);
        circle.setAttribute('transform', `rotate(-90 ${size / 2} ${size / 2})`);
        svg.append(circle);

        offset += length;

        // легенда
        const li = el('li');
        const swatch = el('span', 'legend-swatch');
        swatch.style.background = a.color;
        const label = el('span', 'legend-label', a.label);
        const value = el('span', 'legend-value', `${percent.format(fraction * 100)} % · ${money.format(a.sum)}`);
        li.append(swatch, label, value);
        allocationLegend.append(li);
    }

    allocationChart.append(svg);
}

// ---------- Диаграмма 2: прогресс цели (кольцо) ----------

async function loadGoal(totalAssetsSum) {
    try {
        const response = await apiFetch('/api/goal');
        if (response.status === 404) {
            renderGoalEmpty();
            return;
        }
        if (!response.ok) {
            goalSummary.replaceChildren(el('p', 'goal-empty', `Цель не загрузилась: сервер ответил ${response.status}.`));
            return;
        }
        const goal = await response.json();
        renderGoal(goal);
    } catch {
        goalSummary.replaceChildren(el('p', 'goal-empty', 'Нет связи с сервером.'));
    }
}

function renderGoalEmpty() {
    goalSummary.replaceChildren(
        el('p', 'goal-empty', 'Цель ещё не задана. Перейдите в раздел «Цель», укажите расходы и срок — здесь появится прогресс.')
    );
    goalChart.replaceChildren(el('p', 'empty', 'Цель не задана.'));
    goalChartNote.textContent = '';
}

function renderGoal(goal) {
    // Карточка цели
    goalSummary.replaceChildren();
    const line = el('p', 'goal-line');
    line.append(
        el('span', 'goal-percent', `${percent.format(goal.progressPercent)} %`),
        document.createTextNode(` от цели ${money.format(goal.targetAmount)}`)
    );

    const filled = Math.min(goal.progressPercent, 100);
    const meter = el('div', 'meter');
    meter.setAttribute('role', 'progressbar');
    meter.setAttribute('aria-valuemin', '0');
    meter.setAttribute('aria-valuemax', '100');
    meter.setAttribute('aria-valuenow', String(filled));
    const fill = el('div', 'meter-fill');
    fill.style.width = `${filled}%`;
    meter.append(fill);

    const figures = el('dl', 'figures');
    addFigure(figures, 'Собрано', money.format(goal.currentAmount));
    addFigure(figures, 'Осталось', money.format(goal.remainingAmount));
    addFigure(figures, 'До цели', describeMonthsToGoal(goal));

    goalSummary.append(line, meter, figures);

    // Кольцо прогресса
    renderGoalRing(goal.progressPercent);
    goalChartNote.textContent = goal.monthsToGoal === 0
        ? 'Цель достигнута'
        : goal.monthsToGoal === null
            ? 'Не посчитать: вы ничего не откладываете'
            : `${goal.monthsToGoal} ${plural(goal.monthsToGoal, ['месяц', 'месяца', 'месяцев'])} при текущих накоплениях`;
}

function renderGoalRing(progressPercent) {
    goalChart.replaceChildren();

    const size = 200;
    const stroke = 24;
    const radius = (size - stroke) / 2;
    const circumference = 2 * Math.PI * radius;
    const clamped = Math.min(Math.max(progressPercent, 0), 100);
    const length = circumference * (clamped / 100);

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
    svg.setAttribute('width', size);
    svg.setAttribute('height', size);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', `Прогресс цели: ${percent.format(progressPercent)} %`);

    const bg = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    bg.setAttribute('cx', size / 2);
    bg.setAttribute('cy', size / 2);
    bg.setAttribute('r', radius);
    bg.setAttribute('fill', 'none');
    bg.setAttribute('stroke', 'var(--rule)');
    bg.setAttribute('stroke-width', stroke);
    svg.append(bg);

    const fg = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    fg.setAttribute('cx', size / 2);
    fg.setAttribute('cy', size / 2);
    fg.setAttribute('r', radius);
    fg.setAttribute('fill', 'none');
    fg.setAttribute('stroke', 'var(--stamp)');
    fg.setAttribute('stroke-width', stroke);
    fg.setAttribute('stroke-linecap', 'round');
    fg.setAttribute('stroke-dasharray', `${length} ${circumference - length}`);
    fg.setAttribute('transform', `rotate(-90 ${size / 2} ${size / 2})`);
    svg.append(fg);

    const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    text.setAttribute('x', size / 2);
    text.setAttribute('y', size / 2);
    text.setAttribute('text-anchor', 'middle');
    text.setAttribute('dominant-baseline', 'central');
    text.setAttribute('font-size', '2rem');
    text.setAttribute('font-weight', '600');
    text.setAttribute('fill', 'var(--ink)');
    text.textContent = `${percent.format(progressPercent)} %`;
    svg.append(text);

    goalChart.append(svg);
}

// ---------- Разбивка по разделам ----------

function renderBreakdown(assets) {
    breakdown.replaceChildren();

    for (const a of assets) {
        const row = el('a', 'breakdown-row');
        row.href = `/${a.key === 'deposits' ? '' : a.key + '.html'}`;
        if (a.key === 'deposits') row.href = '/deposits.html';

        const name = el('span', 'breakdown-name');
        name.append(el('span', null, a.label));
        if (a.error) {
            name.append(el('span', 'breakdown-empty', ' — не загрузилось'));
        } else if (a.count === 0) {
            name.append(el('span', 'breakdown-empty', ' — пока пусто'));
        }

        const count = el('span', 'breakdown-count', a.error ? '' : (a.countText ?? ''));
        const sum = el('span', 'breakdown-sum', money.format(a.sum));

        row.append(name, count, sum);
        breakdown.append(row);
    }
}

// ---------- Вспомогательные ----------

function describeMonthsToGoal(goal) {
    if (goal.monthsToGoal === 0) return 'Цель достигнута';
    if (goal.monthsToGoal === null) return 'Не посчитать: вы ничего не откладываете';
    return `${goal.monthsToGoal} ${plural(goal.monthsToGoal, ['месяц', 'месяца', 'месяцев'])} при текущих накоплениях`;
}

if (requireLogin()) {
    setupAccountBar();
    loadDashboard();
}
checkHealth();