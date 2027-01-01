import { describe, it, expect } from 'vitest';
import { generateBatch, previewTomorrow, templateDayStatus, dayProgress, addDays } from './batch.js';

function template(title, recurrence, complexity = 1, volume = 1, createdDate = '2026-12-01') {
  return { id: `t-${title}`, title, complexity, volume, recurrence, createdDate };
}

function step(title, complexity = 1, volume = 1, status = 'wait') {
  return { id: `s-${title}`, title, complexity, volume, status };
}

describe('templateDayStatus', () => {
  it('«дни недели»: попадает только в назначенные дни', () => {
    const t = template('ч', { type: 'weekly', weekdays: [2] }); // вторник
    // 2026-12-29 — вторник, 2026-12-31 — четверг.
    expect(templateDayStatus(t, '2026-12-29')).toBe('today');
    expect(templateDayStatus(t, '2026-12-31')).toBe('overdue');
  });

  it('«раз в N дней»: только дни из интервала от якоря', () => {
    const t = template('раз', { type: 'everyN', everyDays: 3, anchorDate: '2026-12-28' });
    expect(templateDayStatus(t, '2026-12-28')).toBe('today');
    expect(templateDayStatus(t, '2026-12-31')).toBe('today');
    expect(templateDayStatus(t, '2027-01-01')).toBe('overdue');
  });

  it('свежесозданный шаблон в день создания — «today», не «overdue»', () => {
    const t = template('свеж', { type: 'weekly', weekdays: [4] }, 1, 1, '2026-12-31');
    expect(templateDayStatus(t, '2026-12-31')).toBe('today');
    expect(templateDayStatus(t, '2026-12-30')).toBe('off');
  });

  it('просроченный — тот, у кого пропущен день раньше сегодняшнего', () => {
    const t = template('проср', { type: 'monthly', monthDay: 15 });
    expect(templateDayStatus(t, '2026-12-31')).toBe('overdue');
    expect(templateDayStatus(t, '2026-12-15')).toBe('today');
  });

  it('добавляет extra helper addDays', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });
});

describe('generateBatch: порядок', () => {
  it('столпы раньше проектов, один шаг на проект в первом круге', () => {
    const state = {
      dailyBudget: 50,
      pillars: [
        { id: 'p1', title: 'Столп 1', templates: [template('Ш1', { type: 'daily' })] },
        { id: 'p2', title: 'Столп 2', templates: [template('Ш2', { type: 'daily' })] }
      ],
      projects: [
        {
          id: 'pr1',
          title: 'Проект 1',
          steps: [step('Шаг 1а'), step('Шаг 1б')]
        }
      ]
    };
    const batch = generateBatch(state, '2026-12-31');
    // Первый круг: Ш1, Ш2 (столпы) + Шаг 1а (первый шаг проекта).
    // Второй круг при большом бюджете: остальные шаблоны отсутствуют, Шаг 1б попадает.
    expect(batch.map((task) => task.title)).toEqual(['Ш1', 'Ш2', 'Шаг 1а', 'Шаг 1б']);
    expect(batch.every((task, i) => task.order === i)).toBe(true);
  });

  it('внутри столпа просроченные раньше запланированных на сегодня', () => {
    const state = {
      dailyBudget: 50,
      pillars: [
        {
          id: 'p1',
          title: 'Столп',
          templates: [
            template('на сегодня', { type: 'weekly', weekdays: [4] }, 1, 1, '2026-12-01'),
            template('просрочен', { type: 'monthly', monthDay: 15 }, 1, 1, '2026-12-01')
          ]
        }
      ],
      projects: []
    };
    const batch = generateBatch(state, '2026-12-31');
    expect(batch.map((task) => task.title)).toEqual(['просрочен', 'на сегодня']);
  });

  it('столпы идут в порядке приоритета', () => {
    const state = {
      dailyBudget: 50,
      pillars: [
        { id: 'p1', title: 'Первый', templates: [template('из первого', { type: 'daily' })] },
        { id: 'p2', title: 'Второй', templates: [template('из второго', { type: 'daily' })] }
      ],
      projects: []
    };
    expect(generateBatch(state, '2026-12-31').map((t) => t.title)).toEqual(['из первого', 'из второго']);
  });
});

