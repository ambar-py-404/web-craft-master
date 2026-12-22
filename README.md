# Web Craft Master

An AI agent skill for building art-directed, non-template websites that still score well on performance and accessibility. It gives the agent a build order, visual rules, motion and WebGL budgets, and scripts that check the result.

## What it does

- Requires a `Design.md` contract and a data schema before any UI code.
- Bans common template looks (neon lime on black, purple-blue gradients, identical 3-card grids, hype copy).
- Sets measurable limits: OKLCH color tokens, fluid type, 44px touch targets, motion budgets, mobile WebGL caps.
- Covers four stacks: Next.js App Router, Vite + React, Astro Islands, and vanilla HTML/CSS/ES modules.
- Ships four checker scripts (see below).

## Install

Copy the `web-craft-master/` folder into your agent's skills directory.

| Tool | Location |
|---|---|
| Claude Code (personal) | `~/.claude/skills/web-craft-master/` |
| Claude Code (project) | `.claude/skills/web-craft-master/` |
| Claude.ai | Zip the `web-craft-master/` folder and upload it under Settings, Capabilities, Skills |

```bash
git clone https://github.com/YOUR-USERNAME/web-craft-master.git
cp -r web-craft-master/web-craft-master ~/.claude/skills/
```

## Scripts

Run these from your project root. Paths assume the skill is installed as above.

| Script | Purpose | Needs |
|---|---|---|
| `scripts/audit-static.sh` | Static source checks (viewport units, image sizes, dead links, hard-coded colors, index keys, z-index, focus styles) | bash, ripgrep with PCRE2 |
| `scripts/budget.mjs` | Gzip bundle budget check per stack tier | Node 18+ and a production build |
| `scripts/images.mjs` | Generates AVIF/WebP with EXIF-safe rotation | Node, `sharp` |
| `scripts/viewport-audit.spec.ts` | Overflow check at 5 widths and touch-target check at 375px | `@playwright/test`, a running site |

```bash
bash ~/.claude/skills/web-craft-master/scripts/audit-static.sh src
node ~/.claude/skills/web-craft-master/scripts/budget.mjs dist spa
AUDIT_URL=http://localhost:3000 npx playwright test ~/.claude/skills/web-craft-master/scripts/viewport-audit.spec.ts
```

## Layout

```text
web-craft-master/
├── SKILL.md          entry point the agent loads
├── README.md
├── references/       10 modules loaded on demand
└── scripts/          audit and build helpers
```

## Known limits

- The static checks are regex heuristics. They miss computed classes and complex templates, so review those by hand.
- The scripts were tested on small fixture projects. A full Lighthouse, axe and real-device run on a finished site has not been done.
- The "95+ Lighthouse" figure is a target, not a measured guarantee.

## License

MIT. See [LICENSE](LICENSE).
