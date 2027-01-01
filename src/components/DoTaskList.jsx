import { useState } from 'react';
import { isTaskCompleted, isTaskSkipped } from '../lib/done.js';
import TaskModal from './TaskModal.jsx';

// Список задач «Делать»: строка = checkbox (выполнить), кликабельное
// описание (открывает модалку задачи) и кнопка «Отложить». «Пропустить»
// живёт в модалке. Отложенная задача не показывается в партии этого дня;
// пропущенная отображается как пропущенная.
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
  const [modalTaskId, setModalTaskId] = useState(null);
  const modalTask = tasks.find((task) => task.id === modalTaskId) ?? null;

  if (tasks.length === 0) {
    return <p className="placeholder">{emptyText}</p>;
  }
  return (
    <>
      <ul className="batch-list" aria-label={listLabel}>
        {tasks.map((task) => {
          const done = isTaskCompleted(state, date, task.sourceId);
          const skipped = isTaskSkipped(state, date, task.sourceId);
          return (
            <li
              key={task.id}
              className={`batch-item${done ? ' batch-item-done' : ''}${skipped ? ' batch-item-skipped' : ''}`}
            >
              <input
                type="checkbox"
                className="task-checkbox"
                checked={done}
                disabled={done || skipped}
                aria-label={`Выполнить «${task.title}»`}
                onChange={() => onDone(task)}
              />
              <button
                type="button"
                className="batch-description"
                aria-label={`Открыть задачу «${task.title}»`}
                onClick={() => setModalTaskId(task.id)}
              >
                <span className="batch-title">{task.title}</span>
                <span className="batch-meta">
                  {task.groupTitle} · weight {task.weight}
                  {task.extra ? ' · ещё' : ''}
                </span>
              </button>
              <button
                type="button"
                className="button button-secondary defer-button"
                aria-label={`Отложить «${task.title}» на завтра`}
                disabled={done || skipped}
                onClick={() => onDefer(task)}
              >
                Отложить
              </button>
              {done && <span className="batch-state">Выполнено</span>}
              {skipped && <span className="batch-state">Пропущено</span>}
            </li>
          );
        })}
      </ul>
      {modalTask && (
        <TaskModal
          task={modalTask}
          date={date}
          done={isTaskCompleted(state, date, modalTask.sourceId)}
          skipped={isTaskSkipped(state, date, modalTask.sourceId)}
          onDone={onDone}
          onDefer={onDefer}
          onSkip={onSkip}
          onClose={() => setModalTaskId(null)}
        />
      )}
    </>
  );
}
