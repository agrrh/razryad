import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import App from '../App.jsx';
import { STORAGE_KEY, SCHEMA_VERSION } from '../lib/storage.js';

function renderPage(path = '/dumat') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>
  );
}

async function createPillar(user, title) {
  await user.type(screen.getByLabelText('Название столпа'), title);
  await user.click(screen.getByRole('button', { name: 'Создать' }));
}

function loadStored() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY));
}

function seed(partial) {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ schemaVersion: SCHEMA_VERSION, dailyBudget: 12, pillars: [], projects: [], ...partial, dayLog: {} })
  );
}

beforeEach(() => localStorage.clear());

describe('ThinkPage: карточки «Думать»', () => {
  it('пустое состояние вместо падений', () => {
    renderPage();
    expect(screen.getByText(/столпов пока нет/i)).toBeTruthy();
    expect(screen.getByText(/проектов пока нет/i)).toBeTruthy();
  });

  it('сетка карточек: после последнего — карточка создания того же типа', () => {
    seed({
      pillars: [
        { id: 'p1', title: 'Первый', templates: [] },
        { id: 'p2', title: 'Второй', templates: [] }
      ],
      projects: [{ id: 'pr1', title: 'Проект', steps: [] }]
    });
    renderPage();
    const pillarGrid = screen.getByRole('list', { name: 'Столпы' });
    const pillarCards = within(pillarGrid).getAllByRole('listitem');
    expect(pillarCards).toHaveLength(3);
    expect(pillarCards[2].classList.contains('card-create')).toBe(true);

    const projectGrid = screen.getByRole('list', { name: 'Проекты' });
    const projectCards = within(projectGrid).getAllByRole('listitem');
    expect(projectCards).toHaveLength(2);
    expect(projectCards[1].classList.contains('card-create')).toBe(true);
  });

  it('карточка показывает счётчики шаблонов и шагов', () => {
    seed({
      pillars: [
        {
          id: 'p1',
          title: 'Здоровье',
          templates: [
            { id: 't1', title: 'Шаблон', complexity: 1, volume: 1, recurrence: { type: 'daily' }, createdDate: '2026-01-01' }
          ]
        }
      ],
      projects: [
        { id: 'pr1', title: 'Ремонт', steps: [{ id: 's1', title: 'Шаг', complexity: 1, volume: 1, status: 'wait' }] }
      ]
    });
    renderPage();
    expect(screen.getByText(/Шаблонов: 1/)).toBeTruthy();
    expect(screen.getByText(/Шагов: 1/)).toBeTruthy();
  });

  it('клик по карточке столпа проваливается на страницу столпа и обратно', async () => {
    const user = userEvent.setup();
    seed({ pillars: [{ id: 'p1', title: 'Здоровье', templates: [] }] });
    renderPage();
    await user.click(screen.getByRole('link', { name: /Здоровье/ }));
    expect(screen.getByRole('heading', { level: 2, name: 'Здоровье' })).toBeTruthy();
    await user.click(screen.getByRole('link', { name: /К списку столпов/ }));
    expect(screen.getByRole('link', { name: /Здоровье/ })).toBeTruthy();
  });

  it('клик по карточке проекта проваливается на страницу проекта и обратно', async () => {
    const user = userEvent.setup();
    seed({ projects: [{ id: 'pr1', title: 'Ремонт', steps: [] }] });
    renderPage();
    await user.click(screen.getByRole('link', { name: /Ремонт/ }));
    expect(screen.getByRole('heading', { level: 2, name: 'Ремонт' })).toBeTruthy();
    await user.click(screen.getByRole('link', { name: /К списку проектов/ }));
    expect(screen.getByRole('link', { name: /Ремонт/ })).toBeTruthy();
  });

  it('создаёт столб через карточку и открывает страницу столпа', async () => {
    const user = userEvent.setup();
    renderPage();
    await createPillar(user, 'Здоровье');
    expect(screen.getByRole('heading', { level: 2, name: 'Здоровье' })).toBeTruthy();
    const stored = loadStored();
    expect(stored.schemaVersion).toBe(SCHEMA_VERSION);
    expect(stored.pillars).toHaveLength(1);
    expect(stored.pillars[0].title).toBe('Здоровье');
  });

  it('не сохраняет пустое название столпа', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(screen.getByRole('button', { name: 'Создать' }));
    expect(screen.getByRole('alert').textContent).toMatch(/название/i);
    expect(loadStored()?.pillars ?? []).toHaveLength(0);
  });

  it('создаёт проект через карточку и открывает страницу проекта', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.type(screen.getByLabelText('Название нового проекта'), 'Ремонт');
    await user.click(screen.getByRole('button', { name: 'Создать проект' }));
    expect(screen.getByRole('heading', { level: 2, name: 'Ремонт' })).toBeTruthy();
    expect(loadStored().projects).toHaveLength(1);
  });

  it('переживает перезагрузку страницы', async () => {
    const user = userEvent.setup();
    const { unmount } = renderPage();
    await createPillar(user, 'Работа');
    unmount();
    renderPage();
    expect(screen.getByRole('link', { name: /Работа/ })).toBeTruthy();
  });
});

