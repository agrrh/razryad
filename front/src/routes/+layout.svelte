<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import HelpModal from '#lib/HelpModal.svelte';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';

	import '../app.css';

	let { children }: LayoutProps = $props();

	let helpOpen = $state(false);
	let lastFocused: HTMLElement | null = null;

	function openHelp() {
		lastFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
		helpOpen = true;
	}

	function closeHelp() {
		helpOpen = false;
		lastFocused?.focus();
	}

	const modes = {
		plan: { label: 'Думать', href: '/plan' },
		act: { label: 'Делать', href: '/act' }
	} as const;

	type Mode = keyof typeof modes;

	// текущий режим по URL; на других страницах (главная) режим не подсвечивается
	const current = $derived<Mode | null>(
		page.url.pathname.startsWith('/act')
			? 'act'
			: page.url.pathname.startsWith('/plan')
				? 'plan'
				: null
	);

	function toggle() {
		const next: Mode = current === 'act' ? 'plan' : 'act';
		void goto(resolve(modes[next].href));
	}

	function onKeydown(e: KeyboardEvent) {
		if (e.metaKey || e.ctrlKey || e.altKey) return;
		const el = e.target;
		const typing =
			el instanceof HTMLElement &&
			(el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);

		// Помощь: `?` (Shift+/ на латинской) или `,` — символ «запятая» в любой
		// раскладке (на русской это клавиша правее «ю»), плюс физическая клавиша Comma
		if (e.key === '?' || e.key === ',' || e.code === 'Comma') {
			if (typing) return;
			e.preventDefault();
			if (helpOpen) {
				closeHelp();
			} else {
				openHelp();
			}
			return;
		}

		if (e.key === 'Escape' && helpOpen) {
			closeHelp();
			return;
		}

		// пока открыта помощь, режим не переключаем
		if (helpOpen) return;

		// e.code — физическая клавиша: сработает и на «w», и на русской раскладке («ц»)
		if (e.code !== 'KeyW' || typing) return;
		e.preventDefault();
		toggle();
	}
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<svelte:window onkeydown={onKeydown} />

<header>
	<div class="container page-wrap">
		<nav class="level navbar-area">
			<div class="level-left">
				<div class="level-item">
					<a href={resolve('/')} class="brand">Разряд</a>
				</div>
				<div class="level-item mode-toggle">
					<a
						href={resolve(modes.plan.href)}
						class={current === 'plan' ? 'active' : ''}
						aria-current={current === 'plan' ? 'page' : undefined}
					>
						{modes.plan.label}
					</a>
					<kbd class="hotkey" title="Переключить режим (W / Ц)">w</kbd>
					<a
						href={resolve(modes.act.href)}
						class={current === 'act' ? 'active' : ''}
						aria-current={current === 'act' ? 'page' : undefined}
					>
						{modes.act.label}
					</a>
				</div>
			</div>
			<div class="level-right">
				<div class="level-item mode-toggle">
					<span class="help-label">Помощь</span>
					<kbd class="hotkey" title="Показать помощь">?</kbd>
				</div>
			</div>
		</nav>
	</div>
</header>

<main>
	<div class="container page-wrap">
		{@render children()}
	</div>
</main>

{#if helpOpen}
	<HelpModal onclose={closeHelp} />
{/if}

<style>
	/* контейнер bulma: тянется на всю ширину и ограничен 1200px */
	.page-wrap {
		margin-inline: auto;
		max-width: 1200px;
		padding-inline: 1rem;
	}

	.navbar-area {
		padding-block: 1rem;
	}

	/* bulma переводит .level в row-раскладку только с 769px:
	   ниже этого уровня он column, и там baseline-выравнивание ни к чему */
	@media screen and (min-width: 769px) {
		.navbar-area,
		.level-left,
		.level-right {
			align-items: baseline;
		}
	}

	.brand {
		color: var(--bulma-text-strong);
		font-size: 1.4em;
		font-weight: 600;
	}

	.mode-toggle {
		align-items: baseline;
		flex-wrap: nowrap;
		gap: 0.6rem;
	}

	.mode-toggle > * {
		white-space: nowrap;
	}

	.mode-toggle a {
		color: var(--bulma-text-strong);
	}

	.mode-toggle a.active {
		color: var(--bulma-link);
	}

	.help-label {
		color: var(--bulma-text-strong);
	}
</style>
