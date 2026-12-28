import { cp, mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

import react from "@vitejs/plugin-react";
import { build, type Manifest } from "vite";

import pkg from "../package.json" with { type: "json" };
import { loadContent, type Surface } from "../packages/content/model";
import { llmsDocument } from "../packages/publishing/documents";
import { renderPage } from "../packages/publishing/render";
import { metadataFile } from "../packages/publishing/routes";

const destination = resolve(process.argv[2] ?? "dist");
const output = `${destination}.tmp`;
await rm(output, { recursive: true, force: true });
await build({
	configFile: false,
	plugins: [react()],
	publicDir: false,
	build: {
		outDir: output,
		assetsInlineLimit: 0,
		manifest: true,
		rolldownOptions: {
			input: {
				resume: resolve("apps/resume/client.ts"),
				landing: resolve("apps/landing/client.tsx"),
			},
		},
	},
});
await cp("design-public", output, { recursive: true });
const manifest: Manifest = JSON.parse(
	await readFile(`${output}/.vite/manifest.json`, "utf8"),
);
const fontUrlsFromCss = async (css: string[]) => {
	const fonts = new Set<string>();
	for (const href of css) {
		const text = await readFile(join(output, href.replace(/^\//, "")), "utf8");
		for (const match of text.matchAll(
			/url\(["']?(\/?assets\/[^"')]+\.woff2)["']?\)/g,
		)) {
			const href = match[1];
			if (!href) continue;
			fonts.add(`/${href.replace(/^\//, "")}`);
		}
	}
	return [...fonts];
};
for (const surface of ["resume", "landing"] as Surface[]) {
	const entry =
		manifest[`apps/${surface}/client.${surface === "resume" ? "ts" : "tsx"}`];
	if (!entry) throw new Error(`Missing built entry for ${surface}`);
	const css = new Set(entry.css ?? []);
	for (const key of entry.imports ?? [])
		for (const file of manifest[key]?.css ?? []) css.add(file);
	for (const locale of ["en", "zh"] as const) {
		const directory = `${output}/_sites/${surface}/${locale}`;
		await mkdir(directory, { recursive: true });
		const cssFiles = [...css].map((file) => `/${file}`);
		await writeFile(
			`${directory}/index.html`,
			await renderPage(surface, locale, {
				script: `/${entry.file}`,
				css: cssFiles,
				fonts: await fontUrlsFromCss(cssFiles),
			}),
		);
		await writeFile(
			`${output}/_sites/${surface}/${locale}.md`,
			(await loadContent(surface, locale)).markdown,
		);
	}
	for (const path of [
		"/robots.txt",
		"/sitemap-index.xml",
		"/sitemap-pages.xml",
	]) {
		const metadata = metadataFile(surface, path);
		if (metadata)
			await writeFile(`${output}/_sites/${surface}${path}`, metadata.body);
	}
	await writeFile(
		`${output}/_sites/${surface}/llms.txt`,
		llmsDocument(
			await loadContent(surface, "en"),
			await loadContent(surface, "zh"),
		),
	);
}
await writeFile(
	`${output}/live.json`,
	JSON.stringify({ status: "ok", version: pkg.version }),
);
await writeFile(
	`${output}/_headers`,
	[
		"/live.json",
		"  Content-Type: application/json; charset=utf-8",
		"  Cache-Control: no-store",
		"  X-Robots-Tag: noindex",
		"  X-Content-Type-Options: nosniff",
		"  Strict-Transport-Security: max-age=31536000; includeSubDomains",
		"  Referrer-Policy: strict-origin-when-cross-origin",
		"  Permissions-Policy: camera=(), microphone=(), geolocation=()",
		"  X-Frame-Options: DENY",
		"  Cross-Origin-Opener-Policy: same-origin",
		"  Cross-Origin-Resource-Policy: same-origin",
		"",
	].join("\n"),
);
await writeFile(`${output}/_redirects`, "/api/live /live.json 301\n");
await rm(`${output}/.vite`, { recursive: true });
await rm(destination, { recursive: true, force: true });
await rename(output, destination);
console.info(
	`Built four complete pages and public Markdown into ${destination}`,
);
