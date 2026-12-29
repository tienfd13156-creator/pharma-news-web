import { defineConfig, devices } from "@playwright/test";

const API = "http://127.0.0.1:54999";
const WEB = "http://127.0.0.1:3111";
// Ghi đè .env.local, nên phép thử không bao giờ chạm vào Supabase thật.
const env = { NEXT_PUBLIC_SUPABASE_URL: API, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "test", NEXT_PUBLIC_SITE_URL: WEB };

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 2,
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? [["github"], ["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: WEB,
    locale: "vi-VN",
    screenshot: "only-on-failure",
    trace: "on-first-retry",
    // Vẽ 3D liên tục bằng CPU rất chậm, nên mặc định tắt chuyển động; phép thử trang chủ tự bật lại.
    contextOptions: { reducedMotion: "reduce" },
    // Vẽ WebGL bằng CPU vì máy chạy thử không có card đồ họa.
    launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] },
  },
  projects: [
    { name: "dien-thoai", use: devices["Pixel 7"], testIgnore: /duyet-tin/ },
    { name: "may-tinh", use: devices["Desktop Chrome"], testIgnore: /duyet-tin/ },
    // Đăng và gỡ tin làm đổi kho tin giả dùng chung, nên chạy sau khi các phép thử đọc tin đã xong.
    { name: "duyet-tin", use: devices["Pixel 7"], testMatch: /duyet-tin/, dependencies: ["dien-thoai", "may-tinh"] },
  ],
  webServer: [
    { command: "node e2e/fake-supabase.mjs", url: `${API}/rest/v1/stories` },
    // Xóa dữ liệu mẫu mà Next nhớ từ lần thử trước.
    { command: "node -e \"fs.rmSync('.next/cache/fetch-cache',{recursive:true,force:true})\" && npm run build && npm run start -- -H 127.0.0.1 -p 3111", url: WEB, env, timeout: 180_000 },
  ],
});
