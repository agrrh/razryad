import { useState } from 'react';
import { setDailyBudget } from '../lib/appState.js';

export default function BudgetSettings({ budget, onChange }) {
  const [value, setValue] = useState(String(budget));
  const [error, setError] = useState(null);

  function handleSubmit(event) {
    event.preventDefault();
    const result = setDailyBudget(value);
    if (result.error) {
      setError(result.error);
      return;
    }
    setError(null);
    if (onChange) onChange(result.budget);
  }

  return (
    <form
      className="inline-form budget-form"
      onSubmit={handleSubmit}
      aria-label="Настройка бюджета дня"
      noValidate
    >
      <label>
        Дневной бюджет (weight)
        <input
          type="number"
          name="budget"
          min="1"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          aria-label="Дневной бюджет"
        />
      </label>
      <button type="submit" className="button button-secondary">
        Сохранить бюджет
      </button>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
