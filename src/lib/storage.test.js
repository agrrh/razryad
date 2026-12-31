import { describe, it, expect, beforeEach } from 'vitest';
import { loadState, saveState, defaultState, STORAGE_KEY, SCHEMA_VERSION } from './storage.js';

describe('storage', () => {
  beforeEach(() => localStorage.clear());

  it('возвращает состояние по умолчанию при пустом хранилище', () => {
    expect(loadState()).toEqual(defaultState());
  });

  it('сохраняет и читает состояние', () => {
    const state = { schemaVersion: SCHEMA_VERSION, dailyBudget: 10 };
    saveState(state);
    expect(loadState()).toEqual(state);
  });

  it('сбрасывает состояние при несовместимой версии схемы', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ schemaVersion: 99 }));
    expect(loadState()).toEqual(defaultState());
  });

  it('сбрасывает состояние при повреждённом JSON', () => {
    localStorage.setItem(STORAGE_KEY, '{not json');
    expect(loadState()).toEqual(defaultState());
  });
});
