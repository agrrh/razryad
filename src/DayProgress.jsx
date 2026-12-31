const DAILY_BUDGET_DEFAULT = 12;

export default function DayProgress() {
  return (
    <div className="day-progress" aria-label="Прогресс дня">
      <span className="day-progress-label">Прогресс дня</span>
      <span className="day-progress-value">0 / {DAILY_BUDGET_DEFAULT}</span>
    </div>
  );
}
