import { expect, it } from "bun:test";

import cloudflareConfig from "../../cloudflare.config";
import {
	assertIsolation,
	assertLocalRequest,
} from "../../packages/quality/isolation";

const resolveLayer = (mode: "l2" | "l3") =>
	(typeof cloudflareConfig === "function"
		? cloudflareConfig({ mode, isPreview: false })
		: cloudflareConfig
	).worker;

const l2Config = resolveLayer("l2");
const l3Config = resolveLayer("l3");

it("accepts only reserved layers and isolated config", () => {
	assertIsolation(l2Config, "l2", 17046, ".test-dist/l2");
	assertIsolation(l3Config, "l3", 27046, ".test-dist/l3");
	expect(() => assertIsolation(l2Config, "dev", 7046, ".test-dist/l2")).toThrow(
		/layer/,
	);
	expect(() => assertIsolation(l2Config, "l2", 7046, ".test-dist/l2")).toThrow(
		/port/,
	);
});
it("fails closed on each production binding", () => {
	for (const field of [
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
		expect(() =>
			assertIsolation(
				{ ...l2Config, [field]: [] },
				"l2",
				17046,
				".test-dist/l2",
			),
		).toThrow(/binding/);
	}
	expect(() =>
		assertIsolation(
			{
				...l2Config,
				env: {
					...l2Config.env,
					DB: { type: "d1" },
				},
			},
			"l2",
			17046,
			".test-dist/l2",
		),
	).toThrow(/binding/);
});
it("rejects production names, hosts, and non-isolated assets", () => {
	for (const name of [undefined, "lizheng-dev"])
		expect(() =>
			assertIsolation({ ...l2Config, name }, "l2", 17046, ".test-dist/l2"),
		).toThrow(/name/);
	for (const env of [
		undefined,
		{},
		{ ENVIRONMENT: { type: "text", value: "production" } },
		{
			ENVIRONMENT: { type: "text", value: "test" },
			LANDING_HOST: { type: "text", value: "lizheng.me" },
		},
	])
		expect(() =>
			assertIsolation({ ...l2Config, env }, "l2", 17046, ".test-dist/l2"),
		).toThrow(/mapping/);
	expect(() => assertIsolation(l2Config, "l2", 17046, "dist")).toThrow(
		/isolated/,
	);
});
it("blocks all test traffic outside the reserved loopback origins", () => {
	for (const url of [
		"https://lizheng.me/",
		"http://lizheng.dev:17046/",
		"http://127.0.0.1:7046/",
		"https://127.0.0.1:17046/",
	])
		expect(() => assertLocalRequest(url)).toThrow(/Blocked/);
	assertLocalRequest("http://127.0.0.1:17046/");
	assertLocalRequest("http://landing.lizheng-test.localhost:27046/en/");
});
