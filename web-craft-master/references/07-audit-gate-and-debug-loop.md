# 07 · Pre-Flight Audit Gate & Surgical Debug Protocol

## 1. Top 15 Silent Frontend Bugs

| # | Silent Bug | Mandatory Rule | Pre-Flight Gate |
|---|---|---|---|
| 1 | `100vh` mobile browser bar overflow | Use `min-h-svh` for heroes and `h-dvh` for app shells. Ban `100vh`, `h-screen`, `min-h-screen`. | G1 scans literal viewport classes and units. |
| 2 | Horizontal overflow at `375px` | Add `min-w-0` to flex/grid text/media children; ban fixed mobile container widths `> 343px`. | R1 checks page width and descendant right edges against viewport and clip boundaries at five widths. Local scrollports and the active 04 §4.3 track may extend internally. R1 still checks the heading and individual slide contents. Test keyboard access to every slide. |
| 3 | Media/font/async layout shifts | Give every image, video, iframe, and canvas explicit dimensions or `aspect-ratio`; reserve async heights. | G2 screens literal img tags for width + height or aspect hints. Inspect other media, fonts and async regions manually. Measure CLS ≤ 0.02. |
| 4 | Dead handlers & stub links | Every interactive control navigates or mutates visible state within `100ms`; delete unbuilt features. | G3 screens empty handlers and links. Exercise all actions manually. |
| 5 | Hydration mismatch | No `window`, `document`, `localStorage`, `Date.now()`, `new Date()`, `Math.random()`, or locale formatting during render. | G4 lists JSX API candidates. Inspect render context and check hydration logs. |
| 6 | Theme flash or CSP block | Set `[data-theme]` via same-origin `/theme-init.js` or nonce/hash-approved `<head>` script + `suppressHydrationWarning` on `<html>` only. | Manual — cold-load each stored theme under production CSP. Inspect the first filmstrip frame, console, blocking head script and React html-only suppression. |
| 7 | Zombie listeners, timers & observers | Pair every `addEventListener`, timer, rAF, observer, and GSAP context with teardown in the same effect. | G6 lists setup and cleanup line counts. Trace ownership manually across route changes. |
| 8 | Ghost imports & unused code | Every import resolves to a real file or manifest package; zero unused symbols. | Use the stack compiler and ESLint with unused symbols and import resolution enabled. |
| 9 | Stale closures & effect-synced state | Use functional updates `setX((x) => ...)`; derive values during render instead of syncing props/data in effects. | G7 flags a narrow effect/setter pattern. Run exhaustive-deps and review dependencies. |
| 10 | Contrast & focus failures | Normal text `>= 4.5:1`, large text `>= 3:1`, UI/focus `>= 3:1` in both themes; `outline-none` and `outline-hidden` require `focus-visible:` on the same element. | G8 checks literal classes and `cn`, `clsx` and `cva` calls for focus-visible variants. Verify conditional variants manually. Run axe and inspect keyboard focus in both themes. |
| 11 | Async races & double submits | Disable trigger while pending, check `res.ok`, abort stale fetches, render explicit error state on every `catch`. | Manual or integration test — double submission, rejection, retry and late responses. |
| 12 | Index keys on mutable lists | Use stable domain IDs on dynamic lists (and explicit prefixed keys like `skeleton-row-${rowIndex}` on static skeletons). | G9 checks direct index names and follows same-file map callback indices through JSX keys, templates and local initializers. Only fixed-length Array.from skeletons may use prefixed index keys. Reorder dynamic lists and check state. |
| 13 | Stacking, sticky & scroll lock breaks | Use a 6-step z-index scale (`0,10,20,30,40,50`), `overflow: clip` above sticky elements, and `inert` + scroll lock on open overlays. | G10 screens z utilities and transition-all. Test sticky behavior, stacking and modal scroll lock manually. |
| 14 | iOS input zoom, notch overlap & small taps | Form inputs `>= 16px` (`text-base`), fixed bars pad `env(safe-area-inset-*)`, standalone targets `>= 44×44px`. | R2 measures standalone controls at 375px. Inspect input size, spacing, actual hit areas and safe insets on device. |
| 15 | LCP sabotage | LCP image sits in server HTML with `fetchpriority="high"`, accurate `sizes`, AVIF/WebP `<= 150 KB`; never hidden, split, lazy-loaded, or CSS background. | Inspect initial HTML and network priority. Measure mobile LCP ≤ 1.8s. |

---

## 2. Fail-Closed Automated Verification Gates

