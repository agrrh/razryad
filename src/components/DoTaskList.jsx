import { isTaskCompleted, isTaskSkipped } from '../lib/done.js';

// Список задач «Делать» с действиями: выполнить, отложить, пропустить.
// Отложенная задача не показывается в партии этого дня; пропущенная —
// отображается как пропущенная.
export default function DoTaskList({
  tasks,
  date,
  state,
  onDone,
  onDefer,
  onSkip,
  emptyText,
  listLabel = 'Партия задач'
}) {
  if (tasks.length === 0) {
    return <p className="placeholder">{emptyText}</p>;
  }
  return (
    <ul className="batch-list" aria-label={listLabel}>
      {tasks.map((task) => {
        const done = isTaskCompleted(state, date, task.sourceId);
        const skipped = isTaskSkipped(state, date, task.sourceId);
        return (
          <li key={task.id} className={`batch-item${done ? ' batch-item-done' : ''}${skipped ? ' batch-item-skipped' : ''}`}>
            <div className="batch-info">
              <span className="batch-title">{task.title}</span>
              <span className="batch-meta">
                {task.groupTitle} · weight {task.weight}
                {task.extra ? ' · ещё' : ''}
              </span>
            </div>
            <div className="batch-actions">
              <button
                type="button"
                className="button"
                aria-label={`Выполнить «${task.title}»`}
                disabled={done || skipped}
                onClick={() => onDone(task)}
              >
                Готово
              </button>
              <button
                type="button"
                className="button button-secondary"
                aria-label={`Отложить «${task.title}» на завтра`}
                disabled={done || skipped}
                onClick={() => onDefer(task)}
              >
                Завтра
              </button>
              <button
                type="button"
                className="button button-secondary"
                aria-label={`Пропустить «${task.title}»`}
                disabled={done || skipped}
                onClick={() => onSkip(task)}
              >
                Пропустить
              </button>
            </div>
            {done && <span className="batch-state">Выполнено</span>}
            {skipped && <span className="batch-state">Пропущено</span>}
          </li>
        );
      })}
    </ul>
  );
}
