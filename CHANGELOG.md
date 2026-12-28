# Changelog

## [3.2.24] - 2026-12-28

- Retire legacy `/api/live` with an HTTP `301` redirect to `/live.json` via Static Assets `_redirects` and `runWorkerFirst: ["/*", "!/live.json", "!/api/live"]` (0 Worker invocations on both `lizheng.dev` and `lizheng.me`), and update production verification and tests to assert `/live.json` (200) and `/api/live` (`301 -> /live.json`).

## [3.2.23] - 2026-12-28

- Add static `/live.json` liveness endpoint with `_headers` (`no-store`, `noindex`) and narrow `runWorkerFirst` to `["/*", "!/live.json"]` so both `lizheng.dev` and `lizheng.me` serve `/live.json` directly from Cloudflare Static Assets while preserving `/api/live`.
- Bump `nocoo/base-ci` to `v2026.29` and include routine dependency updates (`cf`, `@cloudflare/vite-plugin`, `miniflare`, `vite`, `@vitejs/plugin-react`, `@playwright/test`, `jsdom`, `marked`, `knip`) since `3.2.22`.

## [3.2.22] - 2026-12-19

- Migrate toolchain to Bun `1.5.0` and bump `nocoo/base-ci` from `v2026.27` to `v2026.28`.
- Replace Biome, Vitest, TypeScript CLI, and Husky with native Bun formatting, linting, type checking, `bun test`, `bunfig.toml`, and `.githooks/`.
- Replace the `yaml` dependency with `Bun.YAML.parse` across content loading, workflow checks, and contract tests.
- Fix `pre-push` ref verification to peel annotated tag OIDs to their target commit.

## [3.2.21] - 2026-12-19

- Bump `nocoo/base-ci` from `v2026.26` to `v2026.27` and CI Node.js to `26.15.1` (CVE-2026-143945).
- Include routine dependency maintenance (`vite`, `marked`, fonts) since `3.2.20`.

## [3.2.20] - 2026-12-10

- Align shared header and footer with `hexly.ai`: 80px desktop / 64px single-row mobile header (`≤1000px`), 32/24/16px gutters, 44px high-contrast controls, slide-over mobile navigation drawer with `@media (scripting: none)` no-JS fallback, and unified two-band 1500px full-box footer across both Play and Résumé with responsive short copyright and retained closing tagline.
- Tighten Chinese `lizheng.me` landing introduction copy to balance the left column with the interactive handheld scene while retaining the `his.fm` link.
- Include routine dependency maintenance and `AGENTS.md` v3 normalization since `3.2.19`.

## [3.2.19] - 2026-11-23

- Align interactive control accessibility: match autoplay pause/play visible labels (WCAG 2.5.3), replace double-inverted Nokia slider ARIA labeling with a stable `aria-controls`/`aria-expanded` toggle, distinguish mobile résumé contents `<nav>` labels, expand `.icon-toggle` to 44px on coarse pointers, and add `forced-colors: active` focus/selection indicators.
- Add no-JS `@media screen and (prefers-color-scheme: dark)` fallbacks across both surfaces and `color-scheme: light dark` on 404 pages, fix the undefined `--text` résumé intro hover token, and upgrade `color-mix()` calls to `oklab`.
- Enable `viewport-fit=cover`, add `<meta name="text-scale" content="scale">`, convert reading and navigation typography to exact `rem` units while keeping the 9px floor guard, and mark off-screen device portraits `decoding="async"`.
- Add `Cross-Origin-Opener-Policy: same-origin` and resource-aware `Cross-Origin-Resource-Policy` headers (`cross-origin` for public icons and social previews), defer the Traks collect script to the end of `<body>`, and include patch dependency updates (Vite, Biome, Playwright, Vitest, marked, jsdom).

## [3.2.18] - 2026-11-12

- Stabilize browser interaction tests with a 5px tilt drift tolerance, explicit page focus, and settled keyboard transitions.

## [3.2.17] - 2026-11-12

- Run browser and performance CI on Linux with reproducible container-generated visual baselines.

## [3.2.16] - 2026-11-12

- Repin the shared CI actions to base-ci v2026.15 (`777bbe4f`), replacing v2026.14 whose internal deploy workflows reference a release-source commit that does not exist.

## [3.2.15] - 2026-11-12

- Pin the shared CI actions to base-ci v2026.14 (`9ec93ad`) and record the pin in the slot contract test.

## [3.2.14] - 2026-11-12

- Link to the Chinese-language podcast his.fm in both landing-page introductions.
- Return navigable, localized HTML 404 pages with noindex for unknown public paths.
- Improve device-screen link target sizes and chapter tab accessible names.
- Expose the deployed package version in HTML metadata while retaining `/api/live`.

