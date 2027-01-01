import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import DoPage from './DoPage.jsx';
import { generateBatch, addDays } from '../lib/batch.js';
import { todayString } from '../lib/recurrence.js';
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
    JSON.stringify({ schemaVersion: 3, dailyBudget: 12, pillars: [], projects: [], ...partial })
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
    expect(screen.getByText(/Выполнено 0 \/ 50 · вес партии 2/)).toBeTruthy();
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
    expect(screen.getByText(/Выполнено 0 \/ 20/)).toBeTruthy();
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

describe('DoPage: выполнение «Делать»', () => {
  function seed(user, setup) {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ schemaVersion: 3, dailyBudget: 12, pillars: [], projects: [], ...setup })
    );
  }

  it('отметка выполненной: задача исчезает из партии, прогресс растёт', async () => {
    const user = userEvent.setup();
    seed(user, {
      pillars: [
        {
          id: 'p1',
          title: 'Здоровье',
          templates: [
            { id: 't1', title: 'Зарядка', complexity: 1, volume: 1, recurrence: { type: 'daily' }, createdDate: '2026-01-01' },
            { id: 't2', title: 'Вода', complexity: 1, volume: 1, recurrence: { type: 'daily' }, createdDate: '2026-01-01' }
          ]
        }
      ]
    });
    const { unmount } = renderPage();
    expect(screen.getByText('Зарядка')).toBeTruthy();
    await user.click(screen.getByRole('checkbox', { name: 'Выполнить «Зарядка»' }));
    expect(screen.queryByText('Зарядка')).toBeNull();
    expect(screen.getByText('Вода')).toBeTruthy();
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    const date = Object.keys(stored.dayLog)[0];
    expect(stored.dayLog[date].completed).toContain('t1');
    unmount();
    renderPage();
    expect(screen.getByText(/Выполнено 1 \/ 12/)).toBeTruthy();
  });

  it('отложенная задача не появляется сегодня и появляется завтра', async () => {
    const user = userEvent.setup();
    seed(user, {
      pillars: [
        {
          id: 'p1',
          title: 'Столп',
          templates: [
            { id: 't1', title: 'Завтрашняя', complexity: 1, volume: 1, recurrence: { type: 'daily' }, createdDate: '2026-01-01' },
            { id: 't2', title: 'Сегодняшняя', complexity: 1, volume: 1, recurrence: { type: 'daily' }, createdDate: '2026-01-01' }
          ]
        }
      ]
    });
    const { unmount } = renderPage();
    await user.click(screen.getByRole('button', { name: 'Отложить «Завтрашняя» на завтра' }));
    expect(screen.queryByText('Завтрашняя')).toBeNull();
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    const today = Object.keys(stored.dayLog)[0];
    expect(stored.dayLog[today].deferred).toContain('t1');
    unmount();

    // «Завтра» — имитируем следующий день через подмену todayString невозможно;
    // проверим, что запись есть и задача уйдёт из сегодняшней партии.
    // Генерация на завтра выполняется в превью «Думать» — там же проверим.
    render(
      <MemoryRouter initialEntries={['/dumat']}>
        <App />
      </MemoryRouter>
    );
    const preview = screen.getByLabelText('Превью на завтра');
    expect(preview.textContent).toContain('Завтрашняя');
  });

  it('пропуск: задача не выполняется и не блокирует остальные шаги', async () => {
    const user = userEvent.setup();
    seed(user, {
      projects: [
        {
          id: 'pr1',
          title: 'Проект',
          steps: [
            { id: 's1', title: 'Шаг 1', complexity: 1, volume: 1, status: 'wait' },
            { id: 's2', title: 'Шаг 2', complexity: 1, volume: 1, status: 'wait' }
          ]
        }
      ]
    });
    const { unmount } = renderPage();
    expect(screen.getByText('Шаг 1')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Открыть задачу «Шаг 1»' }));
    await user.click(screen.getByRole('button', { name: 'Пропустить «Шаг 1»' }));;
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    expect(stored.projects[0].steps[0].status).toBe('done');
    expect(stored.projects[0].steps[1].status).toBe('wait');
    // Пропущенный шаг больше не «ожидает»: в партии его нет, следующий доступен.
    expect(screen.queryByText('Шаг 1')).toBeNull();
    expect(screen.getByText('Шаг 2')).toBeTruthy();
    unmount();
    renderPage();
    expect(screen.getByText('Шаг 2')).toBeTruthy();
  });

  it('«Ещё» недоступно до полного выполнения партии и появляется после', async () => {
    const user = userEvent.setup();
    seed(user, {
      dailyBudget: 1,
      pillars: [
        {
          id: 'p1',
          title: 'Столп',
          templates: [
            { id: 't1', title: 'Лёгкая', complexity: 1, volume: 1, recurrence: { type: 'daily' }, createdDate: '2026-01-01' },
            { id: 't2', title: 'Вторая', complexity: 1, volume: 1, recurrence: { type: 'daily' }, createdDate: '2026-01-01' }
          ]
        }
      ]
    });
    renderPage();
    expect(screen.queryByRole('button', { name: 'Ещё' })).toBeNull();
    // Регрессия (major 3): партия дня фиксируется при первой генерации,
    // поэтому «Ещё» появляется только после полного выполнения зафиксированной
    // партии дня, а не раньше.
    await user.click(screen.getByRole('checkbox', { name: 'Выполнить «Лёгкая»' }));
    expect(screen.getByRole('button', { name: 'Ещё' })).toBeTruthy();
  });

  it('регрессия 1: выполненный шаг проекта уходит в done и не возвращается завтра', async () => {
    const user = userEvent.setup();
    seed(user, {
      projects: [
        {
          id: 'pr1',
          title: 'Проект',
          steps: [{ id: 's1', title: 'Шаг 1', complexity: 1, volume: 1, status: 'wait' }]
        }
      ]
    });
    renderPage();
    await user.click(screen.getByRole('checkbox', { name: 'Выполнить «Шаг 1»' }));
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    expect(stored.projects[0].steps[0].status).toBe('done');
    // Завтра шаг не появляется в партии: статус «сделан» исключает его из генерации.
    const today = todayString();
    const tomorrow = generateBatch(stored, addDays(today, 1));
    expect(tomorrow.map((t) => t.sourceId)).not.toContain('s1');
  });

  it('регрессия 2: добавленная через «Ещё» задача отображается с действиями', async () => {
    const user = userEvent.setup();
    // Бюджет 2: в первую партию попадает «Лёгкая» (1) и «Средняя» (1);
    // «Дополнительная» (1) — кандидат второй партии.
    seed(user, {
      dailyBudget: 2,
      pillars: [
        {
          id: 'p1',
          title: 'Столп',
          templates: [
            { id: 't1', title: 'Лёгкая', complexity: 1, volume: 1, recurrence: { type: 'daily' }, createdDate: '2026-01-01' },
            { id: 't2', title: 'Средняя', complexity: 1, volume: 1, recurrence: { type: 'daily' }, createdDate: '2026-01-01' },
            { id: 't3', title: 'Дополнительная', complexity: 1, volume: 1, recurrence: { type: 'daily' }, createdDate: '2026-01-01' }
          ]
        }
      ]
    });
    renderPage();
    await user.click(screen.getByRole('checkbox', { name: 'Выполнить «Лёгкая»' }));
    await user.click(screen.getByRole('checkbox', { name: 'Выполнить «Средняя»' }));
    await user.click(screen.getByRole('button', { name: 'Ещё' }));
    await user.click(screen.getByRole('button', { name: 'Добавить «Дополнительная»' }));
    // Добавленная задача видна как задача второй партии с действиями.
    const extras = screen.getByLabelText('Задачи второй партии');
    expect(within(extras).getByText('Дополнительная')).toBeTruthy();
    expect(within(extras).getByRole('checkbox', { name: 'Выполнить «Дополнительная»' })).toBeTruthy();
    expect(within(extras).getByRole('button', { name: 'Отложить «Дополнительная» на завтра' })).toBeTruthy();
    await user.click(within(extras).getByRole('button', { name: 'Открыть задачу «Дополнительная»' }));
    expect(screen.getByRole('button', { name: 'Пропустить «Дополнительная»' })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Закрыть' }));
    // Действие выполняется: запись дня обновляется.
    await user.click(within(extras).getByRole('checkbox', { name: 'Выполнить «Дополнительная»' }));
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    const date = Object.keys(stored.dayLog)[0];
    expect(stored.dayLog[date].completed).toContain('t3');
  });

  it('регрессия 3: партия из шагов проекта фиксирована на весь день', async () => {
    const user = userEvent.setup();
    // Бюджет 1: в первую партию дня попадает только «Шаг 1» проекта
    // («Шаг 2» в бюджет не влезает). После выполнения «Шаг 1» перегенерация
    // не должна подтягивать «Шаг 2»: партия дня фиксирована, прогресс
    // показывает выполненное, «Ещё» появляется после её полного закрытия.
    seed(user, {
      dailyBudget: 1,
      projects: [
        {
          id: 'pr1',
          title: 'Проект',
          steps: [
            { id: 's1', title: 'Шаг 1', complexity: 1, volume: 1, status: 'wait' },
            { id: 's2', title: 'Шаг 2', complexity: 1, volume: 1, status: 'wait' }
          ]
        }
      ]
    });
    renderPage();
    expect(screen.getByText('Шаг 1')).toBeTruthy();
    await user.click(screen.getByRole('checkbox', { name: 'Выполнить «Шаг 1»' }));
    // «Шаг 2» не подтягивается: он не входил в фиксированную партию дня.
    expect(screen.queryByText('Шаг 2')).toBeNull();
    // Прогресс считает выполненный шаг.
    expect(screen.getByLabelText('Прогресс выполнения').textContent).toContain('Выполнено 1 / 1');
    // Фиксированная партия дня закрыта — «Ещё» доступна.
    expect(screen.getByRole('button', { name: 'Ещё' })).toBeTruthy();
  });

  it('регрессия 4: отложенная задача не предлагается в «Ещё» сегодня', async () => {
    const user = userEvent.setup();
    // Бюджет 1: партия — «Лёгкая»; «Средняя» не влезает и была бы кандидатом.
    seed(user, {
      dailyBudget: 1,
      pillars: [
        {
          id: 'p1',
          title: 'Столп',
          templates: [
            { id: 't1', title: 'Лёгкая', complexity: 1, volume: 1, recurrence: { type: 'daily' }, createdDate: '2026-01-01' },
            { id: 't2', title: 'Средняя', complexity: 1, volume: 1, recurrence: { type: 'daily' }, createdDate: '2026-01-01' }
          ]
        }
      ]
    });
    const { unmount } = renderPage();
    await user.click(screen.getByRole('button', { name: 'Отложить «Лёгкая» на завтра' }));
    expect(screen.getByRole('button', { name: 'Ещё' })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Ещё' }));
    // Отложенная задача сегодня не предлагается — она появится завтра.
    expect(screen.queryByRole('button', { name: 'Добавить «Лёгкая»' })).toBeNull();
    unmount();
    // Завтра отложенная задача снова в партии.
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        schemaVersion: 3,
        dailyBudget: 1,
        pillars: [
          {
            id: 'p1',
            title: 'Столп',
            templates: [
              { id: 't1', title: 'Лёгкая', complexity: 1, volume: 1, recurrence: { type: 'daily' }, createdDate: '2026-01-01' },
              { id: 't2', title: 'Средняя', complexity: 1, volume: 1, recurrence: { type: 'daily' }, createdDate: '2026-01-01' }
            ]
          }
        ],
        dayLog: { [todayString()]: { completed: [], deferred: ['t1'], skipped: [], extra: [] } }
      })
    );
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    const tomorrow = generateBatch(stored, addDays(todayString(), 1));
    expect(tomorrow.map((t) => t.sourceId)).toContain('t1');
  });

  it('пустой день: явное состояние с переходом в «Думать»', async () => {
    renderPage();
    const status = screen.getByRole('status');
    expect(status.textContent).toMatch(/генерировать нечего/i);
    const links = screen.getAllByRole('link', { name: 'Перейти в «Думать»' });
    expect(links.length).toBeGreaterThan(0);
    expect(links[0].getAttribute('href')).toBe('/dumat');
  });
});

