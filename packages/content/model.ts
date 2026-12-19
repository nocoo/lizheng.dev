import { readFile } from "node:fs/promises";

import { marked, type Token } from "marked";
import { parse } from "yaml";

import { deviceChapters } from "../experience/device-gallery";

export type Locale = "en" | "zh";
export type Surface = "resume" | "landing";
interface PublicLink {
	label: string;
	href: string;
}
interface ContentSection {
	id: string;
	title: string;
	tokens: Token[];
}
interface ContentMeta {
	id: string;
	surface: string;
	locale: string;
	title: string;
	description: string;
	socialHeading: string;
	socialLabel: string;
	socialImageAlt: string;
	name: string;
	role: string;
	canonical: string;
	copyright: string;
	tagline?: string;
	eyebrow?: string;
	location?: string;
}
interface ContentData {
	origins?: Record<Surface, string> & { blog?: string; portfolio?: string };
	year: string;
	locale: Locale;
	meta: ContentMeta;
	intro: string;
	introTokens: Token[];
	sections: ContentSection[];
	links: PublicLink[];
	markdown: string;
}
interface LandingJourney {
	story: Token[];
	title: string;
	chapters: ((typeof deviceChapters)[number] & { description: string })[];
}
export type LandingContent = ContentData & {
	surface: "landing";
	journey: LandingJourney;
};
type ResumeContent = ContentData & { surface: "resume"; journey: null };
export type PageContent = LandingContent | ResumeContent;

const sources: Record<Surface, Record<Locale, string>> = {
	resume: { en: "01-resume-en.md", zh: "02-resume-zh.md" },
	landing: { en: "03-landing-en.md", zh: "04-landing-zh.md" },
};
const sectionIds = [
	"summary",
	"experience",
	"education",
	"patent",
	"leadership",
	"beyond",
];

