# 02 · Visual Taste, Grid Engineering & Anti-Cliché Laws

Test viewports: `375`, `390`, `768`, `1024`, and `1440` px wide. **MUST** rules block release until verified.

---

## 1. Grid, Rhythm & Asymmetric Composition

| Rule | Hard Constraint | Verification Check |
|---|---|---|
| Base grid | `4` columns below `768px`; `12` columns at `768px` and above. Every section sits on this grid. | No section relies solely on `mx-auto max-w-*` as its layout system. |
| Margins & gutters | `--margin: clamp(1rem, 4vw, 3rem)`; `--gutter: clamp(0.75rem, 1.6vw, 1.5rem)`. | At `375px`, usable content width is `343px`. |
| Hero architecture | Start-aligned `h1` spanning `8` to `10` of `12` columns. Supporting copy sits in a distinct column group (e.g., columns `10–12`), aligned to block end. | Hero contains zero `text-center`; at most `1` primary button plus `1` text link. |
| Asymmetry | Multi-column rows use unequal spans (`7/5`, `8/4`, `5/4/3`). Equal splits (`6/6`, `4/4/4`) appear at most once per page. | Count equal-span rows: `<= 1`. |
| Intentional negative space | At `1024px` and up, at least `2` sections leave `3` or more adjacent columns empty. | Inspect `col-start` offsets and open grid tracks. |
| Section vertical rhythm | Section `padding-block` draws from `3` tokens with zero adjacent repeats: `--space-s: clamp(3rem, 6vw, 5rem)`, `--space-m: clamp(4.5rem, 10vw, 8rem)`, `--space-l: clamp(6rem, 14vw, 12rem)`. | No repeated literal `py-24` across consecutive sections. |
| Section archetypes | Assign one archetype per section (`statement`, `index list`, `split media`, `data strip`, `quote`, `gallery`). Never repeat an archetype back-to-back. | List section archetypes in page order. |
| Mobile tension (`375px`) | Keep secondary text indented (`col-start-2 col-span-3`) rather than collapsing everything into a centered stack. | Inspect `375px` capture. |
| Card grids | Identical 3-card rows (icon badge + title + paragraph) are banned. Use numbered index lists, split showcases, or unequal tiles. | Zero uniform `grid-cols-3` repeating identical card shells. |

### Reference Hero & Index List Structure

```tsx
<section className="grid min-h-svh grid-cols-4 content-end gap-x-(--gutter) px-(--margin) pb-(--space-s) md:grid-cols-12">
  <p className="min-w-0 col-span-4 font-mono text-xs uppercase tracking-[0.08em] text-muted-foreground md:col-span-3">
    01 / Studio
  </p>
  <h1 className="min-w-0 col-span-4 text-display text-balance md:col-span-9">Headline of six words or fewer</h1>
  <p className="min-w-0 col-span-3 col-start-2 max-w-[34ch] text-muted-foreground md:col-span-3 md:col-start-10">
    One grounded sentence explaining the actual work.
  </p>
</section>
```

```tsx
<ul className="border-t border-border">
  {items.map((item, i) => (
    <li key={item.id} className="grid grid-cols-4 gap-x-(--gutter) border-b border-border py-6 md:grid-cols-12 md:py-8">
      <span className="min-w-0 col-span-1 font-mono text-xs tabular-nums text-muted-foreground">
        {String(i + 1).padStart(2, "0")}
      </span>
      <h3 className="min-w-0 col-span-3 text-h3 md:col-span-4">{item.title}</h3>
      <p className="min-w-0 col-span-3 col-start-2 text-muted-foreground md:col-span-5 md:col-start-8">{item.body}</p>
    </li>
  ))}
</ul>
```

---

## 2. Surface Elevation & Chrome Discipline

- **MUST** separate every surface using **exactly one** device: an OKLCH lightness step, a `1px` hairline border, or generous spacing. Never stack border + drop shadow + tinted background on the same container.
- **MUST** express elevation as an OKLCH lightness step of `0.02` to `0.04` per level (raised surfaces step lighter in both light and dark modes).
- Restrict `box-shadow` strictly to floating overlays (`popover`, `menu`, `dialog`, `toast`) using one token: `--shadow-float: 0 8px 24px oklch(0.16 0.01 60 / 0.12)`.
- **Banned chrome:** Colored neon glows, `blur-2xl`/`blur-3xl` floating blobs, gradient text, and `backdrop-blur` glassmorphism on anything other than a sticky navigation bar.
- **Corner radius scale:** Layout containers and cards use strictly `0`, `2px`, or `6px` (`rounded-xl` and larger are banned on layout cards). `rounded-full` is reserved strictly for tags, avatars, and dedicated tactile pill controls (magnetic buttons and switches).
- **Hairline borders:** `1px solid var(--border)`.

---

## 3. The `375px` Mobile Contract