## [3.2.12] - 2026-11-04

- Stop résumé hero layout shift on mobile cold loads by using `font-display: optional` for self-hosted Newsreader and Source Sans 3.

## [3.2.11] - 2026-11-04

- Enrich lizheng.me `/zh/` landing copy for the personal-name entity query, using only existing public facts.
- Serve lizheng.me `/sitemap.xml` as the localized pages sitemap instead of redirecting to the blog; keep `/sitemap-index.xml` and robots on the Play origin.
- Add `https://his.fm/` to Person `sameAs`, bilingual résumé hero intro links, and `llms.txt` Related sites.

## [3.2.10] - 2026-11-03

- Patch dependency updates (marked, Wrangler, Biome).

## [3.2.9] - 2026-10-28

- Add self-hosted Traks collect snippets to public HTML on each surface, with separate site keys for lizheng.dev and lizheng.me, and extend CSP to authorize the bootstrap stub and `track-collect.nocoo.cloud`.

## [3.2.8] - 2026-10-25

- Patch dependency updates (Biome, Bun types, Knip, Wrangler, Miniflare/Undici security override).

## [3.2.7] - 2026-10-22

- Patch dependency updates (Vite, Wrangler).

## [3.2.6] - 2026-10-14

- Add `https://basaltui.com/` to Person `sameAs`, bilingual résumé hero intro links, and `llms.txt` Related sites.

## [3.2.5] - 2026-10-14

- Lead bilingual résumé `<title>` and H1 with 李征 / Zheng Li (李征), refresh meta descriptions for the personal-name query, and add a crawlable hero intro linking Play, Journal and hexly.ai.
- Extend Person `sameAs` with lizheng.blog and surface the new intro in `llms.txt`.

## [3.2.4] - 2026-10-14

- Emit lowercase `hreflang` alternate links in localized HTML so crawlers and SEO audits recognize reciprocal en, zh-CN and x-default signals on both surfaces.
- Add matching `xhtml:link` hreflang alternates to the pages sitemap for each localized URL.
- Redirect bare `/` with `301` instead of `302` while keeping `Vary: Accept-Language` and `Cache-Control: no-store`.
- Align bilingual Person `alternateName` metadata to the same ordered variants.

## [3.2.3] - 2026-10-13

- Patch minor and patch direct dependencies: Knip, Miniflare (with Wrangler override), Vite, Wrangler, Source Sans 3, Bun types, Vitest/coverage-v8, and marked.

## [3.2.2] - 2026-10-08

- Simplify both footers by removing visible versions and repeated header destinations, while retaining copyright, public reading formats and Beijing signatures.
- Close the résumé footer with `BUILT WITH CURIOSITY.` and use `© 2026 Zheng Li. All rights reserved.` on Play in both languages; keep the résumé's back-to-top action.
- Refresh exact runtime and development dependencies, including React, Vite, Playwright, Wrangler and its matching, explicitly accepted Miniflare alpha; patch sharp, smol-toml, source-map-js and Undici without suppressing advisories.
- Connect the shared public Person identity, Microsoft affiliation and Tongji education across bilingual SEO metadata and verify canonical pages during edge propagation.
- Stabilize the CI and validated-artifact release flow, retain blocking development checks and all three browser engines, and move cold-performance sampling to its independent scheduled/manual lab without changing budgets.
- Validate complete release archives in an empty directory, drain large tar listings under pipefail, disable default Worker/preview URLs, and normalize bilingual project documentation and the project handbook.

## [3.2.1] - 2026-09-11

- Justify Chinese and English résumé paragraphs and lists on desktop and mobile, keeping final lines naturally aligned and using language-aware hyphenation to reduce uneven word spacing.
- Preserve the capped desktop reading column and let mobile text fill the available width inside the page gutters.

## [3.2.0] - 2026-09-11

- Refresh both résumés with the current Microsoft Teams role, systems engineering and IC work, AI-native transformation, people development and open-source practice; retain the complete career history without naming specific projects.
- Apply Kami-inspired reading widths, Chinese and English typography, native mobile section navigation and two-page A4 print layouts while preserving the site's colors, branding and portrait decorations.
- Align the résumé and sidebar labels, and size the mobile portrait frame independently of its caption so text cannot stretch the photograph's surroundings.
- Keep all six portrait decorations sharp on mobile by replacing internal SVG shadow filters with CSS shadows, preserving the original artwork without increasing image payloads.
- Update Wrangler and Miniflare to upstream releases that use patched sharp 0.35.4, removing the vulnerable transitive copy from the build and test toolchain.
- Prepare hidden device layouts during idle time, then suspend their rendering until activation; avoid animating inherited text color during theme changes to reduce interaction latency while preserving the artwork and controls.

