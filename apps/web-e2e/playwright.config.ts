import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';

const port = 4300;
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${port}`;

export default defineConfig({
  testDir: './src',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: [['html', { open: 'never' }], ['list']],
  use: {
    baseURL,
    serviceWorkers: 'block',
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Pixel 7'] } },
    { name: 'webkit', use: { ...devices['iPhone 14'] } },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command:
          'node node_modules/vite/bin/vite.js preview --config apps/web/vite.config.mts --port 4300 --strictPort',
        url: baseURL,
        cwd: path.resolve(__dirname, '../..'),
        reuseExistingServer: false,
      },
});
