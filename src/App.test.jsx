import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import App from './App.jsx';

function renderApp(initialPath = '/') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <App />
    </MemoryRouter>
  );
}

function nav() {
  return within(screen.getByRole('navigation', { name: 'Переключатель режимов' }));
}

function mainHeading(name) {
  return screen.getByRole('heading', { level: 2, name });
}

describe('App', () => {
  it('корневой маршрут ведёт в «Делать»', () => {
    renderApp();
    expect(mainHeading('Делать')).toBeTruthy();
  });

  it('прогресс дня виден в разделах «Делать» и «Думать»', async () => {
    const user = userEvent.setup();
    renderApp('/delat');
    expect(screen.getByLabelText('Прогресс дня')).toBeTruthy();
    await user.click(nav().getByRole('link', { name: 'Думать' }));
    expect(mainHeading('Думать')).toBeTruthy();
    expect(screen.getByLabelText('Прогресс дня')).toBeTruthy();
  });

  it('переход между «Делать» и «Думать» работает', async () => {
    const user = userEvent.setup();
    renderApp('/delat');
    await user.click(nav().getByRole('link', { name: 'Думать' }));
    expect(mainHeading('Думать')).toBeTruthy();
    await user.click(nav().getByRole('link', { name: 'Делать' }));
    expect(mainHeading('Делать')).toBeTruthy();
  });

  it('неизвестный маршрут не падает и ведёт в «Делать»', () => {
    renderApp('/unknown');
    expect(mainHeading('Делать')).toBeTruthy();
  });

  it('пустые состояния вместо падений', () => {
    renderApp('/dumat');
    expect(screen.getByText(/столпов пока нет/i)).toBeTruthy();
    expect(screen.getByText(/проектов пока нет/i)).toBeTruthy();
  });
});
