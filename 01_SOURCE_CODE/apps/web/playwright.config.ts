import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:5186'

export default defineConfig({
  testDir: './tests',
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL,
    viewport: { width: 1440, height: 960 },
    reducedMotion: 'reduce',
  },
  webServer: {
    command: 'node scripts/demo.mjs',
    env: { DEMO_API_PORT: '8016', DEMO_WEB_PORT: '5186' },
    url: `${baseURL}/api/health`,
    reuseExistingServer: false,
    timeout: 240_000,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 8000 },
  },
})
