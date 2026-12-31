import { describe, it, expect } from 'vitest';
import { generateBatch } from './batch.js';
import {
  getDayLog,
  markCompleted,
  deferTask,
  skipTask,
  addExtra,
  isTaskCompleted,
  isTaskSkipped,
  isTaskDeferredToday,
  baseTasks,
  batchWeight,
  moreLimit,
  isBatchFullyCompleted,
  extraCandidates
} from './done.js';

function makeState(overrides = {}) {
  return {
    schemaVersion: 3,
    dailyBudget: 5,
    pillars: [
      {
        id: 'p1',
        title: 'Столп',
        templates: [
          { id: 't1', title: 'А', complexity: 1, volume: 1, recurrence: { type: 'daily' }, createdDate: '2026-12-01' },
          { id: 't2', title: 'Б', complexity: 1, volume: 1, recurrence: { type: 'daily' }, createdDate: '2026-12-01' },
          { id: 't3', title: 'В', complexity: 1, volume: 1, recurrence: { type: 'daily' }, createdDate: '2026-12-01' }
        ]
      }
    ],
    projects: [
      {
        id: 'pr1',
        title: 'Проект',
        steps: [
          { id: 's1', title: 'Шаг 1', complexity: 1, volume: 1, status: 'wait' },
          { id: 's2', title: 'Шаг 2', complexity: 1, volume: 1, status: 'wait' }
        ]
      }
    ],
    dayLog: {},
    ...overrides
  };
}

const DATE = '2026-12-31';
const TOMORROW = '2027-01-01';

describe('markCompleted / отложенные / пропуск', () => {
  it('выполненная задача больше не участвует в генерации этого дня', () => {
    const state = markCompleted(makeState(), DATE, 't1');
    expect(isTaskCompleted(state, DATE, 't1')).toBe(true);
    expect(generateBatch(state, DATE).map((t) => t.sourceId)).not.toContain('t1');
  });

  it('отложенная задача не появляется сегодня и появляется завтра', () => {
    const state = deferTask(makeState(), DATE, 't1');
    expect(isTaskDeferredToday(state, DATE, 't1')).toBe(true);
    const today = generateBatch(state, DATE).map((t) => t.sourceId);
    expect(today).not.toContain('t1');
    const tomorrow = generateBatch(state, TOMORROW).map((t) => t.sourceId);
    expect(tomorrow).toContain('t1');
  });

  it('пропущенный шаг не блокирует остальные шаги проекта', () => {
    const state = skipTask(makeState(), DATE, 's1');
    expect(isTaskSkipped(state, DATE, 's1')).toBe(true);
    // Шаг переведён в «сделан», остальные шаги «ожидает» и доступны.
    expect(state.projects[0].steps[0].status).toBe('done');
    expect(state.projects[0].steps[1].status).toBe('wait');
    expect(generateBatch(state, DATE).map((t) => t.sourceId)).toContain('s2');
  });

  it('пропуск не переходит в «Думать» и не выполняет задачу', () => {
    const state = skipTask(makeState(), DATE, 's1');
    expect(isTaskCompleted(state, DATE, 's1')).toBe(false);
  });

  it('повторное выполнение/откладка/пропуск идемпотентны', () => {
    let state = makeState();
    state = markCompleted(state, DATE, 't1');
    state = markCompleted(state, DATE, 't1');
    expect(getDayLog(state, DATE).completed).toEqual(['t1']);
    state = deferTask(state, DATE, 't2');
    state = deferTask(state, DATE, 't2');
    expect(getDayLog(state, DATE).deferred).toEqual(['t2']);
    state = skipTask(state, DATE, 't3');
    state = skipTask(state, DATE, 't3');
    expect(getDayLog(state, DATE).skipped).toEqual(['t3']);
  });
});

