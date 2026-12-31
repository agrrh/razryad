import { describe, it, expect } from 'vitest';
import {
  validateRecurrence,
  isOverdue,
  lastOccurrence,
  describeRecurrence,
  todayString
} from './recurrence.js';

function d(dateStr) {
  return new Date(`${dateStr}T12:00:00`);
}

describe('validateRecurrence', () => {
  it('принимает корректные параметры каждого типа', () => {
    expect(validateRecurrence({ type: 'daily' })).toBeNull();
    expect(validateRecurrence({ type: 'weekly', weekdays: [1, 5] })).toBeNull();
    expect(validateRecurrence({ type: 'everyN', everyDays: 3 })).toBeNull();
    expect(validateRecurrence({ type: 'monthly', monthDay: 15 })).toBeNull();
  });

  it('отклоняет неизвестный тип и пустые параметры', () => {
    expect(validateRecurrence(null)).toBeTruthy();
    expect(validateRecurrence({ type: 'yearly' })).toBeTruthy();
  });

  it('требует хотя бы один день недели и валидные значения', () => {
    expect(validateRecurrence({ type: 'weekly', weekdays: [] })).toBeTruthy();
    expect(validateRecurrence({ type: 'weekly', weekdays: [7] })).toBeTruthy();
  });

  it('отклоняет невалидный интервал N', () => {
    expect(validateRecurrence({ type: 'everyN', everyDays: 0 })).toBeTruthy();
    expect(validateRecurrence({ type: 'everyN', everyDays: 2.5 })).toBeTruthy();
    expect(validateRecurrence({ type: 'everyN' })).toBeTruthy();
  });

  it('отклоняет день месяца вне 1–31', () => {
    expect(validateRecurrence({ type: 'monthly', monthDay: 0 })).toBeTruthy();
    expect(validateRecurrence({ type: 'monthly', monthDay: 32 })).toBeTruthy();
    expect(validateRecurrence({ type: 'monthly', monthDay: 1.5 })).toBeTruthy();
  });
});

describe('lastOccurrence', () => {
  it('находит последний наступивший день для ежедневного шаблона', () => {
    expect(lastOccurrence({ type: 'daily' }, d('2026-12-31'))).toBe('2026-12-31');
  });

  it('для «раз в N дней» считает от якоря', () => {
    const params = { type: 'everyN', everyDays: 3, anchorDate: '2026-12-28' };
    expect(lastOccurrence(params, d('2026-12-31'))).toBe('2026-12-31');
    expect(lastOccurrence(params, d('2026-12-30'))).toBe('2026-12-28');
  });

  it('для дней недели выбирает ближайший прошлый', () => {
    const params = { type: 'weekly', weekdays: [1, 3] };
    expect(lastOccurrence(params, d('2026-12-31'))).toBe('2026-12-30');
  });

  it('для ежемесячного учитывает короткий месяц', () => {
    const params = { type: 'monthly', monthDay: 31 };
    expect(lastOccurrence(params, d('2026-03-15'))).toBe('2026-02-28');
  });
});

describe('isOverdue', () => {
  it('ежедневный шаблон не просрочен', () => {
    expect(isOverdue({ type: 'daily' }, d('2026-12-31'))).toBe(false);
  });

  it('шаблон просрочен, если прошлый запланированный день уже прошёл', () => {
    const params = { type: 'weekly', weekdays: [2] };
    expect(isOverdue(params, d('2026-12-31'), '2026-12-20')).toBe(true);
  });

  it('шаблон не просрочен в день запланированного дня', () => {
    const params = { type: 'weekly', weekdays: [4] };
    expect(isOverdue(params, d('2026-12-31'))).toBe(false);
  });

  it('свежесозданный шаблон не просрочен: до даты создания прошлое игнорируется', () => {
    expect(isOverdue({ type: 'weekly', weekdays: [2] }, d('2026-12-31'), '2026-12-31')).toBe(false);
    expect(isOverdue({ type: 'monthly', monthDay: 15 }, d('2026-12-31'), '2026-12-31')).toBe(false);
    expect(isOverdue({ type: 'everyN', everyDays: 3, anchorDate: '2026-12-31' }, d('2026-12-31'), '2026-12-31')).toBe(false);
  });

  it('просрочка появляется, когда запланированный день после создания прошёл', () => {
    expect(isOverdue({ type: 'weekly', weekdays: [2] }, d('2026-12-31'), '2026-12-23')).toBe(true);
    expect(isOverdue({ type: 'monthly', monthDay: 15 }, d('2026-12-31'), '2026-12-14')).toBe(true);
  });

  it('createdDate не мешает, если сегодня запланированный день', () => {
    expect(isOverdue({ type: 'weekly', weekdays: [4] }, d('2026-12-31'), '2026-12-20')).toBe(false);
  });

  it('раз в N дней просрочен, если интервал прошёл', () => {
    const params = { type: 'everyN', everyDays: 5, anchorDate: '2026-12-25' };
    expect(isOverdue(params, d('2026-12-31'), '2026-12-25')).toBe(true);
  });
});

describe('describeRecurrence', () => {
  it('описывает каждый тип по-русски', () => {
    expect(describeRecurrence({ type: 'daily' })).toBe('Ежедневно');
    expect(describeRecurrence({ type: 'weekly', weekdays: [0, 5] })).toBe('Дни недели: вс, пт');
    expect(describeRecurrence({ type: 'everyN', everyDays: 1 })).toBe('Раз в 1 день');
    expect(describeRecurrence({ type: 'everyN', everyDays: 5 })).toBe('Раз в 5 дней');
    expect(describeRecurrence({ type: 'monthly', monthDay: 15 })).toBe('Ежемесячно, 15-е число');
  });
});

describe('todayString', () => {
  it('форматирует дату как YYYY-MM-DD', () => {
    expect(todayString(d('2026-12-31'))).toBe('2026-12-31');
  });
});
