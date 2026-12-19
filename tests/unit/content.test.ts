import { afterAll, beforeEach, describe, expect, it, spyOn } from "bun:test";
import * as fsPromises from "node:fs/promises";

import { loadContent } from "../../packages/content/model";

const readFixture = (path: string) => Bun.file(path).text();
const en = await readFixture("docs/content/01-resume-en.md");
const readFile = spyOn(fsPromises, "readFile").mockResolvedValue(en);
afterAll(() => readFile.mockRestore());
beforeEach(() => {
	readFile.mockReset();
	readFile.mockResolvedValue(en);
});
describe("public content boundary", () => {
	it("rejects mismatched identity metadata", async () => {
		readFile.mockResolvedValue(
			en.replace('surface: "resume"', 'surface: "landing"'),
		);
		await expect(loadContent("resume", "en")).rejects.toThrow(/identity/i);
	});
	it("rejects deleted experience", async () => {
		readFile.mockResolvedValue(
			en.replace(/## Work Experience[\s\S]*?(?=## Education)/, ""),
		);
		await expect(loadContent("resume", "en")).rejects.toThrow(/section/i);
	});
	it("rejects nested raw HTML", async () => {
		readFile.mockResolvedValue(
			en.replace(
				"## Professional Summary",
				"## Professional Summary\n\n- <script>alert(1)</script>",
			),
		);
		await expect(loadContent("resume", "en")).rejects.toThrow(/HTML/i);
	});
	it("rejects malicious links anywhere", async () => {
		readFile.mockResolvedValue(
			en.replace(
				"https://patents.google.com/patent/CN103248610A",
				"javascript:alert(1)",
			),
		);
		await expect(loadContent("resume", "en")).rejects.toThrow(/HTTPS/i);
	});
});
for (const [surface, locale, file] of [
	["resume", "en", "01-resume-en.md"],
	["resume", "zh", "02-resume-zh.md"],
	["landing", "en", "03-landing-en.md"],
	["landing", "zh", "04-landing-zh.md"],
] as const) {
	it(`loads complete ${surface}/${locale}`, async () => {
		const markdown = await readFixture(`docs/content/${file}`);
		readFile.mockResolvedValue(markdown);
		const result = await loadContent(surface, locale);
		expect(result.markdown).toBe(markdown);
		expect(result.links).toHaveLength(4);
		expect(result.sections).toHaveLength(surface === "resume" ? 6 : 0);
	});
}
const mutations = [
	["frontmatter", () => "no metadata", /frontmatter/],
	["null metadata", () => "---\nnull\n---\n", /metadata/],
	["array metadata", () => "---\n- value\n---\n", /metadata/],
	[
		"numeric metadata",
		(s: string) => s.replace('id: "resume-en"', "id: 42"),
		/metadata/,
	],
	[
		"empty metadata",
		(s: string) => s.replace('id: "resume-en"', 'id: " "'),
		/metadata/,
	],
	["missing title", (s: string) => s.replace(/^title:.*\n/m, ""), /metadata/],
	[
		"missing social alt",
		(s: string) => s.replace(/^socialImageAlt:.*\n/m, ""),
		/metadata/,
	],
	[
		"unstructured role",
		(s: string) => s.replace(/^role:.*$/m, 'role: "Manager"'),
		/role/,
	],
	[
		"missing tagline",
		(s: string) => s.replace(/^tagline:.*\n/m, ""),
		/metadata/,
	],
	[
		"wrong locale",
		(s: string) => s.replace('locale: "en"', 'locale: "zh"'),
		/identity/,
	],
	[
		"wrong id",
		(s: string) => s.replace('id: "resume-en"', 'id: "private"'),
		/identity/,
	],
	[
		"wrong canonical",
		(s: string) => s.replace("https://lizheng.dev/en/", "https://evil.test/"),
		/canonical/,
	],
	[
		"unsupported table",
		(s: string) => `${s}\n|a|b|\n|--|--|\n|c|d|`,
		/Unsupported/,
	],
	[
		"credentials",
		(s: string) =>
			s.replace("https://github.com", "https://user:pass@github.com"),
		/HTTPS/,
	],
	[
		"password only",
		(s: string) => s.replace("https://github.com", "https://:pass@github.com"),
		/HTTPS/,
	],
	[
		"duplicate link",
		(s: string) =>
			s.replace("(https://github.com/nocoo)", "(https://lizheng.blog/)"),
		/four/,
	],
	["missing link", (s: string) => s.replace(/^- \[github.*\n/m, ""), /four/],
	[
		"missing job",
		(s: string) =>
			s.replace("### Microsoft Research Asia", "Microsoft Research Asia"),
		/jobs/,
	],
	[
		"missing degree",
		(s: string) => s.replace("### Tongji University", "Tongji University"),
		/degrees/,
	],
	[
		"missing achievement",
		(s: string) => s.replace(/(^## Work Experience[\s\S]*?)^- [^\n]+\n/m, "$1"),
		/achievements/,
	],
	[
		"missing patent",
		(s: string) =>
			s.replace(
				"https://patents.google.com/patent/CN103248610A",
				"https://patents.google.com/",
			),
		/patent/,
	],
	[
		"no sections",
		(s: string) => s.split("## Professional Summary")[0] ?? "",
		/sections/,
	],
] as const;
for (const [label, mutate, error] of mutations)
	it(`rejects ${label}`, async () => {
		readFile.mockResolvedValue(mutate(en));
		await expect(loadContent("resume", "en")).rejects.toThrow(error);
	});
it("does not read non-allowlisted paths", async () => {
	await expect(loadContent("archive" as "resume", "en")).rejects.toThrow(
		/identity/,
	);
	await expect(loadContent("resume", "../README" as "en")).rejects.toThrow(
		/identity/,
	);
	expect(readFile).not.toHaveBeenCalled();
});
it("requires landing introduction", async () => {
	const source = await readFixture("docs/content/03-landing-en.md");
	readFile.mockResolvedValue(
		source.replace(
			/15 years building web & mobile software\.\nNow focused on AI applications\.\n(?=\n##)/,
			"",
		),
	);
	await expect(loadContent("landing", "en")).rejects.toThrow(/introduction/);
});

for (const [label, mutate, error] of [
	[
		"missing story",
		(s: string) => s.replace(/Here you can find[^\n]+\n/, ""),
		/journey/,
	],
	[
		"missing chapter",
		(s: string) => s.replace(/### Game Boy[^#]+/, ""),
		/chapters/,
	],
	[
		"wrong chapter",
		(s: string) => s.replace("### Game Boy · PLAY", "### Nokia 5300 · CONNECT"),
		/chapter/,
	],
	[
		"wrong heading depth",
		(s: string) => s.replace("### Game Boy", "#### Game Boy"),
		/chapter/,
	],
	[
		"non-heading chapter",
		(s: string) => s.replace("### Game Boy", "Game Boy"),
		/chapter/,
	],
	[
		"formatted caption",
		(s: string) =>
			s.replace(
				"Handheld games and pixel graphics.",
				"Handheld **games** and pixel graphics.",
			),
		/paragraph/,
	],
	[
		"formatted story",
		(s: string) => s.replace("Here you can find", "Here **you** can find"),
		/paragraph/,
	],
	[
		"unsafe story link",
		(s: string) => s.replace("https://his.fm/", "https://user:pass@his.fm/"),
		/HTTPS/,
	],
	[
		"non-paragraph caption",
		(s: string) =>
			s.replace(
				"Handheld games and pixel graphics.",
				"### Handheld games and pixel graphics.",
			),
		/paragraph/,
	],
] as const)
	it(`rejects ${label} in the public journey`, async () => {
		const source = await readFixture("docs/content/03-landing-en.md");
		readFile.mockResolvedValue(mutate(source));
		await expect(loadContent("landing", "en")).rejects.toThrow(error);
	});
