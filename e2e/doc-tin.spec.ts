import { expect, test } from "@playwright/test";
import { expectNoSideways, sceneReady } from "./helpers";

test("trang chủ có đủ ba mục và phân tử 3D", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await sceneReady(page);
  for (const name of ["Nổi bật", "Việt Nam", "Thế giới"]) await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Tin mẫu nổi bật" })).toHaveCount(1);
  expect(await page.request.get("/tin/tin-khong-co").then((r) => r.status())).toBe(404);
  await expectNoSideways(page);
  expect(errors).toEqual([]);
});

test("bảng chủ đề hiện trọn 12 mục và tự đóng khi chọn", async ({ page }) => {
  await page.goto("/");
  await page.locator(".topics summary").click();
  const items = page.locator(".topics nav a");
  await expect(items).toHaveCount(12);
  const cut = await items.evaluateAll((list) => list.filter((a) => {
    const r = a.getBoundingClientRect();
    return r.left < 0 || r.right > innerWidth || a.scrollWidth > a.clientWidth;
  }).map((a) => a.textContent));
  expect(cut, "chủ đề bị cắt").toEqual([]);

  await page.getByRole("link", { name: "Chuỗi cung ứng", exact: true }).click();
  await expect(page).toHaveURL(/chu_de=supply_chain/);
  await expect(page.locator(".topics[open]")).toHaveCount(0);
  await expect(page.locator(".topics summary")).toContainText("Chuỗi cung ứng");
  await expect(page.locator("article")).toHaveCount(1);
  await expectNoSideways(page);
});

test("lọc khu vực, mở bài rồi quay lại", async ({ page }) => {
  await page.goto("/?khu_vuc=vietnam");
  await sceneReady(page);
  await expect(page.getByRole("link", { name: /thế giới về/ })).toHaveCount(0);
  await page.getByRole("link", { name: "Tin mẫu Việt Nam về nguồn cung" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Tin mẫu Việt Nam về nguồn cung");
  await expect(page.getByRole("link", { name: "Bài nguồn mẫu" })).toHaveAttribute("href", "https://example.com/p2");
  await expect(page.locator("canvas")).toHaveCount(0);
  await page.goBack();
  await sceneReady(page);
});

test("tìm kiếm", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("searchbox").fill("nghiên cứu");
  await page.getByRole("button", { name: "Tìm" }).click();
  await expect(page.locator("article")).toHaveCount(1);
  await page.goto("/?q=khongcotinnay");
  await expect(page.getByText("Không có tin nào khớp.")).toBeVisible();
});

test("đổi sáng tối và nhớ lựa chọn", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(6, 11, 17)");
  await page.getByRole("button", { name: "Đổi giao diện" }).click();
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(238, 243, 244)");
  await page.reload();
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(238, 243, 244)");
});

test("bật giảm chuyển động thì phân tử đứng yên", async ({ page }) => {
  // Đếm số lần vẽ thay vì so ảnh: ảnh chụp quá chậm trên máy không có card đồ họa.
  await page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype;
    const clear = gl.clear;
    gl.clear = function (mask) { (window as unknown as { draws: number }).draws = ((window as unknown as { draws?: number }).draws ?? 0) + 1; clear.call(this, mask); };
  });
  const draws = () => page.evaluate(() => (window as unknown as { draws?: number }).draws ?? 0);
  const drawsDuring = async (ms: number) => {
    const before = await draws();
    await page.waitForTimeout(ms);
    return (await draws()) - before;
  };
  await page.goto("/");
  await sceneReady(page);
  expect(await draws()).toBeGreaterThan(0);
  await expect.poll(() => drawsDuring(700)).toBe(0);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect.poll(() => drawsDuring(700), "bật chuyển động thì phải chuyển động").toBeGreaterThan(1);
});