## [3.1.8] - 2026-09-08

- Hide the header preference divider when destinations wrap to a second row on mobile.

## [3.1.7] - 2026-09-08

- Draw the résumé's two footer rules inside the content gutters instead of across the viewport; Play keeps its single full-width rule.

## [3.1.6] - 2026-09-08

- Complete the shared Play / Journal / Résumé / Portfolio destinations in header and footer, with full-width footer rules and Chinese labels 主页 / 博客 / 简历 / 作品集.
- Replace the circular theme control and EN/中文 text with icon buttons; default to the system appearance and switch only between light and dark.
- Raise page type to a 9px floor, keeping 9px only for micro labels.
- List Portfolio (`https://hexly.ai/`) in `llms.txt` Related and omit the current surface.
- Canonicalize www host aliases, deploy Custom Domains with scoped credentials, and avoid forced layout when changing device chapters.

## [3.1.5] - 2026-09-07

- Give the résumé professional bilingual metadata and portrait cards, and the personal page direct copy with Game Boy artwork; publish four localized 1200 × 630 JPEG share images with content-hashed URLs.
- Complete Open Graph and Twitter image metadata, language links and structured profile data, using one stable public Person identity across both sites.
- Expand each site's llms.txt and public Markdown, add footer and HTTP discovery links, and expose all six device descriptions in the initial HTML without requiring JavaScript.
- Repair missing word boundaries in headings, roles, section labels and footers, and keep the decorative cursor out of the person's name.
- Keep production pages open to indexing and link following; remove nofollow from development and isolated-test responses while retaining preview-only noindex.
- Return 404 for unknown personal-page paths while preserving all twelve legacy blog 301 patterns, including sitemap.xml.

## [3.1.4] - 2026-09-06

- Add a shared `Portfolio` header link to `https://hexly.ai` on me and dev, matching the blog and keeping all four links visible on narrow screens.

## [3.1.3] - 2026-09-06

- Keep cached device DOM and state out of layout with `display: none`, avoiding Firefox's repeated deferred-style work while preserving responsive controls and the full visible-device animation.
- Deliver the approved connected-surface layout and rendering improvements after v3.1.2 passed performance checks but was blocked by Firefox browser-test timeouts.

## [3.1.2] - 2026-09-06

- Defer rendering of cached, invisible devices while retaining their prepared content and state; restore full rendering during entrance and exit animations.
- Avoid invalidating the page palette when restoring an already applied theme or moving between automatic and explicit preferences with the same resolved color scheme.
- Restore Play's immediate page scrolling when shared styles load later, keeping native buttons steady between pointer press and release.
- Deliver the approved connected-surface improvements from v3.1.1 after its production deployment was blocked by the interaction-performance gate.

## [3.1.1] - 2026-09-06

- Unify the Journal / Play / Résumé header and cross-surface navigation with Firefly, preserving the current language between me and dev.
- Add system / light / dark theme preferences, defaulting to the live system setting, with localized controls and first-paint theme initialization.
- Align the shared frame, content widths, typography and footer details with the blog while retaining the résumé's readable text measure and print layout.
- Add six original keepsake families around the résumé portrait, with matching writing-themed blog artwork; each document keeps its chosen scene through navigation, theme changes and resizing.
- Merge Play's footer into one compact band, remove Back to top and the closing caption, use a 2:3 introduction/device grid, and balance the top and bottom content padding.
- Make device arrivals decelerate to a smooth stop without rebound; hold unfinished pointer tilt over native controls so their hit areas stay steady during interaction.
- Extend the public CJK font subset and refresh reviewed visual baselines, retaining the existing accessibility, screenshot and performance gates.

## [3.1.0] - 2026-09-06

