<script lang="ts">
	// Плейсхолдер вместо реальных данных: точка подключения состояния
	// в будущих задачах (партия дня, пропуск, отложка).
	const tasks = ['Задача', 'Задача', 'Задача', 'Задача', 'Задача'];
</script>

<h1 class="sr-only">Делать</h1>

<!-- временный заголовок страницы: заменится, когда появится реальный контент -->
<h2 class="title is-5">Дела на сегодня</h2>

<ul class="task-list">
	{#each tasks as title, i (i)}
		<li class="task-row">
			<label class="task-label">
				<input type="checkbox" />
				<span>{title}</span>
			</label>
			<button type="button" class="button is-small skip">Пропустить</button>
		</li>
	{/each}
</ul>

<style>
	/* скрыто для глаза, но доступно скринридерам: иерархия заголовков */
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		padding: 0;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		border: 0;
	}

	.task-list {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* поверхность в едином языке с карточками /plan: чуть выделенный
	   фон, явный border, без тени; ширина строки ограничена 600px */
	.task-row {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		width: 80%;
		max-width: 800px;
		margin-inline: auto; /* центрируем строку в контейнере */
		padding: 0.5rem 0.75rem;
		background-color: var(--bulma-scheme-main-bis);
		border: 1px solid var(--bulma-border);
		border-radius: var(--bulma-card-radius);
	}

	.task-label {
		display: flex;
		flex: 1;
		align-items: center;
		gap: 0.5rem;
		cursor: pointer;
	}

	/* «Пропустить» скрыта по умолчанию, но место зарезервировано:
	   появление кнопки не дёргает раскладку строки */
	.task-row .skip {
		visibility: hidden;
		opacity: 0;
	}

	/* видна при наведении на строку или при фокусе внутри неё
	   (Tab до чекбокса → кнопка появляется и табbable) */
	.task-row:hover .skip,
	.task-row:focus-within .skip {
		visibility: visible;
		opacity: 1;
	}
</style>