1. Run `bash scripts/audit-static.sh` (defaults include `public/` and `site/`, or pass explicit source paths) — **fail-closed**: exits `2` if `rg` or PCRE2 is missing or no source files exist; exits `1` if any `G1–G3`, `G5`, or `G7–G10` gate matches; prints `G4` and `G6` hits for manual audit.
   G8/G9 use Node.js and the TypeScript compiler API for JSX and helper calls. If `typescript` lacks `createProgram`, install a local alias with `npm install -D typescript-audit@npm:typescript@5.9.3` or `pnpm add -D typescript-audit@npm:typescript@5.9.3`. Missing compiler support exits 2 when required. Check imported callbacks, computed classes and mixed Astro markup manually.

   Source scans skip vendor, vendors, draco and basis directories only under `public/` and `site/`, and minified *.min.js files anywhere. Keep third-party static files in those directories and inspect changes to them through the dependency review process. Project folders such as `src/vendor/` stay audited. G5c screens literal purple/violet-to-blue Tailwind stops and blur-3xl. An explicit user or brand requirement can waive only G5c: record the source in Design.md section 1, then run `AUDIT_WAIVE=G5c bash scripts/audit-static.sh`. The gate prints WAIVED with the matching lines, and any other gate name exits `2`. G5a checks literal palette utilities and G5b checks JSX hex/RGB. Inspect semantic tokens separately. These are source heuristics. Review dynamic classes, template strings, Astro frontmatter and CSS manually.
2. Use the project's package manager. Copy scripts into the target project. Run the stack commands in 05 §1 using local binaries. Example Vite TypeScript package.json fragment (merge into existing scripts):
   ```json
   {
     "scripts": {
       "gate": "bash scripts/audit-static.sh && tsc -b && eslint . --max-warnings 0 && vite build && node scripts/budget.mjs dist spa"
     }
   }
   ```
   Run `npm run gate` or `pnpm run gate`. For Next use `tsc --noEmit`, ESLint, `next build` and the matching route check below. Use a fresh production build for every stack.
