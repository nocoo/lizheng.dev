import { expect, test } from "@playwright/test";
import sharp from "sharp";

import manifest from "../../package.json" with { type: "json" };

const { version } = manifest;

import { assertLocalRequest } from "../../packages/quality/isolation";

const base = "http://127.0.0.1:17046";

test("the blog www alias preserves the full path and query in a single canonical 301", async ({
	request,
}) => {
	for (const path of [
		"/",
		"/2026/09/post?q=%E4%BD%A0%20a&x=1&x=2",
		"/favicon.ico",
	]) {
		assertLocalRequest(base + path);
		for (const method of ["GET", "HEAD"]) {
			const response = await request.fetch(base + path, {
				method,
				headers: { Host: "www.blog.lizheng-test.localhost" },
				maxRedirects: 0,
			});
			expect(response.status()).toBe(301);
			expect(response.headers().location).toBe(
				`http://blog.lizheng-test.localhost${path}`,
			);
			expect(await response.body()).toHaveLength(0);
		}
	}
});

for (const surface of ["resume", "landing"])
	for (const prefix of ["", "www."]) {
		const host = `${prefix}${surface}.lizheng-test.localhost`;
		const apex = `${surface}.lizheng-test.localhost`;
		test(`${host}: complete route matrix and real assets`, async ({
			request,
		}) => {
			async function get(path: string, headers: Record<string, string> = {}) {
				assertLocalRequest(base + path);
				const response = await request.get(base + path, {
					headers: { Host: host, ...headers },
					maxRedirects: 0,
				});
				if (
					prefix &&
					!response.headers().location?.startsWith("https://lizheng.blog")
				) {
					expect(response.status(), `canonical host: ${host}${path}`).toBe(301);
					expect(response.headers().location).toBe(`http://${apex}${path}`);
					return request.get(base + path, {
						headers: { Host: apex, ...headers },
						maxRedirects: 0,
					});
				}
				return response;
			}
			const live = await get("/api/live");
			expect(await live.json()).toMatchObject({
				version,
				surface,
				status: "ok",
			});
			expect(live.headers()["cache-control"]).toBe("no-store");
			expect(await live.text()).not.toContain("track-collect.nocoo.cloud");
			if (!prefix) {
				const staticLive = await get("/live.json");
				expect(staticLive.status()).toBe(200);
				expect(staticLive.headers()["content-type"]).toBe(
					"application/json; charset=utf-8",
				);
				expect(staticLive.headers()["cache-control"]).toBe("no-store");
				expect(staticLive.headers()["x-robots-tag"]).toBe("noindex");
				expect(staticLive.headers()["x-content-type-options"]).toBe("nosniff");
				expect(await staticLive.json()).toEqual({ status: "ok", version });
			}
			for (const [accept, locale] of [
				["zh-CN", "zh"],
				["en-US", "en"],
			]) {
				const root = await get("/", { "Accept-Language": accept ?? "" });
				expect(root.status()).toBe(301);
				expect(root.headers().location).toBe(`http://${apex}/${locale}/`);
			}
			for (const locale of ["en", "zh"]) {
				const page = await get(`/${locale}/`);
				expect(page.status()).toBe(200);
				expect(page.headers()["cache-control"]).toBe(
					"public, max-age=0, must-revalidate, no-transform",
				);
				expect(page.headers().link).toContain('rel="service-doc"');
				expect(page.headers().link).toContain(
					`/${locale}/content.md>; rel="alternate"`,
				);
				const html = await page.text();
				expect(html).toContain(`<meta name="version" content="${version}">`);
				const traksSiteKey =
					surface === "resume"
						? "pb_live_zq1jbvt6hrll2zx01fk36hp7"
						: "pb_live_ahl78eqd9kzx8sqgww66oag9";
				const otherSiteKey =
					surface === "resume"
						? "pb_live_ahl78eqd9kzx8sqgww66oag9"
						: "pb_live_zq1jbvt6hrll2zx01fk36hp7";
				expect(html).toContain(`data-site="${traksSiteKey}"`);
				expect(html).toContain("https://track-collect.nocoo.cloud/t.js");
				expect(html).not.toContain(`data-site="${otherSiteKey}"`);
				const imageUrl = /<meta property="og:image" content="([^"]+)"/.exec(
					html,
				)?.[1];
				expect(imageUrl).toBeTruthy();
				const imagePath = new URL(imageUrl as string).pathname;
				const image = await get(imagePath, {
					"User-Agent": "facebookexternalhit/1.1",
				});
				expect(image.status()).toBe(200);
				expect(image.headers()["content-type"]).toContain("image/jpeg");
				expect(image.headers()["cache-control"]).toContain("immutable");
				expect(image.headers()["cross-origin-resource-policy"]).toBe(
					"cross-origin",
				);
				expect(await sharp(await image.body()).metadata()).toMatchObject({
					width: 1200,
					height: 630,
				});
				expect(html).toContain(
					`<html lang="${locale === "zh" ? "zh-CN" : "en"}">`,
				);
				const footer = /<footer\b[^>]*>([\s\S]*?)<\/footer>/.exec(html)?.[1];
				expect(footer).toBeTruthy();
				expect(footer).not.toContain('class="site-version"');
				expect(footer).not.toContain('class="surface-links"');
				expect(footer).toContain('class="public-formats"');
				expect(html).toContain(
					surface === "resume" ? "resume-document" : "console-shell",
				);
				expect(html).not.toContain("{{");
				const origin = `https://lizheng.${surface === "resume" ? "dev" : "me"}`;
				expect(html).toContain(
					`<link rel="canonical" href="${origin}/${locale}/"/>`,
				);
				expect(html).toContain(`hreflang="en" href="${origin}/en/"`);
				expect(html).toContain(`hreflang="zh-CN" href="${origin}/zh/"`);
				expect(html).toContain(`hreflang="x-default" href="${origin}/en/"`);
				expect(html.split("</head>")[0]).not.toContain("hrefLang=");
				const person = JSON.parse(
					/<script type="application\/ld\+json">([^<]+)<\/script>/.exec(
						html,
					)?.[1] ?? "{}",
				).mainEntity;
				expect(person.alumniOf).toEqual([
					{
						"@type": "CollegeOrUniversity",
						name: locale === "zh" ? "同济大学" : "Tongji University",
					},
				]);
				expect(page.headers()["content-security-policy"]).toContain(
					"frame-ancestors 'none'",
				);
				expect(page.headers()["cross-origin-opener-policy"]).toBe(
					"same-origin",
				);
				expect(page.headers()["cross-origin-resource-policy"]).toBe(
					"same-origin",
				);
				expect((await get(`/${locale}`)).status()).toBe(200);
				const head = await request.head(`${base}/${locale}/`, {
					headers: { Host: apex },
					maxRedirects: 0,
				});
				expect(head.status()).toBe(200);
				expect(head.headers()["cache-control"]).toBe(
					page.headers()["cache-control"],
				);
				expect(await head.body()).toHaveLength(0);
				const md = await get(`/${locale}/content.md`);
				expect(md.status()).toBe(200);
				expect(md.headers()["cache-control"]).toBe(
					"public, max-age=0, must-revalidate",
				);
				expect(md.headers()["content-type"]).toContain("text/markdown");
				expect(md.headers().link).toContain(`/${locale}/>; rel="canonical"`);
				expect(await md.text()).toContain(`surface: "${surface}"`);
				expect(await (await get(`/${locale}.md`)).text()).toBe(await md.text());
				const assets = new Set(
					[
						...html.matchAll(
							/(?:src|href)="(\/(?:assets|design-assets)\/[^"?]+)"/g,
						),
					].map((match) => match[1] as string),
				);
				expect(assets.size).toBeGreaterThan(3);
				for (const path of assets) {
					const asset = await get(path);
					expect(asset.status(), path).toBe(200);
					expect(asset.headers()["cache-control"], path).not.toContain(
						"no-transform",
					);
					if (path.endsWith(".css"))
						for (const font of (await asset.text()).matchAll(
							/url\((?:"|')?(\/assets\/[^)"']+)/g,
						))
							expect((await get(font[1] as string)).status()).toBe(200);
				}
			}
			for (const path of [
				"/robots.txt",
				"/llms.txt",
				"/sitemap-index.xml",
				"/sitemap-pages.xml",
				"/sitemap.xml",
				"/favicon.svg",
				"/favicon.ico",
				"/apple-touch-icon.png",
				"/apple-touch-icon",
				"/apple-touch-icon-precomposed.png",
			])
				expect((await get(path)).status()).toBe(200);
			const touch = await get("/apple-touch-icon.png");
			expect(touch.headers()["content-type"]).toContain("image/png");
			expect(await sharp(await touch.body()).metadata()).toMatchObject({
				width: 180,
				height: 180,
			});
			const ico = await get("/favicon.ico");
			expect(ico.headers()["cross-origin-resource-policy"]).toBe(
				"cross-origin",
			);
			expect(ico.headers()["content-type"]).toMatch(
				/image\/(?:x-icon|vnd.microsoft.icon)/,
			);
			const data = await ico.body();
			expect(data.subarray(0, 6)).toEqual(Buffer.from([0, 0, 1, 0, 3, 0]));
			for (const [index, size] of [16, 32, 48].entries()) {
				const entry = 6 + index * 16;
				const length = data.readUInt32LE(entry + 8);
				const offset = data.readUInt32LE(entry + 12);
				expect(
					await sharp(data.subarray(offset, offset + length)).metadata(),
				).toMatchObject({ width: size, height: size });
			}
			const llms = await get("/llms.txt", {
				"User-Agent": "Python-urllib/3.14",
			});
			expect(llms.headers()["content-type"]).toContain("text/plain");
			expect(await llms.text()).toContain(
				"Public pages welcome search and AI crawlers.",
			);
			expect(await llms.text()).toContain(
				surface === "resume" ? "李征 — 开发者 / AI 产品" : "his.fm",
			);
			expect(await llms.text()).toContain("https://his.fm/");
			for (const path of [
				"/_sites/landing/en/index.html",
				"/_sites",
				"/docs/content/03-landing-en.md",
				"/docs",
				"/.git",
				"/_sites%2fresume/en/index.html",
				"/cover/en/",
				"/assets/missing.js",
				"/api/unknown",
			])
				expect((await get(path)).status(), path).toBe(404);
			for (const [accept, label] of [
				["en", "Play"],
				["zh", "主页"],
			]) {
				const missing = await get("/unknown", {
					"Accept-Language": accept as string,
				});
				expect(missing.status()).toBe(404);
				expect(missing.headers()["content-type"]).toContain("text/html");
				expect(missing.headers()["x-robots-tag"]).toBe("noindex");
				expect(missing.headers()["content-security-policy"]).toContain(
					"frame-ancestors 'none'",
				);
				const missingHtml = await missing.text();
				expect(missingHtml).toContain(
					'<meta name="color-scheme" content="light dark">',
				);
				expect(missingHtml).toContain(`>${label}</a>`);
			}
			for (const path of [
				"/2024/01/post",
				"/category/tech",
				"/tag/js",
				"/archive",
				"/search",
				"/feed.xml",
				"/feed",
				"/page/2",
				"/preview/secret",
				"/admin",
				"/login",
			]) {
				const result = await get(`${path}?a=%20&b=1&b=2`);
				if (surface === "landing") {
					expect(result.status()).toBe(301);
					expect(result.headers().location).toBe(
						`https://lizheng.blog${path}?a=%20&b=1&b=2`,
					);
				} else expect(result.status()).not.toBe(301);
			}
			if (surface === "landing") {
				const sitemap = await get("/sitemap.xml");
				expect(sitemap.status()).toBe(200);
				expect(sitemap.headers()["content-type"]).toContain("application/xml");
				expect(await sitemap.text()).toContain(
					"<loc>https://lizheng.me/en/</loc>",
				);
			} else {
				const sitemap = await get("/sitemap.xml");
				expect(sitemap.status()).toBe(200);
				expect(await sitemap.text()).toContain(
					"<loc>https://lizheng.dev/en/</loc>",
				);
			}
		});
	}
