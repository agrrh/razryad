# Разряд (Razryad)

PWA для методики «Делать / Думать»: два режима — выполнение (с дневным лимитом
по `weight`) и планирование (столпы и проекты). v1 работает полностью локально
(`localStorage`, без бэкенда и авторизации).

Канонический адрес: razryad.agrrh.com

## Стек

- **Vite + React** — сборка и UI (один стек на весь проект).
- **vite-plugin-pwa** — manifest и service worker (офлайн-оболочка).
- **Vitest + Testing Library** — тесты.

## Запуск

```bash
npm install
npm run dev     # dev-сервер, http://localhost:5173
```

## Сборка PWA

```bash
npm run build   # прод-сборка в dist/ с manifest и service worker
```

Проверить прод-сборку локально: `npm run preview`. Для установки PWA нужны
HTTPS (или localhost) и первый успешный визит — service worker кэширует оболочку.

## Тесты

```bash
npm test
```

## Структура

- `src/App.jsx` — маршруты: `/delat` («Делать»), `/dumat` («Думать»).
- `src/Layout.jsx` — общий layout: шапка с прогрессом дня, навигация внизу.
- `src/DayProgress.jsx` — индикатор прогресса дня (заготовка, виден в обоих разделах).
- `src/pages/` — экраны разделов (пока заглушки с пустыми состояниями).
- `src/lib/storage.js` — скелет хранения `localStorage`: ключ `razryad:state`,
  версия схемы; без бизнес-логики, схема расширяется последующими задачами.

## Хранение данных

Ключ `localStorage`: `razryad:state`, поле `schemaVersion` для миграций.
Сейчас хранится только состояние по умолчанию (дневной бюджет).