3. Serve production output. Set `AUDIT_URL` (default `http://localhost:3000`) and `AUDIT_READY` (default `main`, choose a unique visible, populated element). Run `npm exec -- playwright test scripts/viewport-audit.spec.ts` or `pnpm exec playwright test scripts/viewport-audit.spec.ts` with local `@playwright/test`, Chromium and test discovery including scripts/. Check R1 and R2 on each route. Review hidden states after opening them. The 44px project rule follows [enhanced target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html) for standalone actions.
4. Budget each entry separately. Pass `dist spa about/index.html` or `.next app-router /about/page` after the script name. [Next 15.5](https://nextjs.org/blog/next-15-5) offers opt-in Turbopack builds. [Next 16](https://nextjs.org/docs/app/guides/upgrading/version-16) defaults to Turbopack. Prefer server/app HTML including inline code. Manifest fallback measures listed route, layout and shared files only. For dynamic routes start the same production build locally with `npm exec -- next start -H 127.0.0.1 -p 3000` or `pnpm exec next start -H 127.0.0.1 -p 3000`. Save the public route’s original HTTP 200 HTML response as `route.html`. Verify the intended page rendered, exclude login or error pages and keep captures out of source control. Run `node scripts/budget.mjs .next app-router /page --html route.html`. This checks the response directly without modifying the build.

   For Vite subpath builds, pass the deployed prefix, e.g. `node scripts/budget.mjs dist spa --base /repo/`. Modern-browser accounting skips nomodule scripts. For Astro, the gate conservatively budgets declared island components, renderers and their static module imports including deferred islands. For SPA/Vanilla HTML, the gate follows local static ES imports and re-exports with Node’s VM module parser. It counts a resolved file once, skips dynamic imports and rejects unresolved dependencies. Use Node 22+ with VM modules available. Bundle import maps and bare specifiers to explicit paths first. Inspect the production network log for CSS imports, runtime injection, query-dependent variants and Next runtime chunks. External assets require local measurement.

For each primary route, run three cold mobile Lighthouse audits with the same pinned version and settings. Save all reports and compare each category and metric median to the release limits. Record the worst run for investigation.

**Release Gate:** Lighthouse Mobile `>= 95` across Performance, Accessibility, Best Practices, and SEO (`FCP <= 1.2s`, `LCP <= 1.8s`, `SI <= 2.4s`, `TBT <= 100ms`, `CLS <= 0.02`); `0` console/CSP errors; `0` axe violations.

---

## 3. Surgical Edit & Self-Healing Debug Protocol (Phases 0–7)

Execute phases strictly in order; advance only when exit conditions pass.

### Phase 0 — Scope Lock & Baseline (ESLint 9+ Compatible)
1. Restate the task in one sentence plus observable acceptance checks. Everything else is out of scope.
2. Capture baselines before editing (Bash examples use npm, substitute `pnpm exec` for `npm exec --`) (ESLint 9+ compatible: normalize `-f json` output to sortable lines):
   ```bash
   npm exec -- tsc --noEmit --pretty false | sort > /tmp/tsc.base
   npm exec -- eslint . -f json | node -e 'const r=JSON.parse(require("fs").readFileSync(0,"utf8"));for(const f of r)for(const m of f.messages)console.log(`${f.filePath}:${m.line}:${m.column} ${m.ruleId??"parse"} ${m.message}`)' | sort > /tmp/lint.base
   git status --porcelain
   ```

### Phase 1 — Locate Live Code
1. Search the exact symbol and trace imports upward to an active route/entry point so legacy or dead variants are never edited by mistake.
2. Read the target block plus its imports, types, and direct callers.

### Phase 2 — Map Blast Radius
1. List every reference to any changing symbol (`rg -n "\bSymbolName\b" --type ts`).
2. Use additive edits when possible; for breaking shared-type edits, follow **expand -> migrate -> contract** (add new shape -> migrate consumers file-by-file with typechecks -> remove old shape).
3. Add exhaustiveness guards (`const _never: never = value`) to union `switch` statements before adding members.

### Phase 3 — Surgical Edit Rules
1. Make minimal, anchored replacements leaving untouched lines byte-identical (no unrelated formatting, import shuffling, or comment churn).
2. Separate bug fixes and refactors into distinct verified edits. Rewrite whole files only if `> 50%` of lines change or the file is new.
3. **Strictly forbidden error-silencing hacks:** `any`, `as unknown as`, unsafe non-null `!`, `@ts-ignore`, unexplained `@ts-expect-error`, disabling lint rules, skipping/deleting tests, widening shared types for one caller, or placing `suppressHydrationWarning` below `<html>`.
4. Re-read the target region before retrying any interrupted edit.

### Phase 4 — Verification Ladder
Climb from narrowest to widest; on failure, triage, fix and repeat the failed rung:
1. `npm exec -- tsc --noEmit --pretty false | sort | diff /tmp/tsc.base -` (zero added errors).
2. Lint touched files (zero errors or new warnings).
3. Unit/component tests covering touched modules.
4. Run the configured gate from §2.
5. Runtime route execution (expected state reached, zero console/CSP/hydration errors).
6. Narrow (`375px`) and wide (`1440px`) visual check + keyboard-only navigation + `prefers-reduced-motion: reduce`.

### Phase 5 — Root-Cause Triage Table
Read the **first** error and first **project-owned** stack frame:

| Error Signature | Root Cause | Mandatory First Action |
|---|---|---|
| `TS2322`, `TS2345` | Shape mismatch at boundary | Fix the source-of-truth type or producer; never cast. |
| `TS2339`, `TS2551` | Shared type drifted from consumers | Inspect type definition and redo Phase 2. |
| `TS2307` / module not found | Case-sensitive path, alias, or manifest gap | Verify exact path on disk, alias config, then `package.json`. |
| `TS18047`, `TS18048`, `TS2532` | Unhandled `null`/`undefined` | Narrow at earliest boundary with a real fallback. |
| `TS2554`, `TS2741` | Signature change missed callers | Find all references and update every call site. |
| `window`/`document` undefined | Browser API ran during SSR | Move into effect, event handler, or dynamic import; check module scope. |
| Hydration mismatch | Non-deterministic render or invalid HTML nesting | Check dates, randomness, locale, env branches, block-inside-`<p>`, nested interactive tags. |
| Hook used in server module | Stateful code missing leaf boundary | Add `"use client"` to the smallest leaf component only. |
| Non-serializable prop to client | Function crossing server/client boundary | Pass plain data and define handlers inside the client component. |
| Invalid hook call | Conditional hook or duplicate React copies | Check hook call site, then deduplicate package versions. |
| Maximum update depth exceeded | Render-time `setState` or unstable effect dep | Stabilize inline objects/arrays/functions or compute during render. |
| Animation target not found | Ref read pre-mount or outside scope | Verify element exists at callback time and scope ref is attached. |
| Scroll triggers misaligned | Post-measurement layout shift | Apply `watchLayout()` / `swapPage()` refresh ordering (`05` §3.4 & §3.8). |
| Blank canvas / context limit | Missing GPU disposal | Run full reverse-order disposer on unmount (`05` §3.3). |
| Sticky / pin broken | Ancestor `overflow` or `transform` | Inspect computed ancestor styles; switch to `overflow-x: clip` (`05` §3.1). |
| Rubbery / doubled motion | Conflicting CSS & JS motion owners | Strip `translate-*`/`scale-*`/`transition-*` from JS-animated node (`05` §3.6). |
| CSP refused inline script | Strict CSP blocking theme initializer | Serve `/theme-init.js` via `script-src 'self'` or add `nonce` / `sha256` hash (`05` §3.5). |

### Phase 6 — Loop Control & Bisection
1. State one falsifiable hypothesis before editing (*"X fails because Y runs before Z"*).
2. Verify with the cheapest check before modifying code.
3. Revert any edit that increases error count relative to baseline.
4. If the same failure survives **two** distinct fixes, stop editing, widen context, and bisect your diff one change at a time until green.
5. Environment faults (missing credentials, offline services) get one targeted recovery check, then escalate as explicit blockers—never fake around them.

### Phase 7 — Stop & Escalation Conditions
Finish only when all acceptance checks pass, rungs 1–6 are green, temporary debug logs are removed, and your report states exact files changed, commands run, and observed results. Continue independent authorized work. Report any remaining blocker if resolution requires a destructive action, expands public API scope, hits an unavailable check, or triggers Phase 6 bisection twice.
