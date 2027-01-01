// Экспорт/импорт всех данных приложения в JSON.
// Экспорт снимает всё состояние целиком (столпы, шаблоны, проекты, шаги,
// бюджет, dayLog с отложенными задачами) и оборачивает его в envelope
// с приложением и версией схемы. Импорт проверяет envelope и возвращает
// состояние, готовое к записи в storage; при проблемах — ошибка для UI.

import { defaultState, SCHEMA_VERSION } from './storage.js';

export const EXPORT_FORMAT = 'razryad-backup';


export function exportState(state) {
  return JSON.stringify(
    {
      format: EXPORT_FORMAT,
      schemaVersion: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      state: {
        dailyBudget: state.dailyBudget,
        pillars: state.pillars ?? [],
        projects: state.projects ?? [],
        dayLog: state.dayLog ?? {}
      }
    },
    null,
    2
  );
}

// Разбирает и валидирует JSON экспорта. Возвращает
// { state } либо { error } с текстом для пользователя.
export function parseImport(raw) {
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { error: 'Файл не является корректным JSON' };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { error: 'Файл не является корректным JSON' };
  }
  if (parsed.format !== EXPORT_FORMAT) {
    return { error: 'Файл не является экспортом Разряда' };
  }
  if (parsed.schemaVersion !== SCHEMA_VERSION) {
    return { error: `Версия схемы экспорта не поддерживается (ожидалась ${SCHEMA_VERSION})` };
  }
  const data = parsed.state;
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { error: 'В файле отсутствует состояние приложения' };
  }
  if (!Array.isArray(data.pillars) || !Array.isArray(data.projects) || typeof data.dayLog !== 'object' || data.dayLog === null || Array.isArray(data.dayLog)) {
    return { error: 'Структура состояния повреждена: нужны pillars, projects и dayLog' };
  }
  const budget = Number(data.dailyBudget);
  if (!Number.isInteger(budget) || budget < 1 || budget > 200) {
    return { error: 'Дневной бюджет в файле некорректен' };
  }
  return {
    state: {
      ...defaultState(),
      dailyBudget: budget,
      pillars: data.pillars,
      projects: data.projects,
      dayLog: data.dayLog
    }
  };
}
