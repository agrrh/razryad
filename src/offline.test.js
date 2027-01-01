import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

// Финальная проверка PWA-каркаса (PRS-94): конфиг vite-plugin-pwa
// должен обеспечивать установку на домашний экран и офлайн-работу
// после первого визита: manifest с иконками и standalone-режимом,
// service worker с пре-кэшированием оболочки.
const root = resolve(__dirname, '..');

describe('PWA офлайн-каркас', () => {
  const config = readFileSync(resolve(root, 'vite.config.js'), 'utf8');

  it('manifest содержит поля для установки PWA', () => {
    expect(config).toContain("start_url: '/'");
    expect(config).toContain("display: 'standalone'");
    expect(config).toContain('icon-192.png');
    expect(config).toContain('icon-512.png');
    expect(existsSync(resolve(root, 'public/icons/icon-192.png'))).toBe(true);
    expect(existsSync(resolve(root, 'public/icons/icon-512.png'))).toBe(true);
  });

  it('service worker пре-кэширует оболочку приложения', () => {
    expect(config).toContain('workbox');
    expect(config).toContain('globPatterns');
    expect(config).toMatch(/registerType:\s*'autoUpdate'/);
  });

  it('прод-сборка, если она собрана, содержит sw.js и manifest', ({ skip }) => {
    const dist = resolve(root, 'dist');
    if (!existsSync(dist)) skip('прод-сборка не собрана (npm run build)');
    expect(existsSync(resolve(dist, 'sw.js'))).toBe(true);
    expect(existsSync(resolve(dist, 'manifest.webmanifest'))).toBe(true);
    const sw = readFileSync(resolve(dist, 'sw.js'), 'utf8');
    expect(sw).toContain('index.html');
  });
});
