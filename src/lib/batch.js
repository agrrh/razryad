import { calcWeight } from './weight.js';
import { todayString, scheduledDates } from './recurrence.js';
import { getDayLog, isTaskCompleted } from './done.js';
import { addDays } from './dates.js';

export { addDays };

// Статус шаблона на день targetDate (YYYY-MM-DD), с учётом даты создания шаблона:
// 'overdue' — есть пропущенный запланированный день раньше targetDate;
// 'today' — запланирован на targetDate; 'off' — не назначен на этот день.
export function templateDayStatus(template, targetDate) {
  const createdDate = template.createdDate;
  const fromDate = createdDate ?? '2000-01-01';
  const dates = scheduledDates(template.recurrence, fromDate, targetDate);
  const last = dates[dates.length - 1] ?? null;
  if (last === targetDate) return 'today';
  if (last !== null) return 'overdue';
  return 'off';
}

// Слоты столпов для дня targetDate с привязкой к кругу: круг 1 — один шаблон
// на столп (сначала просроченный, затем запланированный на день), круг 2 —
// остальные шаблоны в том же порядке. Столпы идут в порядке приоритета.
function pillarSlots(pillars, targetDate) {
  const slots = [];
  for (const pillar of pillars ?? []) {
    const overdue = [];
    const today = [];
    for (const template of pillar.templates ?? []) {
      const status = templateDayStatus(template, targetDate);
      if (status === 'overdue') overdue.push(template);
      else if (status === 'today') today.push(template);
    }
    const ordered = [...overdue, ...today];
    ordered.forEach((template, index) => {
      slots.push({ kind: 'template', pillar, template, round: index === 0 ? 1 : 2 });
    });
  }
  return slots;
}

// Слоты проектов с привязкой к кругу: круг 1 — первый шаг «ожидает» проекта,
// круг 2 — все остальные «ожидает» в исходном порядке. Проекты в порядке приоритета.
function projectSlots(projects) {
  const slots = [];
  for (const project of projects ?? []) {
    const waiting = (project.steps ?? []).filter((step) => step.status === 'wait');
    if (waiting.length > 0) {
      slots.push({ kind: 'step', project, step: waiting[0], round: 1 });
    }
    for (let index = 1; index < waiting.length; index++) {
      slots.push({ kind: 'step', project, step: waiting[index], round: 2 });
    }
  }
  return slots;
}

function slotWeight(slot) {
  const item = slot.kind === 'template' ? slot.template : slot.step;
  return calcWeight(item.complexity, item.volume);
}

function toTask(slot, index) {
  const item = slot.kind === 'template' ? slot.template : slot.step;
  return {
    id: `${slot.kind}:${item.id}`,
    sourceId: item.id,
    kind: slot.kind,
    title: item.title,
    complexity: item.complexity,
    volume: item.volume,
    weight: calcWeight(item.complexity, item.volume),
    groupTitle: slot.kind === 'template' ? slot.pillar.title : slot.project.title,
    order: index
  };
}

// Генерация партии «Делать» на день targetDate (YYYY-MM-DD), по алгоритму PRS-88:
// 1. первый круг: по одному шаблону от каждого столпа (сначала просроченные,
//    затем на сегодня), затем по одному шагу «ожидает» от каждого проекта;
// 2. второй круг: оставшиеся шаблоны столпов (в порядке приоритета), затем
//    остальные шаги проектов;
// 3. партия не превышает бюджет по weight; задача, выводящая за бюджет, не попадает.
// Если партия пуста, а кандидаты есть — берётся одна самая лёгкая (по всем
// кандидатам обоих кругов), чтобы день не был пустым.
//
// Учёт выполнения (PRS-93): задачи, отложенные на день targetDate, из партии
// этого дня исключаются; задачи, уже выполненные или пропущенные в этот день,
// в партии не участвуют повторно. Задача, отложенная на день X, появляется в
// партии дня X + 1.
export function generateBatch(state, targetDate = todayString()) {
  // Отложенные на этот день не показываются сегодня; они появятся в партии
  // следующего дня (targetDate + 1) и здесь не учитываются.
  const basic = pickBatch(state, targetDate);
  const extra = pickExtra(state, targetDate, basic);
  return [...basic, ...extra].map((task, index) => ({ ...task, order: index }));
}

function slotSourceId(slot) {
  return slot.kind === 'template' ? slot.template.id : slot.step.id;
}

function orderedSlots(state, targetDate) {
  return [
    ...pillarSlots(state.pillars, targetDate),
    ...projectSlots(state.projects)
  ].sort((a, b) => a.round - b.round);
}

