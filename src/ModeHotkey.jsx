import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { isModeToggleTarget } from './Layout.jsx';

const DELAT = '/delat';
const DUMAT = '/dumat';

// Глобальный обработчик горячей клавиши W: переключает «Делать» ↔ «Думать».
export default function ModeHotkey() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    function onKeyDown(event) {
      if (event.key !== 'w' && event.key !== 'W') return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isModeToggleTarget(event.target)) return;
      event.preventDefault();
      const path = location.pathname;
      const onDelat = path === DELAT || path.startsWith(`${DELAT}/`);
      const onDumat = path === DUMAT || path.startsWith(`${DUMAT}/`);
      if (onDelat) navigate(DUMAT);
      else if (onDumat) navigate(DELAT);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [location.pathname, navigate]);

  return null;
}
