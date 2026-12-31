import { validateRecurrence, todayString } from './recurrence.js';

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
  const template = {
    id: crypto.randomUUID(),
    title: form.title.trim(),
    complexity: form.complexity,
    volume: form.volume,
    recurrence: { ...form.recurrence },
    createdDate: todayString()
  };
  if (form.recurrence.type === 'everyN' && form.recurrence.anchorDate) {
    template.recurrence.anchorDate = form.recurrence.anchorDate;
  }
  return { template };
}
