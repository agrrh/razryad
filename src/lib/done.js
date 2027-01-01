import { calcWeight } from './weight.js';

// Выполнение «Делать» для дня targetDate (YYYY-MM-DD).
// Записи по дням хранятся в state.dayLog[date]; все id — это sourceId задачи
// (id шаблона или шага проекта), по nim generateBatch сопоставляет записи дня
// с кандидатами:
//   completed — задачи, отмеченные выполненными;
//   deferred — задачи, отложенные на завтра (не показываются сегодня,
//              появляются в партии targetDate + 1);
//   skipped — задачи, пропущенные (для проектов шаг уходит в «сделан»,
//             остальные шаги не блокируются);
//   extra — задачи второй партии, добавленные кнопкой «Ещё».

export function getDayLog(state, date) {
  return state.dayLog?.[date] ?? { completed: [], deferred: [], skipped: [], extra: [] };
}

export function isTaskCompleted(state, date, sourceId) {
  return getDayLog(state, date).completed.includes(sourceId);
}

export function isTaskDeferredToday(state, date, sourceId) {
  return getDayLog(state, date).deferred.includes(sourceId);
}

export function isTaskSkipped(state, date, sourceId) {
  return getDayLog(state, date).skipped.includes(sourceId);
}

// Отметить выполненной: записывается день выполнения. Выполненный шаг
// проекта переводится в состояние «сделан», чтобы завтра он не возвращался
// в партию (как и при пропуске).
export function markCompleted(state, date, sourceId) {
  if (isTaskCompleted(state, date, sourceId)) return state;
  const log = getDayLog(state, date);
  return {
    ...state,
    dayLog: { ...state.dayLog, [date]: { ...log, completed: [...log.completed, sourceId] } },
    projects: state.projects.map((project) => ({
      ...project,
      steps: project.steps.map((step) =>
        step.id === sourceId && step.status === 'wait' ? { ...step, status: 'done' } : step
      )
    }))
  };
}

// Отложить на завтра: убирается из сегодняшней партии, появляется завтра.
export function deferTask(state, date, sourceId) {
  if (isTaskDeferredToday(state, date, sourceId)) return state;
  const log = getDayLog(state, date);
  return {
    ...state,
    dayLog: { ...state.dayLog, [date]: { ...log, deferred: [...log.deferred, sourceId] } }
  };
}

// Пропустить: не выполняет и не блокирует остальные шаги проекта.
// Пропущенный шаг проекта переводится в состояние «сделан» (без выполнения),
// остальные шаги проекта остаются доступными.
export function skipTask(state, date, sourceId) {
  if (isTaskSkipped(state, date, sourceId)) return state;
  const log = getDayLog(state, date);
  return {
    ...state,
    dayLog: { ...state.dayLog, [date]: { ...log, skipped: [...log.skipped, sourceId] } },
    projects: state.projects.map((project) => ({
      ...project,
      steps: project.steps.map((step) =>
        step.id === sourceId && step.status === 'wait' ? { ...step, status: 'done' } : step
      )
    }))
  };
}

// Добавить задачу второй партии (кнопка «Ещё»).
export function addExtra(state, date, sourceId) {
  const log = getDayLog(state, date);
  if (log.extra.includes(sourceId)) return state;
  return {
    ...state,
    dayLog: { ...state.dayLog, [date]: { ...log, extra: [...log.extra, sourceId] } }
  };
}

// Базовая партия — задачи первой генерации дня без добавленных «Ещё».
// Используется для правила «Ещё только после полного выполнения партии».
export function baseTasks(batch) {
  return batch.filter((task) => !task.extra);
}

// Суммарный weight задач.
export function batchWeight(batch) {
  return batch.reduce((sum, task) => sum + task.weight, 0);
}

// Лимит «Ещё»: вторая партия не больше дневного бюджета,
// суммарный потолок дня — 2× бюджет.
export function moreLimit(dailyBudget) {
  const budget = dailyBudget ?? 12;
  return { extraCap: budget, dayCap: budget * 2 };
}

// Кандидаты для второй партии «Ещё»: слоты, не попавшие в основную партию,
// с суммарным весом не больше дневного бюджета и в пределах потолка дня 2× бюджет.
// Возвращает { remaining, tasks }.
export function extraCandidates(state, date, batch) {
  const { dayCap, extraCap } = moreLimit(state.dailyBudget);
  const used = batchWeight(batch);
  const remaining = Math.max(0, Math.min(extraCap, dayCap - used));
  const slots = allSlots(state, date);
  const taken = new Set(batch.map((task) => task.sourceId));
  const log = getDayLog(state, date);
  // Отложенные на этот день задачи остаются доступны для «Ещё» — они не
  // выполнены и не пропущены, просто ушли из сегодняшней партии.
  // Задачи, уже показанные в основной партии (даже выполненные), не
  // становятся кандидатами второй партии.
  const excluded = new Set([
    ...(log.completed ?? []),
    ...(log.skipped ?? []),
    ...taken
  ]);
  const allowed = [];
  let sum = 0;
  for (const slot of slots) {
    const sourceId = slot.kind === 'template' ? slot.template.id : slot.step.id;
    if (excluded.has(sourceId)) continue;
    const weight = slotWeight(slot);
    if (weight === null || sum + weight > remaining) continue;
    sum += weight;
    allowed.push({
      id: `${slot.kind}:${sourceId}`,
      sourceId,
      kind: slot.kind,
      title: slot.kind === 'template' ? slot.template.title : slot.step.title,
      weight,
      groupTitle: slot.kind === 'template' ? slot.pillar.title : slot.project.title,
      extra: true
    });
  }
  return { remaining, tasks: allowed };
}

function allSlots(state, date) {
  return [...pillarSlotsFor(state, date), ...projectSlotsFor(state)];
}

function pillarSlotsFor(state, date) {
  const slots = [];
  for (const pillar of state.pillars ?? []) {
    for (const template of pillar.templates ?? []) {
      slots.push({ kind: 'template', pillar, template, round: 2 });
    }
  }
  return slots;
}

function projectSlotsFor(state) {
  const slots = [];
  for (const project of state.projects ?? []) {
    for (const step of project.steps ?? []) {
      if (step.status !== 'wait') continue;
      slots.push({ kind: 'step', project, step, round: 2 });
    }
  }
  return slots;
}

function slotWeight(slot) {
  const item = slot.kind === 'template' ? slot.template : slot.step;
  return item.complexity !== undefined && item.volume !== undefined
    ? calcWeight(item.complexity, item.volume)
    : null;
}


// «Ещё» доступно только после полного выполнения текущей партии.
// Пропущенные и отложенные задачи партию не блокируют.
export function isBatchFullyCompleted(state, date, basicBatch) {
  if (basicBatch.length === 0) return false;
  const active = basicBatch.filter(
    (task) => !isTaskSkipped(state, date, task.sourceId) && !isTaskDeferredToday(state, date, task.sourceId)
  );
  if (active.length === 0) return false;
  return active.every((task) => isTaskCompleted(state, date, task.sourceId));
}
