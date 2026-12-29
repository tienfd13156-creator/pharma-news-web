import { expect, test } from "@playwright/test";
import { expectNoSideways, expectTall, sceneReady } from "./helpers";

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
  await expectTall(page);
  // Chuyển trang khi hình đang chuyển động: nền 3D vẫn chạy tiếp, không lỗi.
  await page.getByRole("navigation", { name: "Khu vực" }).getByRole("link", { name: "Thế giới" }).click();
  await expect(page).toHaveURL(/khu_vuc=world/);
  await expect(page.locator(".specimen")).toHaveCount(1);
  await sceneReady(page);
  await page.waitForTimeout(1000);
  expect(errors).toEqual([]);
});

test("tin đầu tiên ló ra ngay màn hình đầu", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".lead-story h3").first()).toBeInViewport({ ratio: 0.5 });
});

test("hình 3D theo nội dung tin", async ({ page }) => {
  const frame = page.locator(".specimen");
  await page.goto("/tin/tin-p6");
  await expect(frame).toHaveAttribute("data-figure", "tablet");
  await expect(frame).toHaveText("Viên nén");
  await sceneReady(page);
  await page.goto("/tin/tin-p7");
  await expect(frame).toHaveAttribute("data-figure", "penicillin");
  await expect(frame).toContainText("Penicillin G");
});

test("hình theo mục đang đọc, không khung hình nào đè lên chữ", async ({ page }) => {
  await page.goto("/");
  await sceneReady(page);
  const frames = page.locator(".specimen");
  await expect(frames).toHaveCount(3);
  for (const [i, id] of ["top", "vietnam", "world"].entries()) {
    // Đưa đầu mục lên gần giữa màn hình, lúc hình đã nằm yên trong khung của mục đó.
    await page.evaluate((v) => scrollBy(0, document.getElementById(v)!.closest("section")!.getBoundingClientRect().top - innerHeight * 0.45), id);
    await expect(page.locator(".specimen:not([data-away])")).toHaveCount(1);
    await expect(frames.nth(i)).not.toHaveAttribute("data-away");
    await expect(frames.nth(i).locator("canvas")).toHaveCount(1);
    const covered = await page.evaluate(() => {
      const text = [...document.querySelectorAll("h1, h2, h3, p, a, button, input, summary")].filter((e) => e.checkVisibility());
      return [...document.querySelectorAll(".specimen")].flatMap((f) => {
        const a = f.getBoundingClientRect();
        return text.filter((e) => {
          const b = e.getBoundingClientRect();
          return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
        }).map((e) => e.textContent);
      });
    });
    expect(covered, `chữ nằm dưới khung hình khi đọc mục ${id}`).toEqual([]);
  }
});

test("tin thu hồi có nhãn cảnh báo", async ({ page }) => {
  await page.goto("/?chu_de=recall_safety");
  await expect(page.locator("article .warn")).toHaveText("Thu hồi & an toàn");
});

test("bàn phím có lối tắt tới nội dung", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Tới nội dung" })).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(page.locator("#noi-dung")).toBeFocused();
});

test("bảng chủ đề hiện trọn 12 mục và tự đóng khi chọn", async ({ page }, { project }) => {
  await page.goto("/");
  // Máy tính luôn hiện sẵn bảng ở cột trái.
  if (project.name === "dien-thoai") await page.locator(".topics summary").click();
  const items = page.locator(".topics nav a");
  await expect(items).toHaveCount(12);
  await expect(items.last()).toBeVisible();
  await expectTall(page);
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
  await sceneReady(page);
  await expectNoSideways(page);
  await expectTall(page);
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
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(11, 23, 33)");
  await page.getByRole("button", { name: "Đổi giao diện" }).click();
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(241, 245, 248)");
  await page.reload();
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(241, 245, 248)");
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
