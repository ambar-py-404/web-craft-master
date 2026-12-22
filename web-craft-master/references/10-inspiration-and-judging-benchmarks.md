# 10 · Judging Criteria & Curated Inspiration Benchmarks

Use this module for architectural audits and structural inspiration—**never** copy layouts, copy, brand marks, or assets verbatim.

---

## 1. Pass/fail craft review

| Dimension | Evidence required | Review criteria | What Loses Points Immediately |
|---|---|---|---|
| **Design** | Compare both endpoint screenshots to the agreed grid and type scale. | Cohesive art direction, disciplined typography scale, tight display kerning, intentional negative space, unified imagery treatment, restrained palette. | Template gradients, glow blobs, mismatched icon styles, uniform card grids, loose default heading tracking. |
| **Usability** | Record R1/R2, keyboard walkthrough and four Lighthouse scores. | `375px` mobile polish, 3-second navigation clarity, `44px` touch targets, crisp keyboard focus, `prefers-reduced-motion`, 95+ Lighthouse mobile (`FCP <= 1.2s`, `LCP <= 1.8s`, `TBT <= 100ms`, `CLS <= 0.02`). | Scroll-jacking, unskippable preloaders, horizontal mobile overflow, laggy WebGL on mid-range Android, invisible focus states. |
| **Creativity** | Show one signature interaction and its reduced-motion fallback. | One memorable concept metaphor translated into a signature interaction, tactile transition, or purposeful spatial reveal. | Random stacked animations without narrative reason; gimmicks that obscure navigation or copy. |
| **Content** | Trace each claim and image to a supplied source or label it as a sample. | Direct human voice, real project case studies, sharp editorial photography/screenshots, concise information hierarchy. | Lorem ipsum, generic template slogans, invented vanity stats, low-res placeholder images. |

### Six Technical Developer Audit Areas
1. **Semantics & SEO:** Clean landmarks, single `h1`, structured metadata, unique titles/descriptions, OpenGraph tags, crawlable HTML.
2. **Animations & Transitions:** 60fps property-limited motion, unified easing language, clean route continuity, reduced-motion respect.
3. **Accessibility:** `>= 4.5:1` text contrast, visible keyboard focus, modal focus trapping + `inert`, semantic ARIA, `>= 44px` standalone hit areas.
4. **Web Performance Optimization (WPO):** Lean initial JS/CSS budgets, AVIF/WebP priority LCP media, self-hosted/subset fonts, lazy-loaded WebGL.
5. **Responsive Integrity:** Fluid `375px` to `1440px+` adaptation, `svh`/`dvh` viewport safety, native touch scrolling on mobile.
6. **Markup & Metadata:** Valid HTML nesting, zero console/CSP/hydration errors, custom favicon/404, strict security headers.

---

## 2. Curated Inspiration Directories (Study Craft, Never Copy)

| Reference Source | What to Study Here |
|---|---|
| `https://www.awwwards.com/websites/portfolio/` | Editorial developer/designer portfolios, split-pane project indexes, tactile typography tension, live telemetry bars, and restrained micro-interactions. |
| `https://www.awwwards.com/websites/sites_of_the_day/` | Daily high-craft benchmarks for narrative scroll pacing, grid breaking, View Transitions, and lightweight spatial storytelling. |
| `https://godly.website/` | Minimalist high-contrast dark/light layouts, bold typographic hierarchy, negative space control, and clean product showcases. |
| `https://www.siteinspire.com/` | Architectural, cultural, and editorial grid variety—especially asymmetric multi-column systems and print-inspired restraint. |
| `https://www.land-book.com/` | Clear commercial landing-page framing, conversion hierarchy, and readable section rhythm without template bloat. |

---

## 3. Five-Step Inspiration Workflow

1. For a new direction, **collect 10–15 references** matching the project's domain mood before touching code.
2. **Extract one structural mechanic** per reference (e.g., *"this site's sticky left bio + right project index works cleanly"*)—never copy the whole composition.
3. **Plug in real user content first** (real bio, real projects, real screenshots) so the grid bends around actual content instead of fake text.
4. **Lock negative constraints in `Design.md`** (explicit banned fonts, banned palettes, banned hero/card patterns).
5. **Iterate the final 10% manually**—check optical alignment, headline line breaks at `375px` and `1440px`, kerning, copy tightness, and real-device scroll smoothness.

## Art-direction review before sign-off

1. Place two hero sketches side by side at 375px and 1440px using the actual headline, image and primary action. Choose the composition that makes the subject and next action easiest to identify. Record the reason in Design.md.
2. Capture the chosen page with motion disabled. Check the crop around the subject, heading line breaks and the reading order from hero to first proof of work. Correct the first point where someone loses the thread.
3. Run the signature interaction by keyboard and touch. Compare its resting, active and reduced-motion views. Confirm the same project, caption and destination remain accessible in all three.
