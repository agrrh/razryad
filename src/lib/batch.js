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

// Кандидаты из столпов для дня targetDate: столпы в порядке приоритета,
// внутри столпа сначала просроченные, затем запланированные на день.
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
    slots.push(...[...overdue, ...today].map((template) => ({ kind: 'template', pillar, template })));
  }
  return slots;
}

// Кандидаты из проектов: один шаг «ожидает» на проект в порядке приоритета.
function projectSlots(projects) {
  return (projects ?? [])
    .map((project) => ({
      kind: 'step',
      project,
      step: (project.steps ?? []).find((step) => step.status === 'wait') ?? null
    }))
    .filter((slot) => slot.step);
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
// 1. по одному шаблону от каждого столпа (сначала просроченные, затем на сегодня);
// 2. затем по одному шагу «ожидает» от каждого проекта в порядке приоритета;
// 3. если бюджет не исчерпан — второй круг: дополнительные слоты столпов, затем шаги проектов;
// 4. партия не превышает бюджет по weight; задача, выводящая за бюджет, не попадает.
// Если партия пуста, а кандидаты есть — берётся одна самая лёгкая, чтобы день не был пустым.
export function generateBatch(state, targetDate = todayString(), { allowSingle = true } = {}) {
  const budget = state.dailyBudget ?? 12;
  const firstRound = [...pillarSlots(state.pillars, targetDate), ...projectSlots(state.projects)];
  const takenFirst = new Set(firstRound.map((slot) => (slot.kind === 'template' ? slot.template.id : slot.step.id)));
  const secondRound = [
    ...pillarSlots(state.pillars, targetDate).filter((slot) => !takenFirst.has(slot.template.id)),
    ...projectSlots(state.projects).filter((slot) => !takenFirst.has(slot.step.id))
  ];

  const picked = [];
  const used = new Set();
  let total = 0;
  for (const slot of [...firstRound, ...secondRound]) {
    const weight = slotWeight(slot);
    if (weight === null) continue;
    const sourceId = slot.kind === 'template' ? slot.template.id : slot.step.id;
    if (used.has(sourceId)) continue;
    if (total + weight > budget) continue;
    used.add(sourceId);
    total += weight;
    picked.push(slot);
  }

  if (allowSingle && picked.length === 0) {
    const candidates = firstRound.filter((slot) => slotWeight(slot) !== null);
    candidates.sort((a, b) => slotWeight(a) - slotWeight(b));
    if (candidates.length > 0) picked.push(candidates[0]);
  }

  return picked.map(toTask);
}

// Превью завтра для «Думать»: партия на завтрашний день.
// Правило «одна задача при пустой партии» здесь не применяется —
// превью показывает реальное расписание, а не гарантия непустого дня.
export function previewTomorrow(state, today = todayString()) {
  const date = addDays(today, 1);
  return { date, tasks: generateBatch(state, date, { allowSingle: false }) };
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