export function loadContent(
	surface: "landing",
	locale: Locale,
): Promise<LandingContent>;
export function loadContent(
	surface: "resume",
	locale: Locale,
): Promise<ResumeContent>;
export function loadContent(
	surface: Surface,
	locale: Locale,
): Promise<PageContent>;
export async function loadContent(
	surface: Surface,
	locale: Locale,
): Promise<PageContent> {
	if (
		!Object.hasOwn(sources, surface) ||
		!Object.hasOwn(sources[surface], locale)
	)
		throw new Error("Unknown public content identity");
	const markdown = await readFile(
		new URL(`../../docs/content/${sources[surface][locale]}`, import.meta.url),
		"utf8",
	);
	const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(markdown);
	if (!match) throw new Error("Missing frontmatter");
	const data = parse(match[1] as string) as Record<string, unknown>;
	const content = match[2] as string;
	if (!data || typeof data !== "object" || Array.isArray(data))
		throw new Error("Invalid metadata object");
	const meta: Record<string, string> = {};
	for (const [key, value] of Object.entries(data)) {
		if (typeof value !== "string" || !value.trim())
			throw new Error(`Invalid metadata: ${key}`);
		meta[key] = value;
	}
	for (const key of [
		"id",
		"surface",
		"locale",
		"title",
		"description",
		"socialHeading",
		"socialLabel",
		"socialImageAlt",
		"name",
		"role",
		"canonical",
		"copyright",
	]) {
		if (!meta[key]) throw new Error(`Missing metadata: ${key}`);
	}
	if (
		meta.id !== `${surface}-${locale}` ||
		meta.surface !== surface ||
		meta.locale !== locale
	)
		throw new Error("Content identity mismatch");
	const origin =
		surface === "resume" ? "https://lizheng.dev" : "https://lizheng.me";
	if (meta.canonical !== `${origin}/${locale}/`)
		throw new Error("Invalid canonical URL");
	if (!/^.+ @ .+$/.test(meta.role as string))
		throw new Error("Expected role with job title and employer");
	for (const key of surface === "resume"
		? ["tagline"]
		: ["eyebrow", "location"])
		if (!meta[key]) throw new Error(`Missing metadata: ${key}`);
	const tokens = marked.lexer(content);
	const supported = new Set([
		"space",
		"heading",
		"paragraph",
		"text",
		"link",
		"list",
		"list_item",
		"strong",
		"em",
		"br",
		"escape",
		"codespan",
	]);
	marked.walkTokens(tokens, (token) => {
		if (token.type === "html")
			throw new Error("Raw HTML is not allowed in public content");
		if (!supported.has(token.type))
			throw new Error(`Unsupported Markdown: ${token.type}`);
		if (
			token.type === "link" &&
			(!/^https:\/\/[^\s]+$/.test(token.href) ||
				new URL(token.href).username ||
				new URL(token.href).password)
		)
			throw new Error("Expected HTTPS public link without credentials");
	});
	const sections: ContentSection[] = [];
	const links: PublicLink[] = [];
	const intro: string[] = [];
	const introTokens: Token[] = [];
	let section: ContentSection | undefined;
	for (const token of tokens) {
		if (token.type === "heading" && token.depth === 2) {
			section = {
				id:
					(surface === "resume" ? sectionIds : ["story", "journey"])[
						sections.length
					] ?? "links",
				title: token.text,
				tokens: [],
			};
			sections.push(section);
		} else if (section) {
			section.tokens.push(token);
		} else if (token.type === "paragraph") {
			intro.push(token.text);
			introTokens.push(token);
		}
	}
	const linkSection = sections.at(-1);
	if (linkSection) {
		marked.walkTokens(linkSection.tokens, (token) => {
			if (token.type === "link") {
				links.push({ label: token.text, href: token.href });
			}
		});
		sections.pop();
	}
	const expectedTitles =
		surface === "landing"
			? locale === "en"
				? ["About", "Devices"]
				: ["关于我", "设备与界面"]
			: locale === "en"
				? [
						"Professional Summary",
						"Work Experience",
						"Education",
						"Patent",
						"Leadership & Communication",
						"Beyond Work",
					]
				: [
						"职业概述",
						"工作经历",
						"教育背景",
						"专利",
						"领导力与沟通",
						"工作之外",
					];
	if (
		JSON.stringify(sections.map((item) => item.title)) !==
		JSON.stringify(expectedTitles)
	)
		throw new Error("Missing or reordered content sections");
	if (links.length !== 4 || new Set(links.map((link) => link.href)).size !== 4)
		throw new Error("Expected four unique public links");
	if (!intro.join("").trim()) throw new Error("Missing introduction");
	if (surface === "resume") {
		const experience = sections.find((item) => item.id === "experience");
		const education = sections.find((item) => item.id === "education");
		const count = (items: Token[], type: string) =>
			items.filter((token) => token.type === type).length;
		if (
			count((experience as ContentSection).tokens, "heading") !== 3 ||
			count((education as ContentSection).tokens, "heading") !== 2
		)
			throw new Error("Incomplete jobs or degrees");
		let achievements = 0;
		marked.walkTokens((experience as ContentSection).tokens, (token) => {
			if (token.type === "list_item") achievements++;
		});
		if (
			achievements !== 13 ||
			!content.includes("https://patents.google.com/patent/CN103248610A")
		)
			throw new Error("Incomplete achievements or patent");
	}
	const result = {
		year: String(new Date().getUTCFullYear()),
		locale,
		meta: meta as unknown as ContentMeta,
		intro: intro.join("\n"),
		introTokens,
		sections,
		links,
		markdown,
	};
	if (surface === "landing") {
		const story = sections[0] as ContentSection;
		const journey = sections[1] as ContentSection;
		const prose = story.tokens.filter((token) => token.type !== "space");
		const chapters = journey.tokens.filter((token) => token.type !== "space");
		if (prose.length !== 1 || chapters.length !== deviceChapters.length * 2)
			throw new Error("Incomplete journey story or chapters");
		const storyParagraph = prose[0];
		if (
			storyParagraph?.type !== "paragraph" ||
			!storyParagraph.text.trim() ||
			!storyParagraph.tokens ||
			storyParagraph.tokens.some(
				(item) => !["text", "link"].includes(item.type),
			)
		)
			throw new Error("Expected journey paragraph with public links");
		const paragraph = (token: Token | undefined) => {
			if (
				token?.type !== "paragraph" ||
				!token.text.trim() ||
				token.tokens?.some((item) => item.type !== "text")
			)
				throw new Error("Expected plain journey paragraph");
			return token.text;
		};
		return {
			...result,
			surface,
			sections: [],
			journey: {
				story: storyParagraph.tokens,
				title: journey.title,
				chapters: deviceChapters.map((chapter, index) => {
					const heading = chapters[index * 2];
					if (
						heading?.type !== "heading" ||
						heading.depth !== 3 ||
						heading.text !== `${chapter.name} · ${chapter.chapter}`
					)
						throw new Error("Missing or reordered journey chapter");
					return {
						...chapter,
						description: paragraph(chapters[index * 2 + 1]),
					};
				}),
			},
		};
	}
	return { ...result, surface, journey: null };
}