- Turn the personal page into six interactive chapters: Game Boy, Nokia 5300, Macintosh Plus, iPod Classic, Garmin Edge 540 and Honda Africa Twin instruments, with device-specific screens and physical controls.
- Add a clickable chapter rail, sequential 12-second autoplay on by default, explicit playback and pauses for reading, keyboard focus, hidden pages and offscreen scenes; pointer selection resumes naturally.
- Strengthen pointer tilt to ±6° and add nonlinear depth transitions, responsive lighting and immediate reduced-motion switching.
- Keep small device controls steady under the pointer and during click-wheel drags; prepare scenes during browser idle time and reuse their layouts for faster switching.
- Separate keyboard navigation into up/down for screen menus and left/right for devices, with a left-side legend and restrained native focus indicators.
- Make the Nokia slider and iPod click wheel functional; preserve the same public profile and four real destinations on every screen.
- Add wired earbuds with aligned cable joins, floppy disks, matching half-finger cycling gloves and a side-profile riding helmet; straighten the Macintosh, inset the iPod Hold switch, conceal the Garmin rear mount and let stage shadows fade naturally above the chapter rail.
- Smooth the iPod face gradient; let transition light and animated accessories extend beyond the stage without a hard clipping edge or horizontal page scrolling.
- Animate the Honda's synchronized speed, gear and RPM displays in response to navigation, with gradual deceleration and delayed neutral; enrich the bilingual introduction about the objects that stay with us.
- Stabilize Chinese screen typography with a self-hosted Noto Sans SC subset; load the gallery styles before JavaScript in local development.
- Add the shared collectible decoration beside the résumé portrait, with matching light/dark and mobile treatments and a clean print view.
- Preserve HTML through the Cloudflare edge so its automatically injected analytics script no longer conflicts with the site's self-hosted content security policy.

## [3.0.3] - 2026-09-05

- Add original adventure-game decorations around the handheld: a shaded ember-and-ivory capsule ball, pixel sparkles and a grass motif, without brand names or character assets.
- Adapt placement for mobile and dark mode; keep decorations outside navigation and controls, with a brief entrance and static reduced-motion presentation.

## [3.0.2] - 2026-09-05

- Eliminate unstyled local refreshes by loading preview CSS with the initial HTML; warm Vite/React entry modules.
- Preserve CSS/React hot-edit state and refresh public Markdown and server-rendered résumé templates, retaining theme and reading position.
- Add eight isolated development regressions to CI; use reviewed runner-specific CJK snapshots and explicit loopback host mappings.
- Keep generated build/test files out of preview refreshes; give each CI browser engine its own runner and fixed Worker artifact, with retained runtime diagnostics.

## [3.0.1] - 2026-09-05

- Provision both résumé hosts as Cloudflare Custom Domains, including the previously missing www DNS record and managed certificate.
- Make résumé navigation/print adapters disposable and resilient when IntersectionObserver is unavailable.
- Require Chromium, Firefox and WebKit, 16 visual baselines, axe and three-sample throttled performance checks before producing deployable CI artifacts.
- Verify 17 Git-hook failure paths; record 196 passing unit tests, ≥99.67% logic coverage, 63 browser checks and current dependency/security evidence.

## 3.0.0 — 2026-09-05

- Rebuild both sites from public Markdown: a bilingual editorial résumé and an interactive handheld portfolio, each with light/dark themes and responsive layouts.
- Share the orange four-square brand and favicon, preserve natural portrait color, and add quiet footer versions and MADE IN BEIJING breathing indicators.
- Preserve all legacy blog 301 redirects, add /api/live, canonical/hreflang/structured data, public Markdown and agent metadata.
- Replace the old build with React 19, Vite 8, TypeScript 7 and a current Cloudflare Worker; update and audit all dependencies.
- Enforce 95%+ logic coverage, zero lint, real HTTP integration, dependency/secrets scans, size budgets and isolated Husky gates. Preserve CI-triggered deployment using the validated Worker/assets artifact.
- Chromium and WebKit full experience matrices pass. Further Firefox infrastructure, performance baselines and mandatory browser CI are continuing after this first release, as authorized.

All notable changes to this project are documented in this file.
Format based on [Keep a Changelog](https://keepachangelog.com/), and adheres to [Semantic Versioning](https://semver.org/).

## [2.1.0] - 2026-06-24

### Added

- Cover-style visual system for the résumé: OKLch paper-white palette with a tomato accent, Instrument Serif display type, and a subtle grid + soft-blob + sparse-star background flourish.
- Dark mode for the Cover portal (`lizheng.me`) with flash-guard initialization and a top-right theme toggle button.
- Numbered sections (01–06) and a hand-drawn squiggle underline on the résumé tagline.

### Changed

- Résumé and Cover avatars: dropped the border, replaced with a soft drop shadow (dark mode gets a deeper shadow + subtle ring).
- Migrated résumé palette to OKLch; raised `--accent` / `--text-muted` contrast to WCAG AA (≥ 4.5:1).

### Fixed

- Theme init and toggle now tolerate disabled or sandboxed storage and `matchMedia` (wrapped in `try/catch`).
- Theme toggle exposes state to assistive tech via `aria-pressed` and a dynamic label (English / 中文).

### Removed

- Dead `.cover-*` rules from the legacy stylesheet.
