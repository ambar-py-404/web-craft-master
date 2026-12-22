#!/usr/bin/env bash
set -euo pipefail

# Fail-closed dependency checks — never report false PASS when tools are missing.
if ! command -v rg >/dev/null 2>&1; then
  echo "ERROR: ripgrep (rg) is required for static audit gates. Install ripgrep and re-run." >&2
  exit 2
fi

if ! rg --pcre2-version >/dev/null 2>&1; then
  echo "ERROR: ripgrep was built without PCRE2 support (-P). Install standard ripgrep with PCRE2." >&2
  exit 2
fi

TARGETS=("$@")
if [ ${#TARGETS[@]} -eq 0 ]; then
  TARGETS=()
  for dir in app components hooks src lib styles public site index.html; do
    [ -e "$dir" ] && TARGETS+=("$dir")
  done
fi

if [ ${#TARGETS[@]} -eq 0 ]; then
  echo "ERROR: No source directories found (pass directories explicitly or create a supported root such as src/, public/ or site/)." >&2
  exit 2
fi

# Skip third-party static assets only under the static roots (public/, site/) and minified files.
# Project source such as src/vendor/ is still audited.
EXCLUDES=(-g '!public/**/{vendor,vendors,draco,basis}/**' -g '!site/**/{vendor,vendors,draco,basis}/**' -g '!*.min.js')

# Only the G5c style bans can be waived, for an explicit user or brand requirement recorded in Design.md.
WAIVE=" "
for item in ${AUDIT_WAIVE:-}; do
  item="${item//,/ }"
  for gate in $item; do
    if [ "$gate" != "G5c" ]; then
      echo "ERROR: AUDIT_WAIVE accepts only G5c (style bans). Accessibility, security, performance and correctness gates cannot be waived: $gate" >&2
      exit 2
    fi
    WAIVE=" G5c "
  done
done
FILE_RC=0
FILE_LIST=$(rg --files -g '*.{ts,tsx,js,jsx,mjs,mts,astro,html,css}' "${EXCLUDES[@]}" "${TARGETS[@]}") || FILE_RC=$?
if [ "$FILE_RC" -eq 2 ]; then
  echo "ERROR: ripgrep failed while listing files in: ${TARGETS[*]}" >&2
  exit 2
elif [ "$FILE_RC" -eq 1 ] || [ -z "$FILE_LIST" ]; then
  echo "ERROR: Zero source files matched in: ${TARGETS[*]}" >&2
  exit 2
fi
FILE_COUNT=$(printf '%s\n' "$FILE_LIST" | wc -l | tr -d ' ')

echo "Auditing ${FILE_COUNT} source file(s) in: ${TARGETS[*]}"

FAIL=0

run_zero_gate() {
  local label="$1"
  shift
  local out=""
  local rc=0
  out=$(rg -n -g "*.{ts,tsx,js,jsx,mjs,mts,astro,html,css}" "$@" "${EXCLUDES[@]}" "${TARGETS[@]}") || rc=$?
  if [ "$rc" -eq 2 ]; then
    echo "ERROR [$label]: ripgrep returned syntax/IO error (exit 2)." >&2
    exit 2
  elif [ "$rc" -eq 0 ] && [ -n "$out" ]; then
    if [[ "$label" == G5c* && "$WAIVE" == *" G5c "* ]]; then
      echo "WAIVED [$label] by AUDIT_WAIVE=G5c (cite the explicit requirement in Design.md section 1):"
      echo "$out"
    else
      echo "FAIL [$label]:"
      echo "$out"
      FAIL=1
    fi
  else
    echo "PASS [$label]"
  fi
}

run_zero_gate "G1 viewport units (100vh/h-screen)" '\b100vh\b|\bh-screen\b'
# Skip source literals and comments. Keep HTML attributes in their markup context.
IMG='<img(?=[\s/>])(?!(?=[^>]*\swidth\s*=)(?=[^>]*\sheight\s*=)|[^>]*(?:aspect-ratio|aspectRatio|\baspect-))[^>]*>'
SKIP="(?:\"(?:\\\\.|[^\"\\\\\n])*\"|'(?:\\\\.|[^'\\\\\n])*'|\x60(?:\\\\.|[^\x60\\\\])*\x60|//[^\n]*|/\\*[\\s\\S]*?\\*/)(*SKIP)(*F)|"
run_zero_gate "G2 undimensioned <img> in JSX" -U -P -g '!*.{html,astro,css}' "$SKIP$IMG"
run_zero_gate "G2 undimensioned <img> in markup" -U -P -g '!*.{ts,tsx,js,jsx,mjs,mts,css}' "(?i)(?:<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?</script>)(*SKIP)(*F)|$IMG"
run_zero_gate "G3 dead handlers/links" -P "href\s*=\s*(?:\{\s*)?['\"]#?['\"]|onClick\s*=\s*\{\s*(\(\)\s*=>\s*\{\s*\}|undefined)\s*\}"
run_zero_gate "G5a hard-coded palette classes" '\b(bg|text|border|ring|fill|stroke)-(white|black|(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3})\b'
run_zero_gate "G5b hard-coded hex/rgb in JSX" -P -U -g '!*.{ts,js,mjs,mts,html,astro,css}' '\bhref\s*=\s*\{?\s*(?:"[^"]*"|\x27[^\x27]*\x27)(*SKIP)(*F)|#[0-9a-fA-F]{3}(?:[0-9a-fA-F]|[0-9a-fA-F]{3}|[0-9a-fA-F]{5})?\b|rgba?\('
run_zero_gate "G5c banned decorative utilities" -U -P '(?<![\w-])blur-3xl(?![\w-])|\b(?:from|via)-(?:purple|violet)-\d+[^"\x27\x60<>]*\bto-blue-\d+|\bto-blue-\d+[^"\x27\x60<>]*\b(?:from|via)-(?:purple|violet)-\d+'
run_zero_gate "G7 effect-synced state" -U 'useEffect\(\s*\(\s*\)\s*=>\s*\{\s*set[A-Z]\w*\([^)]*\);?\s*\}\s*,\s*\['
run_zero_gate "G10 z-index or transition-all" -P "(?<![\w.-])(?:-z-\d+|z-(?:\[[^]\s]+\]|\([^)]+\)|(?![1-5]0\b|0\b)\d+)|transition-all)(?![\w-])"
# Use lexical symbols for map indices and balanced syntax for class calls.
# Keep the original literal checks for non-JSX markup.
run_zero_gate "G8 markup outline-none without focus-visible" -U -P -g '!*.{ts,tsx,js,jsx,mjs,mts,css}' "class(?:Name)?\s*=\s*\{?\s*([\"'\x60])(?:(?!\1|focus-visible:)[\s\S])*\boutline-(?:none|hidden)\b(?:(?!\1|focus-visible:)[\s\S])*\1"

if ! command -v node >/dev/null; then
  echo "ERROR [G8/G9]: Node.js is required." >&2
  exit 2
fi
CHECK_JS=$(cat <<'NODE'
const fs = require("node:fs");
const paths = fs.readFileSync(0, "utf8").split(/\r?\n/).filter(Boolean);
const hits = { G8: [], G9: [] };
let ts;
function compiler() {
  if (ts) return;
  for (const name of ["typescript", "typescript-audit"]) {
    try { ts = require(name); } catch { continue; }
    if (typeof ts.createProgram === "function") return;
  }
  throw Error("Install the TypeScript compiler API in the project (e.g. npm install -D typescript-audit@npm:typescript@5.9.3).");
}

function check(path, source) {
  compiler();
  const kind = /\.(?:mts|ts)$/.test(path) ? ts.ScriptKind.TS : ts.ScriptKind.TSX;
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, kind);
  const options = { noLib: true, noResolve: true, allowJs: true, jsx: ts.JsxEmit.Preserve };
  const host = ts.createCompilerHost(options);
  host.getSourceFile = () => file;
  const checker = ts.createProgram([path], options, host).getTypeChecker();
  const report = (gate, node) => {
    const line = file.getLineAndCharacterOfPosition(node.getStart()).line + 1;
    hits[gate].push(path + ":" + line + ": " + node.getText().replace(/\s+/g," ").slice(0,150));
  };
  const helper = n => ts.isCallExpression(n) && /^(cn|clsx|cva)$/.test(n.expression.getText());
  function classes(node) {
    const tokens = [];
    function collect(n) {
      if (ts.isStringLiteralLike(n) || ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n)) {
        tokens.push(...n.text.split(/\s+/));
      } else ts.forEachChild(n, collect);
    }
    collect(node);
    if (tokens.some(t => /(?:^|:)!?outline-(?:none|hidden)!?$/.test(t)) &&
        !tokens.some(t => /(?:^|:)focus-visible:(?!outline-(?:none|hidden))/.test(t))) report("G8", node);
  }

  // Resolve symbols, not spellings. Nested callbacks can shadow the same name.
  const indices = new Map();
  const from = n => ts.isCallExpression(n) && n.expression.getText() === "Array.from";
  const staticRows = n => ts.isObjectLiteralExpression(n) && n.properties.length === 1 &&
    n.properties[0].name?.getText() === "length";
  function recordMaps(n) {
    if (ts.isCallExpression(n)) {
      const e = n.expression;
      const map = ts.isPropertyAccessExpression(e) && e.name.text === "map";
      let fn = map ? n.arguments[0] : from(n) ? n.arguments[1] : undefined;
      while (fn && ts.isParenthesizedExpression(fn)) fn = fn.expression;
      if (fn && ts.isIdentifier(fn)) {
        const decl = checker.getSymbolAtLocation(fn)?.valueDeclaration;
        fn = decl && ts.isVariableDeclaration(decl) ? decl.initializer : decl;
      }
      const index = fn?.parameters?.[1];
      if (index) {
        const source = map ? e.expression : n;
        const fixed = from(source) && source.arguments.length > 0 && staticRows(source.arguments[0]);
        indices.set(index, fixed && indices.get(index) !== false);
      }
    }
    ts.forEachChild(n,recordMaps);
  }
  recordMaps(file);

  function usesIndex(n, skeleton, seen = new Set()) {
    if (ts.isIdentifier(n)) {
      if ((ts.isPropertyAccessExpression(n.parent) && n.parent.name === n) ||
          (ts.isPropertyAssignment(n.parent) && n.parent.name === n)) return false;
      const sym = ts.isShorthandPropertyAssignment(n.parent)
        ? checker.getShorthandAssignmentValueSymbol(n.parent) : checker.getSymbolAtLocation(n);
      const decl = sym?.valueDeclaration;
      if (!decl || seen.has(decl)) return false;
      seen.add(decl);
      if (ts.isVariableDeclaration(decl) && decl.initializer) return usesIndex(decl.initializer, skeleton, seen);
      return indices.has(decl) && !(skeleton && indices.get(decl));
    }
    return ts.forEachChild(n, child => usesIndex(child, skeleton, seen) || undefined) === true;
  }
  function visit(n) {
    if (helper(n)) classes(n);
    if (ts.isJsxAttribute(n) && n.initializer) {
      const name = n.name.getText();
      const value = ts.isJsxExpression(n.initializer) ? n.initializer.expression : n.initializer;
      if (value && /^(class|className)$/.test(name) && !helper(value)) classes(value);
      if (value && name === "key") {
        const direct = ts.isIdentifier(value) && /^(i|idx|index)$/.test(value.text);
        const skeleton = ts.isTemplateExpression(value) && value.head.text.startsWith("skeleton-");
        if (direct || usesIndex(value, skeleton)) report("G9",n);
      }
    }
    ts.forEachChild(n,visit);
  }
  visit(file);
}
try {
  for (const path of paths) {
    if (!/\.(?:[jt]sx?|m[jt]s|astro)$/.test(path)) continue;
    const source = fs.readFileSync(path, "utf8");
    if (/outline-(?:none|hidden)|\bkey\s*=/.test(source)) check(path,source);
  }
} catch (err) {
  console.error("ERROR [G8/G9]: " + err.message);
  process.exit(2);
}
for (const [gate, lines] of Object.entries(hits)) {
  if (!lines.length) console.log("PASS [" + gate + "]");
  else {
    console.log("FAIL [" + gate + "]: " + (gate === "G8" ? "missing focus-visible" : "index key"));
    console.log(lines.join("\n"));
    process.exitCode = 1;
  }
}
NODE
)
JS_RC=0
printf '%s\n' "$FILE_LIST" | node -e "$CHECK_JS" || JS_RC=$?
if [ "$JS_RC" -eq 1 ]; then FAIL=1
elif [ "$JS_RC" -ne 0 ]; then exit 2
fi

echo "--- REVIEW [G4 render-time browser/time APIs] ---"
G4_RC=0
rg -n "${EXCLUDES[@]}" -g '*.{tsx,jsx}' 'window\.|document\.|localStorage|sessionStorage|Date\.now\(|new Date\(|Math\.random\(' "${TARGETS[@]}" || G4_RC=$?
[ "$G4_RC" -eq 2 ] && exit 2

echo "--- REVIEW [G6 subscriptions vs teardowns] ---"
G6A_RC=0
rg -c "${EXCLUDES[@]}" 'addEventListener|setTimeout|setInterval|requestAnimationFrame|new \w*Observer' "${TARGETS[@]}" || G6A_RC=$?
[ "$G6A_RC" -eq 2 ] && exit 2
G6B_RC=0
rg -c "${EXCLUDES[@]}" 'removeEventListener|clearTimeout|clearInterval|cancelAnimationFrame|\.disconnect\(' "${TARGETS[@]}" || G6B_RC=$?
[ "$G6B_RC" -eq 2 ] && exit 2

exit "$FAIL"