function biggerState(overrides = {}) {
  // Бюджет 3: в основную партию попадают А (1) и Шаг 1 (1) — второй круг
  // (Б, В, Шаг 2) в партию не влезает и становится кандидатом «Ещё».
  return makeState({
    dailyBudget: 3,
    ...overrides
  });
}

describe('кнопка «Ещё»', () => {
  it('недоступна, пока партия выполнена не полностью', () => {
    const state = makeState();
    const basic = baseTasks(generateBatch(state, DATE));
    expect(isBatchFullyCompleted(state, DATE, basic)).toBe(false);
    const partial = markCompleted(state, DATE, 't1');
    expect(isBatchFullyCompleted(partial, DATE, basic)).toBe(false);
  });

  it('доступна после полного выполнения партии', () => {
    const state0 = makeState();
    const basic = baseTasks(generateBatch(state0, DATE));
    let state = state0;
    for (const task of basic) state = markCompleted(state, DATE, task.sourceId);
    expect(isBatchFullyCompleted(state, DATE, basic)).toBe(true);
  });

  it('пропущенная задача не блокирует «Ещё»', () => {
    const state0 = makeState();
    const basic = baseTasks(generateBatch(state0, DATE));
    let state = state0;
    for (const task of basic) {
      if (task.sourceId === 's2') state = skipTask(state, DATE, task.sourceId);
      else state = markCompleted(state, DATE, task.sourceId);
    }
    expect(isBatchFullyCompleted(state, DATE, basic)).toBe(true);
  });

  it('отложенная задача не блокирует «Ещё» (ушла на завтра)', () => {
    const state0 = biggerState();
    const basic = baseTasks(generateBatch(state0, DATE));
    let state = state0;
    for (const task of basic) {
      if (task.sourceId === 't1') state = deferTask(state, DATE, task.sourceId);
      else state = markCompleted(state, DATE, task.sourceId);
    }
    expect(isBatchFullyCompleted(state, DATE, basic)).toBe(true);
  });

  it('вторая партия не превышает дневной бюджет, потолок дня — 2× бюджет', () => {
    const { extraCap, dayCap } = moreLimit(5);
    expect(extraCap).toBe(5);
    expect(dayCap).toBe(10);
  });

  it('кандидаты «Ещё» — задачи, не попавшие в основную партию, в пределах лимита', () => {
    const state = makeState();
    const batch = generateBatch(state, DATE);
    const { tasks } = extraCandidates(state, DATE, batch);
    const taken = new Set(batch.map((t) => t.sourceId));
    for (const task of tasks) expect(taken.has(task.sourceId)).toBe(false);
    expect(batchWeight(tasks)).toBeLessThanOrEqual(5);
  });

  it('добавленная «Ещё» задача появляется в партии дня', () => {
    const state0 = biggerState();
    const batch = generateBatch(state0, DATE);
    const { tasks } = extraCandidates(state0, DATE, batch);
    const first = tasks[0];
    const state = addExtra(state0, DATE, first.sourceId);
    const withExtra = generateBatch(state, DATE);
    expect(withExtra.map((t) => t.sourceId)).toContain(first.sourceId);
    expect(withExtra.find((t) => t.sourceId === first.sourceId).extra).toBe(true);
  });

  it('добавленная «Ещё» задача не превышает потолок дня 2× бюджет', () => {
    // Бюджет 5: основная партия 5 (три задачи по 1 + два шага по 1 = 5),
    // потолок 10. Добавим «Ещё» и проверим суммарный вес.
    const state0 = makeState();
    const batch = generateBatch(state0, DATE);
    expect(batchWeight(batch)).toBeLessThanOrEqual(5);
    let state = state0;
    for (const task of baseTasks(batch)) state = markCompleted(state, DATE, task.sourceId);
    const { tasks } = extraCandidates(state, DATE, batch);
    for (const task of tasks) state = addExtra(state, DATE, task.sourceId);
    const total = batchWeight(generateBatch(state, DATE));
    expect(total).toBeLessThanOrEqual(10);
  });
});
