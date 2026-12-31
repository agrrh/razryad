import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ThinkPage from '../pages/ThinkPage.jsx';

beforeEach(() => localStorage.clear());

function renderPage() {
  return render(
    <MemoryRouter>
      <ThinkPage />
    </MemoryRouter>
  );
}

function seedTomorrowState() {
  // Завтра — назначенный день: ежедневный шаблон и шаг «ожидает».
  localStorage.setItem(
    'razryad:state',
    JSON.stringify({
      schemaVersion: 2,
      dailyBudget: 12,
      pillars: [
        {
          id: 'p1',
          title: 'Здоровье',
          templates: [
            { id: 't1', title: 'Витамины', complexity: 1, volume: 1, recurrence: { type: 'daily' }, createdDate: '2026-01-01' }
          ]
        }
      ],
      projects: [
        {
          id: 'pr1',
          title: 'Отпуск',
          steps: [{ id: 's1', title: 'Билеты', complexity: 1, volume: 2, status: 'wait' }]
        }
      ]
    })
  );
}

describe('TomorrowPreview в «Думать»', () => {
  it('показывает превью завтра: шаблоны и шаги по порядку', () => {
    seedTomorrowState();
    renderPage();
    const list = screen.getByLabelText('Превью на завтра');
    expect(list.textContent).toContain('Витамины');
    expect(list.textContent).toContain('Билеты');
    expect(list.textContent.indexOf('Витамины')).toBeLessThan(list.textContent.indexOf('Билеты'));
  });

  it('шаг не «ожидает» не попадает в превью', () => {
    seedTomorrowState();
    const state = JSON.parse(localStorage.getItem('razryad:state'));
    state.projects[0].steps[0].status = 'done';
    localStorage.setItem('razryad:state', JSON.stringify(state));
    renderPage();
    const list = screen.getByLabelText('Превью на завтра');
    expect(list.textContent).toContain('Витамины');
    expect(list.textContent).not.toContain('Билеты');
  });

  it('пустое превью — явный текст, а не пустой экран', () => {
    renderPage();
    expect(screen.getByText(/завтра генерировать нечего/i)).toBeTruthy();
  });
});
