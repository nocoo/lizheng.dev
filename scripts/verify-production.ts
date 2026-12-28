import manifest from "../package.json" with { type: "json" };
import {
	legacyBlogVerificationPaths,
	sitemapPagesXml,
} from "../packages/publishing/routes";

async function fetchCanonical(host: string, path: string) {
	let response = await fetch(`https://${host}${path}`, {
		redirect: "manual",
		signal: AbortSignal.timeout(10000),
	});
	if (host.startsWith("www.")) {
		const target = `https://${host.slice(4)}${path}`;
		if (response.status !== 301 || response.headers.get("Location") !== target)
			throw new Error(`Canonical host regression: ${host}${path}`);
		response = await fetch(target, {
			redirect: "manual",
			signal: AbortSignal.timeout(10000),
		});
	}
	return response;
}

async function verifyPage(host: string, locale: string) {
	const page = await fetchCanonical(host, `/${locale}/`);
	const html = (await page.text()).replace(/<!--.*?-->/g, "");
	if (!page.ok) throw new Error(`Missing public page: ${host}/${locale}`);
	const footer = /<footer\b[^>]*>([\s\S]*?)<\/footer>/.exec(html)?.[1];
	if (
		!footer ||
		footer.includes('class="site-version"') ||
		footer.includes('class="surface-links"') ||
		!footer.includes('class="public-formats"') ||
		!footer.includes("All rights reserved.") ||
		(host.endsWith(".dev") && !footer.includes("BUILT WITH CURIOSITY."))
	)
		throw new Error(`Footer regression: ${host}/${locale}`);
	if (
		!page.headers.get("Cache-Control")?.includes("no-transform") ||
		html.includes("https://static.cloudflareinsights.com/beacon.min.js")
	)
		throw new Error(`HTML transformation regression: ${host}/${locale}`);
	const schema = /<script type="application\/ld\+json">([^<]+)<\/script>/.exec(
		html,
	)?.[1];
	const person = schema ? JSON.parse(schema).mainEntity : undefined;
	if (
		!person?.sameAs.includes("https://hexly.ai/") ||
		!person?.sameAs.includes("https://basaltui.com/") ||
		!person?.sameAs.includes("https://his.fm/")
	)
		throw new Error(`Missing portfolio identity: ${host}/${locale}`);
	const school = locale === "zh" ? "同济大学" : "Tongji University";
	if (
		person.alumniOf?.[0]?.name !== school ||
		!html.includes(
			`<link rel="canonical" href="https://${host.replace(/^www\./, "")}/${locale}/"/>`,
		)
	)
		throw new Error(`Missing identity SEO metadata: ${host}/${locale}`);
	for (const color of ["#f0f0e9", "#1e2824"])
		if (!html.includes(`content="${color}"`))
			throw new Error(`Missing theme color: ${host}/${locale}`);
	if (!html.includes('rel="apple-touch-icon"'))
		throw new Error(`Missing touch icon link: ${host}/${locale}`);
}

async function verifyPlaySitemap(host: string) {
	const response = await fetchCanonical(host, "/sitemap.xml");
	if (!response.ok)
		throw new Error(`Play sitemap regression: ${host}/sitemap.xml`);
	const contentType = response.headers.get("Content-Type") ?? "";
	if (!contentType.includes("application/xml"))
		throw new Error(
			`Play sitemap content-type regression: ${host}/sitemap.xml`,
		);
	const body = await response.text();
	const expected = sitemapPagesXml("https://lizheng.me");
	if (body !== expected)
		throw new Error(`Play sitemap content regression: ${host}/sitemap.xml`);
}

