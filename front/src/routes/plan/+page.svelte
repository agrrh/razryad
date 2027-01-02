<script lang="ts">
	// Плейсхолдер вместо реальных данных: точка подключения состояния
	// в будущих задачах (столпы, проекты, счётчики, теги).
	const sections = [
		{ title: 'Столпы', items: ['foo', 'bar'] },
		{ title: 'Проекты', items: ['foo', 'bar', 'baz', 'flemkh', 'kerk'] }
	];
</script>

<h1 class="sr-only">Думать</h1>

{#each sections as section (section.title)}
	<section>
		<h2 class="title is-5">{section.title}</h2>
		<div class="card-row">
			{#each section.items as name (name)}
				<button type="button" class="card item-card">
					<div class="card-content">
						<p class="title is-6">{name}</p>
						<!-- здесь счётчики и теги -->
						<div class="item-meta"></div>
					</div>
				</button>
			{/each}
			<button type="button" class="card add-card" aria-label="Добавить">+</button>
		</div>
	</section>
{/each}

<style>
	section + section {
		margin-top: 2rem;
	}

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

	/* сетка: по 4 карточки в ряд, ячейки одинаковые */
	.card-row {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 1rem;
	}

	/* button из коробки даёт фокус и Enter/Space; UA-шрифт сбрасываем,
	   чтобы .card рисовала карточку, а не кнопка; рамку и фон задаёт
	   общий стиль карточки ниже */
	.item-card,
	.add-card {
		padding: 0;
		font: inherit;
		color: inherit;
		cursor: pointer;
	}

	/* ширину карточки задаёт колонка сетки, а высота выводится из
	   соотношения сторон — оно всегда 4:3 при любой ширине вьюпорта;
	   поверхность чуть выделена фоном, border явный, тени нет */
	.card-row > .card {
		aspect-ratio: 4 / 3;
		background-color: var(--bulma-scheme-main-bis);
		border: 1px solid var(--bulma-border);
		box-shadow: none;
	}

	/* bulma вешает .title margin-bottom, когда title не последний ребёнок
	   (им не является: за ним идёт пустой item-meta); обнуляем, чтобы пустой
	   slot не давал зазор под именем */
	.item-card .title {
		margin-bottom: 0;
	}

	/* по вайрфрейму имя в карточке по центру и по вертикали тоже */
	.item-card .card-content {
		height: 100%;
		display: flex;
		flex-direction: column;
		justify-content: center;
	}

	/* hover-отклик без тени: рамка темнеет; одинаково у обеих карточек */
	.item-card:hover,
	.add-card:hover {
		border-color: var(--bulma-border-hover);
	}

	.item-card:focus-visible {
		outline: 2px solid var(--bulma-link);
		outline-offset: 2px;
	}

	.add-card {
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 1.5rem;
		color: var(--bulma-text-weak);
	}
</style>
