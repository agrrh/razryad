<script lang="ts">
	let { onclose }: { onclose: () => void } = $props();

	let closeButton: HTMLButtonElement | undefined = $state();

	$effect(() => {
		closeButton?.focus();
	});
</script>

<div
	class="modal is-active"
	role="dialog"
	aria-modal="true"
	aria-labelledby="help-title"
	tabindex={-1}
>
	<div
		class="modal-background"
		role="presentation"
		onclick={onclose}
		onkeydown={(e) => {
			if (e.key === 'Escape') onclose();
		}}
	></div>
	<div class="modal-content help-content">
		<div class="card">
			<button
				class="modal-close"
				title="Закрыть"
				aria-label="Закрыть"
				bind:this={closeButton}
				onclick={onclose}
			></button>
			<div class="card-content">
				<h2 id="help-title" class="title is-4">Помощь</h2>

				<p>
					<strong>Разряд</strong> — PWA для методики «Делать / Думать». Два режима:
				</p>
				<ul>
					<li>
						<strong>Думать</strong> (<code>/plan</code>) — планирование: столпы и проекты с шагами.
					</li>
					<li>
						<strong>Делать</strong> (<code>/act</code>) — выполнение: задачи дня с дневным лимитом
						по весу (weight).
					</li>
				</ul>

				<p>Данные хранятся локально в браузере (localStorage): без аккаунта и сервера.</p>

				<p>
					Горячие клавиши:<br />
					<kbd>W</kbd> или <kbd>Ц</kbd> — переключение режимов «Думать» ↔ «Делать»<br />
					<kbd>?</kbd> или <kbd>,</kbd> — показать / скрыть эту помощь<br />
					<kbd>Esc</kbd> — закрыть это окно
				</p>
			</div>
		</div>
	</div>
</div>

<style>
	/* полноразмерный модал: 80% высоты и ширины, ширина не более 1000px */
	.help-content {
		height: 80%;
		max-height: 80%;
		max-width: 1000px;
		width: 80%;
	}

	.help-content > .card {
		height: 100%;
	}

	/* если текст не влезает — скроллим внутри карточки,
	   чтобы крестик закрытия оставался на месте */
	.card-content {
		height: 100%;
		overflow: auto;
	}

	/* в bulma 1.x .modal-close — position:relative (поток), поэтому
	   позиционируем крестик сами: угол карточки (у .card есть position:relative) */
	.modal-close {
		position: absolute;
		right: 1rem;
		top: 1rem;
		z-index: 1;

		/* у bulma .modal-close — прозрачный фон и белый крестик
		   (--bulma-delete-color), поэтому на светлой карточке он сливается.
		   Делаем крестик схемотемным: тёмный в светлой теме, светлый в тёмной */
		--bulma-delete-color: var(--bulma-text-strong);
	}
</style>
