const STORAGE_KEY = 'razryad:state';
const SCHEMA_VERSION = 1;

export const defaultState = () => ({
  schemaVersion: SCHEMA_VERSION,
  dailyBudget: 12,
  pillars: []
});

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    if (parsed?.schemaVersion !== SCHEMA_VERSION) return defaultState();
    return parsed;
  } catch {
    return defaultState();
  }
}

export function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export { STORAGE_KEY, SCHEMA_VERSION };
