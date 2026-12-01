import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
    testDir: 'e2e',
    fullyParallel: true,
    reporter: 'list',
    use: {
        baseURL: 'http://127.0.0.1:4310',
    },
    projects: [
        { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
        { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    ],
    webServer: {
        command: 'npm run build && python3 -I e2e/servidor.py 4310 ../..',
        url: 'http://127.0.0.1:4310/projects/ui-core/e2e/pagina.html',
        reuseExistingServer: false,
    },
});
