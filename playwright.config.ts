import { defineConfig } from '@playwright/test'
const env = (globalThis as typeof globalThis & { process?: { env?: Record<string, string | undefined> } }).process?.env
const executablePath = env?.PW_CHROMIUM_EXECUTABLE
const ci = env?.CI === 'true'

export default defineConfig({
  testDir: './tests',
  use: { baseURL: 'http://127.0.0.1:4181', browserName: 'chromium', channel: executablePath || ci ? undefined : 'chrome', trace: ci ? 'retain-on-failure' : 'off', launchOptions: { executablePath: executablePath || undefined } },
  webServer: {
    command: env?.DEXU_PREBUILT === '1' ? 'node scripts/serve-test-build.mjs' : 'npm run build && node scripts/serve-test-build.mjs',
    timeout: 120_000,
    url: 'http://127.0.0.1:4181',
    reuseExistingServer: false,
  },
})
