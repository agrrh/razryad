import { NavLink, Outlet } from 'react-router-dom';
import DayProgress from './DayProgress.jsx';

const MODES = [
  { path: '/delat', label: 'Делать' },
  { path: '/dumat', label: 'Думать' }
];

// Переключение режимов клавишей W (вкл. Shift/`w`). Не срабатывает при
// вводе в input/textarea/select или contentEditable — там W это текст.
export function isModeToggleTarget(target) {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return target.isContentEditable === true;
}

export default function Layout() {
  return (
    <div className="app">
      <header className="app-header">
        <div className="app-title">RAZRYAD</div>
        <nav className="mode-switch" aria-label="Переключатель режимов">
          {MODES.map((mode) => (
            <NavLink
              key={mode.path}
              to={mode.path}
              className={({ isActive }) => `mode-button${isActive ? ' mode-button-active' : ''}`}
            >
              {mode.label}
            </NavLink>
          ))}
          <kbd className="mode-hotkey" aria-label="Горячая клавиша переключения W">
            W
          </kbd>
        </nav>
        <DayProgress />
      </header>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}
