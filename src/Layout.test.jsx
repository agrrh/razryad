import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import App from './App.jsx';

function renderApp(initialPath = '/delat') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <App />
    </MemoryRouter>
  );
}

beforeEach(() => localStorage.clear());

describe('Layout: шапка и переключатель режимов', () => {
  it('слева логотип RAZRYAD, справа переключатель с kbd W', () => {
    renderApp();
    expect(screen.getByText('RAZRYAD')).toBeTruthy();
    const switcher = screen.getByRole('navigation', { name: 'Переключатель режимов' });
    expect(within(switcher).getByRole('link', { name: 'Делать' })).toBeTruthy();
    expect(within(switcher).getByRole('link', { name: 'Думать' })).toBeTruthy();
    const kbd = switcher.querySelector('kbd');
    expect(kbd.textContent).toBe('W');
  });

  it('активный режим подсвечен (focused)', async () => {
    const user = userEvent.setup();
    renderApp('/delat');
    const switcher = screen.getByRole('navigation', { name: 'Переключатель режимов' });
    expect(within(switcher).getByRole('link', { name: 'Делать' }).className).toContain('mode-button-active');
    await user.click(within(switcher).getByRole('link', { name: 'Думать' }));
    expect(within(switcher).getByRole('link', { name: 'Думать' }).className).toContain('mode-button-active');
    expect(within(switcher).getByRole('link', { name: 'Делать' }).className).not.toContain('mode-button-active');
  });

  it('клавиша W переключает «Делать» ↔ «Думать»', async () => {
    const user = userEvent.setup();
    renderApp('/delat');
    fireEvent.keyDown(window, { key: 'w' });
    expect(screen.getByRole('heading', { level: 2, name: 'Думать' })).toBeTruthy();
    fireEvent.keyDown(window, { key: 'W' });
    expect(screen.getByRole('heading', { level: 2, name: 'Делать' })).toBeTruthy();
    await user.click(screen.getByRole('link', { name: 'Думать' }));
    fireEvent.keyDown(window, { key: 'w' });
    expect(screen.getByRole('heading', { level: 2, name: 'Делать' })).toBeTruthy();
  });

  it('W не срабатывает при вводе в поля', () => {
    renderApp('/delat');
    const input = screen.getByLabelText('Дневной бюджет');
    fireEvent.keyDown(input, { key: 'w' });
    expect(screen.getByRole('heading', { level: 2, name: 'Делать' })).toBeTruthy();
  });

  it('W с модификаторами (Ctrl/Cmd) не переключает', () => {
    renderApp('/delat');
    fireEvent.keyDown(window, { key: 'w', ctrlKey: true });
    expect(screen.getByRole('heading', { level: 2, name: 'Делать' })).toBeTruthy();
    fireEvent.keyDown(window, { key: 'w', metaKey: true });
    expect(screen.getByRole('heading', { level: 2, name: 'Делать' })).toBeTruthy();
  });

  it('нижней навигации и подвала нет', () => {
    renderApp();
    expect(screen.queryByRole('navigation', { name: 'Основная навигация' })).toBeNull();
    expect(document.querySelector('footer')).toBeNull();
  });

  it('прогресс дня виден в обоих режимах', async () => {
    const user = userEvent.setup();
    renderApp('/delat');
    expect(screen.getByLabelText('Прогресс дня')).toBeTruthy();
    await user.click(screen.getByRole('link', { name: 'Думать' }));
    expect(screen.getByLabelText('Прогресс дня')).toBeTruthy();
  });

  it('W работает на странице столпа: переключает в «Делать»', () => {
    localStorage.setItem(
      'razryad:state',
      JSON.stringify({ schemaVersion: 3, dailyBudget: 12, pillars: [{ id: 'p1', title: 'Столп', templates: [] }], projects: [], dayLog: {} })
    );
    renderApp('/dumat/pillar/p1');
    expect(screen.getByRole('heading', { level: 2, name: 'Столп' })).toBeTruthy();
    fireEvent.keyDown(window, { key: 'w' });
    expect(screen.getByRole('heading', { level: 2, name: 'Делать' })).toBeTruthy();
  });
});
