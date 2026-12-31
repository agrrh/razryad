import { useState } from 'react';
import { STEP_STATUS_VALUES, STEP_STATUS_LABELS } from '../lib/projects.js';

function ProjectCard({ project, index, total, actions }) {
  const [editing, setEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(project.title);
  const [stepTitle, setStepTitle] = useState('');
  const [stepComplexity, setStepComplexity] = useState('1');
  const [stepVolume, setStepVolume] = useState('1');

  function submitRename(event) {
    event.preventDefault();
    const title = draftTitle.trim();
    if (title) actions.renameProject(project.id, title);
    setEditing(false);
  }

  function submitStep(event) {
    event.preventDefault();
    const title = stepTitle.trim();
    if (!title) return;
    actions.addStep(project.id, {
      title,
      complexity: Number(stepComplexity),
      volume: Number(stepVolume)
    });
    setStepTitle('');
  }

  return (
    <li className="project-card">
      <div className="project-header">
        {editing ? (
          <form className="project-rename" onSubmit={submitRename}>
            <label className="visually-hidden" htmlFor={`rename-${project.id}`}>Название проекта</label>
            <input
              id={`rename-${project.id}`}
              value={draftTitle}
              onChange={(event) => setDraftTitle(event.target.value)}
            />
            <button type="submit">Сохранить</button>
          </form>
        ) : (
          <h3 className="project-title">{project.title}</h3>
        )}
        <div className="project-actions">
          <button
            type="button"
            aria-label={`Поднять проект «${project.title}»`}
            disabled={index === 0}
            onClick={() => actions.moveProject(project.id, 'up')}
          >
            ↑
          </button>
          <button
            type="button"
            aria-label={`Опустить проект «${project.title}»`}
            disabled={index === total - 1}
            onClick={() => actions.moveProject(project.id, 'down')}
          >
            ↓
          </button>
          <button type="button" onClick={() => { setDraftTitle(project.title); setEditing(true); }}>
            Изменить
          </button>
          <button type="button" onClick={() => actions.removeProject(project.id)}>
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
              actions={actions}
              projectId={project.id}
            />
          ))}
        </ul>
      )}

      <form className="step-form" onSubmit={submitStep}>
        <label className="visually-hidden" htmlFor={`step-title-${project.id}`}>Название шага</label>
        <input
          id={`step-title-${project.id}`}
          placeholder="Название шага"
          value={stepTitle}
          onChange={(event) => setStepTitle(event.target.value)}
        />
        <label className="visually-hidden" htmlFor={`step-complexity-${project.id}`}>Complexity шага</label>
        <select
          id={`step-complexity-${project.id}`}
          value={stepComplexity}
          onChange={(event) => setStepComplexity(event.target.value)}
        >
          <option value="1">C1</option>
          <option value="2">C2</option>
          <option value="3">C3</option>
        </select>
        <label className="visually-hidden" htmlFor={`step-volume-${project.id}`}>Volume шага</label>
        <select
          id={`step-volume-${project.id}`}
          value={stepVolume}
          onChange={(event) => setStepVolume(event.target.value)}
        >
          <option value="1">V1</option>
          <option value="2">V2</option>
          <option value="3">V3</option>
        </select>
        <button type="submit">Добавить шаг</button>
      </form>
    </li>
  );
}

function StepItem({ step, index, total, actions, projectId }) {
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
        {STEP_STATUS_VALUES.map((value) => (
          <option key={value} value={value}>{STEP_STATUS_LABELS[value]}</option>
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

export default function ProjectsSection({ projects, actions, onCreateProject }) {
  const [title, setTitle] = useState('');

  function submit(event) {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    onCreateProject(trimmed);
    setTitle('');
  }

  return (
    <section className="projects" aria-label="Проекты">
      <h3>Проекты</h3>
      {projects.length === 0 ? (
        <p className="placeholder">Проектов пока нет — создайте первый.</p>
      ) : (
        <ul className="project-list">
          {projects.map((project, index) => (
            <ProjectCard
              key={project.id}
              project={project}
              index={index}
              total={projects.length}
              actions={actions}
            />
          ))}
        </ul>
      )}
      <form className="project-create" onSubmit={submit}>
        <label className="visually-hidden" htmlFor="new-project-title">Название нового проекта</label>
        <input
          id="new-project-title"
          placeholder="Название проекта"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
        <button type="submit">Создать проект</button>
      </form>
    </section>
  );
}
