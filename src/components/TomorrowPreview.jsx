import { previewTomorrow } from '../lib/batch.js';
import { todayString } from '../lib/recurrence.js';
import { formatDateRu } from '../lib/dates.js';
import BatchList from './BatchList.jsx';

export default function TomorrowPreview({ state }) {
  const preview = previewTomorrow(state, todayString());
  return (
    <section className="preview-section" aria-label="Превью завтра">
      <p className="preview-date">Завтра, {formatDateRu(preview.date)}</p>
      <BatchList
        listLabel="Превью на завтра"
        tasks={preview.tasks}
        emptyText="Завтра генерировать нечего: ни один шаблон не назначен и нет шагов «ожидает»."
      />
    </section>
  );
}
