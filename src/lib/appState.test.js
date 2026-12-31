import { describe, it, expect, beforeEach } from 'vitest';
import { readState, writeState, setDailyBudget } from './appState.js';
import { defaultState, STORAGE_KEY } from './storage.js';

beforeEach(() => localStorage.clear());

describe('appState', () => {
  it('readState отдаёт состояние по умолчанию', () => {
    expect(readState()).toEqual(defaultState());
  });

  it('writeState сохраняет изменение через patch', () => {
    writeState({ dailyBudget: 20 });
    expect(readState().dailyBudget).toBe(20);
  });

  it('writeState сохраняет изменение через функцию', () => {
    writeState((current) => ({ ...current, dailyBudget: current.dailyBudget + 3 }));
    expect(readState().dailyBudget).toBe(15);
  });

  it('setDailyBudget сохраняет валидный бюджет и отклоняет невалидный', () => {
    expect(setDailyBudget(10)).toEqual({ budget: 10 });
    expect(setDailyBudget(0).error).toBeTruthy();
    expect(setDailyBudget(2.5).error).toBeTruthy();
    expect(readState().dailyBudget).toBe(10);
  });

  it('состояние переживает перезагрузку страницы', () => {
    setDailyBudget(18);
    const raw = localStorage.getItem(STORAGE_KEY);
    expect(JSON.parse(raw).dailyBudget).toBe(18);
    expect(readState().dailyBudget).toBe(18);
  });
});
