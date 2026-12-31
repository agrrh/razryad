import { calcWeight } from './weight.js';
import { todayString, scheduledDates } from './recurrence.js';

function toDayString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDays(dateStr, days) {
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + days);
  return toDayString(date);
}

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
export function generateBatch(state, targetDate = todayString()) {
  const budget = state.dailyBudget ?? 12;
  const slots = [
    ...pillarSlots(state.pillars, targetDate),
    ...projectSlots(state.projects)
  ].sort((a, b) => a.round - b.round);

  const picked = [];
  const used = new Set();
  let total = 0;
  for (const slot of slots) {
    const weight = slotWeight(slot);
    if (weight === null) continue;
    const sourceId = slot.kind === 'template' ? slot.template.id : slot.step.id;
    if (used.has(sourceId)) continue;
    if (total + weight > budget) continue;
    used.add(sourceId);
    total += weight;
    picked.push(slot);
  }

  if (picked.length === 0) {
    const candidates = slots.filter((slot) => slotWeight(slot) !== null);
    candidates.sort((a, b) => slotWeight(a) - slotWeight(b));
    if (candidates.length > 0) picked.push(candidates[0]);
  }

  return picked.map(toTask);
}

// Превью завтра для «Думать»: та же генерация на завтрашний день —
// результат превью всегда совпадает с генерацией на этот день.
export function previewTomorrow(state, today = todayString()) {
  const date = addDays(today, 1);
  return { date, tasks: generateBatch(state, date) };
}

// Расчёт прогресса дня по партии (без логики выполнения): вес и число задач.
export function dayProgress(batch, budget) {
  return {
    doneWeight: 0,
    totalWeight: batch.reduce((sum, task) => sum + task.weight, 0),
    taskCount: batch.length,
    budget
  };
}