// Основная партия: слоты в порядке кругов/приоритета, без записей extra.
// Исключает выполненные, пропущенные и отложенные на этот день задачи.
// При наличии записей дня партия фиксируется frozen-списком дня: задачи,
// не попавшие в первую генерацию дня, в видимую партию не подтягиваются —
// они доступны только через «Ещё» (правило «Ещё только после полного
// выполнения текущей партии»).
export function pickBatch(state, targetDate) {
  const budget = state.dailyBudget ?? 12;
  const log = getDayLog(state, targetDate);
  const excludedIds = new Set([
    ...(log.completed ?? []),
    ...(log.skipped ?? []),
    ...(log.deferred ?? [])
  ]);
  const frozen = hasDayRecords(log) ? new Set(frozenDayBatch(state, targetDate)) : null;

  const picked = [];
  const used = new Set();
  let total = 0;
  for (const slot of orderedSlots(state, targetDate)) {
    const weight = slotWeight(slot);
    if (weight === null) continue;
    const sourceId = slotSourceId(slot);
    if (used.has(sourceId)) continue;
    if (excludedIds.has(sourceId)) continue;
    if (frozen !== null && !frozen.has(sourceId)) continue;
    if (total + weight > budget) continue;
    used.add(sourceId);
    total += weight;
    picked.push(slot);
  }

  if (picked.length === 0 && frozen === null) {
    const candidates = orderedSlots(state, targetDate).filter(
      (slot) => slotWeight(slot) !== null && !excludedIds.has(slotSourceId(slot))
    );
    candidates.sort((a, b) => slotWeight(a) - slotWeight(b));
    if (candidates.length > 0) picked.push(candidates[0]);
  }

  return picked.map((slot, index) => ({ ...toTask(slot, index), extra: false }));
}

// Есть ли записи дня (выполнено/пропущено/отложено/добавлено).
function hasDayRecords(log) {
  return (
    (log.completed ?? []).length > 0 ||
    (log.skipped ?? []).length > 0 ||
    (log.deferred ?? []).length > 0 ||
    (log.extra ?? []).length > 0
  );
}

// Задача для отображения в второй партии «Ещё»: слот, не попавший в основную
// партию и не исключённый записями дня. Возвращает пустой массив, если
// записей extra нет.
export function pickExtra(state, targetDate, batch) {
  const log = getDayLog(state, targetDate);
  const excludedIds = new Set([
    ...(log.completed ?? []),
    ...(log.deferred ?? [])
  ]);
  const taken = new Set(batch.map((task) => task.sourceId));
  return (log.extra ?? [])
    .filter((sourceId) => !excludedIds.has(sourceId) && !taken.has(sourceId))
    .map((sourceId) => {
      const slot = orderedSlots(state, targetDate).find((item) => slotSourceId(item) === sourceId);
      if (!slot) return null;
      return { ...toTask(slot, 0), extra: true };
    })
    .filter(Boolean);
}

// Превью завтра для «Думать»: та же генерация на завтрашний день —
// результат превью всегда совпадает с генерацией на этот день.
export function previewTomorrow(state, today = todayString()) {
  const date = addDays(today, 1);
  return { date, tasks: generateBatch(state, date) };
}

// Расчёт прогресса дня: выполненный weight (по записям дня — включая задачи,
// уже исчезнувшие из партии), общий вес партии и число задач.
export function dayProgress(state, date, batch, budget) {
  const log = getDayLog(state, date);
  const completed = new Set(log.completed ?? []);
  const weights = new Map();
  for (const task of batch) weights.set(task.sourceId, task.weight);
  // Задачи, выполненные и исчезнувшие из партии, берём по слотам дня.
  const slots = [
    ...pillarSlots(state.pillars, date),
    ...projectSlots(state.projects)
  ];
  for (const slot of slots) {
    const sourceId = slotSourceId(slot);
    if (completed.has(sourceId) && !weights.has(sourceId)) {
      weights.set(sourceId, slotWeight(slot));
    }
  }
  let doneWeight = 0;
  for (const [sourceId, weight] of weights) {
    if (completed.has(sourceId)) doneWeight += weight;
  }
  return {
    doneWeight,
    totalWeight: batch.reduce((sum, task) => sum + task.weight, 0),
    taskCount: batch.length,
    budget
  };
}

// Партия дня выполнена полностью. Правило «Ещё только после полного
// выполнения партии»: партия дня фиксируется при первой генерации (список
// sourceId задач, помещающихся в бюджет). «Ещё» становится доступным, когда
// каждая задача фиксированной партии закрыта записями дня
// (выполнена/пропущена/отложена). Перегенерация остатка не подтягивает
// новые задачи в правило.
export function isDayBatchCompleted(state, date) {
  const log = getDayLog(state, date);
  const frozen = frozenDayBatch(state, date);
  if (frozen.length === 0) return false;
  return frozen.every(
    (sourceId) =>
      (log.completed ?? []).includes(sourceId) ||
      (log.skipped ?? []).includes(sourceId) ||
      (log.deferred ?? []).includes(sourceId)
  );
}

// Фиксированная партия дня: список sourceId задач первой генерации дня
// (генерация по пустым записям дня). Именно она не меняется в течение дня.
export function frozenDayBatch(state, date) {
  const frozenState = {
    ...state,
    dayLog: { ...state.dayLog, [date]: { completed: [], skipped: [], deferred: [], extra: [] } }
  };
  return pickBatch(frozenState, date).map((task) => task.sourceId);
}
