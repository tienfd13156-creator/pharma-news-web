import { expect, test } from "@playwright/test";

test.use({ launchOptions: { args: ["--disable-gpu", "--disable-3d-apis"] } });

test("máy không có WebGL vẫn đọc được tin", async ({ page }) => {
  const failed = page.waitForEvent("console", (m) => m.text().includes("Không bật được nền 3D"));
  await page.goto("/");
  await failed;
  await expect(page.getByRole("link", { name: "Tin mẫu nổi bật" })).toBeVisible();
  await expect(page.locator(".specimen").first(), "không để lại khung trống").toBeHidden();
});
