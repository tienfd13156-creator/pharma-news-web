import { expect, test, type Page } from "@playwright/test";
import { expectNoSideways, expectTall } from "./helpers";

// Các phép thử này sửa dữ liệu chung nên chạy lần lượt.
test.describe.configure({ mode: "serial" });

async function login(page: Page, email: string) {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login/);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mật khẩu").fill("mat-khau-gia");
  await page.getByRole("button", { name: "Đăng nhập" }).click();
}

test("tài khoản không có quyền thì không vào được", async ({ page }) => {
  await login(page, "khach@example.com");
  await expect(page.getByText("chưa được cấp quyền duyệt tin")).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/login/);
});

test.describe("người duyệt", () => {
  test.beforeEach(async ({ page, request }) => {
    await request.post("http://127.0.0.1:54999/reset");
    await login(page, "admin@example.com");
    await expect(page.locator("article")).toHaveCount(4);
  });

  test("người đọc không thấy tin nháp", async ({ page }) => {
    await page.goto("/?q=Tin nháp số");
    await expect(page.getByText("Không có tin nào khớp.")).toBeVisible();
  });

  test("đọc và sửa tin không bị che chữ", async ({ page }) => {
    await expectNoSideways(page);
    await expectTall(page);
    const card = page.locator("article").first();
    await expect(card.getByRole("link", { name: /Bài nguồn mẫu/ })).toBeHidden();
    await card.getByText("Đọc đầy đủ và 1 nguồn").click();
    await expect(card.getByRole("link", { name: /Bài nguồn mẫu/ })).toBeVisible();
    await expect(card.locator(".teaser")).toBeHidden();
    await page.locator(".edit summary").first().click();
    const hidden = () => page.locator(".edit[open] textarea").evaluateAll((l) => l.filter((t) => t.scrollHeight > t.clientHeight + 1).length);
    expect(await hidden()).toBe(0);
    // Trình duyệt cũ chưa hỗ trợ field-sizing.
    await page.addStyleTag({ content: "textarea { field-sizing: fixed !important; }" });
    expect(await hidden()).toBe(0);
    await expectNoSideways(page);
  });

  test("thấy lý do agent giữ lại và chỗ agent đã sửa", async ({ page }) => {
    await expect(page.getByText("Agent giữ lại")).toHaveCount(1);
    await expect(page.locator("article", { hasText: "Tin nháp số 2" }).getByText("chưa mở được kết luận gốc")).toBeVisible();
    await page.getByRole("link", { name: "Đã đăng" }).click();
    const posted = page.locator("article", { hasText: "Agent đã đăng" });
    await expect(posted.getByRole("heading", { level: 2 })).toHaveText("Tin mẫu nổi bật");
    await posted.getByText("Agent đã sửa 4 chỗ").click();
    await expect(posted.getByText("Trước: Khác")).toBeVisible();
    await expect(posted.getByText("Sau: Pháp lý")).toBeVisible();
    await expect(posted.getByText("Bỏ: Đây là đoạn tóm tắt dài")).toBeVisible();
    await expect(posted.getByText("Trước: 03/01/2027")).toBeVisible();
    await expect(posted.getByText("Sau: 01/03/2027")).toBeVisible();
    await expect(posted.getByText("Thêm: https://example.com/van-ban-goc")).toBeVisible();
    await expectNoSideways(page);
    await expectTall(page);
  });

  test("lưu lỗi thì giữ phần đang sửa, lưu lại được", async ({ page }) => {
    const card = page.locator("article").first();
    await card.locator(".edit summary").click();
    const title = card.locator("[name=title]");
    await title.fill("GÂY LỖI");
    await card.getByRole("button", { name: "Lưu thay đổi" }).click();
    await expect(card.getByText("Chưa lưu được")).toBeVisible();
    await expect(title).toHaveValue("GÂY LỖI");
    await title.fill("Tiêu đề đã sửa");
    await card.getByRole("button", { name: "Lưu thay đổi" }).click();
    await expect(card.getByRole("heading", { level: 2 })).toHaveText("Tiêu đề đã sửa");
  });

  test("sửa mốc áp dụng thì tin vào bảng sắp có hiệu lực, xóa mốc thì ra", async ({ page }) => {
    const card = page.locator("article").first();
    const title = await card.getByRole("heading", { level: 2 }).innerText();
    await card.locator(".edit summary").click();
    await card.getByLabel(/Mốc áp dụng/).fill("2098-07-01");
    await card.getByRole("button", { name: "Lưu thay đổi" }).click();
    await expect(card.getByText("Mốc áp dụng: 01/07/2098")).toBeVisible();
    await card.getByRole("button", { name: "Đăng tin" }).click();
    await expect(page.locator("article")).toHaveCount(3);
    await page.goto("/");
    await expect(page.getByRole("region", { name: "Sắp có hiệu lực" }).getByRole("link", { name: title })).toBeVisible();
    await page.goto("/admin?trang_thai=published");
    const posted = page.locator("article").filter({ hasText: title });
    await posted.locator(".edit summary").click();
    await posted.getByLabel(/Mốc áp dụng/).fill("");
    await posted.getByRole("button", { name: "Lưu thay đổi" }).click();
    await expect(posted.getByText("Mốc áp dụng: 01/07/2098")).toHaveCount(0);
    await page.goto("/hieu-luc");
    await expect(page.getByRole("link", { name: title })).toHaveCount(0);
  });

  test("đăng một tin thì lên trang chủ ngay", async ({ page }) => {
    const card = page.locator("article").first();
    const title = await card.getByRole("heading", { level: 2 }).innerText();
    await page.goto("/?chu_de=business");
    await page.goto("/admin");
    await card.getByRole("button", { name: "Đăng tin" }).click();
    await expect(page.locator("article")).toHaveCount(3);
    await page.goto("/?chu_de=business");
    await expect(page.getByRole("link", { name: title })).toBeVisible();
  });

  test("hoàn tác khi đăng nhầm một tin", async ({ page }) => {
    const bar = page.locator(".bulk");
    await page.getByLabel("Chọn tin này").first().check();
    await page.locator("article").first().getByRole("button", { name: "Đăng tin" }).click();
    await expect(bar.getByText("Đã chuyển 1 tin sang Đã đăng.")).toBeVisible();
    await expect(bar.getByRole("button", { name: "Đăng", exact: true })).toBeDisabled();
    await bar.getByRole("button", { name: "Hoàn tác" }).click();
    await expect(page.locator("article")).toHaveCount(4);
    await expect(bar.getByRole("button", { name: "Hoàn tác" })).toHaveCount(0);
    await page.goto("/?chu_de=business");
    await expect(page.getByText("Không có tin nào khớp.")).toBeVisible();
  });

  test("hoàn tác cả loạt kể cả khi đã hết tin nháp", async ({ page }) => {
    const bar = page.locator(".bulk");
    await bar.getByRole("button", { name: "Chọn tất cả" }).click();
    await bar.getByRole("button", { name: "Đăng 4 tin" }).click();
    await expect(page.locator("article")).toHaveCount(0);
    await bar.getByRole("button", { name: "Hoàn tác" }).click();
    await expect(page.locator("article")).toHaveCount(4);
    await expect(bar.getByText("Đã hoàn tác, 4 tin về lại Nháp.")).toBeVisible();
  });

  test("chọn nhiều tin để bỏ qua và đăng cùng lúc", async ({ page }) => {
    const bar = page.locator(".bulk");
    await expect(bar.getByRole("button", { name: "Đăng", exact: true })).toBeDisabled();
    await page.getByLabel("Chọn tin này").first().check();
    await bar.getByRole("button", { name: "Bỏ qua" }).click();
    await expect(bar.getByText("Đã bỏ qua 1 tin.")).toBeVisible();
    await expect(page.locator("article")).toHaveCount(3);
    await bar.getByRole("button", { name: "Chọn tất cả" }).click();
    await bar.getByRole("button", { name: "Đăng 3 tin" }).click();
    await expect(page.locator("article")).toHaveCount(0);
  });

  test("không đăng hàng loạt tin đang sửa dở", async ({ page }) => {
    const card = page.locator("article").first();
    await card.getByLabel("Chọn tin này").check();
    await card.locator(".edit summary").click();
    await card.locator("[name=title]").fill("Đang sửa dở");
    await page.locator(".bulk").getByRole("button", { name: "Đăng 1 tin" }).click();
    await expect(page.getByText("1 tin đã chọn đang sửa dở")).toBeVisible();
    await expect(page.locator("article")).toHaveCount(4);
  });
});
