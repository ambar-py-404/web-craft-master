# 05 · Multi-Stack Adapters & Eight Hidden Conflict Fixes

[Stack matrix](#1-multi-stack-adapter-matrix) · [Setup](#2-stack-implementation-primitives) · [Lazy WebGL](#21-shared-lazy-webgl-stage-loader-liblazy-stagets) · [Next.js](#22-nextjs-app-router-setup) · [Vite](#23-vite--react-spa-firewall--priority-hero-image) · [Astro](#24-astro-island-directives) · [Vanilla](#25-vanilla-html-progressive-enhancement-transitions--stylelint-guard) · [Conflicts](#3-eight-hidden-stack-conflicts--exact-fixes) · [Sticky](#31-smooth-scroll-vs-position-sticky--overflow) · [SplitText](#32-splittext-vs-lcp--hydration) · [GPU cleanup](#33-webgl-context--gpu-memory-disposal-strictmode-safe) · [View transitions](#34-view-transitions-vs-scrolltrigger-pins--markers) · [Theme & CSP](#35-zero-flash-dark-mode-vs-strict-csp--ssr) · [Transforms](#36-tailwind-v4-independent-transformstransitions-vs-gsap) · [Ticker](#37-single-clock-animation-ticker) · [Layout shifts](#38-late-layout-shifts-vs-cached-trigger-positions)

## 1. Multi-Stack Adapter Matrix

| Requirement | Next.js App Router | Vite + React SPA | Astro (Islands) | Vanilla HTML + ES Modules |
|---|---|---|---|---|
| Self-hosted font preload | `next/font/local` (`display: "swap"`, `adjustFontFallback`, CSS variable on `<html>`) | `<link rel="preload">` in `index.html` pointing to `/src/assets/fonts/*` | `import url from '...woff2?url'` in layout frontmatter `<link rel="preload">` | Static `<link rel="preload">` to versioned `/fonts/*.v1.woff2` + immutable cache header |
| Priority LCP image | `<Image fetchPriority="high" loading="eager" sizes="..." />` with `formats: ["image/avif", "image/webp"]` in `next.config.ts` | Pre-generated AVIF/WebP variants in `public/img` + `imagesrcset` preload in `index.html` | `<Picture>` from `astro:assets` with `fetchpriority="high"` | `<picture>` in static HTML with `fetchpriority="high"` |
| Lazy WebGL mount | `next/dynamic(() => import("./scene"), { ssr: false })` inside `SceneFrame` intersection gate | `mountWhenNear` + dynamic `import()` inside effect | Bundled `<script>` island wired to `astro:page-load` & `astro:before-swap` | `mountWhenNear` + dynamic `import()` via explicit module URLs |
| Route transitions | `experimental.viewTransition: true` + React `<ViewTransition>` + post-navigation `ScrollTrigger.refresh()` | Router `viewTransition` prop + `rAF` `ScrollTrigger.refresh()` | `<ClientRouter />` + `astro:before-swap` / `astro:page-load` | `@view-transition { navigation: auto }` + `<script type="speculationrules">` |
| Server / client split | Server components default (`page.tsx`/`layout.tsx`); `"use client"` on leaf interactive modules only; `server-only` guard | `src/shell/**` vs lazy `src/islands/**` enforced by ESLint | `.astro` server default + `client:*` directives + `astro:env` schema | Static HTML baseline + `.js` enhancement with visible fallback |
| Build & size gate | `tsc --noEmit && eslint . --max-warnings 0 && next build` then follow §2.2 for `app-router` | `tsc -b && eslint . --max-warnings 0 && vite build && node scripts/budget.mjs dist spa` | `astro check && eslint . --max-warnings 0 && astro build && node scripts/budget.mjs dist spa` | `tsc -p jsconfig.json --noEmit && eslint site --max-warnings 0 && stylelint "site/**/*.css" && html-validate "site/**/*.html" && node scripts/budget.mjs site spa` |

---

## 2. Stack Implementation Primitives

### 2.1 Shared Lazy WebGL Stage Loader (`lib/lazy-stage.ts`)

```ts
type StageModule = { mount: (host: HTMLElement) => () => void };
type NetworkNavigator = Navigator & { connection?: { saveData?: boolean } };

export function canRenderWebGL(): boolean {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  if (((navigator as NetworkNavigator & { deviceMemory?: number }).deviceMemory ?? 4) < 4 || (navigator as NetworkNavigator).connection?.saveData) return false;
  const gl = document.createElement("canvas").getContext("webgl2");
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return gl !== null;
}

export function mountWhenNear(host: HTMLElement, load: () => Promise<StageModule>): () => void {
  if (!canRenderWebGL()) return () => {};
  let dispose: (() => void) | undefined;
  let cancelled = false;

  const start = () => {
    if (cancelled) return;
    void load().then((mod) => {
      if (!cancelled) dispose = mod.mount(host);
    }).catch(error => console.error("Stage unavailable", error));
  };
  const io = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return;
      io.disconnect();
      if ("requestIdleCallback" in window) requestIdleCallback(start, { timeout: 800 });
      else setTimeout(start, 1);
    },
    { rootMargin: "300px 0px" },
  );
  io.observe(host);

  return () => {
    cancelled = true;
    io.disconnect();
    dispose?.();
  };
}
```

### 2.2 Next.js App Router Setup

Choose the delivery mode before writing the root layout.

- **Static-capable routes.** The example below emits a fixed inline initializer in the head. Use only the build-owned constant as script content. Audit generated routes with `node scripts/budget.mjs .next app-router /page`. Generate the route-specific script policy after the build as described in 08 §1. This inline form avoids the Next ESLint no-sync-scripts rule for external scripts.
- **Request nonce.** Follow [Next CSP guidance](https://nextjs.org/docs/app/guides/content-security-policy) and reference 08 §1. Import `headers` from `next/headers`, make the layout async, read `const nonce = (await headers()).get("x-nonce")` from trusted request handling, reject a missing nonce and set `nonce={nonce}` on the initializer. This opts affected routes into dynamic rendering. Use the production capture in 07 §2.

```ts
// next.config.ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: { formats: ["image/avif", "image/webp"] },
  experimental: { viewTransition: true },
};

export default nextConfig;
```

```tsx
// app/layout.tsx (excerpt)
import localFont from "next/font/local";
import "./globals.css";

const display = localFont({
  src: "./fonts/display-var.woff2",
  weight: "300 800",
  display: "swap",
  variable: "--font-display",
  adjustFontFallback: "Arial",
});

const themeBoot = `(() => { let t; try { t = localStorage.getItem("theme"); } catch {} document.documentElement.dataset.theme = t === "dark" || t === "light" ? t : matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"; })()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={display.variable} suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light dark" />
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
```

- Keep `app/**/page.tsx` and `app/layout.tsx` as Server Components (`<= 80` lines in `page.tsx`); isolate server-only queries/secrets with `import "server-only"`.
- Restrict Three.js and WebGL imports via ESLint (`no-restricted-imports` outside `components/webgl/**`) so 3D code only loads via `next/dynamic(..., { ssr: false })`.
- Use the project’s package manager and Next gate in 07 §2.

### 2.3 Vite + React SPA Firewall & Priority Hero Image

Pre-render the Vite hero in initial HTML. Use a separate output directory for same-stem sources. The generator adds the oriented original width only when it is more than 10% above the largest standard width, reuses byte-identical outputs and fails on a conflicting file unless `--force` replaces it (for example after a Sharp upgrade). Supply exactly the ascending widths printed by `node scripts/images.mjs photo.jpg`.

```tsx
// src/shell/hero-image.tsx
type Props = { widths: readonly [number, ...number[]]; name: string; alt: string; width: number; height: number; sizes?: string };

export function HeroImage({ widths, name, alt, width, height, sizes = "100vw" }: Props) {
  const fallback = widths.find(w => w >= 1600) ?? widths[widths.length - 1];
  const srcSet = (name: string, ext: "avif" | "webp") => widths.map((w) => `/img/${name}-${w}.${ext} ${w}w`).join(", ");

  return (
    <picture>
      <source type="image/avif" srcSet={srcSet(name, "avif")} sizes={sizes} />
      <source type="image/webp" srcSet={srcSet(name, "webp")} sizes={sizes} />
      <img src={`/img/${name}-${fallback}.webp`} alt={alt} width={width} height={height}
        fetchPriority="high" decoding="async" className="size-full object-cover" />
    </picture>
  );
}
```

```js
// eslint.config.js (shell-to-island firewall)
{
  files: ["src/shell/**"],
  rules: {
    "no-restricted-imports": ["error", {
      patterns: [{
        group: ["three", "three/*", "**/webgl/**", "**/islands/**"],
        message: "Keep the shell static. Load WebGL and islands via lazy() or dynamic import().",
      }],
    }],
  },
}
```

### 2.4 Astro Island Directives

| Content Type | Directive |
|---|---|
| Static markup & build/request data | `.astro` component (zero client JS) |
| Above-the-fold interactivity | `client:load` |
| Below-the-fold interactivity | `client:visible` |
| Non-critical enhancement | `client:idle` |
| Fine-pointer desktop-only controls | `client:media="(hover: hover) and (pointer: fine)"` |
| Browser-only APIs with no SSR output | Bundled `<script>` island or `client:only="react"` |
| Per-request server data inside static page | `server:defer` with fallback slot |

### 2.5 Vanilla HTML Progressive Enhancement, Transitions & Stylelint Guard

The matrix assumes a directly served `site/` tree with `index.html`, CSS and ES modules. Use local tools and ESLint, Stylelint and HTML Validate configs. A minimal `jsconfig.json` for this layout follows.

```json
{"compilerOptions":{"allowJs":true,"checkJs":true,"noEmit":true,"target":"ES2022","module":"ESNext","moduleResolution":"bundler","types":[]},"include":["site/**/*.js"]}
```

For generated sites, lint source paths, run the existing project build script, then point the budget at its actual output directory.

- Leave content visible with `<html lang="en" class="no-js">`. Switch to `js` in the external module only after successful initialization. Avoid inline event handlers under strict CSP.
- Shared route transition timing (`styles/transitions.css`, strictly `<= 300ms`):

```css
@media (prefers-reduced-motion: no-preference) {
  ::view-transition-old(root) { animation: vt-out 200ms cubic-bezier(0.4, 0, 1, 1) both; }
  ::view-transition-new(root) { animation: vt-in 260ms cubic-bezier(0.2, 0, 0, 1) both; }
}
@keyframes vt-out { to { opacity: 0; transform: translateY(-1.5%); } }
@keyframes vt-in { from { clip-path: inset(100% 0 0 0); } to { clip-path: inset(0 0 0 0); } }
```

- Reject common invalid transitions (also verify the 04 allowlist manually) in `.stylelintrc.json`:

```json
{
  "extends": ["stylelint-config-standard"],
  "rules": {
    "declaration-property-value-disallowed-list": {
      "/^transition(-property)?$/": ["/\\ball\\b/", "/\\b(width|height|top|right|bottom|left|margin|padding|color|shadow|filter|scale|rotate|translate)\\b/"]
    }
  }
}
```

---

## 3. Eight Hidden Stack Conflicts & Exact Fixes

### 3.1 Smooth Scroll vs. `position: sticky` & `overflow`

**Cause:** `overflow-x: hidden` on `body` computes `overflow-y: auto`, creating a scroll container that breaks `position: sticky`. Any transformed ancestor breaks `position: fixed` descendants.
**Fix:** Scroll the window, guard horizontal overflow with `overflow-x: clip`, and keep transforms off sticky ancestors.

```css
/* styles/scroll.css */
html.lenis, html.lenis body { height: auto; }
html, body { overflow-x: clip; }
.lenis.lenis-smooth { scroll-behavior: auto !important; }
.lenis.lenis-smooth [data-lenis-prevent] { overscroll-behavior: contain; }
.lenis.lenis-stopped { overflow: clip; }
```

### 3.2 `SplitText` vs. LCP & Hydration

**Cause:** Splitting mutates React-owned DOM, pre-hiding delays LCP, and splitting before web fonts swap calculates wrong line wraps.
**Fix:** Never split or pre-hide the LCP node. Split non-LCP text only after hydration and `document.fonts.ready`, with a single plain string child, `700ms` duration (`500–800ms` scroll reveal cap), and full revert on cleanup.

```tsx
// components/split-reveal.tsx
"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

export function SplitReveal({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      let split: SplitText | undefined;
      let cancelled = false;

      void document.fonts.ready.then(() => {
        const el = ref.current;
        if (cancelled || !el) return;
        split = SplitText.create(el, {
          type: "lines",
          mask: "lines",
          autoSplit: true,
          onSplit: (self) => self.lines.length > 6 ? undefined :
            gsap.from(self.lines, {
              yPercent: 110,
              duration: 0.7,
              ease: "expo.out",
              stagger: 0.06,
              scrollTrigger: { trigger: el, start: "top 85%", once: true },
            }),
        });
      });

      return () => {
        cancelled = true;
        split?.revert();
      };
    });

    return () => mm.revert();
  }, { scope: ref, dependencies: [text], revertOnUpdate: true });

  return <span ref={ref} className={`block ${className ?? ""}`}>{text}</span>;
}
```

### 3.3 WebGL Context & GPU Memory Disposal (StrictMode-Safe)

**Cause:** Unmounting a canvas leaks GPU memory and triggers "too many active WebGL contexts" across route switches; reusing a force-lost canvas fails under StrictMode double-mount.
**Fix:** Create the canvas inside the effect on each mount and return a complete reverse-order disposer.

```ts
// webgl/stage.ts
import gsap from "gsap";
import {
  DirectionalLight,
  HemisphereLight,
  IcosahedronGeometry,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  Texture,
  WebGLRenderer,
} from "three";

export function mount(host: HTMLElement): () => void {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;opacity:0";
  host.append(canvas);

  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, 0.1, 50);
  camera.position.z = 6;

  const mesh = new Mesh(
    new IcosahedronGeometry(1.6, 2),
    new MeshStandardMaterial({ color: 0xd9d5cc, roughness: 0.85, flatShading: true }),
  );
  const key = new DirectionalLight(0xffffff, 2.4);
  key.position.set(3, 4, 5);
  scene.add(mesh, key, new HemisphereLight(0xffffff, 0x1c1c1c, 1.2));

  const resize = () => {
    const { clientWidth: width, clientHeight: height } = host;
    if (!width || !height) return;
    const coarse = matchMedia("(pointer: coarse)").matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, coarse ? 1.5 : 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };

  let visible = false;
  let lost = false;
  let running = false;
  let revealed = false;

  const frame = (time: number) => {
    mesh.rotation.set(time * 0.12, time * 0.18, 0);
    try { renderer.render(scene, camera); } catch (error) { fallback(); console.error(error); return; }
    if (!revealed) {
      revealed = true;
      gsap.to(canvas, { opacity: 1, duration: 0.24, ease: "power2.out" });
    }
  };
  const sync = () => {
    const next = visible && !lost && !document.hidden;
    if (next === running) return;
    running = next;
    if (next) gsap.ticker.add(frame);
    else gsap.ticker.remove(frame);
  };
  const fallback = () => {
    lost = true;
    revealed = false;
    gsap.killTweensOf(canvas);
    canvas.style.opacity = "0";
    sync();
  };
  const onLost = (e: Event) => { e.preventDefault(); fallback(); };
  const onRestored = () => { lost = false; sync(); };

  const ro = new ResizeObserver(resize);
  const io = new IntersectionObserver(([entry]) => { visible = entry?.isIntersecting ?? false; sync(); });
  ro.observe(host);
  io.observe(host);
  document.addEventListener("visibilitychange", sync);
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);

  return () => {
    visible = false;
    sync();
    gsap.killTweensOf(canvas);
    io.disconnect();
    ro.disconnect();
    document.removeEventListener("visibilitychange", sync);
    canvas.removeEventListener("webglcontextlost", onLost);
    canvas.removeEventListener("webglcontextrestored", onRestored);

    scene.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      object.geometry.dispose();
      for (const material of [object.material].flat()) {
        for (const value of Object.values(material)) {
          if (value instanceof Texture) value.dispose();
        }
        material.dispose();
      }
    });
    scene.clear();
    renderer.renderLists.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  };
}
```

### 3.4 View Transitions vs. ScrollTrigger Pins & Markers

**Fix:** Kill non-persistent triggers inside the update callback (after the old snapshot), swap DOM, reset scroll, initialize new triggers inside the callback, and call `ScrollTrigger.refresh()` only after `finished`. Never put `view-transition-name` on a pinned node.

```ts
// lib/view-transition.ts
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type Lenis from "lenis";

