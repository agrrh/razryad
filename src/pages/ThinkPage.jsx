import { useState, useSyncExternalStore } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { subscribe, getSnapshot, writeState } from '../lib/appState.js';
import { createPillar } from '../lib/pillars.js';
import { addProject } from '../lib/projects.js';
import PillarForm from '../components/PillarForm.jsx';
import TomorrowPreview from '../components/TomorrowPreview.jsx';
import DataSettings from '../components/DataSettings.jsx';

// «Думать»: сетки карточек столпов и проектов, карточка создания в конце
// каждой сетки. Редактирование живёт на страницах /dumat/pillar/:id и
// /dumat/project/:id.
export default function ThinkPage() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const pillars = state.pillars ?? [];
  const projects = state.projects ?? [];
  const navigate = useNavigate();

  function createPillarCard(title) {
    const result = createPillar(title);
    if (result.error) return result.error;
    writeState((current) => ({ ...current, pillars: [...(current.pillars ?? []), result.pillar] }));
    navigate(`/dumat/pillar/${result.pillar.id}`);
    return null;
  }

  function createProjectCard(title) {
    const current = getSnapshot().projects ?? [];
    const next = addProject(current, title);
    const created = next[next.length - 1];
    writeState({ projects: next });
    navigate(`/dumat/project/${created.id}`);
  }

  return (
    <section className="page" aria-label="Думать">
      <h2>Думать</h2>

      <h3>Столпы</h3>
      {pillars.length === 0 && (
        <p className="placeholder">
          Столпов пока нет. Создайте первый — обычно их 1–3.
        </p>
      )}
      <ul className="card-grid" aria-label="Столпы">
        {pillars.map((pillar) => (
          <li key={pillar.id} className="card">
            <Link to={`/dumat/pillar/${pillar.id}`} className="card-link">
              <span className="card-title">{pillar.title}</span>
              <span className="card-meta">{`Шаблонов: ${pillar.templates.length}`}</span>
            </Link>
          </li>
        ))}
        <li key="new-pillar" className="card card-create">
          <PillarForm onSubmit={createPillarCard} />
        </li>
      </ul>

      <section className="projects" aria-label="Проекты">
        <h3>Проекты</h3>
        {projects.length === 0 && (
          <p className="placeholder">Проектов пока нет — создайте первый.</p>
        )}
        <ul className="card-grid" aria-label="Проекты">
          {projects.map((project) => (
            <li key={project.id} className="card">
              <Link to={`/dumat/project/${project.id}`} className="card-link">
                <span className="card-title">{project.title}</span>
                <span className="card-meta">{`Шагов: ${project.steps.length}`}</span>
              </Link>
            </li>
          ))}
          <li key="new-project" className="card card-create">
            <ProjectCreateForm onCreate={createProjectCard} />
          </li>
        </ul>
      </section>

      <div className="tomorrow-preview-wrapper">
        <TomorrowPreview state={state} />
      </div>
      <DataSettings />
    </section>
  );
}

function ProjectCreateForm({ onCreate }) {
  const [title, setTitle] = useState('');

  function submit(event) {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    onCreate(trimmed);
    setTitle('');
  }

  return (
    <form className="create-form" onSubmit={submit} aria-label="Новый проект">
      <label className="visually-hidden" htmlFor="new-project-title">
        Название нового проекта
      </label>
      <input
        id="new-project-title"
        placeholder="Название проекта"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />
      <button type="submit">Создать проект</button>
    </form>
  );
}
