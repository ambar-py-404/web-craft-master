# 04 · 60fps Motion, Lightweight WebGL & Studio Recipes

[Timing](#1-motion-timing-limits--compositor-law) · [Motion tools](#2-gsap-scrolltrigger-lenis-springs--view-transitions) · [GSAP](#21-scoped-gsap--below-the-fold-scroll-reveals) · [Lenis](#22-lenis-smooth-scroll) · [Springs](#23-spring-physics--view-transitions) · [WebGL](#3-lightweight-3d--webgl-performance-budget-mid-range-android-target) · [Recipes](#4-production-studio-component-recipes) · [CSS](#41-shared-recipe-stylesheet-stylesrecipescss) · [Project index](#42-asymmetrical-project-index-with-lerp-preview-componentsproject-indextsx) · [Showcase](#43-zero-cls-sticky-horizontal-showcase-componentshorizontal-showcasetsx) · [Controls](#44-magnetic-button-precision-switch--proportional-skeleton) · [Audio](#45-native-web-audio-micro-sfx--hydration-safe-telemetry-bar)

**Baseline versions:** GSAP >= 3.13 (`SplitText`, `autoSplit`, `mask`), `@gsap/react` >= 2.1, Lenis >= 1.1 (`autoRaf`, `anchors`), Three.js >= r171, Tailwind CSS >= 4.1.

---

## 1. Motion Timing Limits & Compositor Law

Apply these caps per interaction. Profile paint and frame time on device, especially for clip-path.

| Motion Type | Duration | Easing | Hard Limit |
|---|---|---|---|
| Hover, press, focus | `100–160ms` | `cubic-bezier(0.2, 0, 0, 1)` | Opacity or transform only. Change color instantly. |
| Toggle, tooltip, dropdown, hover preview | `160–240ms` in / `120–180ms` out | `cubic-bezier(0.2, 0, 0, 1)` | Exit is `<= 0.75x` enter duration. |
| Dialog, drawer, sheet, canvas fade-in | `240–320ms` in / `180–220ms` out | `cubic-bezier(0.32, 0.72, 0, 1)` | Translate `<= 24px` or edge slide. |
| Hero reveal (non-LCP elements only) | `<= 1000ms` total sequence | `expo.out` or `power4.out` | Starts within `100ms` of hydration; single tween `<= 750ms`; **never hides the LCP element**. |
| Scroll reveal | `500–800ms` | `power3.out` | Fires once (`start: "top 85%"`, `once: true`); mask or `<= 24px` offset. |
| Stagger | `40–80ms` per item | Purpose-ordered | Total spread `<= 400ms`; above 6 items use `stagger: { amount: 0.4 }`. |
| Spring settle (magnetic / drag release) | `<= 600ms` | `ζ = 0.7–1.0` (UI) | Drives `transform` only. |
| Scrubbed scroll | `scrub: 0.5` to `1` | `none` | Max `1` pinned/sticky section per page. |
| Route transition | `200–300ms` | `cubic-bezier(0.2, 0, 0, 1)` | `<= 5` named elements. |

- **One Signature Anchor Per Page:** Give each page exactly one focal motion moment (non-LCP editorial reveal, sticky horizontal showcase, or lightweight 3D scene). Keep secondary hover/press motion within 16px and follow the timing row for each interaction.
- **DOM properties:** Animate strictly `transform`, `opacity`, and `clip-path`. Animating `width`, `height`, `top`, `left`, `margin`, `padding`, or `box-shadow` is banned. `filter: blur()` animation is banned at every width.
- **Zero `transition-all`:** Name transitioned properties explicitly. Apply `will-change` only while animating, on `<= 6` elements concurrently.
- **Strict LCP Protection:** Never hold the LCP element (hero `h1` or hero image) at `opacity: 0`, clipped, or split before first paint. Paint the LCP candidate immediately visible in initial HTML; animate secondary supporting elements or below-the-fold sections instead.
- **Optional Velocity Skew Rule:** If adding scroll-velocity skew (`skewY`), apply strictly to non-sticky inner media/cards (never to sticky ancestors), clamp strictly to `[-4deg, +4deg]`, gate behind `(hover: hover) and (pointer: fine)`, and disable under `prefers-reduced-motion`.
- **Infinite Loops:** Pause marquees and ambient rotations when off-screen (`IntersectionObserver`) and under `prefers-reduced-motion`.

---

## 2. GSAP, ScrollTrigger, Lenis, Springs & View Transitions

### 2.1 Scoped GSAP & Below-the-Fold Scroll Reveals

- Create every tween inside `useGSAP` with a `scope`, branching cleanly on `gsap.matchMedia()`.
- Split at most six lines per heading and batch up to six items at a time. Cap ScrollTriggers at `<= 20` per page; batch lists via `ScrollTrigger.batch`.
- Never read `getBoundingClientRect`, `offsetHeight`, or `getComputedStyle` inside scroll/pointer/rAF loops; measure in `ResizeObserver` and cache.
- Never attach `data-split`, `data-mask`, or `data-reveal` to the LCP hero element. Wait for `document.fonts.ready` before splitting lines so wraps match final font metrics.

```tsx
"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);
ScrollTrigger.config({ ignoreMobileResize: true });

/** Attach data-split, data-mask, and data-reveal ONLY to below-the-fold / non-LCP elements. */
export function Reveal({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = root.current;
      if (!el) return;
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const splits: SplitText[] = [];
        let cancelled = false;

        void document.fonts.ready.then(() => {
          if (cancelled || !root.current) return;
          const headings = gsap.utils.toArray<HTMLElement>("[data-split]", root.current);
          headings.forEach((heading) => {
            const split = SplitText.create(heading, {
              type: "lines",
              mask: "lines",
              autoSplit: true,
              onSplit: (self) => self.lines.length > 6 ? undefined :
                gsap.from(self.lines, {
                  yPercent: 105,
                  duration: 0.7,
                  ease: "expo.out",
                  stagger: 0.06,
                  scrollTrigger: { trigger: heading, start: "top 85%", once: true },
                }),
            });
            splits.push(split);
          });
          ScrollTrigger.refresh();
        });

        const masks = gsap.utils.toArray<HTMLElement>("[data-mask]", el);
        masks.forEach((mask) => {
          gsap.fromTo(
            mask,
            { clipPath: "inset(0% 0% 100% 0%)" },
            {
              clipPath: "inset(0% 0% 0% 0%)",
              duration: 0.7,
              ease: "power3.out",
              scrollTrigger: { trigger: mask, start: "top 85%", once: true },
            },
          );
        });

        const items = gsap.utils.toArray<HTMLElement>("[data-reveal]", el);
        gsap.set(items, { opacity: 0, y: 24 });
        ScrollTrigger.batch(items, {
          batchMax: 6,
          start: "top 85%",
          once: true,
          onEnter: (batch) =>
            gsap.to(batch, { opacity: 1, y: 0, duration: 0.6, ease: "power3.out", stagger: 0.06, overwrite: true }),
        });

        return () => {
          cancelled = true;
          splits.forEach((s) => s.revert());
        };
      });

      return () => mm.revert();
    },
    { scope: root },
  );

  return <div ref={root}>{children}</div>;
}
```

CSS-only scroll mask alternative (zero JavaScript):

```css
@keyframes mask-in {
  from { clip-path: inset(0 0 100% 0); }
  to { clip-path: inset(0 0 0 0); }
}

@supports (animation-timeline: view()) {
  @media (prefers-reduced-motion: no-preference) {
    .mask-in {
      animation: mask-in linear both;
      animation-timeline: view();
      animation-range: entry 10% cover 30%;
    }
  }
}
```

### 2.2 Lenis Smooth Scroll

- Mount one instance driven by GSAP's ticker with priority (`autoRaf: false`, `lerp: 0.08–0.12`, `wheelMultiplier: 1`).
- Disable under `prefers-reduced-motion: reduce` and on `(pointer: coarse)` so touch retains native physics.
- Mark nested scroll containers (dialogs, drawers, code panes) with `data-lenis-prevent`; call `lenis.stop()` / `lenis.start()` on modal open/close.
- Ban `wheel`/`touchmove` `preventDefault()` hijacks and page-level `scroll-snap-type: mandatory`.

```tsx
"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export function SmoothScroll() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce), (pointer: coarse)").matches) return;

    const lenis = new Lenis({ lerp: 0.1, autoRaf: false, anchors: true });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick, false, true);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.off("scroll", ScrollTrigger.update);
      lenis.destroy();
    };
  }, []);

  return null;
}
```

### 2.3 Spring Physics & View Transitions

- Damping ratio `ζ = damping / (2 * sqrt(stiffness * mass))`. Standard UI springs stay in `ζ = 0.7–1.0` (`<= 5%` overshoot); reserve `ζ < 0.7` for the signature anchor.
- Presets: UI `{ type: "spring", stiffness: 380, damping: 30 }` (`ζ = 0.77`); drag settle `{ stiffness: 170, damping: 26 }` (`ζ = 1.0`). GSAP equivalents: `back.out(1.2)` for UI; `elastic.out` for the signature anchor. Settle time `<= 600ms`.
- Use **one** animation family per project (GSAP OR Motion—not both).

```css
::view-transition-old(root),
::view-transition-new(root) {
  animation-duration: 240ms;
  animation-timing-function: cubic-bezier(0.2, 0, 0, 1);
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
  ::view-transition-group(*),
  ::view-transition-old(*),
  ::view-transition-new(*) {
    animation: none !important;
  }
}
```

```ts
import { flushSync } from "react-dom";

export function withViewTransition(update: () => void) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!document.startViewTransition || reduce) return update();
  document.startViewTransition(() => flushSync(update));
}
```

---

## 3. Lightweight 3D / WebGL Performance Budget (Mid-Range Android Target)

| Budget Item | Mobile Cap (4 GB RAM Class) | Desktop Cap |
|---|---|---|
| Triangles on screen | `100k` | `300k` |
| Draw calls per frame | `50` | `100` |
| Active canvases per page | `1` | `1` |
| Compressed `.glb` transfer | `1.5 MB` | `3 MB` |
| Geometry compression | Draco or Meshopt (required) | Draco or Meshopt |
| Textures | KTX2 (`ETC1S` color, `UASTC` normals), `<= 1024px`, `<= 4` per material | KTX2, `<= 2048px` |
| Environment map | `<= 512px`, prefiltered | `<= 1024px`, prefiltered |
| Real-time lights | `<= 2` (1 directional + 1 ambient/hemisphere) | `<= 3` |
| Real-time shadows | `0` (bake lightmaps & AO) | `<= 1` at `1024px` or baked |
| Post-processing passes | `0` | `<= 2` |
| Device pixel ratio | `Math.min(devicePixelRatio, 1.5)` | `Math.min(devicePixelRatio, 2)` |
| Fragment shader loops / JS budget | `<= 32` iterations / `<= 4ms` per frame | `<= 64` iterations / `<= 4ms` per frame |

- **MUST** keep Three.js out of the initial route bundle (lazy load after first paint on idle/intersection).
- **MUST** render a matching aspect-ratio static HTML poster first; cross-fade the canvas over it (`240ms`) only after the first rendered frame.
- **MUST** pause rendering off-screen (`IntersectionObserver`) and on hidden tabs (`visibilitychange`).
- **MUST** fall back to the poster when WebGL2 is absent, `prefers-reduced-motion: reduce` is active, `navigator.connection.saveData` is true, `navigator.deviceMemory < 4`, `webglcontextlost` fires, or a render error occurs.
- Never allocate `new THREE.*`, call `setState`, or read DOM layout inside `useFrame`. Use `InstancedMesh` for `> 20` repeated meshes and `frameloop="demand"` for static scenes.
- Asset optimization pipeline (self-host Draco/Basis decoders):
  `npx @gltf-transform/cli optimize in.glb out.glb --compress draco --texture-compress ktx2 --texture-size 1024`

```tsx
"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

const Scene = dynamic(() => import("./scene"), { ssr: false });

function canRunWebGL() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  if (nav.connection?.saveData) return false;
  if (nav.deviceMemory !== undefined && nav.deviceMemory < 4) return false;
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

export function SceneFrame({ poster, alt }: { poster: string; alt: string }) {
  const frame = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const [active, setActive] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = frame.current;
    if (!el) return;

    let attempted = false;

    let visible = false;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      if (reduce.matches) setFailed(true);
      const run = visible && !document.hidden && !reduce.matches;
      if (run && !attempted) {
        attempted = true;
        if (canRunWebGL()) setMounted(true);
      }
      setActive(run);
    };
    document.addEventListener("visibilitychange", sync);
    reduce.addEventListener("change", sync);
    const io = new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting;
      sync();
    });
    io.observe(el);

    return () => {
      document.removeEventListener("visibilitychange", sync);
      reduce.removeEventListener("change", sync);
      io.disconnect();
    };
  }, []);

  return (
    <div ref={frame} className="relative aspect-[4/5] md:aspect-[16/10]">
      <Image src={poster} alt={alt} fill fetchPriority="high" loading="eager" sizes="(min-width: 768px) 58vw, 100vw" className="object-cover" />
      {mounted && !failed && (
        <div className={`absolute inset-0 transition-opacity duration-[240ms] ${ready ? "opacity-100" : "opacity-0"}`}>
          <Scene active={active} onReady={() => setReady(true)} onLost={() => setFailed(true)} />
        </div>
      )}
    </div>
  );
}
```

```tsx
"use client";

import { Suspense, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import { Model } from "./model";

type SceneProps = { active: boolean; onReady: () => void; onLost: () => void };

function FirstFrame({ done }: { done: () => void }) {
  const sent = useRef(false);
  useFrame(() => {
    if (sent.current) return;
    sent.current = true;
    requestAnimationFrame(done);
  });
  return null;
}

export default function Scene({ active, onReady, onLost }: SceneProps) {
  const coarse = matchMedia("(pointer: coarse)").matches;
  const [dpr, setDpr] = useState(() => Math.min(window.devicePixelRatio, coarse ? 1.5 : 2));

  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      dpr={dpr}
      shadows={false}
      gl={{ antialias: dpr < 2, alpha: false, stencil: false, powerPreference: "high-performance" }}
      camera={{ fov: 35, position: [0, 0, 6] }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener("webglcontextlost", onLost, { once: true });

      }}
    >
      <PerformanceMonitor onDecline={() => setDpr(1)} />
      <Suspense fallback={null}>
        <Model />
        <FirstFrame done={onReady} />
      </Suspense>
    </Canvas>
  );
}
```

Wrap `<Scene>` in an ErrorBoundary that calls `setFailed(true)` and returns `null` so the static poster remains intact on failure.

---

## 4. Production Studio Component Recipes

Adapt these excerpts to the project and verify with reference 07. Keep the project index and skeleton in matching client boundaries, or extract INDEX_ROW into a shared constants file.

### 4.1 Shared Recipe Stylesheet (`styles/recipes.css`)

```css
@custom-variant fine {
  @media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) { @slot; }
}

@layer components {
  .hs { --slide: min(62vw, max(1px, calc((100svh - 12rem) * 1.6))); --gap: 4vw; --pad: 6vw; }
  .hs-track { display: flex; flex-direction: column; gap: 2.5rem; padding-inline: var(--pad); }

  @media (min-width: 768px) and (prefers-reduced-motion: no-preference) {
    .hs { height: calc(100svh + var(--n) * var(--slide) + (var(--n) - 1) * var(--gap) + 2 * var(--pad) - 100vw); }
    .hs .hs-pin { position: sticky; top: 0; display: grid; grid-template-columns: minmax(0, 1fr); height: 100svh; align-content: center; overflow: clip; }
    .hs .hs-track { flex-direction: row; gap: var(--gap); width: max-content; }
    .hs .hs-slide { flex: 0 0 var(--slide); width: var(--slide); min-width: 0; }
  }

  @media (prefers-reduced-motion: no-preference) {
    .skel-row > * { animation: skel 1.4s cubic-bezier(0.4, 0, 0.6, 1) min(calc(var(--i) * 60ms), 400ms) 2 alternate; }
  }
  @keyframes skel { from { opacity: 1; } to { opacity: 0.45; } }
}
```

### 4.2 Asymmetrical Project Index with Lerp Preview (`components/project-index.tsx`)

```tsx
"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

export type Project = {
  slug: string;
  no: string;
  title: string;
  discipline: string;
  year: number;
  thumb: { src: string; width: number; height: number; alt: string };
};

export const INDEX_ROW =
  "grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-baseline gap-x-4 py-5 md:grid-cols-[4rem_minmax(0,7fr)_minmax(0,3fr)_5rem]";

const FLOAT = "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";
const CLOSED = "inset(50% 0% 50% 0%)";
const OPEN = "inset(0% 0% 0% 0%)";

// Keep preview geometry, listeners and teardown in one hook.
function useProjectPreview(projects: Project[]) {
  const root = useRef<HTMLElement>(null);
  const frame = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();

    mm.add(FLOAT, () => {
      const list = root.current;
      const el = frame.current;
      if (!list || !el) return;

      const images = Array.from(el.children);
      const setX = gsap.quickSetter(el, "x", "px");
      const setY = gsap.quickSetter(el, "y", "px");
      const pos = { x: 0, y: 0, tx: 0, ty: 0 };
      let active = -1;

      gsap.set(el, { clipPath: CLOSED });

      let width = el.offsetWidth, height = el.offsetHeight;
      const sizes = new ResizeObserver(() => {
        width = el.offsetWidth;
        height = el.offsetHeight;
      });
      sizes.observe(el);
      const aim = (x: number, y: number) => {
        pos.tx = gsap.utils.clamp(0, window.innerWidth - width, x);
        pos.ty = gsap.utils.clamp(0, window.innerHeight - height, y);
      };
      const show = (index: number) => {
        if (index === active) return;
        if (active < 0) {
          pos.x = pos.tx;
          pos.y = pos.ty;
        }
        active = index;
        if (index >= 0) {
          images.forEach((img, n) => gsap.to(img, { opacity: n === index ? 1 : 0, duration: 0.18, overwrite: true }));
        }
        gsap.to(el, {
          clipPath: index < 0 ? CLOSED : OPEN,
          duration: index < 0 ? 0.16 : 0.22,
          ease: "power3.out",
          overwrite: true,
        });
      };
      const rowOf = (target: EventTarget | null) =>
        target instanceof Element ? target.closest<HTMLElement>("[data-row]") : null;

      const onMove = (e: PointerEvent) => aim(e.clientX + 28, e.clientY - height / 2);
      const onOver = (e: PointerEvent) => {
        const row = rowOf(e.target);
        if (!row) return;
        onMove(e);
        show(Number(row.dataset.row));
      };
      const onLeave = () => show(-1);
      const onFocusIn = (e: FocusEvent) => {
        const row = rowOf(e.target);
        if (!row?.matches(":focus-visible")) return;
        const box = row.getBoundingClientRect();
        aim(box.right - width - 96, box.top + box.height / 2 - height / 2);
        show(Number(row.dataset.row));
      };
      const onFocusOut = (e: FocusEvent) => {
        if (!(e.relatedTarget instanceof Node) || !list.contains(e.relatedTarget)) show(-1);
      };
      const tick = () => {
        if (active < 0) return;
        const k = 1 - Math.pow(0.86, gsap.ticker.deltaRatio(60));
        pos.x += (pos.tx - pos.x) * k;
        pos.y += (pos.ty - pos.y) * k;
        setX(pos.x);
        setY(pos.y);
      };

      list.addEventListener("pointermove", onMove);
      list.addEventListener("pointerover", onOver);
      list.addEventListener("pointerleave", onLeave);
      list.addEventListener("focusin", onFocusIn);
      list.addEventListener("focusout", onFocusOut);
      gsap.ticker.add(tick);

      return () => {
        list.removeEventListener("pointermove", onMove);
        list.removeEventListener("pointerover", onOver);
        list.removeEventListener("pointerleave", onLeave);
        list.removeEventListener("focusin", onFocusIn);
        list.removeEventListener("focusout", onFocusOut);
        sizes.disconnect();
        gsap.ticker.remove(tick);
      };
    });

    return () => mm.revert();
  }, { scope: root, dependencies: [projects], revertOnUpdate: true });

  return { root, frame };
}

export function ProjectIndex({ projects }: { projects: Project[] }) {
  const { root, frame } = useProjectPreview(projects);

  return (
    <section ref={root} aria-labelledby="project-index-title">
      <h2 id="project-index-title" className="sr-only">Project index</h2>

      <ol className="border-t border-border">
        {projects.map((project, i) => (
          <li key={project.slug} className="border-b border-border">
            <a href={`/work/${project.slug}`} data-row={i}
              className={`group ${INDEX_ROW} outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring`}>
              <span className="font-mono text-xs tabular-nums text-muted-foreground">{project.no}</span>
              <span className="text-2xl leading-none tracking-tight transition-[transform] duration-150 ease-out group-hover:[transform:translateX(.75rem)] group-focus-visible:[transform:translateX(.75rem)] motion-reduce:transition-none md:text-5xl">
                {project.title}
              </span>
              <span className="hidden text-sm text-muted-foreground md:block">{project.discipline}</span>
              <span className="text-right font-mono text-xs tabular-nums">{project.year}</span>
              <img src={project.thumb.src} alt={project.thumb.alt} width={project.thumb.width} height={project.thumb.height}
                loading="lazy" decoding="async"
                className="col-span-full mt-4 aspect-[16/10] w-full object-cover fine:hidden" />
            </a>
          </li>
        ))}
      </ol>

      <div ref={frame} aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-40 hidden aspect-[4/5] w-72 overflow-clip fine:block">
        {projects.map((project) => (
          <img key={project.slug} src={project.thumb.src} alt="" width={project.thumb.width} height={project.thumb.height}
            loading="lazy" decoding="async" fetchPriority="low"
            className="absolute inset-0 size-full object-cover opacity-0" />
        ))}
      </div>
    </section>
  );
}
```

### 4.3 Zero-CLS Sticky Horizontal Showcase (`components/horizontal-showcase.tsx`)

Uses CSS `position: sticky` and pre-calculated height rather than JS pin-spacer DOM injection, preventing CLS and React unmount conflicts. Collapses to a vertical stack below `768px` and under reduced motion. At 1366×600 and 1920×800, verify the heading and full caption fit inside the pin with the longest real text. If a translation or enlarged type exceeds the reserved space, use the stacked layout. At 768, 1024 and 1440px, tab through every slide and verify each focused link scrolls fully into view.

```tsx
"use client";

import { useRef, type CSSProperties } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export type Slide = {
  href: string;
  title: string;
  meta: string;
  image: { src: string; width: number; height: number; alt: string };
};

export function HorizontalShowcase({ id, title, slides }: { id: string; title: string; slides: Slide[] }) {
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLUListElement>(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();

    mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
      const section = root.current;
      const list = track.current;
      if (!section || !list || slides.length < 2) return;

      const distance = () => Math.max(1, list.scrollWidth - document.documentElement.clientWidth);
      const tween = gsap.to(list, {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: { trigger: section, start: "top top", end: "bottom bottom", scrub: 0.5, invalidateOnRefresh: true },
      });

      const onFocusIn = (e: FocusEvent) => {
        const st = tween.scrollTrigger;
        const slide = e.target instanceof Element ? e.target.closest<HTMLElement>(".hs-slide") : null;
        if (!st || !slide) return;
        const offset =
          slide.getBoundingClientRect().left -
          list.getBoundingClientRect().left -
          parseFloat(getComputedStyle(list).paddingLeft);
        const progress = gsap.utils.clamp(0, 1, offset / distance());
        window.scrollTo({ top: st.start + progress * (st.end - st.start), behavior: "instant" });
      };

      list.dataset.scrollTrack = "active";
      list.addEventListener("focusin", onFocusIn);
      return () => {
        delete list.dataset.scrollTrack;
        list.removeEventListener("focusin", onFocusIn);
      };
    });

    return () => mm.revert();
  }, { scope: root, dependencies: [slides.length], revertOnUpdate: true });

  return (
    <section ref={root} aria-labelledby={id} className={slides.length >= 2 ? "hs" : ""} style={{ "--n": slides.length } as CSSProperties}>
      <div className="hs-pin">
        <h2 id={id} className="mb-8 px-(--pad) text-sm uppercase tracking-wider text-muted-foreground">{title}</h2>
        <ul ref={track} className="hs-track">
          {slides.map((slide) => (
            <li key={slide.href} className="hs-slide">
              <a href={slide.href}
                className="group block outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
                <div className="overflow-clip">
                  <img src={slide.image.src} alt={slide.image.alt} width={slide.image.width} height={slide.image.height}
                    loading="lazy" decoding="async"
                    className="aspect-[16/10] w-full object-cover transition-[transform] duration-150 ease-out group-hover:[transform:scale(1.03)] motion-reduce:transition-none" />
                </div>
                <p className="mt-4 flex items-baseline justify-between gap-6">
                  <span className="text-xl tracking-tight">{slide.title}</span>
                  <span className="font-mono text-xs tabular-nums text-muted-foreground">{slide.meta}</span>
                </p>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
```

### 4.4 Magnetic Button, Precision Switch & Proportional Skeleton

```tsx
// components/magnetic-button.tsx
"use client";

import { useRef, type ComponentProps } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

type Props = ComponentProps<"button"> & { strength?: number };

export function MagneticButton({ strength = 0.35, className = "", children, ...props }: Props) {
  const field = useRef<HTMLButtonElement>(null);
  const pill = useRef<HTMLSpanElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();

    mm.add("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)", () => {
      const el = field.current;
      if (!el || !pill.current || !label.current) return;

      const settle = { duration: 0.15, ease: "power2.out" };
      const pillX = gsap.quickTo(pill.current, "x", settle);
      const pillY = gsap.quickTo(pill.current, "y", settle);
      const labelX = gsap.quickTo(label.current, "x", settle);
      const labelY = gsap.quickTo(label.current, "y", settle);

      let box = el.getBoundingClientRect();
      const measure = () => { box = el.getBoundingClientRect(); };
      const observer = new ResizeObserver(measure);
      observer.observe(el);
      el.addEventListener("pointerenter", measure);
      const onMove = (e: PointerEvent) => {
        const dx = (e.clientX - (box.left + box.width / 2)) * strength;
        const dy = (e.clientY - (box.top + box.height / 2)) * strength;
        pillX(gsap.utils.clamp(-10, 10, dx));
        pillY(gsap.utils.clamp(-10, 10, dy));
        labelX(gsap.utils.clamp(-4, 4, dx * 0.4));
        labelY(gsap.utils.clamp(-4, 4, dy * 0.4));
      };
      const onLeave = () => {
        pillX(0);
        pillY(0);
        labelX(0);
        labelY(0);
      };

      el.addEventListener("pointermove", onMove);
      el.addEventListener("pointerleave", onLeave);
      return () => {
        observer.disconnect();
        el.removeEventListener("pointerenter", measure);
        el.removeEventListener("pointermove", onMove);
        el.removeEventListener("pointerleave", onLeave);
      };
    });

    return () => mm.revert();
  }, { scope: field, dependencies: [strength], revertOnUpdate: true });

  return (
    <button ref={field} type="button" {...props}
      className={`group -m-4 inline-grid min-h-11 place-items-center p-4 outline-none focus-visible:[&_[data-pill]]:outline-2 focus-visible:[&_[data-pill]]:outline-offset-4 focus-visible:[&_[data-pill]]:outline-ring disabled:opacity-40 ${className}`}>
      <span ref={pill} className="inline-flex">
        <span data-pill=""
        className="inline-flex min-h-11 items-center rounded-full bg-foreground px-7 text-sm text-background transition-[transform] duration-150 group-active:[transform:scale(.96)] motion-reduce:transition-none">
        <span ref={label} className="inline-block">{children}</span>
        </span>
      </span>
    </button>
  );
}
```

```tsx
// components/switch.tsx
"use client";

type Props = { label: string; checked: boolean; onCheckedChange: (next: boolean) => void; disabled?: boolean };

export function Switch({ label, checked, onCheckedChange, disabled }: Props) {
  return (
    <button type="button" role="switch" aria-checked={checked} disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className="group inline-flex min-h-11 min-w-11 items-center gap-3 text-sm outline-none focus-visible:[&>[data-track]]:outline-2 focus-visible:[&>[data-track]]:outline-offset-2 focus-visible:[&>[data-track]]:outline-ring disabled:opacity-40">
      <span aria-hidden="true" data-track=""
        className="relative h-6 w-11 shrink-0 rounded-full border border-foreground">
        <span className="absolute inset-0 rounded-full bg-foreground opacity-0 transition-opacity duration-150 group-aria-checked:opacity-100 motion-reduce:transition-none" />
        <span className="absolute start-[3px] top-[3px] size-4 rounded-full bg-foreground transition-[transform] duration-150 ease-[cubic-bezier(0.2,0,0,1)] group-aria-checked:duration-200 group-aria-checked:[transform:translateX(1.25rem)] rtl:group-aria-checked:[transform:translateX(-1.25rem)] motion-reduce:transition-none">
          <span className="absolute inset-0 rounded-full bg-background opacity-0 transition-opacity duration-150 group-aria-checked:opacity-100 motion-reduce:transition-none" />
        </span>
      </span>
      <span>{label}</span>
    </button>
  );
}
```

```tsx
// components/project-index-skeleton.tsx
import type { CSSProperties } from "react";
import { INDEX_ROW } from "./project-index";

const TITLE_WIDTHS = [62, 44, 71, 38, 56, 49];
const bar = "block h-[0.72em] bg-muted";

export function ProjectIndexSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div role="status" className="border-t border-border">
      <span className="sr-only">Loading project index</span>
      {Array.from({ length: rows }, (_, rowIndex) => (
        <div key={`skeleton-row-${String(rowIndex)}`} aria-hidden="true" style={{ "--i": rowIndex } as CSSProperties}
          className={`skel-row ${INDEX_ROW} border-b border-border`}>
          <span className="flex h-[1lh] items-center text-xs">
            <span className={`${bar} w-[2ch]`} />
          </span>
          <span className="flex h-[1lh] items-center text-2xl leading-none md:text-5xl">
            <span className={bar} style={{ width: `${TITLE_WIDTHS[rowIndex % TITLE_WIDTHS.length] ?? 50}%` }} />
          </span>
          <span className="hidden h-[1lh] items-center text-sm md:flex">
            <span className={`${bar} w-[14ch]`} />
          </span>
          <span className="flex h-[1lh] items-center justify-end text-xs">
            <span className={`${bar} w-[4ch]`} />
          </span>
        </div>
      ))}
    </div>
  );
}
```

### 4.5 Native Web Audio Micro-SFX & Hydration-Safe Telemetry Bar

```ts
// lib/sfx.ts
export type Tone = "tick" | "on" | "off" | "confirm";
type Spec = { type: OscillatorType; from: number; to: number; ms: number; gain: number };

const TONES: Record<Tone, Spec> = {
  tick: { type: "triangle", from: 2200, to: 1400, ms: 28, gain: 0.05 },
  on: { type: "sine", from: 520, to: 780, ms: 70, gain: 0.07 },
  off: { type: "sine", from: 780, to: 520, ms: 70, gain: 0.07 },
  confirm: { type: "triangle", from: 660, to: 990, ms: 110, gain: 0.06 },
};

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let enabled = false;
let lastPlayed = 0;
const listeners = new Set<() => void>();

export const sfx = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  },
  getSnapshot: () => enabled,
  getServerSnapshot: () => false,

  async setEnabled(next: boolean) {
    if (next) {
      if (!ctx) {
        ctx = new AudioContext({ latencyHint: "interactive" });
        master = new GainNode(ctx, { gain: 0.5 });
        master.connect(ctx.destination);
        const context = ctx;
        document.addEventListener("visibilitychange", () => {
          if (document.hidden) void context.suspend();
          else if (enabled) void context.resume();
        });
      }
      await ctx.resume();
    } else {
      await ctx?.suspend();
    }
    enabled = next && ctx?.state === "running";
    listeners.forEach((listener) => listener());
  },

  play(tone: Tone) {
    if (!enabled || !ctx || !master || ctx.state !== "running") return;
    const now = ctx.currentTime;
    if (now - lastPlayed < 0.03) return;
    lastPlayed = now;

    const { type, from, to, ms, gain } = TONES[tone];
    const end = now + ms / 1000;
    const osc = new OscillatorNode(ctx, { type, frequency: from });
    const env = new GainNode(ctx, { gain: 0.0001 });

    osc.frequency.exponentialRampToValueAtTime(to, end);
    env.gain.exponentialRampToValueAtTime(gain, now + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, end);

    osc.connect(env).connect(master);
    osc.onended = () => {
      osc.disconnect();
      env.disconnect();
    };
    osc.start(now);
    osc.stop(end + 0.01);
  },
};
```

```tsx
// components/sound-toggle.tsx
"use client";

import { useSyncExternalStore } from "react";
import { sfx } from "../lib/sfx";
import { Switch } from "./switch";

export function SoundToggle() {
  const on = useSyncExternalStore(sfx.subscribe, sfx.getSnapshot, sfx.getServerSnapshot);

  return (
    <Switch label="Interface sound" checked={on}
      onCheckedChange={(next) => {
        void sfx.setEnabled(next).then(() => sfx.play("on"));
      }} />
  );
}
```

```tsx
// components/telemetry-bar.tsx
"use client";

import { useMemo, useSyncExternalStore } from "react";

type Props = {
  city: string;
  timeZone?: string;
  hours?: readonly [open: number, close: number];
  slots: number;
  nextStart: string;
};

const subscribe = (notify: () => void) => {
  let timer = 0;
  const arm = () => {
    timer = window.setTimeout(() => {
      notify();
      arm();
    }, 1000 - (Date.now() % 1000));
  };
  const onVisibility = () => {
    if (!document.hidden) notify();
  };
  arm();
  document.addEventListener("visibilitychange", onVisibility);
  return () => {
    window.clearTimeout(timer);
    document.removeEventListener("visibilitychange", onVisibility);
  };
};
const getSecond = (): number | null => Math.floor(Date.now() / 1000);
const getServerSecond = (): number | null => null;

export function TelemetryBar({ city, timeZone, hours = [9, 18], slots, nextStart }: Props) {
  const second = useSyncExternalStore(subscribe, getSecond, getServerSecond);

  const format = useMemo(
    () =>
      new Intl.DateTimeFormat("en-GB", {
        timeZone,
        weekday: "short",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23",
      }),
    [timeZone],
  );

  const parts =
    second === null ? null : Object.fromEntries(format.formatToParts(second * 1000).map((p) => [p.type, p.value]));
  const time = parts ? `${parts.hour ?? "00"}:${parts.minute ?? "00"}:${parts.second ?? "00"}` : "--:--:--";
  const hour = Number(parts?.hour);
  const open = parts ? !/^(Sat|Sun)$/.test(parts.weekday ?? "") && hour >= hours[0] && hour < hours[1] : null;

  return (
    <aside aria-label="Studio status"
      className="flex flex-wrap items-center justify-between gap-x-8 gap-y-1 border-t border-border px-4 py-2 font-mono text-xs uppercase tracking-wider tabular-nums text-muted-foreground">
      <p>
        {city}{" "}
        <time dateTime={second === null ? undefined : new Date(second * 1000).toISOString()}
          className="inline-block min-w-[8ch] text-foreground">
          {time}
        </time>
      </p>
      <p className="flex items-center gap-2">
        <span aria-hidden="true" className={`size-1.5 rounded-full bg-foreground ${open ? "" : "opacity-30"}`} />
        <span className="inline-block min-w-[6ch] text-foreground">
          {open === null ? "Status" : open ? "Open" : "Closed"}
        </span>
        <span>{String(slots).padStart(2, "0")} slots from {nextStart}</span>
      </p>
    </aside>
  );
}
```
