# 03 · Typography Systems & OKLCH Color Architecture

## 1. Font Selection & Pairing Rules

- **MUST** restrict each project to at most **2** font families (one display + one body, OR one versatile family + one monospace for metadata) and at most **4** font files total.
- **Banned as display faces:** `Inter`, `Roboto`, `Open Sans`, `Poppins`, `Montserrat`, `system-ui` (except deliberate utilitarian zero-font builds).
- **Banned autopilot pairs:** `Inter` + italicized `Instrument Serif`, and `Playfair Display` + `Inter`.
- **Intentional contrast:** Display and body faces must diverge along at least one clear axis—width, optical size, serif/sans structure, or a weight jump of `>= 300`.
- **Strong technical/editorial alternatives:** Pair characterful grotesques/sans (e.g., Satoshi, General Sans, Geist, Space Grotesk, Neue Montreal equivalents) with crisp monospaced metadata (Commit Mono, JetBrains Mono, Berkeley Mono) or high-character editorial serifs.
- **Scale tension:** Display-to-body size ratio must be at least `6:1` at `1440px` and at least `2.75:1` at `375px`.

---

## 2. Fluid `clamp()` Type Scale

Every typography `clamp()` value **MUST** include a `rem` intercept so browser text zoom scales cleanly for accessibility.

Formula for any custom step from `375px` to `1440px`:
- `slope = (maxPx - minPx) / (1440 - 375)`
- `interceptRem = (minPx - slope * 375) / 16`
- Result: `clamp(<minRem>, <interceptRem> + <slope * 100>vw, <maxRem>)`

```css
@theme inline {
  --text-display: clamp(2.75rem, 1.078rem + 7.136vw, 7.5rem);   /* 44px to 120px */
  --text-display--line-height: 0.95;
  --text-display--letter-spacing: -0.04em;

  --text-h2: clamp(2rem, 1.296rem + 3.005vw, 4rem);             /* 32px to 64px */
  --text-h2--line-height: 1.05;
  --text-h2--letter-spacing: -0.03em;

  --text-h3: clamp(1.375rem, 1.155rem + 0.939vw, 2rem);         /* 22px to 32px */
  --text-h3--line-height: 1.2;
  --text-h3--letter-spacing: -0.015em;

  --text-body: clamp(1rem, 0.956rem + 0.188vw, 1.125rem);       /* 16px to 18px */
  --text-body--line-height: 1.55;
}
```

Treat tracking tokens as defaults. Override them at each rendered size band below.

### Precision Typography Metrics

| Property | Hard Constraint |
|---|---|
| Tracking by size | `>= 72px`: `-0.04em` to `-0.06em`; `48–71px`: `-0.03em`; `32–47px`: `-0.02em`; `24–31px`: `-0.015em`; Body: `0`; Uppercase `<= 12px`: `+0.06em` to `+0.08em`. |
| Line height | Display: `0.92–1.0`; `h2`: `1.05–1.1`; `h3`: `1.2`; Body: `1.5–1.6`. |
| Line measure | Body: `max-width: 60ch` to `68ch`; Captions / support copy: `34ch` to `40ch`. |
| Wrapping | Headings: `text-wrap: balance`; Paragraphs: `text-wrap: pretty`. |
| Minimum sizes | Body `>= 16px`; Metadata `>= 12px`. Nothing smaller. |
| `375px` headline safety | `<= 4` lines; longest unbreakable word `<= 14` characters at `44px`; set `overflow-wrap: break-word; hyphens: auto`. |
| Numerals | Apply `font-variant-numeric: tabular-nums` on timers, counters, prices, telemetry, and table columns. |

### Optical Alignment & Fallback Metric Matching

```css
.text-display {
  margin-inline-start: -0.045em;
  font-kerning: normal;
  font-optical-sizing: auto;
}

@supports (text-box: trim-both cap alphabetic) {
  h1, h2, h3 {
    text-box: trim-both cap alphabetic;
  }
}

.icon {
  inline-size: 1em;
  block-size: 1em;
  flex: none;
}
```

