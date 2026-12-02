import { defineConfig, devices } from '@playwright/test';

const PORT = 3100;
// Set BASE_URL to run against a deployed site (for example the @smoke tests on a preview).
const externalUrl = process.env.BASE_URL;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: {
    baseURL: externalUrl ?? `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
    // SOFTWARE_GL=1 draws WebGL on the processor, as on a test server with no graphics chip.
    launchOptions: process.env.SOFTWARE_GL
      ? { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu'] }
      : {},
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 860 } },
    },
    {
      name: 'phone',
      use: {
        ...devices['Pixel 7'],
        viewport: { width: 390, height: 844 },
      },
    },
  ],
  // Always tests a fresh production build, never the dev server.
  webServer: externalUrl
    ? undefined
    : {
        command: `npm run build && npm run start -- --port ${PORT}`,
        url: `http://localhost:${PORT}`,
        reuseExistingServer: false,
        // So that the canonical and share addresses point at the server the tests use.
        env: { SITE_URL: `http://localhost:${PORT}` },
        timeout: 180_000,
      },
});
