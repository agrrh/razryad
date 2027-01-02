import { marked } from 'marked';

/**
 * Рендерит markdown помощи в HTML для модала.
 * breaks: true — одиночный перенос строки даёт <br> (блок горячих клавиш).
 */
export function renderHelp(markdown: string): string {
	return marked.parse(markdown, { breaks: true }) as string;
}
