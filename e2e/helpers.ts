import { expect, type Page } from "@playwright/test";

/** Chờ nền 3D vẽ xong khung đầu tiên. */
export const sceneReady = (page: Page) => expect(page.locator(".scene[data-ready] canvas")).toHaveCount(1, { timeout: 20_000 });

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

/** Nút và liên kết đứng riêng phải cao ít nhất 44px. Dùng offsetHeight vì hiệu ứng nghiêng khi cuộn làm khung đo nhỏ lại. */
export async function expectTall(page: Page) {
  const low = await page.locator(".site a, .button, .tabs a, summary, .back, .toggle").evaluateAll((list) =>
    list.filter((e) => e.getClientRects().length && (e as HTMLElement).offsetHeight < 44).map((e) => e.textContent));
  expect(low, "nút thấp hơn 44px").toEqual([]);
}
