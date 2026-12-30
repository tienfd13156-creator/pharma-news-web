import assert from "node:assert/strict";
import { test } from "node:test";
import { rssFeed } from "../lib/rss.ts";

test("RSS mã hóa ký tự đặc biệt và lấy ngày tạo khi chưa có ngày đăng", () => {
  const feed = rssFeed({ name: "Web", description: "Tin" }, "https://web.vn", [{
    id: "1", slug: "tin-a&b", title: "GMP & <b>\u0001", summary: "]]> 5 < 6", topic: "gmp_quality", published_at: null, created_at: "2026-12-27T18:00:00Z",
  }]);
  assert.match(feed, /<title>GMP &amp; &lt;b&gt;<\/title>/);
  assert.match(feed, /<link>https:\/\/web\.vn\/tin\/tin-a%26b<\/link>/);
  assert.match(feed, /<category>GMP &amp; chất lượng<\/category>/);
  assert.match(feed, /<description>\]\]&gt; 5 &lt; 6<\/description>/);
  assert.match(feed, /<pubDate>Sun, 27 Dec 2026 18:00:00 GMT<\/pubDate>/);
});
