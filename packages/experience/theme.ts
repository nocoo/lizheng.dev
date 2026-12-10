import type { Locale } from "../content/model";
import { themeColors } from "./theme-colors";

type ThemePreference = "system" | "light" | "dark";
type ResolvedTheme = "light" | "dark";
const labels = {
	en: {
		light: "Theme: Light. Switch to dark theme.",
		dark: "Theme: Dark. Switch to light theme.",
	},
	zh: {
		light: "主题：浅色；切换为深色",
		dark: "主题：深色；切换为浅色",
	},
};

export function themeLabel(locale: Locale, theme: ResolvedTheme) {
	return labels[locale][theme];
}

function resolvedTheme(
	preference: ThemePreference,
	prefersDark: boolean,
): ResolvedTheme {
	return preference === "system"
		? prefersDark
			? "dark"
			: "light"
		: preference;
}

function savedTheme(): ThemePreference {
	try {
		const value = localStorage.getItem("zl-theme");
		return value === "light" || value === "dark" ? value : "system";
	} catch {
		return "system";
	}
}

function setupHeaderMenu() {
	const header = document.querySelector<HTMLElement>("[data-site-header]");
	const toggle =
		document.querySelector<HTMLButtonElement>("[data-menu-toggle]");
	const drawer = document.querySelector<HTMLElement>("[data-nav-drawer]");
	const backdrop = document.querySelector<HTMLElement>("[data-nav-backdrop]");
	if (!header || !toggle || !drawer) return () => {};

	let open = false;
	const setOpen = (next: boolean) => {
		if (open === next) return;
		open = next;
		const value = String(open);
		toggle.setAttribute("aria-expanded", value);
		drawer.dataset.open = value;
		if (backdrop) backdrop.dataset.open = value;
	};
	const onToggle = () => setOpen(!open);
	const onBackdrop = () => setOpen(false);
	const onKey = (event: KeyboardEvent) => {
		if (!open || event.key !== "Escape") return;
		setOpen(false);
		toggle.focus();
	};
	const onPointer = (event: Event) => {
		if (!open) return;
		const target = event.target;
		if (target instanceof Node && header.contains(target)) return;
		setOpen(false);
	};
	const desktop = window.matchMedia("(min-width: 1001px)");
	const onResize = () => {
		if (desktop.matches) setOpen(false);
	};

	toggle.addEventListener("click", onToggle);
	backdrop?.addEventListener("click", onBackdrop);
	document.addEventListener("keydown", onKey);
	document.addEventListener("pointerdown", onPointer);
	desktop.addEventListener("change", onResize);
	return () => {
		toggle.removeEventListener("click", onToggle);
		backdrop?.removeEventListener("click", onBackdrop);
		document.removeEventListener("keydown", onKey);
		document.removeEventListener("pointerdown", onPointer);
		desktop.removeEventListener("change", onResize);
	};
}

export function setupPreferences() {
	const system = window.matchMedia("(prefers-color-scheme: dark)");
	const buttons = document.querySelectorAll<HTMLButtonElement>(
		"[data-theme-toggle]",
	);
	let preference = savedTheme();
	const apply = () => {
		const theme = resolvedTheme(preference, system.matches);
		const root = document.documentElement;
		// A preference can change without changing the palette (system → light).
		// Preserve the existing root styles instead of invalidating every scene.
		if (root.dataset.theme !== theme) root.dataset.theme = theme;
		if (root.dataset.themePreference !== preference)
			root.dataset.themePreference = preference;
		if (root.style.colorScheme !== theme) root.style.colorScheme = theme;
		for (const meta of document.querySelectorAll<HTMLMetaElement>(
			'meta[name="theme-color"]',
		)) {
			if (meta.content !== themeColors[theme])
				meta.content = themeColors[theme];
		}
		for (const button of buttons) {
			const label = themeLabel(
				button.dataset.themeLocale === "zh" ? "zh" : "en",
				theme,
			);
			button.setAttribute("aria-label", label);
			button.title = label;
		}
	};
	const toggle = () => {
		preference =
			resolvedTheme(preference, system.matches) === "light" ? "dark" : "light";
		apply();
		try {
			localStorage.setItem("zl-theme", preference);
		} catch {
			/* Keep the in-memory preference when storage is denied. */
		}
	};
	const followSystem = () => {
		if (preference === "system") apply();
	};
	apply();
	for (const button of buttons) button.addEventListener("click", toggle);
	system.addEventListener("change", followSystem);
	const cleanupMenu = setupHeaderMenu();
	return () => {
		for (const button of buttons) button.removeEventListener("click", toggle);
		system.removeEventListener("change", followSystem);
		cleanupMenu();
	};
}
