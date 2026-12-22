# Web Craft Master

An AI agent skill for building art-directed, non-template websites that still score well on performance and accessibility. It gives the agent a build order, visual rules, motion and WebGL budgets, and scripts that check the result.

Works with any tool that supports the open **Agent Skills** format (a folder with a `SKILL.md`): Claude, Claude Code, Gemini CLI, Google Antigravity, OpenAI Codex and more.

## What it does

- Requires a `Design.md` contract and a data schema before any UI code.
- Bans common template looks (neon lime on black, purple-blue gradients, identical 3-card grids, hype copy).
- Sets measurable limits: OKLCH color tokens, fluid type, 44px touch targets, motion budgets, mobile WebGL caps.
- Covers four stacks: Next.js App Router, Vite + React, Astro Islands, and vanilla HTML/CSS/ES modules.
- Ships four checker scripts for static audit, bundle budget, image generation and viewport checks.

## Pick your tool

| I use... | Jump to |
|---|---|
| Claude (claude.ai website, desktop or mobile app) | [Claude app](#1-claude-app-normal-claude-users) |
| Claude Code (terminal) | [Claude Code](#2-claude-code) |
| Gemini CLI | [Gemini CLI](#3-gemini-cli) |
| Google Antigravity | [Antigravity](#4-google-antigravity) |
| ChatGPT or Codex | [ChatGPT and Codex](#5-chatgpt-and-codex) |
| Cursor, OpenCode or another agent | [Any other agent](#6-any-other-agent-one-command) |

You need two things for most methods: **Git** and **Node.js 18+**. Check with `git --version` and `node --version`.

---

## 1. Claude app (normal Claude users)

No terminal needed. Works on the Claude website and desktop app. Skills you turn on also work in the Claude mobile app.

1. Download **`web-craft-master-skill.zip`** from the [Releases page](https://github.com/ambar-py-404/web-craft-master/releases). Do not extract it.
2. Open **Settings, Capabilities** and make sure **Code execution and file creation** is on. Skills do not run without it.
3. Go to **Customize, Skills** (or open `claude.ai/customize/skills`).
4. Click **+**, then **Create skill**, then **Upload a skill**, and choose the zip.
5. Turn the `web-craft-master` switch on.

If your sidebar shows **Plugins** instead of Customize: open `claude.ai/plugins`, click **Add**, then **Upload plugin**, and choose the same zip.

On Team or Enterprise plans an organization owner may need to enable Skills first (Organization settings, Skills).

**Making the zip yourself:** the folder `web-craft-master` itself must be at the top level of the zip, not only its contents.

- Windows: right-click the `web-craft-master` folder, then Send to, Compressed (zipped) folder.
- Mac or Linux: `zip -r web-craft-master-skill.zip web-craft-master`

Do not use GitHub's green "Download ZIP" button for this. That zip has an extra outer folder and the upload will not work.

## 2. Claude Code

**Option A: one command**

```bash
npx skills add ambar-py-404/web-craft-master -g -a claude-code -y
```

**Option B: manual copy (macOS and Linux)**

```bash
git clone https://github.com/ambar-py-404/web-craft-master.git
mkdir -p ~/.claude/skills
cp -r web-craft-master/web-craft-master ~/.claude/skills/
```

**Option B: manual copy (Windows PowerShell)**

```powershell
git clone https://github.com/ambar-py-404/web-craft-master.git
New-Item -ItemType Directory -Force "$HOME\.claude\skills" | Out-Null
Copy-Item -Recurse web-craft-master\web-craft-master "$HOME\.claude\skills\"
```

**Only for one project:** copy into `.claude/skills/` inside that project instead of your home folder.

Restart Claude Code, then run `/skills` to confirm `web-craft-master` is listed.

If you already turned the skill on in the Claude app with the same account, Claude Code can sync it automatically (recent Claude Code versions).

## 3. Gemini CLI

**Option A: built-in installer**

```bash
gemini skills install https://github.com/ambar-py-404/web-craft-master.git --path web-craft-master
```

Gemini may ask you to confirm the install. Say yes.

**Option B: manual copy (macOS and Linux)**

```bash
git clone https://github.com/ambar-py-404/web-craft-master.git
mkdir -p ~/.gemini/skills
cp -r web-craft-master/web-craft-master ~/.gemini/skills/
```

**Option B: manual copy (Windows PowerShell)**

```powershell
git clone https://github.com/ambar-py-404/web-craft-master.git
New-Item -ItemType Directory -Force "$HOME\.gemini\skills" | Out-Null
Copy-Item -Recurse web-craft-master\web-craft-master "$HOME\.gemini\skills\"
```

For one project only, add `--scope workspace` to Option A, or copy into `.gemini/skills/` in that project.

Inside Gemini CLI run `/skills reload`, then `/skills list` to check it appears. Disable or enable it with `/skills disable web-craft-master` and `/skills enable web-craft-master`.

## 4. Google Antigravity

Antigravity reads the same skill folders. Pick one scope.

**For one project (recommended):** copy the folder into the project root.

```bash
git clone https://github.com/ambar-py-404/web-craft-master.git
mkdir -p .agents/skills
cp -r web-craft-master/web-craft-master .agents/skills/
```

Result: `<your-project>/.agents/skills/web-craft-master/SKILL.md`. Older setups use `.agent/skills/` (singular), which Antigravity still reads.

**For all projects (global):**

```bash
mkdir -p ~/.gemini/config/skills
cp -r web-craft-master/web-craft-master ~/.gemini/config/skills/
```

Older Antigravity versions use `~/.gemini/antigravity/skills/` instead. Windows PowerShell:

```powershell
New-Item -ItemType Directory -Force "$HOME\.gemini\config\skills" | Out-Null
Copy-Item -Recurse web-craft-master\web-craft-master "$HOME\.gemini\config\skills\"
```

**One command alternative (project scope):**

```bash
npx skills add ambar-py-404/web-craft-master -a antigravity
```

Restart Antigravity and open the Customizations menu in the agent side panel to see active skills. You can also type `/web-craft-master` in the message box to call it directly. Paths can change between versions, so if it does not appear, check Google's [Antigravity skills docs](https://antigravity.google/docs/skills).

## 5. ChatGPT and Codex

**Codex (CLI, IDE extension or the Codex tab in the ChatGPT desktop app)**

Option A: ask Codex's built-in installer. Type this in Codex:

```text
$skill-installer install the skill at https://github.com/ambar-py-404/web-craft-master (folder: web-craft-master)
```

Option B: manual copy.

```bash
git clone https://github.com/ambar-py-404/web-craft-master.git
mkdir -p ~/.agents/skills
cp -r web-craft-master/web-craft-master ~/.agents/skills/
```

Windows PowerShell:

```powershell
New-Item -ItemType Directory -Force "$HOME\.agents\skills" | Out-Null
Copy-Item -Recurse web-craft-master\web-craft-master "$HOME\.agents\skills\"
```

For one project only, copy into `.agents/skills/` in that repository. Restart Codex if it does not show up. Run `/skills` or type `$web-craft-master` to use it.

**ChatGPT website or mobile chat:** standalone skills do not run there. Skills work in the ChatGPT desktop app and Codex. In normal ChatGPT chat they only work when packaged inside a plugin. If you only have web ChatGPT, use Codex or one of the other tools above.

## 6. Any other agent (one command)

```bash
npx skills add ambar-py-404/web-craft-master
```

This detects installed agents (Claude Code, Codex, Gemini CLI, Cursor, OpenCode and others) and asks where to install. Useful flags:

| Flag | Meaning |
|---|---|
| `-g` | Install for your user (all projects) instead of the current project |
| `-a <agent>` | Pick one agent, for example `-a claude-code` |
| `-y` | Skip the questions |

Update later with `npx skills update`.

---

## Check that it works

Open a new chat or session and type:

```text
Build a portfolio landing page for a photographer.
```

If the skill loaded, the agent will not jump straight into code. It will first ask for missing content and write a `Design.md` contract. If it ignores the skill, say it directly: `Use the web-craft-master skill`.

## Scripts (optional)

The skill includes helper scripts. Run them from your project root. Replace `<skill-path>` with where you installed it, for example `~/.claude/skills/web-craft-master`.

| Script | Purpose | Needs |
|---|---|---|
| `scripts/audit-static.sh` | Source checks: viewport units, image sizes, dead links, hard-coded colors, index keys, z-index, focus styles | bash, ripgrep with PCRE2 |
| `scripts/budget.mjs` | Gzip bundle budget per stack tier | Node 18+ and a production build |
| `scripts/images.mjs` | Generates AVIF and WebP with correct rotation | Node and `sharp` |
| `scripts/viewport-audit.spec.ts` | Overflow check at 5 widths, touch-target check at 375px | `@playwright/test` and a running site |

```bash
bash <skill-path>/scripts/audit-static.sh src
node <skill-path>/scripts/budget.mjs dist spa
AUDIT_URL=http://localhost:3000 npx playwright test <skill-path>/scripts/viewport-audit.spec.ts
```

In the Claude app, scripts run inside Claude's own sandbox, so tools like Playwright may be unavailable there. For the full audit, use Claude Code, Codex or Gemini CLI on your own machine.

## Update and uninstall

- **Claude app:** Customize, Skills, open the skill, then delete (the `...` menu). Upload the new zip to update.
- **Manual installs:** delete the `web-craft-master` folder from the skills directory you used, or run `git pull` in your clone and copy the folder again.
- **npx skills:** `npx skills update` to update. Remove the installed folder to uninstall.
- **Gemini CLI:** `gemini skills uninstall web-craft-master`

## Troubleshooting

| Problem | Fix |
|---|---|
| Upload fails in the Claude app | Zip must contain the `web-craft-master` folder at top level, with `SKILL.md` inside it. Folder name must match the `name:` in `SKILL.md`. |
| Skills section missing in Claude | Turn on Code execution and file creation in Settings, Capabilities. |
| Skill installed but never triggers | Restart the tool, then ask: `Use the web-craft-master skill`. |
| Gemini or Codex does not list it | Run `/skills reload` (Gemini) or restart Codex. Check the path has `web-craft-master/SKILL.md`, not an extra folder level. |
| Antigravity does not show it | Try the project path `.agents/skills/`. Global paths differ between versions. |
| `audit-static.sh` says ripgrep PCRE2 missing | Install a ripgrep build with PCRE2 support. |
| Windows: `bash` not found | Use Git Bash or WSL for the shell script. |

Note: tool menus and folder paths change as these products update. If a step does not match what you see, check that tool's own skills documentation.

## Known limits

- The static checks are regex heuristics. They miss computed classes and complex templates, so review those by hand.
- The scripts were tested on small fixture projects. A full Lighthouse, axe and real-device run on a finished site has not been done.
- The "95+ Lighthouse" figure is a target, not a measured guarantee.

## Repository layout

```text
web-craft-master/
├── SKILL.md          entry point the agent loads
├── README.md
├── references/       10 modules loaded on demand
└── scripts/          audit and build helpers
```

## License

MIT. See [LICENSE](LICENSE).