describe('generateBatch: бюджет', () => {
  it('партия не превышает бюджет по weight; выводящая за бюджет — не попадает', () => {
    const state = {
      dailyBudget: 4,
      pillars: [
        {
          id: 'p1',
          title: 'Столп',
          templates: [
            template('тяжёлый', { type: 'daily' }, 3, 3), // 13
            template('лёгкий', { type: 'daily' }, 1, 1) // 1
          ]
        }
      ],
      projects: []
    };
    const batch = generateBatch(state, '2026-12-31');
    const total = batch.reduce((sum, task) => sum + task.weight, 0);
    expect(total).toBeLessThanOrEqual(4);
    expect(batch.map((task) => task.title)).toEqual(['лёгкий']);
  });

  it('пустая партия не остаётся пустой: берётся одна самая лёгкая', () => {
    const state = {
      dailyBudget: 1,
      pillars: [
        {
          id: 'p1',
          title: 'Столп',
          templates: [
            template('средний', { type: 'daily' }, 2, 2), // 3
            template('лёгкий', { type: 'daily' }, 1, 1) // 1
          ]
        }
      ],
      projects: []
    };
    const batch = generateBatch(state, '2026-12-31');
    expect(batch).toHaveLength(1);
    expect(batch[0].title).toBe('лёгкий');
  });

  it('второй круг добавляет оставшиеся шаблоны, если бюджет позволяет', () => {
    const state = {
      dailyBudget: 10,
      pillars: [
        {
          id: 'p1',
          title: 'Столп',
          templates: [
            template('А', { type: 'daily' }, 1, 1),
            template('Б', { type: 'daily' }, 1, 1)
          ]
        }
      ],
      projects: []
    };
    const batch = generateBatch(state, '2026-12-31');
    expect(batch.map((task) => task.title)).toEqual(['А', 'Б']);
  });

  it('при ограниченном бюджете второй круг — остальные шаблоны, затем второй шаг проекта', () => {
    // Столп с двумя шаблонами (вес 1 и 1), проект с двумя шагами (вес 3 и 5). Бюджет 5.
    const state = {
      dailyBudget: 5,
      pillars: [
        {
          id: 'p1',
          title: 'Столп',
          templates: [
            template('А', { type: 'daily' }, 1, 1),
            template('Б', { type: 'daily' }, 1, 1)
          ]
        }
      ],
      projects: [
        { id: 'pr1', title: 'Проект', steps: [step('Шаг1', 2, 1), step('Шаг2', 3, 1)] }
      ]
    };
    // Первый круг: А (столп, 1) + Шаг1 (проект, 3) = 4.
    // Второй круг: остальные шаблоны — Б (1) влезает (итог 5); Шаг2 (5) — уже нет.
    expect(generateBatch(state, '2026-12-31').map((t) => t.title)).toEqual(['А', 'Шаг1', 'Б']);
  });

  it('первый круг: один шаг на проект, остальные шаблоны столпа — только второй круг', () => {
    // Бюджет 6: первый круг — А (1) + Шаг1 (3) + Шаг2... нет: один шаг на проект в первом круге.
    const state = {
      dailyBudget: 4,
      pillars: [
        {
          id: 'p1',
          title: 'Столп',
          templates: [
            template('А', { type: 'daily' }, 1, 1),
            template('Б', { type: 'daily' }, 1, 1)
          ]
        }
      ],
      projects: [
        { id: 'pr1', title: 'Проект', steps: [step('Шаг1', 1, 1), step('Шаг2', 1, 1)] }
      ]
    };
    // Первый круг: А (столп) + Шаг1 (проект) = 2. Второй круг по алгоритму:
    // остальные шаблоны (Б) и остальные шаги (Шаг2) → берутся в порядке кругов.
    expect(generateBatch(state, '2026-12-31').map((t) => t.title)).toEqual(['А', 'Шаг1', 'Б', 'Шаг2']);
  });

  it('fallback «одна самая лёгкая» учитывает кандидатов второго круга', () => {
    // Бюджет 1. Первый круг: тяжёлый шаг проекта (3) и шаблон (13) — не влезают.
    // Кандидат второго круга — лёгкий шаблон (1) — попадает как единственная задача.
    const state = {
      dailyBudget: 1,
      pillars: [
        {
          id: 'p1',
          title: 'Столп',
          templates: [template('тяжёлый шаблон', { type: 'daily' }, 3, 3)]
        }
      ],
      projects: [
        { id: 'pr1', title: 'Проект', steps: [step('тяжёлый шаг', 2, 2)] }
      ]
    };
    const batch = generateBatch(state, '2026-12-31');
    expect(batch).toHaveLength(1);
    expect(batch[0].title).toBe('тяжёлый шаг');
  });

  it('задача с невалидной оценкой weight в партию не попадает', () => {
    const state = {
      dailyBudget: 50,
      pillars: [
        {
          id: 'p1',
          title: 'Столп',
          templates: [template('битая', { type: 'daily' }, 5, 1), template('норм', { type: 'daily' })]
        }
      ],
      projects: []
    };
    const batch = generateBatch(state, '2026-12-31');
    expect(batch.map((task) => task.title)).toEqual(['норм']);
  });

  it('шаги не-«ожидает» не попадают в партию', () => {
    const state = {
      dailyBudget: 50,
      pillars: [],
      projects: [
        { id: 'pr1', title: 'Проект', steps: [step('сделан', 1, 1, 'done'), step('ждёт', 1, 1, 'wait')] }
      ]
    };
    expect(generateBatch(state, '2026-12-31').map((t) => t.title)).toEqual(['ждёт']);
  });

  it('пустое состояние — пустая партия без падений', () => {
    expect(generateBatch({ dailyBudget: 12, pillars: [], projects: [] }, '2026-12-31')).toEqual([]);
  });
});

