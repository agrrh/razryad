import { useEffect } from 'react';

// Модалка задачи «Делать»: название, источник (столп/проект), weight и
// оценка; действия — выполнить, отложить, пропустить, закрыть.
// Закрытие: Esc или клик по фону.
export default function TaskModal({ task, date, done, skipped, onDone, onDefer, onSkip, onClose }) {
  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const disabled = done || skipped;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={`Задача «${task.title}»`}
        onClick={(event) => event.stopPropagation()}
      >
        <h3 className="modal-title">{task.title}</h3>
        <p className="modal-meta">
          {task.groupTitle} · weight {task.weight} · c{task.complexity} · v{task.volume}
          {task.extra ? ' · вторая партия' : ''}
        </p>
        {done && <p className="batch-state">Выполнено</p>}
        {skipped && <p className="batch-state">Пропущено</p>}
        <div className="modal-actions">
          <button
            type="button"
            className="button"
            aria-label={`Выполнить «${task.title}»`}
            disabled={disabled}
            onClick={() => {
              onDone(task);
              onClose();
            }}
          >
            Выполнить
          </button>
          <button
            type="button"
            className="button button-secondary"
            aria-label={`Отложить «${task.title}» на завтра`}
            disabled={disabled}
            onClick={() => {
              onDefer(task);
              onClose();
            }}
          >
            Отложить
          </button>
          <button
            type="button"
            className="button button-secondary"
            aria-label={`Пропустить «${task.title}»`}
            disabled={disabled}
            onClick={() => {
              onSkip(task);
              onClose();
            }}
          >
            Пропустить
          </button>
          <button type="button" className="button button-secondary" onClick={onClose}>
            Закрыть
          </button>
        </div>
      </div>
    </div>
  );
}
