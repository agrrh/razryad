import { validateRecurrence, todayString, isOverdue } from './recurrence.js';

const LEVELS = new Set([1, 2, 3]);

export function validateTemplate(form) {
  const title = (form.title || '').trim();
  if (!title) return 'Укажите название';
  if (!LEVELS.has(form.complexity) || !LEVELS.has(form.volume)) {
    return 'Complexity и volume — целые числа от 1 до 3';
  }
  return validateRecurrence(form.recurrence);
}

export function createPillar(title) {
  const name = (title || '').trim();
  if (!name) return { error: 'Укажите название' };
  return { pillar: { id: crypto.randomUUID(), title: name, templates: [] } };
}

export function createTemplate(form) {
  const error = validateTemplate(form);
  if (error) return { error };
  const createdDate = todayString();
  const recurrence = { ...form.recurrence };
  if (recurrence.type === 'everyN' && !recurrence.anchorDate) {
    recurrence.anchorDate = createdDate;
  }
  const template = {
    id: crypto.randomUUID(),
    title: form.title.trim(),
    complexity: form.complexity,
    volume: form.volume,
    recurrence,
    createdDate
  };
  return { template };
}

export function isTemplateOverdue(template, today = new Date()) {
  return isOverdue(template.recurrence, today, template.createdDate ?? null);
}
