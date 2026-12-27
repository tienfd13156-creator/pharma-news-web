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
