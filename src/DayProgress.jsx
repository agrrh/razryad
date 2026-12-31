import { useSyncExternalStore } from 'react';
import { readState, subscribe, getSnapshot } from './lib/appState.js';
import { generateBatch, dayProgress } from './lib/batch.js';
import { todayString } from './lib/recurrence.js';
import { baseTasks } from './lib/done.js';

// Прогресс дня: выполненный weight / бюджет дня и число задач.
// Виден в обоих разделах, навигация его не прячет.
export default function DayProgress() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const today = todayString();
  const batch = baseTasks(generateBatch(state, today));
  const progress = dayProgress(state, today, batch, state.dailyBudget);
  return (
    <div className="day-progress" aria-label="Прогресс дня">
      <span className="day-progress-label">Прогресс дня</span>
      <span className="day-progress-value">
        {progress.doneWeight} / {progress.budget} · задач {progress.taskCount}
      </span>
    </div>
  );
}
