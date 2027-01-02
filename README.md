# Разряд (Razryad)

PWA для методики «Делать / Думать»: два режима — выполнение (с дневным лимитом
по `weight`) и планирование (столпы и проекты).

Канонический адрес: razryad.agrrh.com

## Стек

- **SvelteKit 3 + Svelte 5** (runes mode) + **TypeScript** — фронтенд живёт
  в каталоге `front/`.
- **Vite 8** — сборка и dev-сервер.
- **@sveltejs/adapter-static** — полностью статическая сборка
  (`prerender = true`), подходит для PWA-хостинга.
- **CSS: [Bulma](https://bulma.io)** — фреймворк без JS, подключён через CDN
  в `front/src/app.html` (версия зафиксирована: `bulma@1.0.4`). Контейнер —
  `.container` с оверрайдом до 1200px; общие мелкие стили (например, `kbd`) —
  в `front/src/app.css`.
- **Тесты**: Vitest (browser mode через `@vitest/browser-playwright` +
  `vitest-browser-svelte`) и Playwright для e2e.
- **ESLint + Prettier** — линтеры и форматирование.

## Запуск

Все команды — из каталога `front/`:

```bash
cd front
npm install
npm run dev     # dev-сервер, http://localhost:5173
```

## Сборка

```bash
npm run build    # статическая прод-сборка в build/
npm run preview  # локальный предпросмотр прод-сборки
```

## Проверки и тесты

```bash
npm run check     # svelte-check (типы и Svelte-ошибки)
npm run lint      # prettier --check + eslint
npm run format    # prettier --write
npm run test:unit # vitest (unit + component tests)
npm run test:e2e  # playwright e2e
npm run test      # всё вместе
```

## Структура

- `front/src/routes/` — маршруты SvelteKit:
  - `+layout.svelte` — общий layout: navbar (шапка) + main, контейнеры до
    1200px, `+layout.ts` — `prerender = true`.
  - `+page.svelte` — главная страница (пока заготовка из шаблона `sv`).
  - `plan/` — «Думать» (планирование), `act/` — «Делать» (выполнение);
    переключение — переключателем в navbar («Думать [w] Делать») или
    клавишей `W`/`Ц`; `?` — модальное окно помощи.
  - `demo/` — демо-страницы аддонов (`sv add`), удаляются по мере
    необходимости.
- `front/src/lib/` — переиспользуемый код: `assets/` (favicon и пр.),
  `vitest-examples/` — примеры unit/component-тестов.
- `front/static/` — статические файлы (`robots.txt`).

Импорты из `src/lib` доступны через алиас `#lib` / `#lib/*`.

## Хранение данных

Приложение рассчитано на полностью локальную работу: состояние хранится
в `localStorage` (ключ `razryad:state`, поле `schemaVersion` для миграций).
Состояние включает столпы с шаблонами, проекты с шагами, дневной бюджет и
историю выполнения по дням (включая отложенные задачи). Бизнес-логика
хранения реализовывается отдельными задачами.

## Экспорт, импорт, сброс

Планируется блок «Данные»:

- **Экспорт JSON** — файл `razryad-backup.json` со всеми данными.
- **Импорт JSON** — замена данных из файла экспорта (проверка формата
  и версии схемы).
- **Сбросить данные** — очистка состояния после подтверждения.

Цепочка «Экспорт → сброс → импорт» должна восстанавливать данные без потерь.