export async function swapPage(
  lenis: Lenis | null,
  update: () => void | Promise<void>,
  init: () => void,
): Promise<void> {
  const run = async () => {
    ScrollTrigger.getAll()
      .filter((t) => !String(t.vars.id ?? "").startsWith("persist:"))
      .forEach((trigger) => trigger.kill(true));
    await update();
    if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
    else window.scrollTo(0, 0);
    init();
  };

  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced || !("startViewTransition" in document)) {
    await run();
    ScrollTrigger.refresh();
    return;
  }

  lenis?.stop();
  try {
    await document.startViewTransition(run).finished;
  } finally {
    lenis?.start();
    ScrollTrigger.refresh();
  }
}
```

### 3.5 Zero-Flash Dark Mode vs. Strict CSP & SSR

A strict Content Security Policy (without `'unsafe-inline'`) blocks unauthenticated inline `<script>` tags. Use one of two CSP-safe delivery methods in `<head>` (with `suppressHydrationWarning` on `<html>` only):

1. **Static self-hosting:** Put the script in `public/theme-init.js` and load it synchronously as `<script src="/theme-init.js"></script>` first in `<head>`. Under nonce-based `strict-dynamic`, nonce this script too. For static sites it passes `script-src 'self'` with zero `'unsafe-inline'` and zero hash maintenance.
2. **Inline alternative:** Keep it inline ONLY if you either attach a per-request SSR `nonce` (`script-src 'self' 'nonce-<rand>' 'strict-dynamic'`) OR pin its exact SHA-256 hash (`script-src 'self' 'sha256-<digest>'`, computed via `openssl dgst -sha256 -binary | openssl base64`).

```js
// public/theme-init.js
(() => {
  const apply = () => {
    let theme = null;
    try { theme = localStorage.getItem("theme"); } catch {}
    if (theme !== "light" && theme !== "dark") {
      theme = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    }
    document.documentElement.dataset.theme = theme;
  };
  apply();
  document.addEventListener("astro:after-swap", apply);
})();
```

### 3.6 Tailwind v4 Independent Transforms/Transitions vs. GSAP

**Cause:** Tailwind v4 compiles `translate-*`, `scale-*`, and `rotate-*` to independent CSS properties that stack on top of GSAP's `transform`, doubling offsets; `transition-transform` causes the browser to re-ease every GSAP frame.
**Fix:** One motion owner per DOM node. GSAP targets carry no `translate-*`, `scale-*`, `rotate-*`, or `transition-*` classes (split CSS hover/press scaling onto a separate nested element if needed).

### 3.7 Single-Clock Animation Ticker

Register Lenis on GSAP's ticker with priority (`gsap.ticker.add(update, false, true)` and `gsap.ticker.lagSmoothing(0)`), render vanilla WebGL from the same ticker (for R3F use its frame loop instead of a second scene driver), and never pair `ScrollTrigger.normalizeScroll()` with smooth scrolling. Order every tick: **Scroll position -> ScrollTrigger update -> Tweens -> WebGL render**.

### 3.8 Late Layout Shifts vs. Cached Trigger Positions

```ts
// lib/refresh.ts
import { ScrollTrigger } from "gsap/ScrollTrigger";

export function watchLayout(): () => void {
  let height = document.documentElement.scrollHeight;
  let timer = 0;

  const ro = new ResizeObserver(() => {
    const next = document.documentElement.scrollHeight;
    if (next === height) return;
    height = next;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => ScrollTrigger.refresh(true), 150);
  });
  const onPageShow = (e: PageTransitionEvent) => {
    if (e.persisted) ScrollTrigger.refresh();
  };

  ro.observe(document.body);
  window.addEventListener("pageshow", onPageShow);
  void document.fonts.ready.then(() => ScrollTrigger.refresh());

  return () => {
    window.clearTimeout(timer);
    ro.disconnect();
    window.removeEventListener("pageshow", onPageShow);
  };
}
```
