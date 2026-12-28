import { describe, expect, it, vi } from "bun:test";

import manifest from "../../package.json" with { type: "json" };

const { version } = manifest;

import socialImages from "../../packages/publishing/social-images.json" with { type: "json" };
import worker from "../../worker/index";

function fixture(host = "lizheng.dev") {
	const asset = vi.fn(
		async () =>
			new Response("asset", { headers: { "Content-Type": "text/html" } }),
	);
	const env = { ASSETS: { fetch: asset } } as unknown as Env;
	return {
		asset,
		request: (path: string, init?: RequestInit) =>
			worker.fetch(new Request(`https://${host}${path}`, init), env),
	};
}

for (const domain of ["lizheng.me", "lizheng.dev", "lizheng.blog"])
	it(`normalizes www.${domain} to its HTTPS apex in one 301`, async () => {
		for (const path of [
			"/",
			"/en/",
			"/zh/content.md",
			"/favicon.ico",
			"/api/live",
		])
			for (const method of ["GET", "HEAD"]) {
				const { request, asset } = fixture(`www.${domain}`);
				const suffix = "?q=%E4%BD%A0%20a&x=1&x=2";
				const result = await request(path + suffix, { method });
				expect(result.status).toBe(301);
				expect(result.headers.get("location")).toBe(
					`https://${domain}${path}${suffix}`,
				);
				expect(await result.text()).toBe("");
				expect(asset).not.toHaveBeenCalled();
			}
	});

it("serves conventional icon paths from explicit public assets", async () => {
	for (const path of [
		"/favicon.ico",
		"/apple-touch-icon.png",
		"/apple-touch-icon",
		"/apple-touch-icon-precomposed.png",
	]) {
		const { request, asset } = fixture();
		expect((await request(path)).status).toBe(200);
		expect(asset).toHaveBeenCalledOnce();
		const [forwarded] = asset.mock.calls[0] as unknown as [Request];
		expect(new URL(forwarded.url).pathname).toBe(
			path === "/favicon.ico" ? path : "/apple-touch-icon.png",
		);
	}
});

describe("retired /api/live edge contract", () => {
	for (const host of [
		"lizheng.dev",
		"www.lizheng.dev",
		"lizheng.me",
		"www.lizheng.me",
	]) {
		it(`${host}: redirects /api/live with 301 without fetching assets`, async () => {
			const { request, asset } = fixture(host);
			const result = await request("/api/live");
			expect(result.status).toBe(301);
			if (host.startsWith("www.")) {
				expect(result.headers.get("location")).toBe(
					`https://${host.slice(4)}/api/live`,
				);
			} else {
				expect(result.headers.get("location")).toBe("/live.json");
				expect(result.headers.get("cache-control")).toBe("no-store");
				expect(result.headers.get("x-robots-tag")).toBe("noindex");
			}
			expect(asset).not.toHaveBeenCalled();
		});
	}
});

const legacyPaths = [
	"/2024/01/some-post",
	"/category/tech",
	"/tag/js",
	"/archive",
	"/search",
	"/feed.xml",
	"/feed",
	"/page/2",
	"/preview/secret",
	"/admin/posts",
	"/login",
];
const boundaries = [
	"/categoryish",
	"/tagline",
	"/2024/1/post",
	"/search/",
	"/feed/",
	"/page",
	"/preview",
	"/login/",
	"/SITEMAP.xml",
];
for (const host of ["lizheng.me", "www.lizheng.me"]) {
	for (const path of legacyPaths)
		it(`${host}${path} preserves 301 and query bytes`, async () => {
			const { request, asset } = fixture(host);
			const suffix = "?q=%E4%BD%A0%20a&x=1&x=2";
			const response = await request(path + suffix);
			expect(response.status).toBe(301);
			expect(response.headers.get("location")).toBe(
				`https://lizheng.blog${path}${suffix}`,
			);
			expect(asset).not.toHaveBeenCalled();
		});
	for (const path of boundaries)
		it(`does not redirect boundary ${host}${path} to blog`, async () => {
			const result = await fixture(host).request(path);
			expect(result.status).toBe(host.startsWith("www.") ? 301 : 404);
			expect(result.headers.get("location")).toBe(
				host.startsWith("www.") ? `https://lizheng.me${path}` : null,
			);
		});
}
for (const host of ["lizheng.dev", "www.lizheng.dev"])
	for (const path of legacyPaths)
		it(`no blog redirect on ${host}${path}`, async () => {
			const result = await fixture(host).request(path);
			if (host.startsWith("www.")) {
				expect(result.status).toBe(301);
				expect(result.headers.get("location")).toBe(
					`https://lizheng.dev${path}`,
				);
			} else expect(result.status).not.toBe(301);
		});
