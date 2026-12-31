import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import DoPage from './DoPage.jsx';
import App from '../App.jsx';
import { STORAGE_KEY } from '../lib/storage.js';

function renderPage() {
  return render(
    <MemoryRouter>
      <DoPage />
    </MemoryRouter>
  );
}

function setState(partial) {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ schemaVersion: 2, dailyBudget: 12, pillars: [], projects: [], ...partial })
  );
}

beforeEach(() => localStorage.clear());

describe('DoPage: партия «Делать»', () => {
  it('пустое состояние вместо падений', () => {
    renderPage();
    expect(screen.getByText(/генерировать нечего/i)).toBeTruthy();
  });

  it('показывает сегодняшнюю партию по алгоритму: столпы раньше проектов', async () => {
    setState({
      dailyBudget: 50,
      pillars: [
        {
          id: 'p1',
          title: 'Здоровье',
          templates: [
            {
              id: 't1',
              title: 'Зарядка',
              complexity: 1,
              volume: 1,
              recurrence: { type: 'daily' },
              createdDate: '2026-01-01'
            }
          ]
        }
      ],
      projects: [
        {
          id: 'pr1',
          title: 'Ремонт',
          steps: [{ id: 's1', title: 'Замер', complexity: 1, volume: 1, status: 'wait' }]
        }
      ]
    });
    renderPage();
    const list = screen.getByLabelText('Партия задач');
    const titles = within(list).getAllByRole('listitem').map((li) => li.textContent);
    expect(titles[0]).toContain('Зарядка');
    expect(titles[1]).toContain('Замер');
    expect(screen.getByText(/вес партии 2 \/ бюджет 50/)).toBeTruthy();
  });

  it('партия не превышает бюджет по weight', () => {
    setState({
      dailyBudget: 4,
      pillars: [
        {
          id: 'p1',
          title: 'Столп',
          templates: [
            { id: 't1', title: 'тяжёлый', complexity: 3, volume: 3, recurrence: { type: 'daily' }, createdDate: '2026-01-01' },
            { id: 't2', title: 'лёгкий', complexity: 1, volume: 1, recurrence: { type: 'daily' }, createdDate: '2026-01-01' }
          ]
        }
      ]
    });
    renderPage();
    const list = screen.getByLabelText('Партия задач');
    expect(within(list).getByText('лёгкий')).toBeTruthy();
    expect(within(list).queryByText('тяжёлый')).toBeNull();
  });

  it('бюджет меняется и сохраняется, прогресс дня обновляется', async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <MemoryRouter initialEntries={['/delat']}>
        <App />
      </MemoryRouter>
    );
    const budgetInput = screen.getByLabelText('Дневной бюджет');
    await user.clear(budgetInput);
    await user.type(budgetInput, '20');
    await user.click(screen.getByRole('button', { name: 'Сохранить бюджет' }));

    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    expect(stored.dailyBudget).toBe(20);
    expect(screen.getByText(/бюджет 20/)).toBeTruthy();
    const progress = screen.getByLabelText('Прогресс дня');
    expect(progress.textContent).toContain('/ 20');

    unmount();
    render(
      <MemoryRouter initialEntries={['/delat']}>
        <App />
      </MemoryRouter>
    );
    expect(screen.getByLabelText('Дневной бюджет').value).toBe('20');
  });

  it('невалидный бюджет отклоняется', async () => {
    const user = userEvent.setup();
    renderPage();
    const budgetInput = screen.getByLabelText('Дневной бюджет');
    await user.clear(budgetInput);
    await user.type(budgetInput, '0');
    await user.click(screen.getByRole('button', { name: 'Сохранить бюджет' }));
    expect(screen.getByRole('alert').textContent).toMatch(/целое число/i);
  });
});