- **MUST** satisfy `document.documentElement.scrollWidth <= window.innerWidth` at all `5` test viewports.
- Every flex and grid child containing text or media receives `min-w-0` (`min-width: 0`).
- No fixed layout container width above `343px`; no arbitrary `w-[...px]` on structural wrappers.
- Media sets `max-width: 100%; height: auto` plus an explicit `aspect-ratio` or `width`/`height`.
- Wide tables and code blocks scroll inside a dedicated `overflow-x-auto` wrapper.

---

## 4. Twelve Template Giveaways & Exact Fixes

| # | Generic Template Giveaway | Required Engineering Fix |
|---|---|---|
| 1 | Centered hero: pill badge, gradient headline, subtitle, two centered buttons. | Use the start-aligned 9-column `h1` layout. Delete the pill badge. Keep at most 1 button and 1 text link. |
| 2 | Three identical feature cards with icons inside tinted rounded squares. | Replace with the numbered index list or asymmetric `7/5` tiles. |
| 3 | Purple-to-blue gradients and blurred background glow orbs. | Remove all `bg-gradient-*`, `from-*`, `to-*`, `blur-3xl`. Use flat semantic `bg-background` and one accent. |
| 4 | Pure black `#000000` + neon lime `#c9f24e`, or cliché cream `#f5f0e8` + bright orange `#ff6b35`. | Shift base neutrals off pure black/white (`5%` tone shift) and pick one unexpected, grounded accent hue. |
| 5 | Cream background + oversized serif headline + one slanted/italic accent word autopilot layout. | Anchor visual direction to a physical/editorial metaphor in `Design.md` before styling; vary grid, contrast, and type tension. |
| 6 | `rounded-2xl border shadow-lg bg-white/5` stacked on every box. | Enforce one separation device per surface, radius `<= 6px`, and floating-only shadows. |
| 7 | Repeating eyebrow + centered `h2` + subtitle + grid at `py-24` in every section. | Apply the section archetype rule and 3 alternating spacing tokens; drop eyebrows on at least half of all sections. |
| 8 | Emojis or decorative icons used as bullet/content markers. | Use monospaced `01`, `02` with `tabular-nums`, or no marker. Reserve icons for interactive controls. |
| 9 | Hype copy (*"Elevate"*, *"Unlock"*, *"Seamless"*, *"Supercharge"*, *"Reimagine"*, *"Crafting immersive digital experiences"*, *"Where design meets technology"*) and fake stats (*"10k+ users"*, *"99.9%"*). | Delete banned buzzwords. Write direct first-person copy backed by real numbers or omit the metric entirely. |
| 10 | Uniform `translateY(20px)` fade-up on every block at the same speed. | Use one signature motion anchor per page; limit secondary reveals to `<= 6` per page (`clip-path` mask or short `<= 24px` offset). |
| 11 | Large display headings left at default tracking and `leading-normal` with orphaned single-word lines. | Apply tight size-based tracking (reference 03 §2), tight display leading (`0.92–1.0`), and `text-wrap: balance`. |
| 12 | `hover:scale-105 transition-all` on cards and buttons. | Name exact properties (`transition-opacity duration-150`). Cards never scale; inner media zooms at most `1.03`. |

---

## 5. Human Copywriting & Real Content Discipline

- **Content before chrome:** Structure sections around real project titles, real screenshots, real dates, and real deliverables—never lorem ipsum or abstract placeholder boxes.
- **Direct voice:** Write in first person (*"I build fast, resilient web interfaces"*) rather than vague corporate *"We craft..."* copy.
- **Specificity & grit:** Prefer concrete facts (*"42ms median response"*, *"3 shipping builds this year"*) and crisp 3-word labels over 3-sentence marketing filler.
- **Unified visual imagery:** Give photographs and project previews one cohesive treatment (matching crop ratios, subtle grain, or tonal grading) in AVIF/WebP formats.

---

## 6. Tactile Custom Controls (Zero Glow Slop)

When crafting bespoke HTML/CSS/Tailwind micro-controls (buttons, switches, checkboxes, inputs, loaders):

- Build crisp mechanical feedback using 1px borders, high-contrast ink fills, subtle press compression (`active:[transform:scale(.98)]`), and clean focus rings.
- Keep button hierarchy distinct (1 primary solid ink action, secondary hairline outline, tertiary underlined text link)—never spam uniform pill buttons everywhere.
- Avoid neon box-shadow halos, spinning rainbow conic borders, or over-animated pulsing badges.

---

## 7. Visual Cleanup Order & RTL Readiness

When polishing or refactoring an existing interface, fix layers in this exact order so upstream decisions stabilize downstream details:
**Direction and content → grid and spacing → typography → color tokens → motion → surface, icon and media polish.**

For internationalization and Right-to-Left (`dir="rtl"`) readiness:
- Use CSS logical properties (`margin-inline`, `padding-inline`, `inset-inline-start`, `inset-inline-end`, `border-inline-start`, `text-align: start`) instead of physical `left`/`right` properties.
- Mirror directional icons (arrows, chevrons, progress reveals) cleanly under `[dir="rtl"]` while keeping clocks, checkmarks, media playback controls, and brand marks unflipped.
