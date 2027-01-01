import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './Layout.jsx';
import ModeHotkey from './ModeHotkey.jsx';
import DoPage from './pages/DoPage.jsx';
import ThinkPage from './pages/ThinkPage.jsx';
import PillarPage from './pages/PillarPage.jsx';
import ProjectPage from './pages/ProjectPage.jsx';

export default function App() {
  return (
    <>
      <ModeHotkey />
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/delat" replace />} />
          <Route path="delat" element={<DoPage />} />
          <Route path="dumat" element={<ThinkPage />} />
          <Route path="dumat/pillar/:pillarId" element={<PillarPage />} />
          <Route path="dumat/project/:projectId" element={<ProjectPage />} />
          <Route path="*" element={<Navigate to="/delat" replace />} />
        </Route>
      </Routes>
    </>
  );
}
