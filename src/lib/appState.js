import { loadState, saveState, STORAGE_KEY } from './storage.js';

// Чтение и запись состояния приложения. UI-слой работает через эти функции:
// чтение — loadState(), изменение — updateState(patch | fn).
export function readState() {
  return loadState();
}

export function writeState(patchOrFn) {
  const current = loadState();
  const next =
    typeof patchOrFn === 'function' ? patchOrFn(current) : { ...current, ...patchOrFn };
  saveState(next);
  notify();
  return next;
}

export function setDailyBudget(budget) {
  const value = Number(budget);
  if (!Number.isInteger(value) || value < 1) return { error: 'Бюджет — целое число от 1' };
  if (value > 200) return { error: 'Бюджет не должен превышать 200' };
  writeState({ dailyBudget: value });
  return { budget: value };
}

// Минимальная подписка для useSyncExternalStore: колбэки срабатывают
// на любое изменение состояния внутри приложения.
const listeners = new Set();
let cachedRaw = null;
let cachedSnapshot = null;

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getSnapshot() {
  const raw = localStorage.getItem(STORAGE_KEY) ?? '';
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedSnapshot = loadState();
  }
  return cachedSnapshot;
}

function notify() {
  cachedRaw = null;
  cachedSnapshot = null;
  for (const listener of listeners) listener();
}
