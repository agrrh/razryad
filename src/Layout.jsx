import { NavLink, Outlet } from 'react-router-dom';
import DayProgress from './DayProgress.jsx';

export default function Layout() {
  return (
    <div className="app">
      <header className="app-header">
        <div className="app-title">RAZRYAD</div>
        <DayProgress />
      </header>
      <main className="app-main">
        <Outlet />
      </main>
      <nav className="app-nav" aria-label="Основная навигация">
        <NavLink to="/delat" className="nav-item">
          Делать
        </NavLink>
        <NavLink to="/dumat" className="nav-item">
          Думать
        </NavLink>
      </nav>
    </div>
  );
}
