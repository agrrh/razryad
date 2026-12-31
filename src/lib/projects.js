export const STEP_STATUS_VALUES = ['wait', 'done', 'deferred', 'blocked'];

export const STEP_STATUS_LABELS = {
  wait: 'Ожидает',
  done: 'Сделан',
  deferred: 'Отложен',
  blocked: 'Заблокирован'
};

function createId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function swap(array, index, target) {
  const next = [...array];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

export function addProject(projects, title) {
  return [...projects, { id: createId(), title, steps: [] }];
}

export function renameProject(projects, id, title) {
  return projects.map((project) => (project.id === id ? { ...project, title } : project));
}

export function removeProject(projects, id) {
  return projects.filter((project) => project.id !== id);
}

export function moveProject(projects, id, direction) {
  const index = projects.findIndex((project) => project.id === id);
  const target = direction === 'up' ? index - 1 : index + 1;
  if (index < 0 || target < 0 || target >= projects.length) return projects;
  return swap(projects, index, target);
}

export function addStep(projects, projectId, { title, complexity, volume }) {
  const step = { id: createId(), title, complexity, volume, status: 'wait' };
  return projects.map((project) =>
    project.id === projectId ? { ...project, steps: [...project.steps, step] } : project
  );
}

export function updateStep(projects, projectId, stepId, patch) {
  return projects.map((project) =>
    project.id === projectId
      ? { ...project, steps: project.steps.map((step) => (step.id === stepId ? { ...step, ...patch } : step)) }
      : project
  );
}

export function removeStep(projects, projectId, stepId) {
  return projects.map((project) =>
    project.id === projectId ? { ...project, steps: project.steps.filter((step) => step.id !== stepId) } : project
  );
}

export function moveStep(projects, projectId, stepId, direction) {
  return projects.map((project) => {
    if (project.id !== projectId) return project;
    const index = project.steps.findIndex((step) => step.id === stepId);
    const target = direction === 'up' ? index - 1 : index + 1;
    if (index < 0 || target < 0 || target >= project.steps.length) return project;
    return { ...project, steps: swap(project.steps, index, target) };
  });
}

export function setStepStatus(projects, projectId, stepId, status) {
  return updateStep(projects, projectId, stepId, { status });
}
