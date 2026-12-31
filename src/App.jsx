import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './Layout.jsx';
import DoPage from './pages/DoPage.jsx';
import ThinkPage from './pages/ThinkPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Navigate to="/delat" replace />} />
        <Route path="delat" element={<DoPage />} />
        <Route path="dumat" element={<ThinkPage />} />
        <Route path="*" element={<Navigate to="/delat" replace />} />
      </Route>
    </Routes>
  );
}
