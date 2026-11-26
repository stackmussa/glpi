import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  testMatch: '*.spec.mjs',
  timeout: 360_000,
  expect: { timeout: 90_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [
    ['list'],
    ['html', { outputFolder: '../results/playwright-report', open: 'never' }],
  ],
  use: {
    baseURL: process.env.GLPI_BASE_URL || 'http://127.0.0.1:8080',
    headless: true,
    actionTimeout: 90_000,
    navigationTimeout: 150_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
});
