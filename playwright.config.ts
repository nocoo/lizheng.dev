import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
	testDir: "tests/browser",
	fullyParallel: true,
	workers: 3,
	forbidOnly: true,
	retries: 0,
	// Allow headroom on shared CI runners; retries stay disabled.
	timeout: process.env.CI ? 60000 : 30000,
	reporter: [
		["list"],
		["html", { open: "never" }],
		["json", { outputFile: ".test-results/browser.json" }],
	],
	outputDir: ".test-results/browser",
	use: {
		trace: "retain-on-failure",
		screenshot: "only-on-failure",
		video: "retain-on-failure",
	},
	projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
	webServer: {
		command:
			"bun build scripts/test-server.ts --target=node --packages=external --outfile=.test-dist/test-server-l3.mjs && node .test-dist/test-server-l3.mjs l3",
		url: "http://127.0.0.1:27046/live.json",
		reuseExistingServer: false,
		timeout: 120000,
		stdout: "pipe",
		stderr: "pipe",
		gracefulShutdown: { signal: "SIGTERM", timeout: 5000 },
	},
});
