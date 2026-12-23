import { defineConfig } from '@playwright/test'
const executablePath = (globalThis as typeof globalThis & { process?: { env?: Record<string, string | undefined> } }).process?.env?.PW_CHROMIUM_EXECUTABLE

export default defineConfig({
  testDir: './tests',
  use: { baseURL: 'http://127.0.0.1:4181', browserName: 'chromium', channel: executablePath ? undefined : 'chrome', launchOptions: { executablePath: executablePath || undefined } },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 4181',
    url: 'http://127.0.0.1:4181',
    reuseExistingServer: false,
  },
})
