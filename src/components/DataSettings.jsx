import { useRef, useState } from 'react';
import { exportState, parseImport } from '../lib/backup.js';
import { readState, writeState } from '../lib/appState.js';
import { defaultState } from '../lib/storage.js';

// Экспорт/импорт/сброс данных. Экспорт скачивает JSON-файл,
// импорт заменяет состояние данными из файла, сброс очищает всё
// (только после подтверждения).
export default function DataSettings() {
  const fileInputRef = useRef(null);
  const [message, setMessage] = useState(null);
  const [confirmingReset, setConfirmingReset] = useState(false);

  function handleExport() {
    const json = exportState(readState());
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'razryad-backup.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setMessage({ kind: 'ok', text: 'Экспорт сохранён: razryad-backup.json' });
  }

  async function handleFileChosen(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    let raw;
    try {
      raw = await file.text();
    } catch {
      setMessage({ kind: 'error', text: 'Не удалось прочитать файл' });
      return;
    }
    const result = parseImport(raw);
    if (result.error) {
      setMessage({ kind: 'error', text: result.error });
      return;
    }
    writeState(result.state);
    setMessage({ kind: 'ok', text: 'Данные импортированы' });
  }

  function handleReset() {
    writeState(defaultState());
    setMessage({ kind: 'ok', text: 'Все данные сброшены' });
  }

  return (
    <section className="data-settings" aria-label="Данные">
      <h2>Данные</h2>
      <div className="data-actions">
        <button type="button" className="button button-secondary" onClick={handleExport}>
          Экспорт JSON
        </button>
        <button
          type="button"
          className="button button-secondary"
          onClick={() => fileInputRef.current?.click()}
        >
          Импорт JSON
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          aria-label="Файл экспорта"
          hidden
          onChange={handleFileChosen}
        />
        {confirmingReset ? (
          <div className="confirm-box" role="alert">
            <span>Сбросить все данные? Это удалит столпы, шаблоны, проекты и историю.</span>
            <button type="button" className="button button-danger" onClick={handleReset}>
              Сбросить
            </button>
            <button
              type="button"
              className="button button-secondary"
              onClick={() => setConfirmingReset(false)}
            >
              Отмена
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="button button-danger"
            onClick={() => {
              setConfirmingReset(true);
              setMessage(null);
            }}
          >
            Сбросить данные
          </button>
        )}
      </div>
      {message && message.kind === 'error' && (
        <p className="form-error" role="alert">
          {message.text}
        </p>
      )}
      {message && message.kind === 'ok' && (
        <p className="placeholder" role="status">
          {message.text}
        </p>
      )}
    </section>
  );
}