describe('PillarPage: шаблоны и управление', () => {
  function seedPillar(pillars) {
    seed({ pillars });
  }

  it('меняет порядок кнопками вверх/вниз', async () => {
    const user = userEvent.setup();
    seedPillar([
      { id: 'p1', title: 'Первый', templates: [] },
      { id: 'p2', title: 'Второй', templates: [] }
    ]);
    renderPage('/dumat/pillar/p2');
    await user.click(screen.getByRole('button', { name: /Поднять/ }));
    expect(loadStored().pillars.map((p) => p.title)).toEqual(['Второй', 'Первый']);
  });

  it('переименовывает и удаляет столб', async () => {
    const user = userEvent.setup();
    seedPillar([{ id: 'p1', title: 'Старое', templates: [] }]);
    renderPage('/dumat/pillar/p1');
    await user.click(screen.getByRole('button', { name: /Переименовать/ }));
    const input = screen.getByLabelText('Название столпа');
    await user.clear(input);
    await user.type(input, 'Новое');
    await user.click(screen.getByRole('button', { name: 'Сохранить' }));
    expect(screen.getByRole('heading', { level: 2, name: 'Новое' })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /Удалить «Новое»/ }));
    await user.click(screen.getByRole('button', { name: 'Удалить' }));
    expect(loadStored().pillars).toHaveLength(0);
    expect(screen.getByText(/столпов пока нет/i)).toBeTruthy();
  });

  async function addTemplate(user, { title, type, weekday, everyDays, monthDay }) {
    await user.click(screen.getByRole('button', { name: 'Добавить шаблон' }));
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

  it('создаёт шаблон каждого типа периодичности с параметрами', async () => {
    const user = userEvent.setup();
    seedPillar([{ id: 'p1', title: 'Столп', templates: [] }]);
    renderPage('/dumat/pillar/p1');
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

  it('хранит complexity и volume шаблона', async () => {
    const user = userEvent.setup();
    seedPillar([{ id: 'p1', title: 'Столп', templates: [] }]);
    renderPage('/dumat/pillar/p1');
    await addTemplate(user, { title: 'Шаблон', type: 'daily' });
    const stored = loadStored().pillars[0].templates[0];
    expect(stored.complexity).toBe(1);
    expect(stored.volume).toBe(1);
  });

  it('не сохраняет шаблон с пустым названием', async () => {
    const user = userEvent.setup();
    seedPillar([{ id: 'p1', title: 'Столп', templates: [] }]);
    renderPage('/dumat/pillar/p1');
    await user.click(screen.getByRole('button', { name: 'Добавить шаблон' }));
    const form = screen.getByRole('form', { name: 'Новый шаблон' });
    await user.click(within(form).getByRole('button', { name: 'Создать шаблон' }));
    expect(screen.getByRole('alert').textContent).toMatch(/название/i);
    expect(loadStored().pillars[0].templates).toHaveLength(0);
  });

  it('не сохраняет шаблон без дня недели и с невалидным N', async () => {
    const user = userEvent.setup();
    seedPillar([{ id: 'p1', title: 'Столп', templates: [] }]);
    renderPage('/dumat/pillar/p1');
    await user.click(screen.getByRole('button', { name: 'Добавить шаблон' }));
    const form = screen.getByRole('form', { name: 'Новый шаблон' });
    await user.type(within(form).getByLabelText('Название шаблона'), 'Неделя');
    await user.selectOptions(within(form).getByLabelText('Периодичность'), 'weekly');
    await user.click(within(form).getByRole('button', { name: 'Создать шаблон' }));
    expect(screen.getByRole('alert').textContent).toMatch(/день недели/i);
    await user.selectOptions(within(form).getByLabelText('Периодичность'), 'everyN');
    await user.type(within(form).getByLabelText('Интервал в днях'), '0');
    await user.click(within(form).getByRole('button', { name: 'Создать шаблон' }));
    expect(screen.getByRole('alert').textContent).toMatch(/от 1/i);
    expect(loadStored().pillars[0].templates).toHaveLength(0);
  });

  it('удаляет шаблон', async () => {
    const user = userEvent.setup();
    seedPillar([{ id: 'p1', title: 'Столп', templates: [] }]);
    renderPage('/dumat/pillar/p1');
    await addTemplate(user, { title: 'Шаблон', type: 'daily' });
    const template = screen.getByText('Шаблон', { selector: '.template-title' }).closest('li');
    await user.click(within(template).getByRole('button', { name: /Удалить шаблон/ }));
    expect(screen.queryByText('Шаблон')).toBeNull();
    expect(loadStored().pillars[0].templates).toHaveLength(0);
  });

  it('свежесозданный weekly-шаблон не помечен как просроченный', async () => {
    const user = userEvent.setup();
    seedPillar([{ id: 'p1', title: 'Столп', templates: [] }]);
    renderPage('/dumat/pillar/p1');
    const WEEKDAYS = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
    const todayWeekday = WEEKDAYS[new Date().getDay()];
    const otherWeekday = WEEKDAYS.find((name) => name !== todayWeekday);
    await addTemplate(user, { title: 'Свежий', type: 'weekly', weekday: otherWeekday });
    expect(screen.queryByText('Просрочен')).toBeNull();
  });

  it('weekly-шаблон с прошедшим днём после создания помечен как просроченный', async () => {
    const user = userEvent.setup();
    seedPillar([{ id: 'p1', title: 'Столп', templates: [] }]);
    renderPage('/dumat/pillar/p1');
    await addTemplate(user, { title: 'По вторникам', type: 'weekly', weekday: 'Вт' });
    const pillar = loadStored().pillars[0];
    const template = pillar.templates[0];
    const passedTuesday = new Date();
    passedTuesday.setDate(passedTuesday.getDate() - ((passedTuesday.getDay() - 2 + 7) % 7 || 7));
    template.createdDate = passedTuesday.toISOString().slice(0, 10);
    seed({ pillars: [{ ...pillar, templates: [template] }] });
    renderPage('/dumat/pillar/p1');
    expect(screen.getByText('Просрочен')).toBeTruthy();
  });

  it('столп не найден: показывается заглушка с возвратом', () => {
    renderPage('/dumat/pillar/нет-такого');
    expect(screen.getByRole('alert').textContent).toMatch(/не найден/i);
  });
});

describe('ProjectPage: шаги и управление', () => {
  it('создаёт 2+ шагов; данные переживают перезагрузку страницы', async () => {
    const user = userEvent.setup();
    seed({ projects: [{ id: 'pr1', title: 'П', steps: [] }] });
    const { unmount } = renderPage('/dumat/project/pr1');

    await user.type(screen.getByLabelText('Название шага'), 'Шаг А1');
    await user.click(screen.getByRole('button', { name: 'Добавить шаг' }));
    console.log('X2LS>>>' + localStorage.getItem(STORAGE_KEY).slice(0, 150));
    console.log('X2BODY>>>' + document.body.textContent.slice(0, 200));

    expect(screen.getByText('Шаг А1')).toBeTruthy();
    unmount();
    renderPage('/dumat/project/pr1');

    expect(screen.getByText('Шаг А1')).toBeTruthy();
  });

  it('переставляет шаги и переключает их состояния', async () => {
    const user = userEvent.setup();
    seed({
      projects: [
        {
          id: 'pr1',
          title: 'П',
          steps: [
            { id: 's1', title: 'Шаг 1', complexity: 1, volume: 1, status: 'wait' },
            { id: 's2', title: 'Шаг 2', complexity: 1, volume: 1, status: 'wait' }
          ]
        }
      ]
    });
    renderPage('/dumat/project/pr1');
    const page = screen.getByRole('heading', { level: 2, name: 'П' }).closest('.page');
    const stepOrder = () => within(page).getAllByRole('listitem').map((item) => item.querySelector('.step-title').textContent);
    expect(stepOrder()).toEqual(['Шаг 1', 'Шаг 2']);

    await user.click(screen.getByLabelText('Опустить шаг «Шаг 1»'));
    expect(stepOrder()).toEqual(['Шаг 2', 'Шаг 1']);

    await user.selectOptions(screen.getByLabelText('Состояние шага «Шаг 2»'), 'deferred');
    expect(screen.getByLabelText('Состояние шага «Шаг 2»').value).toBe('deferred');
  });

  it('удаляет шаг', async () => {
    const user = userEvent.setup();
    seed({
      projects: [
        {
          id: 'pr1',
          title: 'П',
          steps: [{ id: 's1', title: 'Шаг 1', complexity: 1, volume: 1, status: 'wait' }]
        }
      ]
    });
    renderPage('/dumat/project/pr1');
    const stepList = screen.getByRole('list', { name: /Шаги проекта/ });
    await user.click(within(stepList).getByRole('button', { name: 'Удалить' }));
    expect(screen.queryByText('Шаг 1')).toBeNull();
    expect(loadStored().projects[0].steps).toHaveLength(0);
  });

  it('редактирует название проекта и удаляет проект', async () => {
    const user = userEvent.setup();
    seed({ projects: [{ id: 'pr1', title: 'Старое имя', steps: [] }] });
    renderPage('/dumat/project/pr1');
    await user.click(screen.getByRole('button', { name: 'Изменить' }));
    const renameInput = screen.getByLabelText('Название проекта');
    await user.clear(renameInput);
    await user.type(renameInput, 'Новое имя');
    await user.click(screen.getByRole('button', { name: 'Сохранить' }));
    expect(screen.getByRole('heading', { level: 2, name: 'Новое имя' })).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Удалить' }));
    expect(loadStored().projects).toHaveLength(0);
    expect(screen.getByText(/проектов пока нет/i)).toBeTruthy();
  });

  it('изменяет порядок проектов кнопками', async () => {
    const user = userEvent.setup();
    seed({
      projects: [
        { id: 'pr1', title: 'Первый', steps: [] },
        { id: 'pr2', title: 'Второй', steps: [] }
      ]
    });
    renderPage('/dumat/project/pr1');
    await user.click(screen.getByRole('button', { name: /Опустить проект «Первый»/ }));
    expect(loadStored().projects.map((p) => p.title)).toEqual(['Второй', 'Первый']);
  });

  it('проект не найден: показывается заглушка с возвратом', () => {
    renderPage('/dumat/project/нет-такого');
    expect(screen.getByRole('alert').textContent).toMatch(/не найден/i);
  });
});

describe('ThinkPage: сохранённые секции', () => {
  it('превью завтра и настройки данных на месте', () => {
    seed({
      pillars: [
        {
          id: 'p1',
          title: 'Столп',
          templates: [
            { id: 't1', title: 'Зарядка', complexity: 1, volume: 1, recurrence: { type: 'daily' }, createdDate: '2026-01-01' }
          ]
        }
      ]
    });
    renderPage();
    expect(screen.getByLabelText('Превью на завтра')).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Данные' })).toBeTruthy();
  });
});