for (const host of [
	"lizheng.dev",
	"www.lizheng.dev",
	"lizheng.me",
	"www.lizheng.me",
]) {
	if (!host.startsWith("www.")) {
		let staticVerified = false;
		for (let attempt = 0; attempt < 6; attempt++) {
			try {
				const response = await fetch(`https://${host}/live.json`, {
					redirect: "manual",
					signal: AbortSignal.timeout(10000),
				});
				const data = (await response.json()) as {
					status: string;
					version: string;
				};
				if (
					response.status === 200 &&
					response.headers.get("Content-Type") ===
						"application/json; charset=utf-8" &&
					response.headers.get("Cache-Control") === "no-store" &&
					response.headers.get("X-Robots-Tag") === "noindex" &&
					data.status === "ok" &&
					data.version === manifest.version
				) {
					staticVerified = true;
					break;
				}
			} catch {
				/* Retry while edge propagation completes. */
			}
			await Bun.sleep(5000);
		}
		if (!staticVerified)
			throw new Error(
				`${host}/live.json did not serve v${manifest.version} with required headers`,
			);
		let retiredVerified = false;
		for (let attempt = 0; attempt < 6; attempt++) {
			try {
				const response = await fetch(`https://${host}/api/live`, {
					redirect: "manual",
					signal: AbortSignal.timeout(10000),
				});
				await response.body?.cancel();
				const location = response.headers.get("Location") ?? "";
				if (
					response.status === 301 &&
					(location === "/live.json" ||
						location === `https://${host}/live.json`)
				) {
					retiredVerified = true;
					break;
				}
			} catch {
				/* Retry while edge propagation completes. */
			}
			await Bun.sleep(5000);
		}
		if (!retiredVerified)
			throw new Error(`${host}/api/live did not return 301 -> /live.json`);
	}
	for (const locale of ["en", "zh"])
		for (let attempt = 0; ; attempt++) {
			try {
				await verifyPage(host, locale);
				break;
			} catch (error) {
				// The unchanged version can be served by an edge still holding the old content.
				if (attempt === 5) throw error;
				await Bun.sleep(5000);
			}
		}
	for (const path of [
		"/favicon.ico",
		"/apple-touch-icon.png",
		"/apple-touch-icon",
		"/apple-touch-icon-precomposed.png",
	]) {
		const icon = await fetchCanonical(host, path);
		if (!icon.ok || !icon.headers.get("Content-Type")?.startsWith("image/"))
			throw new Error(`Missing browser icon: ${host}${path}`);
	}
	if (host.endsWith(".me")) {
		for (const path of legacyBlogVerificationPaths) {
			const response = await fetch(`https://${host}${path}?ref=release`, {
				redirect: "manual",
				signal: AbortSignal.timeout(10000),
			});
			if (
				response.status !== 301 ||
				response.headers.get("Location") !==
					`https://lizheng.blog${path}?ref=release`
			)
				throw new Error(`301 regression: ${host}${path}`);
		}
		await verifyPlaySitemap(host);
	}
	console.info(
		`Verified ${host}: v${manifest.version}, both languages${
			host.endsWith(".me") ? ", Play sitemap, and legacy blog 301s" : ""
		}.`,
	);
}

// The blog's alias shares the edge redirect Worker; its apex remains on Railway.
let blogAliasReady = false;
for (let attempt = 0; attempt < 18; attempt++) {
	try {
		for (const path of [
			"/",
			"/2026/09/article?q=%E4%BD%A0%20a&x=1&x=2",
			"/favicon.ico",
		]) {
			const response = await fetch(`https://www.lizheng.blog${path}`, {
				redirect: "manual",
				signal: AbortSignal.timeout(10000),
			});
			if (
				response.status !== 301 ||
				response.headers.get("Location") !== `https://lizheng.blog${path}`
			)
				throw new Error(`Blog alias regression: ${path}`);
		}
		blogAliasReady = true;
		break;
	} catch {
		// Allow DNS and the new custom-domain certificate to propagate.
		await Bun.sleep(5000);
	}
}
if (!blogAliasReady)
	throw new Error("www.lizheng.blog did not serve its canonical 301");
console.info(
	"Verified www.lizheng.blog: direct HTTPS 301 to the Railway blog apex.",
);
