import { bindings, defineConfig, triggers } from "cf/config";

export default defineConfig((ctx) => {
	const isTestLayer = ctx.mode === "l2" || ctx.mode === "l3";
	const base = {
		compatibilityDate: "2026-09-04",
		compatibilityFlags: ["nodejs_compat"],
		entrypoint: "worker/index.ts",
		workersDev: false,
		previewUrls: false,
		assets: {
			htmlHandling: "none" as const,
			notFoundHandling: "none" as const,
			runWorkerFirst: ["/*", "!/live.json", "!/api/live"],
		},
	};

	if (isTestLayer) {
		return {
			worker: {
				...base,
				name: ctx.mode === "l3" ? "lizheng-dev-l3-test" : "lizheng-dev-l2-test",
				env: {
					ENVIRONMENT: bindings.text("test"),
					LANDING_HOST: bindings.text("landing.lizheng-test.localhost"),
					ASSETS: bindings.assets(),
				},
			},
		};
	}

	return {
		worker: {
			...base,
			name: "lizheng-dev",
			observability: {
				enabled: true,
			},
			domains: ["lizheng.dev", "www.lizheng.dev", "www.lizheng.blog"],
			triggers: [
				triggers.fetch({
					pattern: "lizheng.me/*",
					zone: "lizheng.me",
				}),
				triggers.fetch({
					pattern: "www.lizheng.me/*",
					zone: "lizheng.me",
				}),
			],
			env: {
				ENVIRONMENT: bindings.text("production"),
				LANDING_HOST: bindings.text("lizheng.me"),
				CF_VERSION_METADATA: bindings.versionMetadata(),
				ASSETS: bindings.assets(),
			},
		},
	};
});
