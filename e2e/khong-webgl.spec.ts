import { expect, test } from "@playwright/test";

test.use({ launchOptions: { args: ["--disable-gpu", "--disable-3d-apis"] } });

test("máy không có WebGL vẫn đọc được tin", async ({ page }) => {
  const failed = page.waitForEvent("console", (m) => m.text().includes("Không bật được hình 3D"));
  await page.goto("/");
  await failed;
  await expect(page.getByRole("link", { name: "Tin mẫu nổi bật" })).toBeVisible();
  const image = page.locator(".specimen img");
  await expect(image, "ảnh chụp sẵn thay cho hình 3D").toBeVisible();
  expect(await image.evaluate((e: HTMLImageElement) => e.naturalWidth)).toBeGreaterThan(0);
  await expect(page.locator(".specimen canvas")).toHaveCount(0);
});
