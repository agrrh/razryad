export default function BatchList({ tasks, emptyText, listLabel = 'Партия задач' }) {
  if (tasks.length === 0) {
    return <p className="placeholder">{emptyText}</p>;
  }
  return (
    <ul className="batch-list" aria-label={listLabel}>
      {tasks.map((task) => (
        <li key={task.id} className="batch-item">
          <div className="batch-info">
            <span className="batch-title">{task.title}</span>
            <span className="batch-meta">
              {task.groupTitle} · weight {task.weight}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