- Space icons from text using `gap` on an `align-items: center` flex parent—never ad-hoc horizontal margins.
- Align adjacent display text cap height to the top edge of neighboring imagery, not the loose line box.
- Prevent font-swap CLS with metric-matched fallback faces (compute `size-adjust = avgCharWidth(web) / avgCharWidth(fallback)` and scale `ascent-override`, `descent-override`, and `line-gap-override` accordingly):

```css
@font-face {
  font-family: "Display";
  src: url("../assets/fonts/display-var.woff2") format("woff2");
  font-weight: 300 800;
  font-style: normal;
  font-display: swap;
}

@font-face {
  font-family: "Display Fallback";
  src: local("Arial");
  size-adjust: 104%;
  ascent-override: 92%;
  descent-override: 24%;
  line-gap-override: 0%;
}

@theme {
  --font-display: "Display", "Display Fallback", ui-sans-serif, system-ui, sans-serif;
}
```

---

## 3. OKLCH 60-30-10 Color Token System

- **MUST** define all colors in `oklch()` CSS variables. Component files must contain zero raw hex codes, `rgb()`, `bg-white`, `text-black`, or Tailwind palette literals (`bg-indigo-500`, `text-zinc-400`).
- **60-30-10 distribution:** `60%` desaturated base canvas, `30%` structural surface elevation, `<= 10%` single unexpected accent hue.
- **No synthetic extremes:** Avoid pure `oklch(0 0 0)` (`#000`) and pure `oklch(1 0 0)` (`#fff`). Tint neutrals subtly with chroma `0.005–0.015` at the accent hue or its complement, keeping temperature consistent (all warm neutrals OR all cool neutrals).
- **Single accent discipline:** Let one unexpected accent (rust, muddy moss, raw ochre, petrol, terracotta, or crisp monochrome contrast) carry active states and primary CTAs without competing accents or unapproved gradients.
- **Unified dark mode selector:** Standardize theme switching on `[data-theme="dark"]` set on `<html>` before first paint (see `references/05-stack-adapters-and-conflicts.md` §3.5).
- **WCAG Contrast Gate (Measured, Not Guessed):**
  - Normal body & muted text: `>= 4.5:1` against both `--bg` and `--surface`.
  - Large text (`>= 24px` or `>= 18.66px` bold): `>= 3:1`.
  - Focus rings and UI control boundaries: `>= 3:1`.
  - An OKLCH lightness difference of `>= 0.45` is a rough drafting heuristic; always verify exact WCAG 2.x ratios in both themes.

```css
:root {
  --bg: oklch(0.965 0.008 85);
  --surface: oklch(0.985 0.006 85);
  --sunken: oklch(0.940 0.010 85);
  --fg: oklch(0.180 0.012 60);
  --fg-muted: oklch(0.450 0.012 60);
  --accent: oklch(0.520 0.190 32);
  --accent-fg: oklch(0.980 0.005 85);
  --border: oklch(from var(--fg) l c h / 0.14);
  --ring: var(--accent); /* use a contrasting contextual token on accent fills */
  color-scheme: light;
}

[data-theme="dark"] {
  --bg: oklch(0.160 0.010 60);
  --surface: oklch(0.200 0.012 60);
  --sunken: oklch(0.130 0.010 60);
  --fg: oklch(0.950 0.008 85);
  --fg-muted: oklch(0.720 0.010 85);
  --accent: oklch(0.720 0.160 45);
  --accent-fg: oklch(0.160 0.010 60);
  color-scheme: dark;
}

@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));

@theme inline {
  --color-background: var(--bg);
  --color-card: var(--surface);
  --color-muted: var(--sunken);
  --color-foreground: var(--fg);
  --color-muted-foreground: var(--fg-muted);
  --color-primary: var(--accent);
  --color-primary-foreground: var(--accent-fg);
  --color-border: var(--border);
  --color-ring: var(--ring);
}
```
