import { defineConfig } from '@playwright/test';

const PORT = 5199;

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: !!process.env.CI,
  use: {
    baseURL: `http://localhost:${PORT}`,
    viewport: { width: 960, height: 540 },
    screenshot: 'only-on-failure',
  },
  // A separate build, because Vite allows only one dev server per project.
  // The e2e mode keeps window.__GAME__, which production builds leave out.
  webServer: {
    command: `npx vite build --mode e2e --outDir dist-e2e && npx vite preview --outDir dist-e2e --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    // A server left over from an earlier run would serve old code.
    reuseExistingServer: false,
  },
});
