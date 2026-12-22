# 08 · Security Hygiene, Full-Stack Systems & Studio Polish

## 1. Frontend Security, Strict CSP & OWASP Hygiene

- **XSS Prevention:** Never pass untrusted input into `dangerouslySetInnerHTML`, `innerHTML`, `document.write`, or dynamic `javascript:` URLs. Sanitize rich text with a strict allowlist on the server before storage/rendering.
- **Secret Isolation:** Keep API keys, database tokens, and signing secrets strictly server-side (`import "server-only"` in Next.js). Never prefix private secrets with `NEXT_PUBLIC_` or `VITE_`.
- **Strict CSP + Theme-Init Harmony:** Enforce HTTPS with HSTS, `X-Content-Type-Options: nosniff`, `frame-ancestors 'none'`, and strict `Content-Security-Policy` without `'unsafe-inline'` or `'unsafe-eval'`:
  - **Static deployments:** Load the zero-flash theme initializer as a same-origin file (`<script src="/theme-init.js"></script>` under `script-src 'self'`) OR pin its exact `'sha256-<digest>'` hash in `script-src`.
  - **SSR deployments:** Generate a per-request cryptographic `nonce` in middleware (Proxy on Next 16) (`script-src 'self' 'nonce-<rand>' 'strict-dynamic'`) and propagate the CSP on request and response. Pass the same trusted nonce as `nonce={nonce}` to `<script>` tags (`references/05-stack-adapters-and-conflicts.md` §3.5).
- **Session & Cookie Safety:** Set `HttpOnly`, `Secure`, and `SameSite=Lax` (or `Strict`) on authentication cookies; validate CSRF tokens/origins on state-changing requests.
- **Input Validation:** Validate every request body, query param, and form payload on the server with the same Zod schema used on the client.

---

### Static Next HTML and CSP hashes

For static hosting, hash each trusted final route document after every production build. Save this helper as `route-csp.py` and run `python route-csp.py out/index.html` (or use the corresponding prerendered HTML from the build). Map the printed directives to that route’s HTTP Content-Security-Policy response header alongside its application-specific directives. Keep the HTML and header in the same deployment. CDN rewriting changes the hashes. Cold-load the served URL in both themes, watch for securitypolicyviolation events, and exercise a hydrated control. Use per-request nonces for dynamic responses.

```python
from base64 import b64encode
from hashlib import sha256
from html.parser import HTMLParser
from pathlib import Path
import sys

class Scripts(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=False)
        self.body = None
        self.hashes = set()

    def handle_starttag(self, tag, attrs):
        if tag == "script" and "src" not in dict(attrs):
            self.body = []

    def handle_data(self, data):
        if self.body is not None:
            self.body.append(data)

    def handle_endtag(self, tag):
        if tag == "script" and self.body is not None:
            raw = "".join(self.body).encode("utf-8")
            digest = b64encode(sha256(raw).digest()).decode("ascii")
            self.hashes.add("'sha256-" + digest + "'")
            self.body = None

parser = Scripts()
parser.feed(Path(sys.argv[1]).read_text(encoding="utf-8"))
parser.close()
print("script-src 'self' " + " ".join(sorted(parser.hashes)) + "; object-src 'none'; base-uri 'none'")
```

## 2. Full-Stack Data & System Architecture Discipline

When building full-stack web apps beyond static showcases:

- **Contract-First APIs:** Lock explicit request/response schemas, HTTP status codes, and machine-readable error envelopes before wiring frontend hooks.
- **Idempotency & Retries:** Make create/payment/submit mutations idempotent (client request keys or server deduplication) so retries never create duplicate records.
- **Pagination & Indexing:** Never return unbounded lists from APIs or databases. Use cursor or keyset pagination and index high-frequency filter/sort columns.
- **Caching Strategy:** Apply clear TTLs and eviction limits (LRU/LFU) at CDN, edge, and server layers (`Cache-Control: public, max-age=31536000, immutable` for hashed/versioned static assets; `stale-while-revalidate` for semi-dynamic pages).
- **Resilience & Observability:** Enforce timeouts on upstream calls, degrade non-critical widgets gracefully on partial outages, and log structured errors without leaking PII or stack traces to end users.

---

## 3. Modern Web APIs & Progressive Enhancement

Use native browser primitives before reaching for heavy third-party wrappers:

- **Observers:** `IntersectionObserver` (lazy mounts, scroll pauses), `ResizeObserver` (layout measurements), `PerformanceObserver` (CWV telemetry), `MutationObserver` (scoped DOM sync).
- **Platform APIs:** `Intl.DateTimeFormat` / `Intl.NumberFormat` (locale-safe formatting inside client snapshots), Web Audio API (zero-asset micro-SFX), Clipboard API (copy confirmation with fallback), Web Share API (mobile native share), Variable Fonts (`opsz`/`wght`/`wdth`).
- **PWA Fundamentals (when offline/installable scope applies):** Valid `manifest.json` with maskable icons, disciplined Service Worker caching (network-first for HTML/API, cache-first for versioned static assets), and clean offline fallback UI.

---

## 4. Studio Finishing Checklist (Details Often Missed)

Before final ship, verify these high-craft details:

- [ ] **Custom SVG Favicon** + Apple touch icon (never default framework logos).
- [ ] **OpenGraph & Social Metadata:** Per-route `title`, `description`, canonical URL, and `1200×630` OG image.
- [ ] **Custom `404` & Error Views:** Matching the site's grid, typography, and tone with a clear path back to primary navigation.
- [ ] **Subtle Scrollbar Styling:** Restrained neutral track/thumb (`scrollbar-color` / thin width), never neon bars.
- [ ] **Contextual Pointer Feedback:** Optional subtle cursor state cues on fine pointers (*"View"*, *"Drag"*, *"Open"*) paired with keyboard focus parity.
- [ ] **Human Footer Detail:** When supplied, real location/timezone telemetry, direct contact links, and one grounded personal or studio closing line.
- [ ] **Visual Snapshot Review:** Inspect rendered pages across `375px` and `1440px` in both light and dark modes (plus loading, empty, and error states) to confirm zero clipping, contrast breaks, or CSP console warnings.
