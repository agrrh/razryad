import { useState } from 'react';
import { validateTemplate } from '../lib/pillars.js';

const WEEKDAY_OPTIONS = [
  { value: 1, label: 'Пн' },
  { value: 2, label: 'Вт' },
  { value: 3, label: 'Ср' },
  { value: 4, label: 'Чт' },
  { value: 5, label: 'Пт' },
  { value: 6, label: 'Сб' },
  { value: 0, label: 'Вс' }
];

function LevelSelect({ label, name, value, onChange }) {
  return (
    <label>
      {label}
      <select name={name} value={value} onChange={onChange}>
        <option value={1}>1</option>
        <option value={2}>2</option>
        <option value={3}>3</option>
      </select>
    </label>
  );
}

export default function TemplateForm({ onSubmit, onCancel }) {
  const [title, setTitle] = useState('');
  const [complexity, setComplexity] = useState(1);
  const [volume, setVolume] = useState(1);
  const [type, setType] = useState('daily');
  const [weekdays, setWeekdays] = useState([]);
  const [everyDays, setEveryDays] = useState('');
  const [monthDay, setMonthDay] = useState('');
  const [error, setError] = useState(null);

  function toggleWeekday(day) {
    setWeekdays((current) =>
      current.includes(day) ? current.filter((d) => d !== day) : [...current, day]
    );
  }

  function handleSubmit(event) {
    event.preventDefault();
    const recurrence =
      type === 'weekly'
        ? { type, weekdays }
        : type === 'everyN'
          ? { type, everyDays: Number(everyDays) }
          : type === 'monthly'
            ? { type, monthDay: Number(monthDay) }
            : { type };
    const form = { title, complexity: Number(complexity), volume: Number(volume), recurrence };
    const validationError = validateTemplate(form);
    if (validationError) {
      setError(validationError);
      return;
    }
    const result = onSubmit(form);
    if (result) setError(result);
  }

  return (
    <form className="inline-form template-form" onSubmit={handleSubmit} aria-label="Новый шаблон" noValidate>
      <label>
        Название
        <input
          name="title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Название шаблона"
          aria-label="Название шаблона"
          required
        />
      </label>
      <div className="form-row">
        <LevelSelect
          label="Complexity"
          name="complexity"
          value={complexity}
          onChange={(event) => setComplexity(event.target.value)}
        />
        <LevelSelect
          label="Volume"
          name="volume"
          value={volume}
          onChange={(event) => setVolume(event.target.value)}
        />
      </div>
      <label>
        Периодичность
        <select
          name="recurrenceType"
          value={type}
          onChange={(event) => setType(event.target.value)}
          aria-label="Периодичность"
        >
          <option value="daily">Ежедневно</option>
          <option value="weekly">Дни недели</option>
          <option value="everyN">Раз в N дней</option>
          <option value="monthly">Ежемесячно</option>
        </select>
      </label>
      {type === 'weekly' && (
        <div className="weekday-picker" role="group" aria-label="Дни недели">
          {WEEKDAY_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              className={`weekday-chip${weekdays.includes(option.value) ? ' active' : ''}`}
              aria-pressed={weekdays.includes(option.value)}
              onClick={() => toggleWeekday(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
      {type === 'everyN' && (
        <label>
          Раз в N дней
          <input
            type="number"
            name="everyDays"
            min={1}
            step={1}
            value={everyDays}
            onChange={(event) => setEveryDays(event.target.value)}
            aria-label="Интервал в днях"
            required
          />
        </label>
      )}
      {type === 'monthly' && (
        <label>
          День месяца
          <input
            type="number"
            name="monthDay"
            min={1}
            max={31}
            step={1}
            value={monthDay}
            onChange={(event) => setMonthDay(event.target.value)}
            aria-label="День месяца"
            required
          />
        </label>
      )}
      <div className="form-actions">
        <button type="submit" className="button button-secondary">
          Создать шаблон
        </button>
        <button type="button" className="button button-secondary" onClick={onCancel}>
          Отмена
        </button>
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
