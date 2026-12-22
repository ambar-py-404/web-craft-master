import { expect, test, type Page } from "@playwright/test";

const BASE_URL = process.env.AUDIT_URL ?? "http://localhost:3000";

async function openAt(page: Page, width: number) {
  await page.setViewportSize({ width, height: 812 });
  const response = await page.goto(BASE_URL, { waitUntil: "domcontentloaded" });
  expect(response?.ok(), "Audit route must load successfully").toBeTruthy();
  const ready = page.locator(process.env.AUDIT_READY ?? "main");
  await expect(ready).toBeVisible();
  await page.evaluate(async () => { await document.fonts.ready; });
  await ready.evaluate(el => new Promise<void>(resolve => {
    let previous = "";
    const sample = () => {
      const box = el.getBoundingClientRect();
      const current = [box.x, box.y, box.width, box.height, document.documentElement.scrollWidth].join();
      if (current === previous) return resolve();
      previous = current;
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  }));
}

test("R1: zero horizontal overflow across 5 viewports", async ({ page }) => {
  for (const width of [375, 390, 768, 1024, 1440]) {
    await openAt(page, width);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `Horizontal overflow detected at ${width}px`).toBeLessThanOrEqual(0);

    // scrollWidth can hide descendants behind an overflow clip.
    const clipped = await page.evaluate(() => {
      const hits: string[] = [];
      const range = document.createRange();
      function scan(el: Element, limit: number) {
        if (hits.length >= 10 || el.matches("script, style, template")) return;
        const css = getComputedStyle(el);
        if (css.display === "none" || css.contentVisibility === "hidden") return;
        const rect = el.getBoundingClientRect();
        // Only the mounted showcase track moves outside its pin. Check each slide locally.
        if (el.matches('.hs > .hs-pin > .hs-track[data-scroll-track="active"]') &&
            el.parentElement && getComputedStyle(el.parentElement).overflowX === "clip" &&
            css.display === "flex" && css.flexDirection === "row" &&
            matchMedia("(min-width: 768px) and (prefers-reduced-motion: no-preference)").matches) {
          for (const item of el.children) {
            const box = item.getBoundingClientRect();
            if (!item.matches(".hs-slide") || box.width > el.parentElement.clientWidth + 0.5) {
              hits.push("Invalid or oversized showcase slide");
            } else scan(item, box.right);
          }
          return;
        }
        const visible = css.visibility === "visible";
        const label = el.tagName.toLowerCase() + (el.id ? "#" + el.id : "");
        if (visible && rect.width && rect.height && rect.right > limit + 0.5) {
          hits.push(label + " right=" + rect.right + " limit=" + limit);
          return;
        }
        // Check the scrollport itself first. Only its contents may extend past it.
        const local = el !== document.body && el !== document.documentElement;
        if (local && /^(auto|scroll)$/.test(css.overflowX) && el.scrollWidth > el.clientWidth) {
          limit = Infinity;
        } else if (css.overflowX === "clip" && css.display !== "inline" && css.display !== "contents") {
          limit = Math.min(limit, rect.right - parseFloat(css.borderRightWidth));
        }
        for (const child of el.childNodes) {
          if (child instanceof Element) scan(child, limit);
          else if (visible && child.nodeType === Node.TEXT_NODE && child.textContent?.trim() && isFinite(limit)) {
            range.selectNodeContents(child);
            const right = range.getBoundingClientRect().right;
            if (right > limit + 0.5) hits.push(label + " text right=" + right + " limit=" + limit);
          }
          if (hits.length >= 10) break;
        }
      }
      scan(document.documentElement, window.innerWidth);
      return hits;
    });
    expect(clipped, "Content clipped at " + width + "px").toEqual([]);
  }
});

test("R2: all interactive touch targets >= 44x44px at 375px", async ({ page }) => {
  await openAt(page, 375);

  const small = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("a[href], button, input, select, textarea, summary, [role=button], [role=link], [role=switch], [role=tab], [role=checkbox], [role=radio], [role=menuitem], [tabindex='0']")]
      .filter((el) => {
        const style = getComputedStyle(el);
        if (!el.getClientRects().length || style.visibility !== "visible") return false;
        if (!el.matches(":focus")) {
          if (el.matches("a.skip-link, a[data-skip-link], a[href^='#'][class*='skip'], a[href='#main'], a[href='#main-content']")) return false;
          for (let p: HTMLElement | null = el; p; p = p.parentElement) {
            const s = getComputedStyle(p);
            if (s.opacity === "0" || s.display === "none" || s.contentVisibility === "hidden" ||
                /inset\(50%/.test(s.clipPath) || /^rect\(0px, 0px, 0px, 0px\)/.test(s.clip)) return false;
          }
        }
        if (el.matches("a[href]:not([role=button])") && style.display === "inline") {
          const block = el.closest("p, li, blockquote, figcaption, dd, td, [role=paragraph]");
          if (block) {
            const copy = block.cloneNode(true) as Element;
            copy.querySelectorAll("a,button,script,style").forEach(node => node.remove());
            if (copy.textContent?.trim()) return false;
          }
        }
        const r = el.getBoundingClientRect();
        if (r.width >= 44 && r.height >= 44) return false;
        if (el instanceof HTMLInputElement && ["checkbox", "radio"].includes(el.type) &&
            Array.from(el.labels ?? []).some(label => {
              const s = getComputedStyle(label);
              return s.visibility === "visible" && s.pointerEvents !== "none" && label.checkVisibility({opacityProperty: true}) &&
                Array.from(label.getClientRects()).some(box => box.width >= 44 && box.height >= 44);
            })) return false;
        const hit = getComputedStyle(el, "::after");
        return !(hit.content === '""' && hit.position === "absolute" && hit.pointerEvents !== "none" &&
          parseFloat(hit.width) >= 44 && parseFloat(hit.height) >= 44);
      })
      .map((el) => el.outerHTML.slice(0, 80)),
  );
  expect(small, "Undersized interactive controls found at 375px").toEqual([]);
});
