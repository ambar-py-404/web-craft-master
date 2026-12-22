# 09 · Pre-Build `Design.md` Contract Template

Complete **every** blank before writing component code. Record N/A with a reason for unused features and identify any sample content after the single intake request. Use measured token ratios and layout plans here, then verify the rendered UI before release.

*Tip: If a companion Creative Catalog skill (color systems, motion blueprints, typography systems, and layout blueprints) is active, select one cohesive matched set from it to populate Sections 2–5 cleanly.*

```md
# Design.md

## 1. Concept
- Product in one sentence: ______
- Audience and primary task: ______
- Physical or editorial metaphor (object, place, or medium—not an adjective): ______
- Three rules this metaphor dictates (material, rhythm, behavior): ______ / ______ / ______
- Three clichés this build explicitly refuses: ______ / ______ / ______
- Approved style-ban exceptions (explicit user or brand requirement, quote the source; only G5c is gate-waivable): none / ______
- Single signature moment a visitor remembers: ______

## 2. Color System (OKLCH, 60-30-10, 6 Roles, 1 Accent Hue)
| Role | Light (`:root`) | Dark (`[data-theme="dark"]`) | Purpose |
|---|---|---|---|
| `--bg` (60%) | oklch(__ __ __) | oklch(__ __ __) | Page canvas |
| `--surface` (30%) | oklch(__ __ __) | oklch(__ __ __) | Raised containers |
| `--fg` | oklch(__ __ __) | oklch(__ __ __) | Primary text |
| `--fg-muted` | oklch(__ __ __) | oklch(__ __ __) | Secondary text & meta |
| `--accent` (<=10%) | oklch(__ __ __) | oklch(__ __ __) | ______ only |
| `--accent-fg` | oklch(__ __ __) | oklch(__ __ __) | Text on accent |

- Verified WCAG contrast per theme: `fg` on `surface` __:1, `fg` on `bg` __:1, `fg-muted` on `bg` __:1, `fg-muted` on `surface` __:1, `accent-fg` on `accent` __:1 (each >= 4.5:1)
- Accent restricted to (max 3 element types): ______
- Theme boot method (CSP-safe): `/theme-init.js` / per-request `nonce` / `sha256` hash
- Gradients: none / ______ (single approved spec with stops)

## 3. Typography (≤2 families, ≤4 files total)
- Display face: ______ (weights __), loading method: ______
- Body face: ______ (weights __)
- Mono metadata face: ______ / none
- Fluid scale: display `clamp(__, __, __)`, h2 `clamp(__, __, __)`, h3 `clamp(__, __, __)`, body `clamp(__, __, __)`
- Tracking: display __em, h2 __em, uppercase labels __em
- Line height: display __, body __
- Case & numeral rules: ______ (`tabular-nums` applied to ______)

## 4. Grid, Spacing & Elevation
- Columns: `4` below `768px`, `12` at `768px+`
- Margin: `clamp(__, __, __)` · Gutter: `clamp(__, __, __)`
- Vertical spacing tokens (no adjacent repeats): S __ / M __ / L __
- Corner radius scale (layout containers): `0` / `2px` / `6px` (pills reserved for tags/avatars/tactile controls)
- Surface separation device: lightness step of __ / 1px border at __% of `fg` / spacing
- Floating shadow token (popovers/dialogs only): ______
- Hero composition: `h1` on columns __ to __; supporting copy on columns __ to __
- Section archetypes in order (zero adjacent repeats): ______ > ______ > ______ > ______ > ______

## 5. Motion Language
- Signature anchor: ______ (location: ______, duration: __ms, easing: ______)
- LCP element (never hidden or split): ______
- Micro-interactions: __ms (`100–160ms`), `cubic-bezier(__, __, __, __)`
- Scroll reveals: mechanism ______, __ms (`500–800ms`), stagger __ms, cap __ per page
- Smooth scroll: Lenis (`lerp` __, fine-pointer only) / native
- Pinned / sticky horizontal showcase: none / ______ (mobile collapses to vertical stack)
- Route transitions: none / View Transitions (__ms `<= 300ms`, <= 5 named elements: ______)
- Reduced-motion fallback: ______

## 6. Lightweight 3D / WebGL
- Enabled: yes / no · Narrative role: ______
- Asset budget: ______ (`.glb` <= __ MB, <= __ triangles, KTX2 textures <= __px)
- Lighting: baked / prefiltered HDRI / lights within 04 §3 caps
- Static poster fallback: ______ (aspect ratio __)

## 7. Real Assets & Copy Voice
- Visual treatment (grain, crop ratios, lighting mood): ______
- Aspect ratios used (max 3): __ / __ / __
- Media formats: AVIF + WebP fallback; mobile LCP image <= 150 KB (`LCP <= 1.8s` target)
- Icon set: ______ (stroke __px, verified exports only)
- Voice in three words: ______ / ______ / ______
- Headline cap: <= __ words · Banned buzzwords: elevate, unlock, seamless, supercharge, reimagine, ______
- Action labels (verb + object): ______, ______

## 8. Pre-Build Sign-Off
- [ ] Every field completed (zero placeholders)
- [ ] Contrast verified in both light and dark modes
- [ ] Hero and grid planned for `375px` and `1440px`
- [ ] Exactly one signature motion defined; LCP element never pre-hidden
- [ ] No two adjacent sections share an archetype or spacing token
```
