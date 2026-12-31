import { Link } from 'react-router-dom';

export default function DoPage() {
  return (
    <section className="page" aria-label="Делать">
      <h2>Делать</h2>
      <p className="placeholder">
        Здесь появится сегодняшняя партия задач. Пока задач нет.
      </p>
      <Link to="/dumat" className="nav-item nav-item-inline">
        Перейти в «Думать»
      </Link>
    </section>
  );
}
