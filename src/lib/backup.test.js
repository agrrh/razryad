import { describe, it, expect, beforeEach } from 'vitest';
import { exportState, parseImport, EXPORT_FORMAT } from './backup.js';
import { defaultState, loadState, saveState } from './storage.js';
import { writeState, readState } from './appState.js';

const sampleState = {
  ...defaultState(),
  dailyBudget: 10,
  pillars: [
    {
      id: 'p1',
      title: 'Столп 1',
      templates: [
        { id: 't1', title: 'Уборка', complexity: 2, volume: 1, recurrence: { type: 'daily' } }
      ]
    }
  ],
  projects: [
    {
      id: 'pr1',
      title: 'Проект 1',
      steps: [{ id: 's1', title: 'Шаг 1', complexity: 1, volume: 1, status: 'wait' }]
    }
  ],
  dayLog: {
    '2027-01-01': { batch: ['t1'], completed: [], deferred: ['s1'], skipped: [], extra: [] }
  }
};

describe('backup: export/import', () => {
  beforeEach(() => localStorage.clear());

  it('экспорт → импорт без записи возвращает то же состояние', () => {
    const json = exportState(sampleState);
    const result = parseImport(json);
    expect(result.error).toBeUndefined();
    expect(result.state).toEqual({
      schemaVersion: defaultState().schemaVersion,
      dailyBudget: 10,
      pillars: sampleState.pillars,
      projects: sampleState.projects,
      dayLog: sampleState.dayLog
    });
  });

  it('экспорт → сброс → импорт восстанавливает данные без потерь', () => {
    writeState(sampleState);
    const json = exportState(readState());
    // сброс
    localStorage.clear();
    expect(loadState()).toEqual(defaultState());
    // импорт
    const result = parseImport(json);
    saveState(result.state);
    expect(loadState()).toEqual({ ...sampleState });
  });

  it('экспорт содержит данные столпов, шаблонов, проектов, шагов, бюджета и отложенных', () => {
    const parsed = JSON.parse(exportState(sampleState));
    expect(parsed.format).toBe(EXPORT_FORMAT);
    expect(parsed.state.pillars[0].templates).toHaveLength(1);
    expect(parsed.state.projects[0].steps).toHaveLength(1);
    expect(parsed.state.dailyBudget).toBe(10);
    expect(parsed.state.dayLog['2027-01-01'].deferred).toEqual(['s1']);
  });

  it('отклоняет не-JSON', () => {
    expect(parseImport('{not json').error).toMatch(/JSON/);
  });

  it('отклоняет чужой формат', () => {
    expect(parseImport(JSON.stringify({ format: 'other', state: {} })).error).toMatch(/экспорт/);
  });

  it('отклоняет файл другой версии схемы', () => {
    const json = JSON.stringify({ format: EXPORT_FORMAT, schemaVersion: 999, state: {} });
    expect(parseImport(json).error).toMatch(/Версия схемы/);
  });

  it('отклоняет повреждённое состояние', () => {
    const json = JSON.stringify({ format: EXPORT_FORMAT, schemaVersion: defaultState().schemaVersion, state: { pillars: 'no' } });
    expect(parseImport(json).error).toMatch(/Структура/);
  });

  it('отклоняет некорректный бюджет', () => {
    const json = JSON.stringify({
      format: EXPORT_FORMAT,
      schemaVersion: defaultState().schemaVersion,
      state: { dailyBudget: -5, pillars: [], projects: [], dayLog: {} }
    });
    expect(parseImport(json).error).toMatch(/бюджет/i);
  });
});
