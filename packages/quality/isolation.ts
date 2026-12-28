export interface IsolatedWorkerConfig {
	name?: string;
	domains?: unknown;
	triggers?: unknown;
	routes?: unknown;
	accountId?: unknown;
	account_id?: unknown;
	compatibilityDate?: string;
	compatibilityFlags?: string[];
	assets?: {
		htmlHandling?: string;
		notFoundHandling?: string;
		runWorkerFirst?: boolean | string[];
	};
	env?: Record<string, { type?: string; value?: string }>;
	[key: string]: unknown;
}

const ALLOWED_TEST_BINDING_TYPES = new Set(["text", "assets"]);

export function assertIsolation(
	value: unknown,
	layer: string,
	port: number,
	assetsDirectory: string,
): void {
	const config = value as IsolatedWorkerConfig | undefined;
	if (layer !== "l2" && layer !== "l3") throw new Error("Unknown test layer");
	if (port !== (layer === "l2" ? 17046 : 27046))
		throw new Error("Unreserved test port");
	if (!config?.name?.endsWith("-test"))
		throw new Error("Test Worker must have a -test name");
	for (const forbidden of [
		"domains",
		"triggers",
		"routes",
		"accountId",
		"account_id",
		"d1_databases",
		"kv_namespaces",
		"r2_buckets",
		"services",
		"durable_objects",
		"queues",
	]) {
		if (forbidden in config && config[forbidden] !== undefined)
			throw new Error(`Forbidden test binding: ${forbidden}`);
	}
	for (const [key, binding] of Object.entries(config.env ?? {})) {
		if (!binding?.type || !ALLOWED_TEST_BINDING_TYPES.has(binding.type))
			throw new Error(`Forbidden test binding: ${key}`);
	}
	if (
		config.env?.ENVIRONMENT?.value !== "test" ||
		config.env.LANDING_HOST?.value !== "landing.lizheng-test.localhost"
	)
		throw new Error("Invalid test host mapping");
	if (assetsDirectory !== `.test-dist/${layer}`)
		throw new Error("Test assets must be physically isolated");
}
export function assertLocalRequest(url: string): void {
	const target = new URL(url);
	if (
		target.protocol !== "http:" ||
		![
			"127.0.0.1",
			"resume.lizheng-test.localhost",
			"landing.lizheng-test.localhost",
			"www.resume.lizheng-test.localhost",
			"www.landing.lizheng-test.localhost",
		].includes(target.hostname) ||
		!["17046", "27046"].includes(target.port)
	)
		throw new Error(`Blocked non-test request: ${target.origin}`);
}
