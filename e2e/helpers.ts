import { expect, type Page } from "@playwright/test";

/** Chờ hình 3D vẽ xong lần đầu. */
export async function sceneReady(page: Page) {
  await expect(page.locator(".specimen[data-ready]")).toHaveCount(1, { timeout: 20_000 });
  await expect(page.locator(".specimen canvas")).toHaveCount(1);
  const ratio = await page.locator(".specimen canvas").evaluate((c) => c.clientWidth / c.parentElement!.clientWidth);
  expect(ratio, "lớp vẽ không bám theo khung hình").toBeCloseTo(1.6, 1);
}

/** Không có gì tràn ra ngoài màn hình, và không có khung nào phải kéo ngang. */
export async function expectNoSideways(page: Page) {
  const bad = await page.evaluate(() => [
    ...(document.documentElement.scrollWidth > innerWidth ? ["cả trang"] : []),
    ...[...document.querySelectorAll("body *")]
      .filter((e) => e.scrollWidth > e.clientWidth + 1 && ["auto", "scroll"].includes(getComputedStyle(e).overflowX))
      .map((e) => `${e.tagName}.${e.className}`),
  ]);
  expect(bad, "phần tử phải kéo ngang").toEqual([]);
}

/** Nút và liên kết đứng riêng phải cao ít nhất 44px. */
export async function expectTall(page: Page) {
  const low = await page.locator(".site a, .button, .tabs a, .topics nav a, summary, .back, .toggle, .panel-head a, .foot a").evaluateAll((list) =>
    list.filter((e) => e.getClientRects().length && (e as HTMLElement).offsetHeight < 44).map((e) => e.textContent));
  expect(low, "nút thấp hơn 44px").toEqual([]);
}
