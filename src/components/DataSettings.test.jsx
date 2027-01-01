import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import DataSettings from './DataSettings.jsx';
import ThinkPage from '../pages/ThinkPage.jsx';
import { readState } from '../lib/appState.js';
import { defaultState } from '../lib/storage.js';

function renderSettings() {
  return render(
    <MemoryRouter>
      <DataSettings />
    </MemoryRouter>
  );
}

describe('DataSettings', () => {
  beforeEach(() => localStorage.clear());

  it('экспорт скачивает JSON с текущим состоянием', async () => {
    renderSettings();
    let blobCaptured = null;
    const originalCreate = document.createElement.bind(document);
    document.createElement = (tag) => {
      const el = originalCreate(tag);
      if (tag === 'a') {
        el.click = () => {};
      }
      return el;
    };
    const originalCreateObjectURL = URL.createObjectURL;
    URL.createObjectURL = (blob) => {
      blobCaptured = blob;
      return 'blob:test';
    };
    fireEvent.click(screen.getByRole('button', { name: 'Экспорт JSON' }));
    document.createElement = originalCreate;
    URL.createObjectURL = originalCreateObjectURL;
    expect(blobCaptured).toBeInstanceOf(Blob);
    const json = JSON.parse(await blobCaptured.text());
    expect(json.format).toBe('razryad-backup');
    expect(json.state.dailyBudget).toBe(12);
    expect(screen.getByRole('status').textContent).toContain('Экспорт сохранён');
  });

  it('импорт заменяет состояние данными из файла', async () => {
    renderSettings();
    const imported = {
      dailyBudget: 7,
      pillars: [{ id: 'p1', title: 'Из файла', templates: [] }],
      projects: [],
      dayLog: {}
    };
    const file = new File([JSON.stringify({ format: 'razryad-backup', schemaVersion: 3, state: imported })], 'b.json', { type: 'application/json' });
    fireEvent.change(screen.getByLabelText('Файл экспорта'), { target: { files: [file] } });
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('импортированы'));
    expect(readState().pillars[0].title).toBe('Из файла');
    expect(readState().dailyBudget).toBe(7);
  });

  it('показывает ошибку при чужом файле', async () => {
    renderSettings();
    const file = new File(['{}'], 'b.json', { type: 'application/json' });
    fireEvent.change(screen.getByLabelText('Файл экспорта'), { target: { files: [file] } });
    await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/экспорт/));
    expect(readState()).toEqual(defaultState());
  });

  it('сброс требует подтверждения и очищает данные', async () => {
    localStorage.setItem('razryad:state', JSON.stringify({ ...defaultState(), dailyBudget: 20 }));
    renderSettings();
    fireEvent.click(screen.getByRole('button', { name: 'Сбросить данные' }));
    expect(screen.getByRole('alert')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Отмена' }));
    expect(readState().dailyBudget).toBe(20);
    fireEvent.click(screen.getByRole('button', { name: 'Сбросить данные' }));
    fireEvent.click(screen.getByRole('button', { name: 'Сбросить' }));
    expect(readState().dailyBudget).toBe(12);
    expect(screen.getByRole('status').textContent).toContain('сброшены');
  });

  it('блок «Данные» доступен на странице «Думать»', () => {
    render(
      <MemoryRouter>
        <ThinkPage />
      </MemoryRouter>
    );
    expect(screen.getByRole('button', { name: 'Экспорт JSON' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Импорт JSON' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Сбросить данные' })).toBeTruthy();
  });
});
