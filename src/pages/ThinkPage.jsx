import { useCallback, useEffect, useState } from 'react';
import { loadState, saveState } from '../lib/storage.js';
import * as projectsLib from '../lib/projects.js';
import ProjectsSection from '../components/ProjectsSection.jsx';

const projectActions = [
  'addProject',
  'renameProject',
  'removeProject',
  'moveProject',
  'addStep',
  'updateStep',
  'removeStep',
  'moveStep',
  'setStepStatus'
];

export default function ThinkPage() {
  const [projects, setProjects] = useState(() => loadState().projects);

  useEffect(() => {
    saveState({ ...loadState(), projects });
  }, [projects]);

  const apply = useCallback((fn) => {
    setProjects((current) => fn(current));
  }, []);

  const actions = Object.fromEntries(
    projectActions.map((name) => [name, (...args) => apply((current) => projectsLib[name](current, ...args))])
  );

  return (
    <section className="page" aria-label="Думать">
      <h2>Думать</h2>
      <ProjectsSection projects={projects} actions={actions} onCreateProject={(title) => apply((current) => projectsLib.addProject(current, title))} />
    </section>
  );
}
