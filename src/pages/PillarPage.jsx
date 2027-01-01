import { useSyncExternalStore, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { subscribe, getSnapshot, writeState } from '../lib/appState.js';
import { createTemplate, isTemplateOverdue } from '../lib/pillars.js';
import { describeRecurrence } from '../lib/recurrence.js';
import TemplateForm from '../components/TemplateForm.jsx';

// Страница столпа: переименование, порядок, удаление и шаблоны.
export default function PillarPage() {
  const { pillarId } = useParams();
  const navigate = useNavigate();
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const pillars = state.pillars ?? [];
  const [renaming, setRenaming] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [templateFormOpen, setTemplateFormOpen] = useState(false);

  const index = pillars.findIndex((p) => p.id === pillarId);
  const pillar = index >= 0 ? pillars[index] : null;

  function persist(next) {
    writeState({ pillars: next });
  }

  if (!pillar) {
    return (
      <section className="page" aria-label="Столп не найден">
        <p className="placeholder" role="alert">Столп не найден.</p>
        <Link to="/dumat" className="button button-secondary">К списку столпов</Link>
      </section>
    );
  }

  function editTitle(title) {
    const name = (title || '').trim();
    if (!name) return 'Укажите название';
    persist(pillars.map((p) => (p.id === pillarId ? { ...p, title: name } : p)));
    setRenaming(false);
    return null;
  }

  function remove() {
    persist(pillars.filter((p) => p.id !== pillarId));
    navigate('/dumat');
  }

  function move(direction) {
    const target = index + direction;
    if (target < 0 || target >= pillars.length) return;
    const next = [...pillars];
    [next[index], next[target]] = [next[target], next[index]];
    persist(next);
  }

  function addTemplate(form) {
    const result = createTemplate(form);
    if (result.error) return result.error;
    persist(
      pillars.map((p) =>
        p.id === pillarId ? { ...p, templates: [...p.templates, result.template] } : p
      )
    );
    setTemplateFormOpen(false);
    return null;
  }

  function removeTemplate(templateId) {
    persist(
      pillars.map((p) =>
        p.id === pillarId
          ? { ...p, templates: p.templates.filter((t) => t.id !== templateId) }
          : p
      )
    );
  }

  return (
    <section className="page" aria-label={`Столп «${pillar.title}»`}>
      <Link to="/dumat" className="back-link">← К списку столпов</Link>
      <div className="detail-header">
        <h2>{pillar.title}</h2>
        <div className="pillar-actions">
          <button
            type="button"
            className="icon-button"
            aria-label={`Поднять «${pillar.title}»`}
            disabled={index === 0}
            onClick={() => move(-1)}
          >
            ↑
          </button>
          <button
            type="button"
            className="icon-button"
            aria-label={`Опустить «${pillar.title}»`}
            disabled={index === pillars.length - 1}
            onClick={() => move(1)}
          >
            ↓
          </button>
          <button
            type="button"
            className="icon-button"
            aria-label={`Переименовать «${pillar.title}»`}
            onClick={() => setRenaming(true)}
          >
            ✎
          </button>
          <button
            type="button"
            className="icon-button icon-button-danger"
            aria-label={`Удалить «${pillar.title}»`}
            onClick={() => setConfirmingDelete(true)}
          >
            ✕
          </button>
        </div>
      </div>

      {renaming && (
        <form
          className="inline-form"
          onSubmit={(event) => {
            event.preventDefault();
            const input = event.target.elements.title;
            const error = editTitle(input.value);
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
            onClick={() => setRenaming(false)}
          >
            Отмена
          </button>
        </form>
      )}

      {confirmingDelete && (
        <div className="confirm-box" role="alert">
          <span>Удалить столп «{pillar.title}» и все его шаблоны?</span>
          <button type="button" className="button button-danger" onClick={remove}>
            Удалить
          </button>
          <button
            type="button"
            className="button button-secondary"
            onClick={() => setConfirmingDelete(false)}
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
                  onClick={() => removeTemplate(template.id)}
                >
                  ✕
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {templateFormOpen ? (
        <TemplateForm
          onCancel={() => setTemplateFormOpen(false)}
          onSubmit={addTemplate}
        />
      ) : (
        <button
          type="button"
          className="button button-secondary"
          onClick={() => setTemplateFormOpen(true)}
        >
          Добавить шаблон
        </button>
      )}
    </section>
  );
}