for (const host of ["lizheng.dev", "lizheng.me"]) {
	for (const [path, accept, locale] of [
		["/missing", "en-US", "en"],
		["/missing", "zh-CN", "zh"],
		["/zh/missing", "en", "zh"],
		["/en/missing", "zh", "en"],
	])
		it(`serves localized HTML 404 for ${host}${path} (${accept})`, async () => {
			const result = await fixture(host).request(path as string, {
				headers: { "Accept-Language": accept as string },
			});
			const html = await result.text();
			expect(result.status).toBe(404);
			expect(result.headers.get("content-type")).toContain("text/html");
			expect(result.headers.get("x-robots-tag")).toBe("noindex");
			expect(result.headers.get("vary")).toBe("Accept-Language");
			expect(result.headers.get("strict-transport-security")).toContain(
				"max-age=",
			);
			expect(result.headers.get("content-security-policy")).toContain(
				"frame-ancestors 'none'",
			);
			expect(html).toContain('<meta name="robots" content="noindex">');
			expect(html).toContain(`<meta name="version" content="${version}">`);
			for (const label of locale === "zh"
				? ["主页", "博客", "简历", "作品集"]
				: ["Play", "Journal", "Résumé", "Portfolio"])
				expect(html).toContain(`>${label}</a>`);
			expect(html).not.toContain("/_sites/");
		});
	for (const path of [
		"/_sites/resume/en/index.html",
		"/_sites",
		"/cover/en/",
		"/docs/content/01-resume-en.md",
		"/.git/config",
		"/_sites%2fresume/en/index.html",
		"/%5c_docs",
	])
		it(`blocks ${host}${path}`, async () => {
			const f = fixture(host);
			expect((await f.request(path)).status).toBe(404);
			expect(f.asset).not.toHaveBeenCalled();
		});
	for (const locale of ["en", "zh"])
		for (const suffix of ["", "/", ".md", "/content.md"])
			it(`rewrites ${host}/${locale}${suffix}`, async () => {
				const f = fixture(host);
				const result = await f.request(`/${locale}${suffix}?ref=a`);
				expect(result.status).toBe(200);
				expect(result.headers.get("x-robots-tag")).toBeNull();
				const path = new URL(
					(f.asset.mock.calls[0] as unknown as [Request])[0].url,
				).pathname;
				const base = `/_sites/${host === "lizheng.me" ? "landing" : "resume"}/${locale}`;
				expect(path).toBe(
					suffix.includes("md") ? `${base}.md` : `${base}/index.html`,
				);
				if (suffix.includes("md"))
					expect(result.headers.get("content-type")).toContain("text/markdown");
				expect(result.headers.get("link")).toContain(
					`https://${host}/llms.txt`,
				);
				expect(result.headers.get("link")).toContain(
					suffix.includes("md") ? 'rel="canonical"' : 'type="text/markdown"',
				);
				expect(result.headers.get("cache-control")).toBe(
					suffix.includes("md")
						? "public, max-age=0, must-revalidate"
						: "public, max-age=0, must-revalidate, no-transform",
				);
			});
	for (const path of [
		"/robots.txt",
		"/sitemap-index.xml",
		"/sitemap-pages.xml",
		"/sitemap.xml",
	])
		it(`metadata ${host}${path}`, async () => {
			const f = fixture(host);
			const result = await f.request(path);
			expect(result.status).toBe(200);
			const body = await result.text();
			if (path === "/robots.txt")
				expect(body).toBe(
					`User-agent: *\nAllow: /\nSitemap: https://${host}/sitemap-index.xml\n`,
				);
			else
				expect(
					[...body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]),
				).toEqual(
					path === "/sitemap-index.xml"
						? [`https://${host}/sitemap-pages.xml`]
						: [`https://${host}/en/`, `https://${host}/zh/`],
				);
			if (path === "/sitemap-pages.xml" || path === "/sitemap.xml") {
				expect(body).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"');
				expect(body.match(/hreflang="en"/g)?.length).toBe(2);
				expect(body.match(/hreflang="zh-CN"/g)?.length).toBe(2);
				expect(body.match(/hreflang="x-default"/g)?.length).toBe(2);
			}
			expect(f.asset).not.toHaveBeenCalled();
		});
	it(`serves ${host} llms from its public build artifact`, async () => {
		const f = fixture(host);
		const result = await f.request("/llms.txt");
		expect(result.status).toBe(200);
		expect(result.headers.get("content-type")).toBe(
			"text/plain; charset=utf-8",
		);
		expect(result.headers.get("cache-control")).toBe("public, max-age=300");
		const [request] = f.asset.mock.calls[0] as unknown as [Request];
		expect(new URL(request.url).pathname).toBe(
			`/_sites/${host === "lizheng.me" ? "landing" : "resume"}/llms.txt`,
		);
	});
	it(`locale root ${host}`, async () => {
		for (const [accept, locale] of [
			["zh-CN, en;q=0.5", "zh"],
			["en-US,zh;q=0.5", "en"],
			["", "en"],
		]) {
			const result = await fixture(host).request("/", {
				headers: { "Accept-Language": accept ?? "" },
			});
			expect(result.status).toBe(301);
			expect(result.headers.get("location")).toBe(`https://${host}/${locale}/`);
			expect(result.headers.get("vary")).toBe("Accept-Language");
		}
	});
}
it("denies unsupported methods", async () => {
	const result = await fixture().request("/api/live", { method: "POST" });
	expect(result.status).toBe(405);
	expect(result.headers.get("allow")).toBe("GET, HEAD");
});
it("HEAD does not return a body", async () => {
	const result = await fixture().request("/api/live", { method: "HEAD" });
	expect(result.status).toBe(301);
	expect(result.headers.get("location")).toBe("/live.json");
	expect(await result.text()).toBe("");
	const robots = await fixture().request("/robots.txt", { method: "HEAD" });
	expect(robots.status).toBe(200);
	expect(await robots.text()).toBe("");
	const missing = await fixture().request("/missing", { method: "HEAD" });
	expect(missing.status).toBe(404);
	expect(missing.headers.get("content-type")).toContain("text/html");
	expect(await missing.text()).toBe("");
});
it("keeps missing APIs and arbitrary assets at 404", async () => {
	for (const host of ["lizheng.dev", "lizheng.me", "www.lizheng.me"])
		for (const path of ["/api/missing", "/missing.css", "/elsewhere"]) {
			const result = await fixture(host).request(path);
			if (host.startsWith("www.")) {
				expect(result.status).toBe(301);
				expect(result.headers.get("location")).toBe(
					`https://${host.slice(4)}${path}`,
				);
				expect((await fixture(host.slice(4)).request(path)).status).toBe(404);
			} else expect(result.status).toBe(404);
		}
});
it("serves hashed assets with immutable cache", async () => {
	const result = await fixture().request("/assets/a-abc.js");
	expect(result.headers.get("cache-control")).toContain("immutable");
	expect(result.headers.get("cache-control")).not.toContain("no-transform");
	expect(result.headers.get("content-security-policy")).toContain("sha256-");
});
it("caches only published social image names immutably", async () => {
	for (const path of Object.values(socialImages).flatMap((locales) =>
		Object.values(locales),
	)) {
		const f = fixture();
		expect((await f.request(path)).headers.get("cache-control")).toContain(
			"immutable",
		);
		f.asset.mockImplementation(async () => new Response(null, { status: 404 }));
		expect((await f.request(path)).headers.get("cache-control")).not.toContain(
			"immutable",
		);
	}
	expect(
		(await fixture().request("/design-assets/social-landing.png")).headers.get(
			"cache-control",
		),
	).not.toContain("immutable");
});
it("does not cache missing assets forever or expose asset redirects", async () => {
	for (const status of [301, 302, 307, 308, 304, 404]) {
		const f = fixture();
		f.asset.mockImplementation(async () => new Response(null, { status }));
		const result = await f.request("/assets/missing.js");
		expect(result.status).toBe(
			status >= 300 && status < 400 && status !== 304 ? 404 : status,
		);
		expect(result.headers.get("cache-control")).not.toContain("immutable");
	}
});
it("uses isolated host mapping and test headers", async () => {
	const asset = vi.fn(
		async () =>
			new Response("landing", { headers: { "Content-Type": "text/html" } }),
	);
	const env = {
		ENVIRONMENT: "test",
		LANDING_HOST: "landing.lizheng-test.localhost",
		ASSETS: { fetch: asset },
	} as unknown as Env;
	const result = await worker.fetch(
		new Request("http://landing.lizheng-test.localhost/en/"),
		env,
	);
	expect(result.status).toBe(200);
	const [forwarded] = asset.mock.calls[0] as unknown as [Request];
	expect(new URL(forwarded.url).pathname).toBe("/_sites/landing/en/index.html");
	expect(result.headers.get("x-robots-tag")).toBe("noindex");
	expect(result.headers.get("content-security-policy")).not.toContain(
		"upgrade-insecure-requests",
	);
	expect(result.headers.get("cross-origin-opener-policy")).toBe("same-origin");
	expect(result.headers.get("cross-origin-resource-policy")).toBe(
		"same-origin",
	);
});
it("allows cross-origin embedding for public icons and social previews while isolating HTML", async () => {
	const f = fixture("lizheng.dev");
	const html = await f.request("/en/");
	expect(html.headers.get("cross-origin-opener-policy")).toBe("same-origin");
	expect(html.headers.get("cross-origin-resource-policy")).toBe("same-origin");
	const icon = await f.request("/favicon.ico");
	expect(icon.headers.get("cross-origin-resource-policy")).toBe("cross-origin");
});
