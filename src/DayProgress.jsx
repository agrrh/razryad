import { useSyncExternalStore } from 'react';
import { readState, subscribe, getSnapshot } from './lib/appState.js';
import { generateBatch } from './lib/batch.js';
import { todayString } from './lib/recurrence.js';

// v1 без логики выполнения: прогресс дня — вес и число задач сегодняшней партии.
export default function DayProgress() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const batch = generateBatch(state, todayString());
  const totalWeight = batch.reduce((sum, task) => sum + task.weight, 0);
  return (
    <div className="day-progress" aria-label="Прогресс дня">
      <span className="day-progress-label">Прогресс дня</span>
      <span className="day-progress-value">
        0 / {state.dailyBudget} · задач {batch.length}, вес {totalWeight}
      </span>
    </div>
  );
}
