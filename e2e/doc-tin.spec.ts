import { expect, test } from "@playwright/test";
import { expectNoSideways, expectTall, sceneReady } from "./helpers";

test("trang chủ có lưới tin, bảng thu hồi và phân tử 3D", async ({ page }) => {
  test.slow(); // GitHub vẽ 3D bằng CPU, riêng lúc đổi hình đã mất hơn 10 giây.
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await sceneReady(page);
  await expect(page.getByRole("region", { name: "Thu hồi & an toàn" }).getByRole("link", { name: "Tin mẫu thu hồi một lô thuốc" })).toBeVisible();
  // 7 tin đã đăng, mỗi tin hiện đúng một lần.
  await expect(page.locator(".grid a[href^='/tin/']")).toHaveCount(7);
  await expect(page.getByRole("link", { name: "Tin mẫu nổi bật" })).toHaveCount(1);
  expect(await page.request.get("/tin/tin-khong-co").then((r) => r.status())).toBe(404);
  await expectNoSideways(page);
  await expectTall(page);
  // Đổi bộ lọc khi hình đang chuyển động: vẽ tiếp trên khung cũ, không tạo lại từ đầu, không lỗi.
  const canvas = await page.locator(".specimen canvas").elementHandle();
  await page.getByRole("navigation", { name: "Khu vực" }).getByRole("link", { name: "Thế giới" }).click();
  await expect(page).toHaveURL(/khu_vuc=world/);
  await expect(page.locator(".specimen")).toHaveCount(1);
  await sceneReady(page);
  await page.waitForTimeout(1000);
  expect(await canvas!.evaluate((c) => c.isConnected)).toBe(true);
  await expect(page.locator(".specimen figcaption"), "đổi hình xong thì tên hình hiện lại").toHaveCSS("opacity", "1", { timeout: 30_000 });
  expect(errors).toEqual([]);
});

test("màn hình đầu thấy được nhiều tin", async ({ page, isMobile }) => {
  await page.goto("/");
  await expect(page.locator(".lead-tile h2")).toBeInViewport({ ratio: 0.5 });
  if (!isMobile) for (const link of await page.locator(".grid a[href^='/tin/']").all()) await expect(link).toBeInViewport();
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

test("khung hình không đè lên chữ", async ({ page }) => {
  for (const url of ["/", "/tin/tin-p6"]) {
    await page.goto(url);
    await sceneReady(page);
    const covered = await page.locator(".specimen").evaluate((frame) => {
      const a = frame.getBoundingClientRect();
      return [...document.querySelectorAll("h1, h2, h3, p, a, button, input, summary, time")].filter((e) => {
        const b = e.getBoundingClientRect();
        return e.checkVisibility() && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
      }).map((e) => e.textContent);
    });
    expect(covered, `chữ nằm dưới khung hình ở ${url}`).toEqual([]);
  }
});

test("tin thu hồi có nhãn cảnh báo", async ({ page }) => {
  await page.goto("/?chu_de=recall_safety");
  await expect(page.locator("article .warn")).toHaveText("Thu hồi & an toàn");
  const summary = await page.locator(".topics summary").boundingBox();
  expect(summary!.height, "tên chủ đề dài làm nút xuống dòng").toBeLessThan(50);
});

test("bàn phím có lối tắt tới nội dung", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Tới nội dung" })).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(page.locator("#noi-dung")).toBeFocused();
});

test("bảng chủ đề hiện trọn 12 mục và tự đóng khi chọn", async ({ page }) => {
  await page.goto("/");
  await page.locator(".topics summary").click();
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

test("tin đăng sau lần ghé trước có nhãn Mới", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".new"), "lần đầu vào thì không gắn nhãn").toHaveCount(0);
  const ago = (last: string) => page.evaluate((t) => localStorage.setItem("visit", JSON.stringify({ last: Date.parse(t), since: null })), last);
  await ago("2026-12-19T00:00:00Z");
  await page.reload();
  await expect(page.locator(".new")).toHaveCount(7);
  await page.reload();
  await expect(page.locator(".new"), "tải lại trong lúc đọc thì vẫn còn nhãn").toHaveCount(7);
  await ago("2026-12-20T12:00:00Z");
  await page.reload();
  await expect(page.locator(".lead-tile h2")).toBeVisible();
  await expect(page.locator(".new")).toHaveCount(0);
});

