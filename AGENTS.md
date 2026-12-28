# Li Zheng — Résumé and Play

Bilingual résumé (`lizheng.dev`) and portfolio (`lizheng.me`) on one stateless Cloudflare Worker (Bun, React, Vite, TS 7).
Docs: [README](README.md) · [Index](docs/README.md) · [Arch](docs/06-architecture.md) · [Content](docs/content/README.md) · [Quality](docs/07-quality-and-tdd.md) · [Release](docs/11-release-implementation.md) · [Retrospective](Retrospective.md)

## Commands & Pitfalls

- Dev: `bun run dev` (`:7046`, Caddy: [12](docs/12-local-development.md)); Worker preview: `bun run preview` (`cf dev`); tests need no prod creds.
- Checks (Bun 1.5 native): `bun run check` (`bun fmt --check --no-script`, `bun lint --no-script --max-warnings=0`, `bun run typecheck`), `bun run test:coverage` (`bun test` + `tests/preload-jsdom.ts` + LCOV; CI `lcov_gate.ts` enforces >=90% lines/functions and 0 unimported files across `packages/**/*.ts` and `worker/*.ts`).
- Cloudflare CLI (`cf@1.0.0` + `cloudflare.config.ts` + Build Output v1): `bun run cf:typegen` (`cf workers types` → `.cloudflare/types/index.d.ts`), `bun run build` (`scripts/build.tsx` + `cf build` → `.cloudflare/output/v1/workers/default/`), `bun run deploy:check` (`cf deploy --prebuilt --dry-run`).
- Sequential L4: finish `bun run test:browser --project=chromium --workers=3` & `bun run test:development` first.
- Ports: L3 (`bun run test:http`, `:17046`) and L4 (`:27046`) never reuse servers; `.test-dist/l2`, `l3` label ports.
- Hooks (`.githooks/`, enable with `git config core.hooksPath .githooks`) fail closed without `gitleaks`, `osv-scanner`, `actionlint`; self-test via `bun run check:hooks` and `bun run check:l1-gate`.

## Invariants

- Never read/search/index `docs/archive/**` unless asked for historical work; exclude from tooling (hash-only ok).
- Only [four public docs](docs/content/README.md) enter exports; keep both locales, facts, links, and 6 résumé sections (record discrepancies).
- Stateless Worker (no DB); keep content, publishing, browser, and Worker routing separate across `apps/`, `packages/`, `scripts/`, `worker/`.
- Keep approved designs, natural-color résumé-only portrait, orange mark + Space Grotesk wordmark, and legacy 301s; no obsolete code.
- Sync 4 header links (`lizheng.me`, `lizheng.blog`, `lizheng.dev`, `hexly.ai`) with `llms.txt` & `Person.sameAs`; no footer versions.
- Keep chrome/copyright/location/MD/`llms.txt` labels English in zh; localize substantive copy; preserve semantic HTML, a11y, SEO, no-JS.
- Keep exact deps, frozen installs, and `package.json` SemVer for static `/live.json` (per `system1-live`, with `/api/live` retired via `301 -> /live.json` in Static Assets `_redirects` and `runWorkerFirst: ["/*", "!/live.json", "!/api/live"]`); keep prod working until tested replacement is ready.
- Miniflare uses fresh temp dirs + loopback hosts; no prod/dev creds in E2E; `-test` names never deploy; commits never deploy.
- Releases: [11](docs/11-release-implementation.md) (`pipeline.yml` `D1`–`D5` on `main`/`deploy=true`); commits never deploy.

## Quality Exceptions

Follows `system1-quality` ([quality-slots.yml](.github/workflows/quality-slots.yml), `.github/slot-status.json`); `quality-contract.test.ts` guards parity.

- `L2 Runtime`: `N/A` (covered by L1 >=90% aggregate lines/functions via `lcov_gate.ts` and L3); `P1`: budgets and `cf deploy --prebuilt --dry-run` against `.cloudflare/output` (`REUSE_DIST=1`).
- `bun lint` gaps vs Biome: no CSS/HTML lint rules (e.g. `noDescendingSpecificity`, `noDuplicateProperties`), no `performance/noDelete`, and `noSecrets` is handled by G1 `gitleaks`; Bun 1.5 LCOV emits no `BRF/BRH` branch records and ignores `/* v8 ignore */`.
- `bun run test:performance`: non-blocking in `.github/workflows/extended.yml`.
