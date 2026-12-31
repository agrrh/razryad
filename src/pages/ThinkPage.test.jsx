import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import ThinkPage from './ThinkPage.jsx';
import { STORAGE_KEY, SCHEMA_VERSION } from '../lib/storage.js';

function renderPage() {
  return render(
    <MemoryRouter>
      <ThinkPage />
    </MemoryRouter>
  );
}

async function createPillar(user, title) {
  await user.click(screen.getByRole('button', { name: 'Новый столп' }));
  await user.type(screen.getByLabelText('Название столпа'), title);
  await user.click(screen.getByRole('button', { name: 'Создать' }));
}

function loadStored() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY));
}

beforeEach(() => localStorage.clear());

describe('ThinkPage: столпы', () => {
  it('пустое состояние вместо падений', () => {
    renderPage();
    expect(screen.getByText(/столпов пока нет/i)).toBeTruthy();
  });

  it('создаёт столб и сохраняет в localStorage', async () => {
    const user = userEvent.setup();
    renderPage();
    await createPillar(user, 'Здоровье');
    expect(screen.getByText('Здоровье')).toBeTruthy();
    const stored = loadStored();
    expect(stored.schemaVersion).toBe(SCHEMA_VERSION);
    expect(stored.pillars).toHaveLength(1);
    expect(stored.pillars[0].title).toBe('Здоровье');
  });

  it('не сохраняет пустое название столпа', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByRole('button', { name: 'Новый столп' }));
    await user.click(screen.getByRole('button', { name: 'Создать' }));
    expect(screen.getByRole('alert').textContent).toMatch(/название/i);
    expect(loadStored()?.pillars ?? []).toHaveLength(0);
  });

  it('переживает перезагрузку страницы', async () => {
    const user = userEvent.setup();
    const { unmount } = renderPage();
    await createPillar(user, 'Работа');
    unmount();
    renderPage();
    expect(screen.getByText('Работа')).toBeTruthy();
  });

  it('меняет порядок кнопками вверх/вниз', async () => {
    const user = userEvent.setup();
    renderPage();
    await createPillar(user, 'Первый');
    await createPillar(user, 'Второй');
    const second = screen.getByText('Второй').closest('li');
    await user.click(within(second).getByRole('button', { name: /Поднять/ }));
    const items = screen.getAllByRole('listitem').filter((el) => el.classList.contains('pillar'));
    expect(items[0].textContent).toContain('Второй');
    expect(loadStored().pillars.map((p) => p.title)).toEqual(['Второй', 'Первый']);
  });

  it('переименовывает и удаляет столб', async () => {
    const user = userEvent.setup();
    renderPage();
    await createPillar(user, 'Старое');
    const pillar = screen.getByText('Старое').closest('li');
    await user.click(within(pillar).getByRole('button', { name: /Переименовать/ }));
    const input = screen.getByLabelText('Название столпа');
    await user.clear(input);
    await user.type(input, 'Новое');
    await user.click(screen.getByRole('button', { name: 'Сохранить' }));
    expect(screen.getByText('Новое')).toBeTruthy();
    await user.click(within(screen.getByText('Новое').closest('li')).getByRole('button', { name: /Удалить/ }));
    await user.click(screen.getByRole('button', { name: 'Удалить' }));
    expect(screen.queryByText('Новое')).toBeNull();
    expect(loadStored().pillars).toHaveLength(0);
  });
});

