import { spawnSync } from "node:child_process";
import { readFile, realpath, stat } from "node:fs/promises";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { gzipSync } from "node:zlib";

const root = process.argv[2] ?? "dist";
const tier = process.argv[3] ?? "spa"; // "spa" (120kB/20kB) or "app-router" (180kB/50kB)
const args = process.argv.slice(4);
const entryArg = args.length && !args[0].startsWith("--") ? args.shift() : undefined;
let capture;
let base = "/";
while (args.length) {
  const [flag, value] = args.splice(0, 2);
  if (flag === "--html" && tier === "app-router" && value) capture = value;
  else if (flag === "--base" && tier === "spa" && /^\/(?!\/)[^?#\\]*$/.test(value ?? "")) {
    base = value.replace(/\/?$/, "/");
  } else {
    console.error("ERROR: Expected --base /prefix/ (spa) or --html response.html (app-router)");
    process.exit(2);
  }
}

function sitePath(url, dir) {
  if (!url.startsWith("/")) return resolve(dir, url);
  if (!url.startsWith(base)) throw new Error("Asset outside configured URL base " + base + ": " + url);
  return resolve(root, url.slice(base.length));
}

const LIMITS = {
  spa: { js: 120_000, css: 20_000 },
  "app-router": { js: 180_000, css: 50_000 },
};

const LIMIT = LIMITS[tier];
if (!Object.hasOwn(LIMITS, tier)) {
  console.error(`ERROR: Unknown tier "${tier}". Expected "spa" or "app-router".`);
  process.exit(2);
}

const total = { js: 0, css: 0 };
const errors = [];

let countedAssets = 0;

function stripQueryHash(url) {
  return url.split(/[?#]/)[0];
}

function isExternal(url) {
  return /^(https?:)?\/\//i.test(url) || url.startsWith("data:");
}

const measured = new Set();

// V8 parses static imports and re-exports without linking or executing the module.
// Keep the VM flag local to the parser subprocess.
function imports(source, label) {
  if (!/\b(?:import|export)\b/.test(source)) return [];
  const parser = `
    const mod = new (require("node:vm").SourceTextModule)(require("node:fs").readFileSync(0,"utf8"));
    const deps = mod.moduleRequests?.map(r => r.specifier) ?? mod.dependencySpecifiers;
    process.stdout.write(JSON.stringify(deps));
  `;
  const result = spawnSync(process.execPath, ["--experimental-vm-modules", "-e", parser],
    { input: source, encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
  if (result.status !== 0) throw new Error("Cannot parse static imports in " + label + ": " +
    (result.error?.message ?? result.stderr.slice(-500)));
  return JSON.parse(result.stdout);
}

async function localFile(base, file) {
  const rel = relative(await realpath(base), await realpath(file));
  if (isAbsolute(rel) || rel === ".." || rel.startsWith(".." + sep)) {
    throw new Error("Asset outside build directory: " + file);
  }
}

async function followImports(source, file) {
  for (const spec of imports(source, file)) {
    if (!/^(?:\.{1,2}\/|\/(?!\/))/.test(spec) || spec.includes("\\")) {
      throw new Error("Unresolved external or bare module " + spec + " in " + file);
    }
    const pathname = decodeURIComponent(stripQueryHash(spec));
    const path = sitePath(pathname, dirname(file));
    if (!(await fileExists(path))) throw new Error("Import " + spec + " in " + file + " does not resolve to " + path);
    await auditFile(path, "js", spec, true);
  }
}

async function fileExists(p) {
  try {
    return (await stat(p)).isFile();
  } catch {
    return false;
  }
}

const traversed = new Set();
async function auditFile(filePath, kind, label, module = false) {
  if (module && tier === "spa" && !traversed.has(filePath)) {
    await localFile(root, filePath);
    traversed.add(filePath);
    await followImports(await readFile(filePath, "utf8"), filePath);
  }
  if (measured.has(filePath)) return;
  measured.add(filePath);
  if (tier === "spa") await localFile(root, filePath);
  const buf = await readFile(filePath);
  if (!buf.length) errors.push(label + ": empty asset");
  const gz = gzipSync(buf).length;
  total[kind] += gz;
  countedAssets += 1;
  if (kind === "js" && buf.toString("utf8").includes("isWebGLRenderer")) {
    errors.push(`${label}: WebGL code leaked into the initial bundle graph`);
  }
}

async function auditNextAppRouter(nextDir) {
  const manifestPath = join(nextDir, "app-build-manifest.json");
  const buildManifestPath = join(nextDir, "build-manifest.json");
  // Rendered routes include layout assets and inline payloads.
  const route = entryArg ?? "/page";
  if (!/^\/(?:[^/]+\/)*page$/.test(route) || route.includes("..") || /[\\:]/.test(route)) {
    throw new Error("Expected an App Router entry such as /page or /about/page.");
  }
  const slug = route.slice(1, -4).replace(/\/$/, "");
  const html = capture ? resolve(capture) : join(nextDir, "server/app", (slug || "index") + ".html");
  if (capture && !(await fileExists(html))) throw new Error("Missing captured HTML: " + html);
  if (await fileExists(html)) {
    console.log("Using rendered route " + html);
    return auditHtmlEntry(resolve(nextDir), html, true);
  }
  const incomplete = () => new Error(
    "Cannot verify " + route + ": no " + html + " and incomplete app-build-manifest.json / build-manifest.json. " +
    "Shared chunks alone are insufficient. Run a fresh next build, verify the route, or capture production HTML " +
    "and append --html <response.html> for dynamic/Turbopack routes."
  );
  if (!(await fileExists(manifestPath)) || !(await fileExists(buildManifestPath))) throw incomplete();
  const { pages } = JSON.parse(await readFile(manifestPath, "utf8"));
  const bm = JSON.parse(await readFile(buildManifestPath, "utf8"));
  if (!Array.isArray(pages?.[route]) || !pages[route].some(p => /\.m?js$/.test(stripQueryHash(p))) ||
      !Array.isArray(bm.rootMainFiles) || !bm.rootMainFiles.some(p => /\.m?js$/.test(stripQueryHash(p))) ||
      !Array.isArray(pages["/layout"]) || !pages["/layout"].length) throw incomplete();
  const seen = new Set([...pages[route], ...bm.rootMainFiles]);
  for (const [key, files] of Object.entries(pages)) {
    if (key.endsWith("/layout") && route.startsWith(key.slice(0, -6))) {
      for (const rel of files) seen.add(rel);
    }
  }

  for (const rel of seen) {
    const clean = stripQueryHash(rel).replace(/^\//, "");
    const kind = clean.endsWith(".css") ? "css" : clean.endsWith(".js") || clean.endsWith(".mjs") ? "js" : null;
    if (!kind) continue;
    const full = resolve(nextDir, clean);
    if (!(await fileExists(full))) {
      errors.push(`Missing Next.js manifest asset: ${rel}`);
      continue;
    }
    await auditFile(full, kind, rel);
  }
}

async function auditHtmlEntry(baseRoot, htmlPath, next = false) {
  const html = (await readFile(htmlPath, "utf8")).replace(/<!--[\s\S]*?-->/g, "");
  if (!next && /<base\s[^>]*href\s*=/i.test(html)) {
    throw new Error("Cannot resolve a custom HTML base URL. Audit a build with explicit asset paths.");
  }
  const htmlDir = dirname(htmlPath);
  const refs = new Map();

  function add(rawUrl, kind, module = false) {
    if (!rawUrl || isExternal(rawUrl)) throw new Error("Cannot measure empty or external asset: " + rawUrl);
    const clean = decodeURIComponent(stripQueryHash(rawUrl));
    const path = next && clean.startsWith("/_next/") ? resolve(baseRoot, clean.slice(7))
      : next && clean.startsWith("/") ? resolve(baseRoot, "../public", clean.slice(1))
      : sitePath(clean, htmlDir);
    refs.set(path, { kind, label: rawUrl, module: module || refs.get(path)?.module });
  }
  // Consume quoted attributes and raw script/style bodies as units.
  const tags = /<(script|style|link|astro-island)\b((?:[^>"']|"[^"]*"|'[^']*')*)>/gi;
  for (let tag; (tag = tags.exec(html));) {
    const name = tag[1].toLowerCase();
    const a = new Map();
    for (const attr of tag[2].matchAll(/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
      a.set(attr[1].toLowerCase(), attr[2] ?? attr[3] ?? attr[4] ?? "");
    }
    if (name === "astro-island") {
      for (const key of ["component-url","renderer-url","before-hydration-url"]) {
        if (a.has(key)) add(a.get(key), "js", true);
      }
    } else if (name === "link") {
      const rel = (a.get("rel") ?? "").toLowerCase().split(/\s+/);
      const as = (a.get("as") ?? "").toLowerCase();
      if (rel.includes("stylesheet") || (rel.includes("preload") && as === "style")) add(a.get("href"), "css");
      else if (rel.includes("modulepreload") || (rel.includes("preload") && as === "script")) add(a.get("href"), "js", rel.includes("modulepreload"));
    } else {
      const end = new RegExp("</" + name + "\\s*>", "ig");
      end.lastIndex = tags.lastIndex;
      const close = end.exec(html);
      if (!close) throw new Error("Unclosed <" + name + "> in " + htmlPath);
      const body = html.slice(tags.lastIndex, close.index);
      tags.lastIndex = end.lastIndex;
      const type = (a.get("type") ?? "").trim().toLowerCase();
      if (name === "script" && (a.has("nomodule") || !["","module","application/javascript","text/javascript"].includes(type))) continue;
      if (name === "script" && a.has("src")) { add(a.get("src"), "js", type === "module"); continue; }
      if (!body.trim()) continue;
      const kind = name === "style" ? "css" : "js";
      if (!next && type === "module") await followImports(body, htmlPath);
      total[kind] += gzipSync(Buffer.from(body)).length;
      countedAssets++;
      if (kind === "js" && body.includes("isWebGLRenderer")) errors.push("inline <script>: WebGL code leaked into the initial HTML");
    }
  }

  for (const [fullPath, meta] of refs) {
    if (!(await fileExists(fullPath))) {
      errors.push(`Referenced asset not found on disk: ${meta.label} -> ${fullPath}`);
      continue;
    }
    await auditFile(fullPath, meta.kind, meta.label, meta.module);
  }

  if (errors.length) throw new Error(errors.join("\n"));
  if (next && ![...refs.values()].some(({kind, label}) => kind === "js" && label.startsWith("/_next/static/"))) {
    throw new Error("Incomplete Next HTML: no /_next/static/ client scripts. Check route and asset prefix.");
  }


}

try {
  if (tier === "app-router") {
    await auditNextAppRouter(root);
  } else {
    const htmlPath = resolve(root, entryArg ?? "index.html");
    if (!(await fileExists(htmlPath))) {
      console.error(`ERROR: Entry HTML not found at "${htmlPath}".`);
      process.exit(1);
    }
    await localFile(root, htmlPath);
    await auditHtmlEntry(resolve(root), htmlPath);
  }
} catch (err) {
  console.error(`ERROR: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
}

if (countedAssets === 0) {
  console.error(`ERROR: Zero JS or CSS assets discovered in "${root}". Refusing to report a false pass.`);
  process.exit(1);
}

for (const kind of ["js", "css"]) {
  if (total[kind] > LIMIT[kind]) {
    errors.push(`initial ${kind}: ${total[kind]} B gzip exceeds ${LIMIT[kind]} B (${tier} tier)`);
  }
}


console.log(`[budget:${tier}] counted ${countedAssets} asset(s) | initial js ${total.js} B, css ${total.css} B (gzip)`);

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