describe('DoTaskList: модалка задачи', () => {
  function seedModal(setup) {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ schemaVersion: 3, dailyBudget: 12, pillars: [], projects: [], dayLog: {}, ...setup })
    );
  }

  it('клик по описанию открывает модалку с деталями', async () => {
    const user = userEvent.setup();
    seedModal({
      pillars: [
        {
          id: 'p1',
          title: 'Здоровье',
          templates: [
            { id: 't1', title: 'Зарядка', complexity: 2, volume: 1, recurrence: { type: 'daily' }, createdDate: '2026-01-01' }
          ]
        }
      ]
    });
    renderPage();
    await user.click(screen.getByRole('button', { name: 'Открыть задачу «Зарядка»' }));
    const modal = screen.getByRole('dialog', { name: 'Задача «Зарядка»' });
    expect(modal.textContent).toContain('Здоровье');
    expect(modal.textContent).toContain('weight');
    expect(within(modal).getByRole('button', { name: 'Выполнить «Зарядка»' })).toBeTruthy();
    expect(within(modal).getByRole('button', { name: 'Отложить «Зарядка» на завтра' })).toBeTruthy();
    expect(within(modal).getByRole('button', { name: 'Пропустить «Зарядка»' })).toBeTruthy();
  });

  it('Esc и клик по фону закрывают модалку', async () => {
    const user = userEvent.setup();
    seedModal({
      pillars: [
        {
          id: 'p1',
          title: 'Столп',
          templates: [
            { id: 't1', title: 'Задача', complexity: 1, volume: 1, recurrence: { type: 'daily' }, createdDate: '2026-01-01' }
          ]
        }
      ]
    });
    renderPage();
    await user.click(screen.getByRole('button', { name: 'Открыть задачу «Задача»' }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Открыть задачу «Задача»' }));
    await user.click(screen.getByRole('dialog').parentElement);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('действие из модалки выполняется и модалка закрывается', async () => {
    const user = userEvent.setup();
    seedModal({
      pillars: [
        {
          id: 'p1',
          title: 'Столп',
          templates: [
            { id: 't1', title: 'Зарядка', complexity: 1, volume: 1, recurrence: { type: 'daily' }, createdDate: '2026-01-01' },
            { id: 't2', title: 'Вода', complexity: 1, volume: 1, recurrence: { type: 'daily' }, createdDate: '2026-01-01' }
          ]
        }
      ]
    });
    renderPage();
    await user.click(screen.getByRole('button', { name: 'Открыть задачу «Зарядка»' }));
    await user.click(screen.getByRole('button', { name: 'Выполнить «Зарядка»' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByText('Зарядка')).toBeNull();
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    expect(Object.keys(stored.dayLog)[0] && stored.dayLog[Object.keys(stored.dayLog)[0]].completed).toContain('t1');
  });

  it('пропуск из модалки помечает задачу пропущенной', async () => {
    const user = userEvent.setup();
    seedModal({
      projects: [
        { id: 'pr1', title: 'Проект', steps: [{ id: 's1', title: 'Шаг 1', complexity: 1, volume: 1, status: 'wait' }] }
      ]
    });
    renderPage();
    await user.click(screen.getByRole('button', { name: 'Открыть задачу «Шаг 1»' }));
    await user.click(screen.getByRole('button', { name: 'Пропустить «Шаг 1»' }));
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    expect(stored.projects[0].steps[0].status).toBe('done');
    const date = Object.keys(stored.dayLog)[0];
    expect(stored.dayLog[date].skipped).toContain('s1');
  });

  it('кнопка «Отложить» в строке откладывает задачу', async () => {
    const user = userEvent.setup();
    seedModal({
      pillars: [
        {
          id: 'p1',
          title: 'Столп',
          templates: [
            { id: 't1', title: 'Завтрашняя', complexity: 1, volume: 1, recurrence: { type: 'daily' }, createdDate: '2026-01-01' }
          ]
        }
      ]
    });
    renderPage();
    await user.click(screen.getByRole('button', { name: 'Отложить «Завтрашняя» на завтра' }));
    expect(screen.queryByText('Завтрашняя')).toBeNull();
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    expect(stored.dayLog[Object.keys(stored.dayLog)[0]].deferred).toContain('t1');
  });
});
