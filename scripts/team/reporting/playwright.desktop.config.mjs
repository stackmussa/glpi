import { defineConfig } from '@playwright/test';

const dryRun = process.env.SQE_DRY_RUN === '1';
const winX = process.env.SQE_WIN_X || '450';
const winY = process.env.SQE_WIN_Y || '10';
const winW = process.env.SQE_WIN_W || '1080';
const winH = process.env.SQE_WIN_H || '800';

export default defineConfig({
  testDir: '.',
  testMatch: 'capture_headed_desktop_steps.spec.mjs',
  timeout: 2_400_000,
  expect: { timeout: 90_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: process.env.GLPI_BASE_URL || 'http://127.0.0.1:8080',
    headless: dryRun,
    viewport: dryRun ? { width: 1280, height: 800 } : null,
    actionTimeout: 90_000,
    navigationTimeout: 150_000,
    trace: 'off',
    screenshot: 'off',
    launchOptions: {
      args: dryRun
        ? []
        : [`--window-position=${winX},${winY}`, `--window-size=${winW},${winH}`, '--disable-infobars'],
    },
  },
});
