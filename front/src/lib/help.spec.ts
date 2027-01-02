import { describe, expect, it } from 'vitest';
import helpMarkdown from './help.md?raw';
import { renderHelp } from './help';

// Тесты рендерера — на фикстурах: help.md предназначен для свободного
// редактирования пользователем, пинить его конкретный контент бессмысленно.
// Дрейф контента при переносе проверен на момент переноса (зелёные прогоны
// до первых пользовательских правок файла).

describe('renderHelp', () => {
	it('рендерит strong и code', () => {
		const html = renderHelp('**Разряд** — PWA (`/plan`).');
		expect(html).toContain('<strong>Разряд</strong>');
		expect(html).toContain('<code>/plan</code>');
	});

	it('пропускает inline-HTML (kbd)', () => {
		const html = renderHelp('<kbd>W</kbd> или <kbd>Esc</kbd>');
		expect(html).toContain('<kbd>W</kbd>');
		expect(html).toContain('<kbd>Esc</kbd>');
	});

	it('режимы рендерятся списком', () => {
		const html = renderHelp('- **Думать**\n- **Делать**');
		expect(html).toMatch(/<ul>[\s\S]*Думать[\s\S]*<\/ul>/);
	});

	it('одиночные переносы строк даёт br', () => {
		const html = renderHelp('первая строка\nвторая строка');
		expect(html).toContain('<br');
	});

	it('рендерит live-файл help.md без ошибок', () => {
		// smoke: ?raw-импорт работает, файл не пустой, рендер не падает
		const html = renderHelp(helpMarkdown);
		expect(typeof html).toBe('string');
		expect(html.length).toBeGreaterThan(0);
	});
});
