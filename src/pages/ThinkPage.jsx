import { useState } from 'react';
import { loadState } from '../lib/storage.js';
import { readState, writeState } from '../lib/appState.js';
import { createPillar, createTemplate, isTemplateOverdue } from '../lib/pillars.js';
import { describeRecurrence } from '../lib/recurrence.js';
import PillarForm from '../components/PillarForm.jsx';
import TemplateForm from '../components/TemplateForm.jsx';
import ProjectsSection from '../components/ProjectsSection.jsx';
import TomorrowPreview from '../components/TomorrowPreview.jsx';
import DataSettings from '../components/DataSettings.jsx';
import * as projectsLib from '../lib/projects.js';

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
  const [pillars, setPillars] = useState(() => loadState().pillars ?? []);
  const [pillarFormOpen, setPillarFormOpen] = useState(false);
  const [templatePillarId, setTemplatePillarId] = useState(null);
  const [renamingPillarId, setRenamingPillarId] = useState(null);
  const [confirmingDeleteId, setConfirmingDeleteId] = useState(null);

  function persist(next) {
    setPillars(next);
    writeState({ pillars: next });
  }

  function addPillar(title) {
    const result = createPillar(title);
    if (result.error) return result.error;
    persist([...pillars, result.pillar]);
    setPillarFormOpen(false);
    return null;
  }

  function editPillar(id, title) {
    const name = (title || '').trim();
    if (!name) return 'Укажите название';
    persist(pillars.map((p) => (p.id === id ? { ...p, title: name } : p)));
    return null;
  }

  function removePillar(id) {
    persist(pillars.filter((p) => p.id !== id));
  }

  function movePillar(id, direction) {
    const index = pillars.findIndex((p) => p.id === id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= pillars.length) return;
    const next = [...pillars];
    [next[index], next[target]] = [next[target], next[index]];
    persist(next);
  }

  function addTemplate(pillarId, form) {
    const result = createTemplate(form);
    if (result.error) return result.error;
    persist(
      pillars.map((p) =>
        p.id === pillarId ? { ...p, templates: [...p.templates, result.template] } : p
      )
    );
    setTemplatePillarId(null);
    return null;
  }

  function removeTemplate(pillarId, templateId) {
    persist(
      pillars.map((p) =>
        p.id === pillarId
          ? { ...p, templates: p.templates.filter((t) => t.id !== templateId) }
          : p
      )
    );
  }

  const [projects, setProjects] = useState(() => loadState().projects ?? []);

  const apply = (fn) => {
    setProjects((current) => {
      const next = fn(current);
      writeState({ projects: next });
      return next;
    });
  };

  const actions = Object.fromEntries(
    projectActions.map((name) => [name, (...args) => apply((current) => projectsLib[name](current, ...args))])
  );

  return (
    <section className="page" aria-label="Думать">
      <h2>Думать</h2>
      {pillars.length === 0 && !pillarFormOpen && (
        <p className="placeholder">
          Столпов пока нет. Создайте первый — обычно их 1–3.
        </p>
      )}
      <ul className="pillar-list" aria-label="Столпы">
        {pillars.map((pillar, index) => (
          <li key={pillar.id} className="pillar">
            <div className="pillar-header">
              <span className="pillar-title">{pillar.title}</span>
              <div className="pillar-actions">
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Поднять «${pillar.title}»`}
                  disabled={index === 0}
                  onClick={() => movePillar(pillar.id, -1)}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Опустить «${pillar.title}»`}
                  disabled={index === pillars.length - 1}
                  onClick={() => movePillar(pillar.id, 1)}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Переименовать «${pillar.title}»`}
                  onClick={() => {
                    setRenamingPillarId(pillar.id);
                    setConfirmingDeleteId(null);
                  }}
                >
                  ✎
                </button>
                <button
                  type="button"
                  className="icon-button icon-button-danger"
                  aria-label={`Удалить «${pillar.title}»`}
                  onClick={() => {
                    setConfirmingDeleteId(pillar.id);
                    setRenamingPillarId(null);
                  }}
                >
                  ✕
                </button>
              </div>
            </div>
            {renamingPillarId === pillar.id && (
              <form
                className="inline-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  const input = event.target.elements.title;
                  const error = editPillar(pillar.id, input.value);
                  if (!error) setRenamingPillarId(null);
                  input.setCustomValidity(error || '');
                  if (error) input.reportValidity();
                }}
              >
                <input
                  name="title"
                  defaultValue={pillar.title}
                  aria-label="Название столпа"
                  required
                />
                <button type="submit" className="button button-secondary">
                  Сохранить
                </button>
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => setRenamingPillarId(null)}
                >
                  Отмена
                </button>
              </form>
            )}
            {confirmingDeleteId === pillar.id && (
              <div className="confirm-box" role="alert">
                <span>Удалить столп «{pillar.title}» и все его шаблоны?</span>
                <button type="button" className="button button-danger" onClick={() => {
                  removePillar(pillar.id);
                  setConfirmingDeleteId(null);
                }}>
                  Удалить
                </button>
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => setConfirmingDeleteId(null)}
                >
                  Отмена
                </button>
              </div>
            )}
            {pillar.templates.length > 0 && (
              <ul className="template-list">
                {pillar.templates.map((template) => {
                  const overdue = isTemplateOverdue(template);
                  return (
                    <li key={template.id} className="template">
                      <div className="template-info">
                        <span className={`template-title${overdue ? ' overdue' : ''}`}>
                          {template.title}
                        </span>
                        <span className="template-meta">
                          {describeRecurrence(template.recurrence)} · c {template.complexity}, v{' '}
                          {template.volume}
                        </span>
                        {overdue && <span className="badge badge-overdue">Просрочен</span>}
                      </div>
                      <button
                        type="button"
                        className="icon-button icon-button-danger"
                        aria-label={`Удалить шаблон «${template.title}»`}
                        onClick={() => removeTemplate(pillar.id, template.id)}
                      >
                        ✕
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            {templatePillarId === pillar.id ? (
              <TemplateForm
                onCancel={() => setTemplatePillarId(null)}
                onSubmit={(form) => addTemplate(pillar.id, form)}
              />
            ) : (
              <button
                type="button"
                className="button button-secondary"
                onClick={() => {
                  setPillarFormOpen(false);
                  setTemplatePillarId(pillar.id);
                }}
              >
                Добавить шаблон
              </button>
            )}
          </li>
        ))}
      </ul>
      {pillarFormOpen ? (
        <PillarForm onCancel={() => setPillarFormOpen(false)} onSubmit={addPillar} />
      ) : (
        <button
          type="button"
          className="button"
          onClick={() => {
            setTemplatePillarId(null);
            setPillarFormOpen(true);
          }}
        >
          Новый столп
        </button>
      )}
      <ProjectsSection projects={projects} actions={actions} onCreateProject={(title) => apply((current) => projectsLib.addProject(current, title))} />
      <div className="tomorrow-preview-wrapper">
        <TomorrowPreview state={readState()} />
      </div>
      <DataSettings />
    </section>
  );
}
