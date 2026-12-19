// Browser-Tests (Branch TESTS). Lokal: npm install && npx playwright install && npm test
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  timeout: 60000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'node tests/build-site.mjs && npx http-server tests/.site -p 4173 -s -c-1',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
  },
  // Welche Browser laufen, steuert PW_PROJECTS (z. B. "webkit,mobile-safari"); sonst alle.
  projects: [
    { name: 'chrome', use: { ...devices['Desktop Chrome'], channel: 'chrome' } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    { name: 'mobile-safari', use: { ...devices['iPhone 13'] } },
  ].filter((p) => !process.env.PW_PROJECTS || process.env.PW_PROJECTS.split(',').includes(p.name)),
});
