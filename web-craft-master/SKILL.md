---
name: web-craft-master
description: Use when building a website, landing page, or portfolio, planning a redesign, or performing a frontend audit. Enforce non-template, award-caliber, high-usability, and 95+ Lighthouse web engineering across Next.js App Router, Vite + React SPA, Astro Islands, and Vanilla HTML/CSS/ES modules with strict visual taste, OKLCH tokens, 60fps motion and lightweight WebGL budgets, fail-closed pre-flight audit gates, and a mandatory pre-build Design.md contract.
---

# Web Craft Master

## Core Mandate

Build production web applications that look intentionally art-directed, operate smoothly on mid-range mobile devices (`375px` to `1440px`), clear `>= 95` across all Lighthouse Mobile categories (`FCP <= 1.2s`, `LCP <= 1.8s`, `SI <= 2.4s`, `TBT <= 100ms`, `CLS <= 0.02`), and contain zero generic template clichés.

Use the evidence checklist in reference 10. Never trade mobile stability, readability, or accessibility for hero decoration.

---

## Mandatory Build Sequence

Execute every new site or major feature in this strict order—never dump an unguided one-shot full page:

1. **Contract & Schema First:** Fill every field of `Design.md` (`references/09-design-contract-template.md`) and lock a concise TypeScript/Zod data contract before writing UI components. Ask once up front, only for missing real content. Continue with labeled domain examples or omit unsupported claims. Never invent results.
2. **Section-by-Section Craft:** Build iteratively in layers—**Structure -> Typography -> Color Tokens -> Motion -> Polish**—starting with the hero and verifying mobile (`375px`) before scaling out.
3. **Multi-Stack Alignment:** Match the target stack (Next.js App Router, Vite + React SPA, Astro Islands, or Vanilla HTML/ES modules) using `references/05-stack-adapters-and-conflicts.md`.
4. **Fail-Closed Pre-Flight Verification:** Run the static checks (`scripts/audit-static.sh`), typecheck/lint, bundle budget gate (`scripts/budget.mjs`), and responsive/accessibility checks (`references/07-audit-gate-and-debug-loop.md`) before reporting completion.

---

## Non-Negotiable Laws (Hard Blockers)

- **Codebase Ownership:** Consolidate duplicate components, hooks, and utilities into shared abstractions instead of stacking copy-paste patches.
- **Anti-Halting Persistence:** After intake, never stop authorized work mid-task, ask "Shall I continue?", or emit placeholder comments (`// TODO`, `// rest of component`). Fix ordinary import, type, syntax, and CSS errors autonomously.
- **Zero-Assumption Dependencies:** Never invent package names, icon exports, or APIs. Verify every dependency against the project manifest.
- **Style precedence:** Explicit user or brand requirements override conflicting style bans and visual defaults only. Record the source in Design.md section 1 and waive only G5c with `AUDIT_WAIVE=G5c` (07 §2). Keep accessibility, security and performance gates intact.
- **Strict Visual Bans:** Eliminate pure `#000000` + neon lime (`#c9f24e`), purple-to-blue gradients, blurry backdrop blobs (`blur-3xl`), cliché cream + bright orange, cream + oversized serif + slanted accent word defaults, centered badge-plus-two-button heroes, identical 3-card feature grids, default `Inter` + italic `Instrument Serif` pairings, and hype copy (*"elevate"*, *"unlock"*, *"seamless"*, *"crafting digital experiences"*).
- **Unified Theme, CSP & Surface Law:** Use `[data-theme="dark"]` set before first paint via a CSP-compliant `<head>` mechanism (per-request `nonce`, `sha256` hash, or render-blocking same-origin `/theme-init.js`); define all colors in `oklch()` CSS variables; separate surfaces with one mechanism per container (lightness step OR 1px hairline border OR spacing).
- **Hardware Motion & 3D Caps:** For DOM motion animate only `transform`, `opacity`, and `clip-path`; keep one signature motion anchor per page; never hide or split the LCP element before paint; cap mobile WebGL at `100k` triangles, `50` draw calls, `1.5 MB` compressed `.glb`, `1024px` KTX2 textures, `DPR <= 1.5`, off-screen render pause, and automatic static poster fallback.
- **Zero Dead Clicks & 4-State Coverage:** Every visible button, link, tab, filter, and form control must mutate state or navigate. Every data-driven region must implement **Populated**, **Proportional Skeleton Loading**, **Actionable Empty**, and **Inline Error (`role="alert"` + Retry)** states.
- **Direct Technical Tone:** Write concisely in active voice (target under 25 words per sentence), keep terminology consistent, and strip all mannered prose.
- **Long-Session Drift Guard:** In multi-turn builds, re-verify initial visual, contrast, responsive, and dependency constraints on every major edit so quality never regresses over time.

---

## Reference Router

Load only the modules needed for the active task—all specifications live in full depth under `references/` and `scripts/`:

| Module | Path | Load When |
|---|---|---|
| Execution & Ownership | `references/01-execution-and-ownership.md` | Setting engineering behavior, refactoring, dependency verification, interactive explainers, or pre-execution state planning. |
| Visual Taste & Grid | `references/02-visual-taste-and-grid.md` | Designing grids (`375px`–`1440px`), layout asymmetry, surface elevation, RTL support, tactile CSS patterns, copy grit, and removing template giveaways. |
| Typography & OKLCH | `references/03-typography-and-oklch-tokens.md` | Configuring fluid `clamp()` scales, tracking/optical alignment, font fallback metrics, OKLCH color roles, and WCAG contrast verification. |
| Motion, 3D & Recipes | `references/04-motion-3d-and-recipes.md` | Building GSAP/ScrollTrigger/Lenis/Spring/View Transition choreography, lightweight Three.js/R3F scenes, or studio UI components. |
| Stack Adapters & Conflicts | `references/05-stack-adapters-and-conflicts.md` | Targeting Next.js App Router, Vite + React SPA, Astro Islands, or Vanilla HTML/ES modules, or solving stack conflicts (sticky/Lenis, SplitText/LCP, WebGL disposal, CSP-safe dark theme, Tailwind v4 transforms). |
| Architecture, State & A11y | `references/06-architecture-state-and-a11y.md` | Structuring files, state boundaries, 4-state UI regions, keyboard/`Cmd+K` ergonomics, 44px touch targets, zoom and focus checks, semantic HTML, pixel pipeline, and 95+ Lighthouse budgets. |
| Audit Gate & Debug Loop | `references/07-audit-gate-and-debug-loop.md` | Running the Top 15 silent bug checklist, fail-closed static/Playwright gates, or executing Phases 0–7 surgical edits and root-cause triage. |
| Security, Systems & Polish | `references/08-security-systems-and-polish.md` | Hardening CSP/XSS/OWASP, designing contract-first APIs/caching/data layers, leveraging modern Web APIs/PWA, and applying final studio polish. |
| Design Contract Template | `references/09-design-contract-template.md` | Starting any new site, landing page, portfolio, or redesign before writing component code. |
| Judging & Inspiration | `references/10-inspiration-and-judging-benchmarks.md` | Auditing craft against pass/fail evidence or extracting structural inspiration without copying. |
| Executable Scripts | `scripts/audit-static.sh`, `scripts/budget.mjs`, `scripts/images.mjs`, `scripts/viewport-audit.spec.ts` | Running fail-closed static source checks, inline-aware gzip bundle checks, EXIF-safe AVIF/WebP image generation, or Playwright viewport and touch-target verification. |
