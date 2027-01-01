import { useSyncExternalStore, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { subscribe, getSnapshot, writeState, readState } from '../lib/appState.js';
import { generateBatch, dayProgress, isDayBatchCompleted, ensureDayBatch } from '../lib/batch.js';
import { todayString } from '../lib/recurrence.js';
import {
  markCompleted,
  deferTask,
  skipTask,
  addExtra,
  baseTasks,
  extraCandidates,
  moreLimit,
  batchWeight
} from '../lib/done.js';
import DoTaskList from '../components/DoTaskList.jsx';
import BudgetSettings from '../components/BudgetSettings.jsx';

export default function DoPage() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const today = todayString();
  // Фиксация партии дня при первой генерации/действии: список сохраняется
  // в состояние и дальше не пересчитывается из текущего статуса задач.
  useEffect(() => {
    const current = readState();
    const next = ensureDayBatch(current, today);
    if (next !== current) writeState(next);
  }, [state, today]);
  const batch = generateBatch(state, today);
  const basic = baseTasks(batch);
  const extras = batch.filter((task) => task.extra);
  const progress = dayProgress(state, today, basic, state.dailyBudget);
  // Правило «Ещё»: вся партия, сгенерированная днём, выполнена полностью.
  // Сверка идёт с замороженной генерацией дня, поэтому очистка видимой
  // партии после выполнения не скрывает доступность «Ещё», а перегенерация
  // не подтягивает новые задачи в проверку.
  const fullyCompleted = isDayBatchCompleted(state, today);
  const { dayCap } = moreLimit(state.dailyBudget);
  const dayWeight = batchWeight(batch);
  const [showExtra, setShowExtra] = useState(false);

  const candidates = showExtra ? extraCandidates(state, today, basic).tasks : [];
  const extraRemaining = Math.max(0, Math.min(moreLimit(state.dailyBudget).extraCap, dayCap - dayWeight));

  function handleDone(task) {
    writeState((current) => markCompleted(current, today, task.sourceId));
  }

  function handleDefer(task) {
    writeState((current) => deferTask(current, today, task.sourceId));
  }

  function handleSkip(task) {
    writeState((current) => skipTask(current, today, task.sourceId));
  }

  function handleMore() {
    setShowExtra(true);
  }

  function handleAddExtra(task) {
    writeState((current) => addExtra(current, today, task.sourceId));
  }

  const emptyDay = batch.length === 0;
  // Партия может быть пуста, потому что всё выполнено: в этом случае
  // показываем «Ещё», а не пустой день.
  const showEmptyDay = emptyDay && !fullyCompleted;

  return (
    <section className="page" aria-label="Делать">
      <h2>Делать</h2>
      <p className="day-summary" aria-label="Прогресс выполнения">
        {`Выполнено ${progress.doneWeight} / ${progress.budget} · вес партии ${progress.totalWeight} · задач ${progress.taskCount}`}
      </p>
      {showEmptyDay ? (
        <div className="empty-day" role="status">
          <p className="placeholder">
            Сегодня генерировать нечего: шаблоны не назначены, шагов «ожидает» нет.
          </p>
          <Link to="/dumat" className="button">
            Перейти в «Думать»
          </Link>
        </div>
      ) : (
        <>
          {basic.length > 0 && (
            <DoTaskList
              tasks={basic}
              date={today}
              state={state}
              onDone={handleDone}
              onDefer={handleDefer}
              onSkip={handleSkip}
              emptyText=""
            />
          )}
          {extras.length > 0 && (
            <DoTaskList
              tasks={extras}
              date={today}
              state={state}
              onDone={handleDone}
              onDefer={handleDefer}
              onSkip={handleSkip}
              emptyText=""
              listLabel="Задачи второй партии"
            />
          )}
          {fullyCompleted && !showExtra && (
            <button type="button" className="button button-secondary" onClick={handleMore}>
              Ещё
            </button>
          )}
          {showExtra && (
            <div className="extra-section" aria-label="Вторая партия">
              <p className="day-summary">
                {`Ещё: доступно ${extraRemaining} weight`}
              </p>
              {candidates.length === 0 ? (
                <p className="placeholder">Других задач на сегодня нет — лимит исчерпан или всё выполнено.</p>
              ) : (
                <ul className="batch-list" aria-label="Дополнительные задачи">
                  {candidates.map((task) => (
                    <li key={task.id} className="batch-item">
                      <div className="batch-info">
                        <span className="batch-title">{task.title}</span>
                        <span className="batch-meta">
                          {task.groupTitle} · weight {task.weight}
                        </span>
                      </div>
                      <div className="batch-actions">
                        <button
                          type="button"
                          className="button"
                          aria-label={`Добавить «${task.title}»`}
                          onClick={() => handleAddExtra(task)}
                        >
                          Добавить
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </>
      )}
      <BudgetSettings budget={state.dailyBudget} />
      <Link to="/dumat" className="nav-item nav-item-inline">
        Перейти в «Думать»
      </Link>
    </section>
  );
}
