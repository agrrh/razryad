const WEEKDAY_LABELS = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];

export const RECURRENCE_TYPES = ['daily', 'weekly', 'everyN', 'monthly'];

function toDayString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function todayString(today = new Date()) {
  return toDayString(today);
}

function daysBetween(from, to) {
  const msPerDay = 24 * 60 * 60 * 1000;
  const utcFrom = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const utcTo = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((utcTo - utcFrom) / msPerDay);
}

export function validateRecurrence(params) {
  if (!params || !RECURRENCE_TYPES.includes(params.type)) {
    return 'Выберите периодичность';
  }
  if (params.type === 'weekly') {
    const days = params.weekdays;
    if (!Array.isArray(days) || days.length === 0) {
      return 'Выберите хотя бы один день недели';
    }
    if (days.some((day) => !Number.isInteger(day) || day < 0 || day > 6)) {
      return 'Некорректные дни недели';
    }
  }
  if (params.type === 'everyN') {
    if (!Number.isInteger(params.everyDays) || params.everyDays < 1) {
      return 'Интервал должен быть целым числом от 1';
    }
  }
  if (params.type === 'monthly') {
    if (!Number.isInteger(params.monthDay) || params.monthDay < 1 || params.monthDay > 31) {
      return 'День месяца должен быть от 1 до 31';
    }
  }
  return null;
}

function scheduledDatesBetween(params, fromDate, toDate) {
  const dates = [];
  if (params.type === 'daily') {
    for (let date = new Date(fromDate); date <= toDate; date.setDate(date.getDate() + 1)) {
      dates.push(toDayString(date));
    }
    return dates;
  }
  if (params.type === 'weekly') {
    for (let date = new Date(fromDate); date <= toDate; date.setDate(date.getDate() + 1)) {
      if (params.weekdays.includes(date.getDay())) {
        dates.push(toDayString(date));
      }
    }
    return dates;
  }
  if (params.type === 'everyN') {
    const anchor = params.anchorDate
      ? new Date(`${params.anchorDate}T00:00:00`)
      : new Date(2000, 0, 1);
    const diff = daysBetween(anchor, fromDate);
    const offset = ((diff % params.everyDays) + params.everyDays) % params.everyDays;
    if (offset !== 0) {
      fromDate = new Date(fromDate);
      fromDate.setDate(fromDate.getDate() + (params.everyDays - offset));
    }
    for (let date = fromDate; date <= toDate; date.setDate(date.getDate() + params.everyDays)) {
      dates.push(toDayString(date));
    }
    return dates;
  }
  for (let date = new Date(fromDate); date <= toDate; date.setDate(date.getDate() + 1)) {
    const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    if (date.getDate() === Math.min(params.monthDay, lastDay)) {
      dates.push(toDayString(date));
    }
  }
  return dates;
}

// Последний запланированный день, который уже наступил (не превышает today).
export function lastOccurrence(params, today = new Date()) {
  const todayStr = todayString(today);
  let last = null;
  for (const date of scheduledDatesBetween(params, new Date(2000, 0, 1), today)) {
    if (date <= todayStr) last = date;
  }
  return last;
}

// Просрочка считается только по запланированным дням после createdDate
// (дата создания шаблона, YYYY-MM-DD): если запланированный день после создания
// уже прошёл, а сегодня не запланирован — шаблон просрочен. Свежесозданный
// шаблон просрочен быть не может.
export function isOverdue(params, today = new Date(), createdDate = null) {
  const todayStr = todayString(today);
  const startDate = createdDate ? new Date(`${createdDate}T00:00:00`) : new Date(2000, 0, 1);
  const dates = scheduledDatesBetween(params, startDate, today);
  const lastPassed = dates.filter((date) => date <= todayStr).pop();
  if (!lastPassed) return false;
  return lastPassed < todayStr;
}

export function describeRecurrence(params) {
  if (!params || !RECURRENCE_TYPES.includes(params.type)) return '';
  if (params.type === 'daily') return 'Ежедневно';
  if (params.type === 'weekly') {
    return `Дни недели: ${[...params.weekdays].sort().map((d) => WEEKDAY_LABELS[d]).join(', ')}`;
  }
  if (params.type === 'everyN') return `Раз в ${params.everyDays} ${pluralDays(params.everyDays)}`;
  return `Ежемесячно, ${params.monthDay}-е число`;
}

function pluralDays(n) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return 'день';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'дня';
  return 'дней';
}

// Все запланированные дни шаблона в диапазоне fromDate..toDate (YYYY-MM-DD строки).
export function scheduledDates(params, fromDate, toDate) {
  return scheduledDatesBetween(params, new Date(`${fromDate}T00:00:00`), new Date(`${toDate}T00:00:00`));
}
