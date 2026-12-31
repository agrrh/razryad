import { describe, it, expect } from 'vitest';
import {
  addProject,
  renameProject,
  removeProject,
  moveProject,
  addStep,
  updateStep,
  removeStep,
  moveStep,
  setStepStatus
} from './projects.js';

describe('projects lib', () => {
  it('addProject создаёт проект с пустыми шагами', () => {
    const [project] = addProject([], 'Первый');
    expect(project.title).toBe('Первый');
    expect(project.steps).toEqual([]);
    expect(project.id).toBeTruthy();
  });

  it('renameProject и removeProject меняют список', () => {
    const [a, b] = addProject(addProject([], 'A'), 'B');
    expect(renameProject([a, b], a.id, 'A2')[0].title).toBe('A2');
    expect(removeProject([a, b], a.id)).toEqual([b]);
  });

  it('moveProject меняет порядок и не выходит за границы', () => {
    const [a, b, c] = addProject(addProject(addProject([], 'A'), 'B'), 'C');
    const titles = (list) => list.map((project) => project.title);
    expect(titles(moveProject([a, b, c], c.id, 'up'))).toEqual(['A', 'C', 'B']);
    expect(titles(moveProject([a, b, c], a.id, 'up'))).toEqual(['A', 'B', 'C']);
    expect(titles(moveProject([a, b, c], c.id, 'down'))).toEqual(['A', 'B', 'C']);
  });

  it('addStep добавляет шаг со состоянием «ожидает» и оценкой', () => {
    const [project] = addProject([], 'P');
    const withStep = addStep([project], project.id, { title: 'Шаг 1', complexity: 2, volume: 3 });
    const step = withStep[0].steps[0];
    expect(step.title).toBe('Шаг 1');
    expect(step.complexity).toBe(2);
    expect(step.volume).toBe(3);
    expect(step.status).toBe('wait');
  });

  it('updateStep правит поля шага', () => {
    const [project] = addProject([], 'P');
    const withStep = addStep([project], project.id, { title: 'Шаг', complexity: 1, volume: 1 });
    const updated = updateStep(withStep, project.id, withStep[0].steps[0].id, { title: 'Шаг 2', complexity: 3 });
    const step = updated[0].steps[0];
    expect(step.title).toBe('Шаг 2');
    expect(step.complexity).toBe(3);
    expect(step.volume).toBe(1);
  });

  it('removeStep удаляет шаг', () => {
    const [project] = addProject([], 'P');
    const withStep = addStep([project], project.id, { title: 'Шаг', complexity: 1, volume: 1 });
    expect(removeStep(withStep, project.id, withStep[0].steps[0].id)[0].steps).toEqual([]);
  });

  it('moveStep меняет порядок шагов и не выходит за границы', () => {
    const [project] = addProject([], 'P');
    let withSteps = addStep([project], project.id, { title: 'S1', complexity: 1, volume: 1 });
    withSteps = addStep(withSteps, project.id, { title: 'S2', complexity: 1, volume: 1 });
    withSteps = addStep(withSteps, project.id, { title: 'S3', complexity: 1, volume: 1 });
    const titles = (list) => list[0].steps.map((step) => step.title);
    expect(titles(moveStep(withSteps, project.id, withSteps[0].steps[2].id, 'up'))).toEqual(['S1', 'S3', 'S2']);
    expect(titles(moveStep(withSteps, project.id, withSteps[0].steps[0].id, 'up'))).toEqual(['S1', 'S2', 'S3']);
    expect(titles(moveStep(withSteps, project.id, withSteps[0].steps[2].id, 'down'))).toEqual(['S1', 'S2', 'S3']);
  });

  it('setStepStatus переключает состояние шага', () => {
    const [project] = addProject([], 'P');
    const withStep = addStep([project], project.id, { title: 'Шаг', complexity: 1, volume: 1 });
    const stepId = withStep[0].steps[0].id;
    const deferred = setStepStatus(withStep, project.id, stepId, 'deferred');
    expect(deferred[0].steps[0].status).toBe('deferred');
    const blocked = setStepStatus(deferred, project.id, stepId, 'blocked');
    expect(blocked[0].steps[0].status).toBe('blocked');
  });
});