test("cuối trang đọc có tin liên quan", async ({ page }) => {
  await page.goto("/tin/tin-p2");
  const related = page.getByRole("region", { name: "Tin liên quan" });
  await expect(related.getByRole("article")).toHaveCount(4);
  await expect(related.getByRole("link", { name: "Tin mẫu Việt Nam về nguồn cung" })).toHaveCount(0);
  await related.getByRole("link").first().click();
  await expect(page).not.toHaveURL(/tin-p2/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("điểm tin nhanh: chuyển thẻ bằng nút, phím và vuốt, rồi mở bài", async ({ page, isMobile }) => {
  await page.goto("/");
  await sceneReady(page);
  const open = page.getByRole("button", { name: "Điểm tin nhanh" });
  await open.click();
  const box = page.getByRole("dialog", { name: "Điểm tin nhanh" });
  await expect(box.locator(".specimen[data-ready] canvas")).toHaveCount(1, { timeout: 20_000 });
  await expect(box.getByRole("heading", { level: 2 })).toHaveText("Tin mẫu nổi bật");
  await expect(box.getByRole("button", { name: "Tin trước" })).toBeDisabled();
  await expect(box.getByRole("button", { name: "Tin tiếp" })).toBeFocused();
  await expectNoSideways(page);
  await expectTall(page);
  await box.getByRole("button", { name: "Tin tiếp" }).click();
  await expect(box.getByText("Tin 2/7")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(box.getByText("Tin 3/7")).toBeVisible();
  await page.keyboard.press("ArrowLeft");
  await expect(box.getByText("Tin 2/7")).toBeVisible();
  if (isMobile) {
    await box.locator(".digest-text").evaluate((e) => {
      const at = (clientX: number) => new Touch({ identifier: 1, target: e, clientX, clientY: 400 });
      e.dispatchEvent(new TouchEvent("touchstart", { bubbles: true, touches: [at(300)], changedTouches: [at(300)] }));
      e.dispatchEvent(new TouchEvent("touchend", { bubbles: true, touches: [], changedTouches: [at(120)] }));
    });
    await expect(box.getByText("Tin 3/7")).toBeVisible();
  }
  await page.keyboard.press("Escape");
  await expect(box).toHaveCount(0);
  await expect(open).toBeFocused();

  await open.click();
  for (let i = 0; i < 6; i++) await page.keyboard.press("ArrowRight");
  await box.getByRole("button", { name: "Xong" }).click();
  await expect(box).toHaveCount(0);
  await open.click();
  await box.getByRole("link", { name: "Đọc đầy đủ và xem nguồn" }).click();
  await expect(page).toHaveURL(/tin-p1/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Tin mẫu nổi bật");
});

test("thanh trên đầu trang không tràn ở các bề rộng máy tính", async ({ page, isMobile }) => {
  test.skip(isMobile, "chỉ xét màn hình rộng");
  for (const width of [1152, 1280, 1600]) {
    await page.setViewportSize({ width, height: 720 });
    await page.goto("/");
    const [button, toggle] = await Promise.all([page.locator(".digest-open").boundingBox(), page.locator(".toggle").boundingBox()]);
    expect(button!.x + button!.width, `bề rộng ${width}`).toBeLessThanOrEqual(toggle!.x);
  }
});

test("bảng sắp có hiệu lực: chỉ hiện mốc chưa qua, mở được danh sách đầy đủ và bài", async ({ page }) => {
  await page.goto("/");
  const panel = page.getByRole("region", { name: "Sắp có hiệu lực" });
  await expect(panel.getByRole("listitem")).toHaveCount(1);
  await expect(panel.getByRole("listitem")).toContainText(/Tin mẫu Việt Nam về chất lượng.*01\/03\/2099.*còn khoảng \d+ tháng/);
  await panel.getByRole("link", { name: "Tất cả tin Sắp có hiệu lực" }).click();
  await expect(page).toHaveURL(/\/hieu-luc$/);
  await expectNoSideways(page);
  await expectTall(page);
  await page.getByRole("region", { name: "01/03/2099" }).getByRole("link", { name: "Tin mẫu Việt Nam về chất lượng" }).click();
  await expect(page.locator(".facts")).toContainText("Mốc áp dụng01/03/2099, còn khoảng");
  await page.goto("/tin/tin-p2");
  await expect(page.locator(".facts"), "mốc đã qua thì không đếm ngược").toContainText("Mốc áp dụng01/01/2020Đơn vị");
});

test("chân trang dẫn tới các trang chính sách và RSS", async ({ page, context }) => {
  await page.goto("/");
  const foot = page.getByRole("contentinfo");
  for (const name of ["Điều khoản sử dụng", "Chính sách bảo mật", "Cookies"]) {
    await foot.getByRole("link", { name }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
    await expect(page.locator("a[href^='mailto:']"), "email có ở trang chính sách và chân trang").toHaveCount(2);
    await expectNoSideways(page);
    await expectTall(page);
  }
  expect(await context.cookies(), "trang Cookies nói rằng đọc tin không có cookie").toEqual([]);
  expect(await page.evaluate(() => Object.keys(localStorage)), "mục lưu trên máy phải có trong trang Cookies").toEqual(["visit"]);

  await expect(foot.getByRole("link", { name: "RSS" })).toHaveAttribute("href", "/rss.xml");
  const rss = await page.request.get("/rss.xml");
  expect(rss.headers()["content-type"]).toContain("application/rss+xml");
  const feed = await page.evaluate((text) => {
    const doc = new DOMParser().parseFromString(text, "text/xml");
    return { error: doc.querySelector("parsererror")?.textContent, titles: [...doc.querySelectorAll("item > title")].map((t) => t.textContent) };
  }, await rss.text());
  expect(feed.error).toBeUndefined();
  expect(feed.titles).toHaveLength(7);
  expect(feed.titles, "RSS không được lộ tin nháp").not.toContainEqual(expect.stringContaining("nháp"));
});

test("ngày hiện dạng DD/MM/YYYY, tìm được theo cách viết đó; số không rời đơn vị", async ({ page }) => {
  for (const url of ["/", "/hieu-luc", "/tin/tin-p2", "/bao-mat"]) {
    await page.goto(url);
    const times = await page.locator("time").allTextContents();
    expect(times.filter((t) => !/^\d\d\/\d\d\/\d{4}$/.test(t)), url).toEqual([]);
    await expectNoSideways(page);
  }
  await page.goto("/?q=01/03/2020");
  await expect(page.locator("article")).toHaveCount(1);
  await page.locator("article a").click();
  await expect(page.locator(".story .lead")).toContainText("Áp dụng từ 01/03/2020");
  // Thu hẹp dần khung chữ: "8 fl oz" luôn nằm trọn trên một dòng.
  const split = await page.locator(".story .lead").evaluate((p) => {
    const node = p.firstChild!, start = node.textContent!.indexOf("8\u00a0fl"), range = document.createRange();
    range.setStart(node, start);
    range.setEnd(node, start + 7);
    const bad: number[] = [];
    for (let width = 340; width >= 120; width -= 5) {
      (p as HTMLElement).style.width = `${width}px`;
      if (new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size !== 1) bad.push(width);
    }
    return { start, bad };
  });
  expect(split.start).toBeGreaterThan(0);
  expect(split.bad, "số và đơn vị bị tách dòng").toEqual([]);
});
