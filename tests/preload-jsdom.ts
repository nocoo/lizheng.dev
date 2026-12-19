import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { JSDOM } = require("jsdom") as {
	JSDOM: new (
		html: string,
		options?: { url?: string },
	) => { window: Window & typeof globalThis };
};

const dom = new JSDOM(
	"<!doctype html><html><head></head><body></body></html>",
	{
		url: "https://lizheng.dev/",
	},
);

Object.defineProperty(dom.window.document, "visibilityState", {
	configurable: true,
	get: () => "visible",
});
Object.defineProperty(dom.window.document, "hidden", {
	configurable: true,
	get: () => false,
});

const globals: Record<string, unknown> = {
	window: dom.window,
	document: dom.window.document,
	navigator: dom.window.navigator,
	location: dom.window.location,
	history: dom.window.history,
	localStorage: dom.window.localStorage,
	sessionStorage: dom.window.sessionStorage,
	Storage: dom.window.Storage,
	Node: dom.window.Node,
	Element: dom.window.Element,
	HTMLElement: dom.window.HTMLElement,
	HTMLButtonElement: dom.window.HTMLButtonElement,
	HTMLAnchorElement: dom.window.HTMLAnchorElement,
	HTMLMetaElement: dom.window.HTMLMetaElement,
	HTMLImageElement: dom.window.HTMLImageElement,
	SVGElement: dom.window.SVGElement,
	Event: dom.window.Event,
	EventTarget: dom.window.EventTarget,
	MouseEvent: dom.window.MouseEvent,
	FocusEvent: dom.window.FocusEvent,
	KeyboardEvent: dom.window.KeyboardEvent,
	CustomEvent: dom.window.CustomEvent,
	MutationObserver: dom.window.MutationObserver,
	getComputedStyle: dom.window.getComputedStyle.bind(dom.window),
	requestAnimationFrame: (callback: FrameRequestCallback) =>
		setTimeout(() => callback(performance.now()), 16),
	cancelAnimationFrame: (id: ReturnType<typeof setTimeout>) => clearTimeout(id),
	matchMedia: () => ({
		matches: false,
		media: "",
		onchange: null,
		addListener: () => {},
		removeListener: () => {},
		addEventListener: () => {},
		removeEventListener: () => {},
		dispatchEvent: () => false,
	}),
};

for (const key of [
	"matchMedia",
	"IntersectionObserver",
	"requestAnimationFrame",
	"cancelAnimationFrame",
	"print",
] as const) {
	Object.defineProperty(dom.window, key, {
		configurable: true,
		get: () => (globalThis as Record<string, unknown>)[key],
		set: (value: unknown) => {
			(globalThis as Record<string, unknown>)[key] = value;
		},
	});
}

for (const [key, value] of Object.entries(globals)) {
	Object.defineProperty(globalThis, key, {
		configurable: true,
		writable: true,
		value,
	});
}
