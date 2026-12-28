import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { cp, mkdtemp, readFile, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { convertV4MiniflareOptions, Miniflare } from "miniflare";

import {
	assertIsolation,
	type IsolatedWorkerConfig,
} from "../packages/quality/isolation";

const layer = process.argv[2];
if (layer !== "l2" && layer !== "l3") throw new Error("Expected l2 or l3");
const port = layer === "l2" ? 17046 : 27046;
const distTarget = `.test-dist/${layer}`;
await new Promise<void>((done, fail) => {
	const probe = createServer();
	probe.once("error", fail);
	probe.listen(port, "127.0.0.1", () => probe.close(() => done()));
});
async function run(command: string, args: string[], env?: NodeJS.ProcessEnv) {
	await new Promise<void>((done, fail) => {
		const child = spawn(command, args, {
			stdio: "inherit",
			env: env ? { ...process.env, ...env } : process.env,
		});
		child.once("error", fail);
		child.once("exit", (code, signal) => {
			if (code === 0) done();
			else fail(new Error(`${command} exited: code=${code}, signal=${signal}`));
		});
	});
}
console.info(
	`Starting isolated ${layer} runtime with Node ${process.versions.node}`,
);
const cfOutputDir = ".cloudflare/output/v1/workers/default";
if (process.env.REUSE_DIST === "1") {
	const sourceAssets = existsSync("dist/_sites")
		? "dist"
		: existsSync(`${cfOutputDir}/assets/_sites`)
			? `${cfOutputDir}/assets`
			: undefined;
	if (!sourceAssets)
		throw new Error(
			"REUSE_DIST=1 requires a built dist/ or .cloudflare/output/v1/workers/default/assets/ directory",
		);
	await rm(distTarget, { recursive: true, force: true });
	await cp(sourceAssets, distTarget, { recursive: true });
} else {
	await run("bun", ["scripts/build.tsx", distTarget]);
}
const bundleDirectory = `.test-dist/${layer}-worker`;
// Exercise a fixed Build Output v1 Worker artifact, as production does.
await run(resolve("node_modules/.bin/cf"), ["build", "--mode", layer], {
	CF_ASSETS_DIR: distTarget,
});
await rm(bundleDirectory, { recursive: true, force: true });
await cp(cfOutputDir, bundleDirectory, { recursive: true });
const workerConfig = JSON.parse(
	await readFile(join(bundleDirectory, "worker.config.json"), "utf8"),
) as IsolatedWorkerConfig;
assertIsolation(workerConfig, layer, port, distTarget);
const state = await mkdtemp(join(tmpdir(), "lizheng-test-"));
const htmlHandling = workerConfig.assets?.htmlHandling;
const notFoundHandling = workerConfig.assets?.notFoundHandling;
const runWorkerFirst = workerConfig.assets?.runWorkerFirst;
const validRunWorkerFirst =
	runWorkerFirst === true ||
	(Array.isArray(runWorkerFirst) &&
		runWorkerFirst.length === 3 &&
		runWorkerFirst[0] === "/*" &&
		runWorkerFirst[1] === "!/live.json" &&
		runWorkerFirst[2] === "!/api/live");
if (
	htmlHandling !== "none" ||
	notFoundHandling !== "none" ||
	!validRunWorkerFirst
)
	throw new Error("Unsupported test asset routing");
const textBindings = Object.fromEntries(
	Object.entries(workerConfig.env ?? {})
		.filter(([, binding]) => binding.type === "text" && binding.value != null)
		.map(([key, binding]) => [key, binding.value as string]),
);
const runtime = new Miniflare(
	convertV4MiniflareOptions({
		name: workerConfig.name,
		host: "127.0.0.1",
		port,
		modules: true,
		scriptPath: join(bundleDirectory, "bundle", "index.js"),
		compatibilityDate: workerConfig.compatibilityDate,
		compatibilityFlags: workerConfig.compatibilityFlags,
		bindings: textBindings,
		assets: {
			directory: join(bundleDirectory, "assets"),
			binding: "ASSETS",
			run_worker_first: runWorkerFirst,
			routerConfig: { has_user_worker: true },
			assetConfig: {
				html_handling: htmlHandling,
				not_found_handling: notFoundHandling,
			},
		},
		defaultPersistRoot: state,
		cf: false,
	}),
);
let closing = false;
async function close() {
	if (closing) return;
	closing = true;
	await runtime.dispose();
	await rm(state, { recursive: true, force: true });
}
process.once("SIGINT", close);
process.once("SIGTERM", close);
try {
	console.info(`Isolated Worker ready at ${await runtime.ready}`);
} catch (error) {
	await close();
	throw error;
}
