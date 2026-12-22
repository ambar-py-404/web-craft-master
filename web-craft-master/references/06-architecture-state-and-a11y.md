# 06 · Architecture, State Ownership, Accessibility & 95+ Lighthouse Caps

## 1. File Separation & Complexity Caps

```text
app/                     routes only: layout, page, loading, error, not-found
components/ui/           atomic primitives: no data access, no domain types
components/<feature>/    feature modules: compose primitives, receive typed props
lib/<domain>/            types.ts, schema.ts (zod), queries.ts (server), actions.ts
hooks/                   reusable UI hooks only (media query, disclosure, shortcuts)
app/globals.css          all design tokens
```

| Metric | Hard Cap |
|---|---|
| File length | `<= 200` lines |
| Component body / JSX return | `<= 120` lines / `<= 60` lines |
| Props per component | `<= 7` |
| JSX nesting depth | `<= 6` |
| Route `page.tsx` | `<= 80` lines, server component, zero `"use client"` |
| Prop drilling depth | `<= 2` levels (use composition `children` or focused context beyond) |
| First-load JS / CSS (gzip) | SPA / Astro / Vanilla: `<= 120 kB JS` / `<= 20 kB CSS`; Next.js App Router: `<= 180 kB JS` / `<= 50 kB CSS` (excluding lazy 3D chunks) |

- Push `"use client"` strictly to interactive leaf components.
- Ban pass-through wrapper components unless reused `>= 3` times and encoding `>= 2` structural decisions. Keep at most `1` non-semantic `div` between semantic landmarks.
- Promote class strings repeated `>= 3` times into a component or `cva` variant; move static content arrays into `lib/<domain>/`. Never create a second implementation of an existing primitive (extend via variants).

---

## 2. State Ownership Matrix

| State Kind | Canonical Owner | Banned Pattern |
|---|---|---|
| Domain / server truth | Server components or SWR/query cache | Copying fetched data into `useState` via `useEffect` |
| Shareable view state (filter, sort, tab, page, query) | URL `searchParams` | Ephemeral `useState` that breaks deep links |
| Local UI state (open, hover, active index) | `useState` in closest owning component | App-wide global stores |
| Form state | `useActionState` (React 19) + shared Zod schema (client & server) | Redundant `useState` per field |
| Derived values | Computed inline during render | `useEffect` + `setState` mirroring |
| Cross-tree UI (theme, command palette, toasts) | One focused context per concern | One monolithic app-wide context |

---

## 3. Mandatory Four-State UI Discipline

Every data-driven region handles all four states explicitly via a discriminated union:

```ts
type Async<T> =
  | { status: "loading" }
  | { status: "error"; message: string; retry: () => void }
  | { status: "empty" }
  | { status: "ready"; data: T };
```

| State | Requirement | Verification |
|---|---|---|
| **Populated** | Survives `1` item, `1000` items, `200`-char titles, and missing optional fields. | Render edge cases with zero overflow. |
| **Loading** | Proportional geometric skeleton matching populated grid/row heights within `4px`. Spinners live inside pending buttons only. Shimmer stops under reduced motion. | Swap causes `0` layout shift. |
| **Empty** | Concise explanation plus `1` working action (create, import, or clear filters). | Action resolves the empty state. |
| **Error** | Inline `role="alert"` container stating what failed, preserving user input, with a working retry trigger. | Block request in DevTools, then retry after unblocking. |

- In Next App Router, add route-level `loading.tsx` and `error.tsx` (with working `reset()`).
- Mutations display pending state within `100ms` (`disabled` + `aria-busy="true"`), followed by confirmation or clean rollback.
- **Zero dead clicks:** Apply `cursor-pointer` only to elements that act. Use `<a>`/`Link` for navigation and `<button type="button">` for actions. Ban `<div onClick>`.

---

## 4. Keyboard Ergonomics, Focus Traps & `Cmd+K` Palette

```css
:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }
:focus:not(:focus-visible) { outline: none; }
```

- Focus rings maintain `>= 3:1` contrast against both element and background.
- DOM tab order matches visual order; `tabindex > 0` is banned. First focusable element is a skip link to `#main`.
- Overlays (`<dialog>` with `showModal()` or Radix primitives) move focus in on open, trap `Tab`, close topmost layer on `Esc`, set `inert` on background content, carry `aria-labelledby`, and restore focus to the trigger on close.
- Composite widgets support arrow keys, `Home`/`End`, roving `tabindex`, `aria-selected` (tabs), and `aria-expanded` + `aria-controls` (disclosures).
- Never hide functionality behind hover-only interactions; gate hover styles inside `@media (hover: hover)`.
- Guard Enter-to-submit handlers against IME composition: `if (e.nativeEvent.isComposing || e.keyCode === 229) return;`.

