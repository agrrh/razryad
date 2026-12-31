import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, within, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import App from '../App.jsx';

function renderApp() {
  return render(
    <MemoryRouter initialEntries={['/dumat']}>
      <App />
    </MemoryRouter>
  );
}

async function createProject(user, title) {
  const input = screen.getByLabelText('Название нового проекта');
  await user.clear(input);
  await user.type(input, title);
  await user.click(screen.getByRole('button', { name: 'Создать проект' }));
}

async function createStep(user, projectTitle, stepTitle) {
  const card = projectCard(projectTitle);
  const input = within(card).getByLabelText('Название шага');
  await user.type(input, stepTitle);
  await user.click(within(card).getByRole('button', { name: 'Добавить шаг' }));
}

function projectCard(title) {
  return screen.getByRole('heading', { name: title }).closest('.project-card');
}

beforeEach(() => localStorage.clear());

describe('раздел «Думать»: проекты и шаги', () => {
  it('пустое состояние вместо падений', () => {
    renderApp();
    expect(screen.getByText(/проектов пока нет/i)).toBeTruthy();
  });

  it('создаёт 2+ проекта со шагами; данные переживают перезагрузку страницы', async () => {
    const user = userEvent.setup();
    renderApp();
    await createProject(user, 'Проект А');
    await createProject(user, 'Проект Б');
    await createStep(user, 'Проект А', 'Шаг А1');
    await createStep(user, 'Проект Б', 'Шаг Б1');

    expect(screen.getByRole('heading', { name: 'Проект А' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Проект Б' })).toBeTruthy();

    // «Перезагрузка»: новый рендер читает состояние из localStorage.
    cleanup();
    renderApp();
    expect(screen.getByRole('heading', { name: 'Проект А' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Проект Б' })).toBeTruthy();
    expect(projectCard('Проект А').textContent).toContain('Шаг А1');
    expect(projectCard('Проект Б').textContent).toContain('Шаг Б1');
  });

  it('изменяет порядок проектов кнопками вверх/вниз', async () => {
    const user = userEvent.setup();
    renderApp();
    await createProject(user, 'Первый');
    await createProject(user, 'Второй');

    const order = () =>
      screen
        .getAllByRole('heading', { level: 3, name: /^(?!Проекты$|Завтра)/ }).map((element) => element.textContent);
    expect(order()).toEqual(['Первый', 'Второй']);

    await user.click(screen.getByLabelText('Опустить проект «Первый»'));
    expect(order()).toEqual(['Второй', 'Первый']);

    await user.click(screen.getByLabelText('Поднять проект «Первый»'));
    expect(order()).toEqual(['Первый', 'Второй']);
  });

  it('переставляет шаги и переключает их состояния', async () => {
    const user = userEvent.setup();
    renderApp();
    await createProject(user, 'П');
    await createStep(user, 'П', 'Шаг 1');
    await createStep(user, 'П', 'Шаг 2');

    const card = projectCard('П');
    const stepOrder = () => within(card).getAllByRole('listitem').map((item) => item.querySelector('.step-title').textContent);
    expect(stepOrder()).toEqual(['Шаг 1', 'Шаг 2']);

    await user.click(screen.getByLabelText('Опустить шаг «Шаг 1»'));
    expect(stepOrder()).toEqual(['Шаг 2', 'Шаг 1']);

    const statusSelect = within(card).getByLabelText('Состояние шага «Шаг 2»');
    await user.selectOptions(statusSelect, 'deferred');
    expect(within(card).getByLabelText('Состояние шага «Шаг 2»').value).toBe('deferred');
  });

  it('отложенный шаг не блокирует остальные шаги проекта', async () => {
    const user = userEvent.setup();
    renderApp();
    await createProject(user, 'П');
    await createStep(user, 'П', 'Шаг 1');
    await createStep(user, 'П', 'Шаг 2');

    const card = projectCard('П');
    await user.selectOptions(within(card).getByLabelText('Состояние шага «Шаг 1»'), 'deferred');

    const statusSelect = within(card).getByLabelText('Состояние шага «Шаг 2»');
    await user.selectOptions(statusSelect, 'done');
    expect(within(card).getByLabelText('Состояние шага «Шаг 2»').value).toBe('done');

    await user.click(screen.getByLabelText('Поднять шаг «Шаг 2»'));
    const stepList = within(card).getByLabelText(/^Шаги проекта/);
    expect(stepList.querySelectorAll('.step-title')[0].textContent).toBe('Шаг 2');
  });

  it('редактирует название проекта и удаляет проект', async () => {
    const user = userEvent.setup();
    renderApp();
    await createProject(user, 'Старое имя');
    await user.click(screen.getByRole('button', { name: 'Изменить' }));
    const renameInput = screen.getByLabelText('Название проекта');
    await user.clear(renameInput);
    await user.type(renameInput, 'Новое имя');
    await user.click(screen.getByRole('button', { name: 'Сохранить' }));
    expect(screen.getByRole('heading', { name: 'Новое имя' })).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Удалить' }));
    expect(screen.queryByRole('heading', { name: 'Новое имя' })).toBeNull();
    expect(screen.getByText(/проектов пока нет/i)).toBeTruthy();
  });
});
