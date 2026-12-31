import { useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { subscribe, getSnapshot } from '../lib/appState.js';
import { generateBatch, dayProgress } from '../lib/batch.js';
import { todayString } from '../lib/recurrence.js';
import BatchList from '../components/BatchList.jsx';
import BudgetSettings from '../components/BudgetSettings.jsx';

export default function DoPage() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const today = todayString();
  const batch = generateBatch(state, today);
  const progress = dayProgress(batch, state.dailyBudget);

  return (
    <section className="page" aria-label="Делать">
      <h2>Делать</h2>
      <p className="day-summary">
        {`Партия: ${progress.taskCount} ${
          progress.taskCount === 1 ? 'задача' : progress.taskCount < 5 ? 'задачи' : 'задач'
        } · вес партии ${progress.totalWeight} / бюджет ${progress.budget}`}
      </p>
      <BatchList
        tasks={batch}
        emptyText="Сегодня генерировать нечего: шаблоны не назначены, шагов «ожидает» нет."
      />
      <BudgetSettings budget={state.dailyBudget} />
      <Link to="/dumat" className="nav-item nav-item-inline">
        Перейти в «Думать»
      </Link>
    </section>
  );
}