### Command Palette (`Cmd+K` / `Ctrl+K`)

```tsx
useEffect(() => {
  const onKey = (e: KeyboardEvent) => {
    if (e.defaultPrevented || e.isComposing || e.repeat || e.altKey || e.shiftKey) return;
    if (e.target instanceof HTMLElement && e.target.closest("input,textarea,[contenteditable]") && !e.target.closest("[data-command-palette]")) return;
    if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      setOpen((open) => !open);
    }
  };
  window.addEventListener("keydown", onKey);
  return () => window.removeEventListener("keydown", onKey);
}, []);
```

- Set `data-command-palette` on the modal dialog. Inside it, Cmd/Ctrl+K toggles even with focus in the search input. Use a dialog holding a `role="combobox"` input paired with `role="listbox"` and `aria-activedescendant`.
- Provide a visible trigger button showing `<kbd>⌘K</kbd>` (macOS) or `<kbd>Ctrl K</kbd>` elsewhere. Ignore single-key shortcuts inside editable fields and reserve Cmd/Ctrl+K only when explicitly configured and preserve other native browser shortcuts (copy, paste, find, reload).

---

## 5. Touch Targets, Semantic HTML & Accessibility Tree

- Enforce the project’s `>= 44px × 44px` standalone hit areas (exclude inline prose links, test skip links on focus, prefer real padding) with `>= 8px` spacing between adjacent targets:

```css
.hit { position: relative; }
.hit::after {
  content: "";
  position: absolute;
  inset-block-start: 50%;
  left: 50%; /* physical centering matches translate in both directions */
  inline-size: max(100%, 44px);
  block-size: max(100%, 44px);
  translate: -50% -50%;
}
```

- Exactly one `h1` per page; never skip heading levels.
- Use landmarks: `<header>`, `<nav aria-label="...">`, `<main id="main">`, `<footer>`.
- Use `<ul>`/`<ol>` for lists, `<table>` with `<th scope>` for tabular data, explicit `<label>` on every form control, `aria-describedby` + `aria-invalid` on form errors, `aria-label` on icon-only buttons, `aria-hidden="true"` or `alt=""` on decorative assets, and `aria-live="polite"` for async updates.
- Set `<html lang>` and unique route `<title>` / `<meta name="description">`.

---

## 6. Pixel Pipeline & 95+ Lighthouse Mobile Budgets

Use the lab targets below and measure the actual Lighthouse scores separately. Only LCP, CLS and INP are Core Web Vitals. Report field results separately from lab runs.

| Metric | 95+ Lighthouse Target | Comparison threshold | Mandatory Engineering Levers |
|---|---|---|---|
| **FCP** (10%) | `<= 1.2s` | `<= 1.8s` | Minimal critical CSS (`<= 20 kB` SPA / `<= 50 kB` App Router), zero blocking third-party scripts, self-hosted preloaded fonts. |
| **Speed Index** (10%) | `<= 2.4s` | `<= 3.4s` | Server-rendered hero HTML; never gate first paint behind splash loaders or client hydration. |
| **LCP** (25%) | `<= 1.8s` | `<= 2.5s` | LCP element painted immediately in initial HTML, `fetchpriority="high"` with accurate `sizes`, AVIF/WebP `<= 150 KB` mobile, `<= 2` font families / `<= 4` files. |
| **TBT** (30%) | `<= 100ms` | `<= 200ms` | Zero main-thread tasks `> 50ms` during boot; leaf-only client hydration; mount 3D on intersection and defer noncritical work; `contain: layout style` on complex isolated regions. |
| **CLS** (25%) | `<= 0.02` | `<= 0.10` | Explicit media dimensions, metric-matched font fallbacks, exact skeleton height parity, zero top-injected banners, restricted DOM animations. |
| **INP** (field) | `<= 100ms` | `<= 200ms` | Event handlers `< 50ms`, non-urgent updates in `startTransition`, virtualize lists `> 100` rows, debounce filters `150ms`, offload heavy math to Web Workers. |

## 7. Reflow and focus checks

- At 320 CSS px (1280 at 400% zoom), verify no page-wide horizontal scroll. Keep tables and code locally scrollable.
- At 200% text size, check the longest heading, navigation and form errors for clipping or lost actions.
- Tab forward and backward with sticky bars visible. Require a visible skip link on first Tab, Enter moving focus to main, and no focused control obscured. Check the focused skip link at 44×44 CSS px.
