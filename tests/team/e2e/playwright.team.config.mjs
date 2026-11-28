import { defineConfig } from '@playwright/test';

// Set SQE_PROXY to route the browser through OWASP ZAP (see docs/sqe/SECURITY_ASSESSMENT.md).
const proxy = process.env.SQE_PROXY ? { server: process.env.SQE_PROXY } : undefined;

export default defineConfig({
  testDir: '.',
  testMatch: '*.spec.mjs',
  timeout: 420_000,
  expect: { timeout: 90_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  outputDir: '../results/playwright-artifacts',
  reporter: [
    ['list'],
    ['html', { outputFolder: '../results/playwright-report', open: 'never' }],
  ],
  use: {
    baseURL: process.env.GLPI_BASE_URL || 'http://127.0.0.1:8080',
    proxy,
    headless: true,
    actionTimeout: 90_000,
    navigationTimeout: 150_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
});