describe('previewTomorrow', () => {
  it('превью завтра совпадает с генерацией на завтра', () => {
    const state = {
      dailyBudget: 50,
      pillars: [{ id: 'p1', title: 'Столп', templates: [template('утро', { type: 'daily' })] }],
      projects: [{ id: 'pr1', title: 'Проект', steps: [step('шаг')] }]
    };
    const preview = previewTomorrow(state, '2026-12-30');
    expect(preview.date).toBe('2026-12-31');
    expect(preview.tasks).toEqual(generateBatch(state, '2026-12-31'));
  });

  it('«дни недели»: не назначенный день — превью пустое', () => {
    const state = {
      dailyBudget: 50,
      pillars: [
        {
          id: 'p1',
          title: 'Столп',
          templates: [template('пт', { type: 'weekly', weekdays: [5] }, 1, 1, '2026-12-30')]
        }
      ],
      projects: []
    };
    // Завтра 31.12 — четверг, пятница не назначена: в превью ничего.
    const preview = previewTomorrow(state, '2026-12-30');
    expect(preview.tasks).toEqual([]);
    // В пятницу 02.01 шаблон запланирован — попадает в превью.
    expect(previewTomorrow(state, '2027-01-01').tasks.map((t) => t.title)).toEqual(['пт']);
  });

  it('«раз в N дней» в назначенный день попадает в превью', () => {
    const state = {
      dailyBudget: 50,
      pillars: [
        { id: 'p1', title: 'Столп', templates: [template('раз3', { type: 'everyN', everyDays: 3, anchorDate: '2026-12-29' })] }
      ],
      projects: []
    };
    // Завтра 31.12 — назначенный день интервала (29.12, 01.01...): попадает.
    expect(previewTomorrow(state, '2026-12-30').tasks.map((t) => t.title)).toEqual(['раз3']);
  });

  it('превью совпадает с генерацией при единственном кандидате тяжелее бюджета', () => {
    const state = {
      dailyBudget: 1,
      pillars: [
        { id: 'p1', title: 'Столп', templates: [template('тяжёлый', { type: 'daily' }, 3, 3)] }
      ],
      projects: []
    };
    const preview = previewTomorrow(state, '2026-12-30');
    expect(preview.tasks).toEqual(generateBatch(state, '2026-12-31'));
    expect(preview.tasks.map((t) => t.title)).toEqual(['тяжёлый']);
  });
});

describe('dayProgress', () => {
  it('считает суммарный weight и число задач партии', () => {
    const batch = [
      { id: 'template:t1', sourceId: 't1', weight: 3 },
      { id: 'step:s1', sourceId: 's1', weight: 5 }
    ];
    const state = { dayLog: {} };
    expect(dayProgress(state, '2026-12-31', batch, 12)).toEqual({
      doneWeight: 0,
      totalWeight: 8,
      taskCount: 2,
      budget: 12
    });
  });

  it('считает выполненный weight по записям дня', () => {
    const batch = [
      { id: 'template:t1', sourceId: 't1', weight: 3 },
      { id: 'step:s1', sourceId: 's1', weight: 5 }
    ];
    const state = { dayLog: { '2026-12-31': { completed: ['t1'], deferred: [], skipped: [], extra: [] } } };
    expect(dayProgress(state, '2026-12-31', batch, 12).doneWeight).toBe(3);
  });
});