describe('ThinkPage: шаблоны', () => {
  async function addTemplate(user, { title, type, weekday, everyDays, monthDay }) {
    const pillar = screen.getByText('Столп').closest('li');
    await user.click(within(pillar).getByRole('button', { name: 'Добавить шаблон' }));
    const form = screen.getByRole('form', { name: 'Новый шаблон' });
    await user.type(within(form).getByLabelText('Название шаблона'), title);
    await user.selectOptions(within(form).getByLabelText('Периодичность'), type);
    if (weekday) {
      await user.click(within(form).getByRole('button', { name: weekday }));
    }
    if (everyDays) {
      await user.type(within(form).getByLabelText('Интервал в днях'), everyDays);
    }
    if (monthDay) {
      await user.type(within(form).getByLabelText('День месяца'), monthDay);
    }
    await user.click(within(form).getByRole('button', { name: 'Создать шаблон' }));
    return form;
  }

  beforeEach(async () => {
    localStorage.clear();
  });

  it('создаёт шаблон каждого типа периодичности с параметрами', async () => {
    const user = userEvent.setup();
    renderPage();
    await createPillar(user, 'Столп');
    await addTemplate(user, { title: 'Ежедневно', type: 'daily' });
    await addTemplate(user, { title: 'Понедельник', type: 'weekly', weekday: 'Пн' });
    await addTemplate(user, { title: 'Каждые 3 дня', type: 'everyN', everyDays: '3' });
    await addTemplate(user, { title: 'Раз в месяц', type: 'monthly', monthDay: '15' });
    const stored = loadStored().pillars[0].templates;
    expect(stored).toHaveLength(4);
    expect(stored[0].recurrence).toEqual({ type: 'daily' });
    expect(stored[1].recurrence.weekdays).toEqual([1]);
    expect(stored[2].recurrence.everyDays).toBe(3);
    expect(stored[3].recurrence.monthDay).toBe(15);
    const today = new Date().toISOString().slice(0, 10);
    expect(stored[2].recurrence.anchorDate).toBe(today);
    expect(screen.getByText(/Дни недели: пн/)).toBeTruthy();
    expect(screen.getByText(/Раз в 3 дн/)).toBeTruthy();
    expect(screen.getByText(/Ежемесячно, 15-е число/)).toBeTruthy();
  });

  it('свежесозданный weekly-шаблон не помечен как просроченный', async () => {
    const user = userEvent.setup();
    renderPage();
    await createPillar(user, 'Столп');
    const WEEKDAYS = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
    const todayWeekday = WEEKDAYS[new Date().getDay()];
    const otherWeekday = WEEKDAYS.find((name) => name !== todayWeekday);
    await addTemplate(user, { title: 'Свежий', type: 'weekly', weekday: otherWeekday });
    expect(screen.queryByText('Просрочен')).toBeNull();
  });

  it('weekly-шаблон с прошедшим днём после создания помечен как просроченный', async () => {
    const user = userEvent.setup();
    renderPage();
    await createPillar(user, 'Столп');
    await addTemplate(user, { title: 'По вторникам', type: 'weekly', weekday: 'Вт' });
    const pillar = loadStored().pillars[0];
    const template = pillar.templates[0];
    const passedTuesday = new Date();
    passedTuesday.setDate(passedTuesday.getDate() - ((passedTuesday.getDay() - 2 + 7) % 7 || 7));
    template.createdDate = passedTuesday.toISOString().slice(0, 10);
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ schemaVersion: SCHEMA_VERSION, dailyBudget: 12, pillars: [{ ...pillar, templates: [template] }] })
    );
    renderPage();
    expect(screen.getByText('Просрочен')).toBeTruthy();
  });

  it('хранит complexity и volume шаблона', async () => {
    const user = userEvent.setup();
    renderPage();
    await createPillar(user, 'Столп');
    await addTemplate(user, { title: 'Шаблон', type: 'daily' });
    const stored = loadStored().pillars[0].templates[0];
    expect(stored.complexity).toBe(1);
    expect(stored.volume).toBe(1);
  });

  it('не сохраняет шаблон с пустым названием', async () => {
    const user = userEvent.setup();
    renderPage();
    await createPillar(user, 'Столп');
    const pillar = screen.getByText('Столп').closest('li');
    await user.click(within(pillar).getByRole('button', { name: 'Добавить шаблон' }));
    const form = screen.getByRole('form', { name: 'Новый шаблон' });
    await user.click(within(form).getByRole('button', { name: 'Создать шаблон' }));
    expect(screen.getByRole('alert').textContent).toMatch(/название/i);
    expect(loadStored().pillars[0].templates).toHaveLength(0);
  });

  it('не сохраняет шаблон без дня недели и с невалидным N', async () => {
    const user = userEvent.setup();
    renderPage();
    await createPillar(user, 'Столп');
    await addTemplate(user, { title: 'Неделя', type: 'weekly' });
    expect(screen.getByRole('alert').textContent).toMatch(/день недели/i);
    await user.selectOptions(screen.getByLabelText('Периодичность'), 'everyN');
    await user.type(screen.getByLabelText('Интервал в днях'), '0');
    await user.click(screen.getByRole('button', { name: 'Создать шаблон' }));
    expect(screen.getByRole('alert').textContent).toMatch(/от 1/i);
    expect(loadStored().pillars[0].templates).toHaveLength(0);
  });

  it('помечает просроченный шаблон', async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        schemaVersion: SCHEMA_VERSION,
        dailyBudget: 12,
        pillars: [
          {
            id: 'p1',
            title: 'Столп',
            templates: [
              {
                id: 't1',
                title: 'Просроченный',
                complexity: 1,
                volume: 1,
                recurrence: { type: 'weekly', weekdays: [(new Date().getDay() + 3) % 7] },
                createdDate: '2000-01-01'
              }
            ]
          }
        ]
      })
    );
    renderPage();
    expect(screen.getByText('Просрочен')).toBeTruthy();
  });

  it('не помечает шаблон с сегодняшним днём как просроченный', async () => {
    const user = userEvent.setup();
    renderPage();
    await createPillar(user, 'Столп');
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        schemaVersion: SCHEMA_VERSION,
        dailyBudget: 12,
        pillars: [
          {
            id: 'p1',
            title: 'Столп',
            templates: [
              {
                id: 't1',
                title: 'Сегодняшний',
                complexity: 1,
                volume: 1,
                recurrence: { type: 'weekly', weekdays: [new Date().getDay()] },
                createdDate: '2000-01-01'
              }
            ]
          }
        ]
      })
    );
    renderPage();
    expect(screen.queryByText('Просрочен')).toBeNull();
  });

  it('удаляет шаблон', async () => {
    const user = userEvent.setup();
    renderPage();
    await createPillar(user, 'Столп');
    await addTemplate(user, { title: 'Шаблон', type: 'daily' });
    const template = screen.getByText('Шаблон', { selector: '.template-title' }).closest('li');
    await user.click(within(template).getByRole('button', { name: /Удалить шаблон/ }));
    expect(screen.queryByText('Шаблон')).toBeNull();
    expect(loadStored().pillars[0].templates).toHaveLength(0);
  });
});
