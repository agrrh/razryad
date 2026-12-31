import { useRef, useState } from 'react';

export default function PillarForm({ onSubmit, onCancel }) {
  const inputRef = useRef(null);
  const [error, setError] = useState(null);

  function handleSubmit(event) {
    event.preventDefault();
    const title = inputRef.current.value;
    const result = onSubmit(title);
    if (result) setError(result);
  }

  return (
    <form className="inline-form" onSubmit={handleSubmit} aria-label="Новый столп" noValidate>
      <input
        ref={inputRef}
        name="title"
        placeholder="Название столпа"
        aria-label="Название столпа"
        required
      />
      <button type="submit" className="button button-secondary">
        Создать
      </button>
      <button type="button" className="button button-secondary" onClick={onCancel}>
        Отмена
      </button>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
