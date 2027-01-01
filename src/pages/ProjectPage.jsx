import { useSyncExternalStore } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { subscribe, getSnapshot, writeState } from '../lib/appState.js';
import * as projectsLib from '../lib/projects.js';
import { useState } from 'react';

const projectActions = [
  'renameProject',
  'removeProject',
  'moveProject',
  'addStep',
  'updateStep',
  'removeStep',
  'moveStep',
  'setStepStatus'
];

// Страница проекта: переименование, порядок, удаление, шаги (добавление,
// состояние, порядок, удаление). Логика — из lib/projects.js.
export default function ProjectPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const projects = state.projects ?? [];
  const [editing, setEditing] = useState(false);
  const [stepTitle, setStepTitle] = useState('');
  const [stepComplexity, setStepComplexity] = useState('1');
  const [stepVolume, setStepVolume] = useState('1');

  const index = projects.findIndex((p) => p.id === projectId);
  const project = index >= 0 ? projects[index] : null;

  const actions = Object.fromEntries(
    projectActions.map((name) => [
      name,
      (...args) => writeState((current) => ({ ...current, projects: projectsLib[name](current.projects ?? [], ...args) }))
    ])
  );

  if (!project) {
    return (
      <section className="page" aria-label="Проект не найден">
        <p className="placeholder" role="alert">Проект не найден.</p>
        <Link to="/dumat" className="button button-secondary">К списку проектов</Link>
      </section>
    );
  }

  function submitRename(event) {
    event.preventDefault();
    const title = event.target.elements.title.value.trim();
    if (title) actions.renameProject(projectId, title);
    setEditing(false);
  }

  function remove() {
    actions.removeProject(projectId);
    navigate('/dumat');
  }

  function submitStep(event) {
    event.preventDefault();
    const title = stepTitle.trim();
    if (!title) return;
    actions.addStep(projectId, {
      title,
      complexity: Number(stepComplexity),
      volume: Number(stepVolume)
    });
    setStepTitle('');
  }

  return (
    <section className="page" aria-label={`Проект «${project.title}»`}>
      <Link to="/dumat" className="back-link">← К списку проектов</Link>
      <div className="detail-header">
        {editing ? (
          <form className="inline-form" onSubmit={submitRename}>
            <label className="visually-hidden" htmlFor="rename-project">Название проекта</label>
            <input id="rename-project" name="title" defaultValue={project.title} required />
            <button type="submit" className="button button-secondary">Сохранить</button>
            <button
              type="button"
              className="button button-secondary"
              onClick={() => setEditing(false)}
            >
              Отмена
            </button>
          </form>
        ) : (
          <h2>{project.title}</h2>
        )}
        <div className="project-actions">
          <button
            type="button"
            aria-label={`Поднять проект «${project.title}»`}
            disabled={index === 0}
            onClick={() => actions.moveProject(projectId, 'up')}
          >
            ↑
          </button>
          <button
            type="button"
            aria-label={`Опустить проект «${project.title}»`}
            disabled={index === projects.length - 1}
            onClick={() => actions.moveProject(projectId, 'down')}
          >
            ↓
          </button>
          <button type="button" onClick={() => setEditing(true)}>
            Изменить
          </button>
          <button type="button" onClick={remove}>
            Удалить
          </button>
        </div>
      </div>

      {project.steps.length > 0 && (
        <ul className="step-list" aria-label={`Шаги проекта «${project.title}»`}>
          {project.steps.map((step, stepIndex) => (
            <StepItem
              key={step.id}
              step={step}
              index={stepIndex}
              total={project.steps.length}
              projectId={projectId}
              actions={actions}
            />
          ))}
        </ul>
      )}

      <form className="step-form" onSubmit={submitStep}>
        <label className="visually-hidden" htmlFor="step-title">Название шага</label>
        <input
          id="step-title"
          placeholder="Название шага"
          value={stepTitle}
          onChange={(event) => setStepTitle(event.target.value)}
        />
        <label className="visually-hidden" htmlFor="step-complexity">Complexity шага</label>
        <select
          id="step-complexity"
          value={stepComplexity}
          onChange={(event) => setStepComplexity(event.target.value)}
        >
          <option value="1">C1</option>
          <option value="2">C2</option>
          <option value="3">C3</option>
        </select>
        <label className="visually-hidden" htmlFor="step-volume">Volume шага</label>
        <select
          id="step-volume"
          value={stepVolume}
          onChange={(event) => setStepVolume(event.target.value)}
        >
          <option value="1">V1</option>
          <option value="2">V2</option>
          <option value="3">V3</option>
        </select>
        <button type="submit">Добавить шаг</button>
      </form>
    </section>
  );
}

function StepItem({ step, index, total, projectId, actions }) {
  return (
    <li className="step-item">
      <span className="step-title">{step.title}</span>
      <span className="step-estimate" aria-label="Оценка шага">
        C{step.complexity} · V{step.volume}
      </span>
      <label className="visually-hidden" htmlFor={`status-${step.id}`}>Состояние шага «{step.title}»</label>
      <select
        id={`status-${step.id}`}
        value={step.status}
        onChange={(event) => actions.setStepStatus(projectId, step.id, event.target.value)}
      >
        {projectsLib.STEP_STATUS_VALUES.map((value) => (
          <option key={value} value={value}>{projectsLib.STEP_STATUS_LABELS[value]}</option>
        ))}
      </select>
      <div className="step-actions">
        <button
          type="button"
          aria-label={`Поднять шаг «${step.title}»`}
          disabled={index === 0}
          onClick={() => actions.moveStep(projectId, step.id, 'up')}
        >
          ↑
        </button>
        <button
          type="button"
          aria-label={`Опустить шаг «${step.title}»`}
          disabled={index === total - 1}
          onClick={() => actions.moveStep(projectId, step.id, 'down')}
        >
          ↓
        </button>
        <button type="button" onClick={() => actions.removeStep(projectId, step.id)}>
          Удалить
        </button>
      </div>
    </li>
  );
}
