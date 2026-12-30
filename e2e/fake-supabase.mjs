// Supabase giả cho phép thử: chỉ trả lời đúng những câu mà web hỏi, dữ liệu nằm trong bộ nhớ.
import http from "node:http";

export const LONG = "Đây là đoạn tóm tắt dài dùng để kiểm tra chữ không bị che trên màn hình nhỏ. ".repeat(6).trim();
const story = (id, region, topic, priority, title, status = "published", day = "2026-12-20") => ({
  id, slug: `tin-${id}`, title, summary: `${title}. ${LONG}`, why_it_matters: LONG, region, topic, priority, status,
  organizations: ["Tổ chức mẫu"], news_date: day, effective_on: null, published_at: null, created_at: `${day}T01:00:00Z`,
  articles: [{ id: `a-${id}`, title: "Bài nguồn mẫu", url: `https://example.com/${id}`, published_on: day, sources: { name: "Báo mẫu", domain: "example.com" } }],
  reviews: REVIEWS[id] ?? [],
});
// Mốc rất xa để phép thử không hỏng theo thời gian.
const on = (s, effective_on) => ({ ...s, effective_on });
const REVIEWS = {
  d2: [{ verdict: "held", note: "Tin nêu tên một công ty nhưng mới có báo dẫn lại, chưa mở được kết luận gốc.", changes: [], created_at: "2026-12-22T00:05:00Z" }],
  p1: [{
    verdict: "published", note: "Đã đối chiếu với văn bản gốc.", created_at: "2026-12-22T00:05:00Z",
    changes: [
      { field: "topic", from: "other", to: "regulatory" },
      { field: "summary", from: LONG, to: "" },
      { field: "effective_on", from: "2027-01-03", to: "2027-03-01" },
      { field: "articles", from: "", to: `https://example.com/${"van-ban-goc-".repeat(12)}` },
    ],
  }],
};
const seed = () => [
  story("p1", "vietnam", "regulatory", 1, "Tin mẫu nổi bật"),
  { ...on(story("p2", "vietnam", "supply_chain", 2, "Tin mẫu Việt Nam về nguồn cung"), "2020-01-01"), summary: `Áp dụng từ 1/3/2020 cho hộp 8 fl oz. ${LONG}` },
  on(story("p3", "vietnam", "gmp_quality", 2, "Tin mẫu Việt Nam về chất lượng"), "2099-03-01"),
  story("p4", "world", "approval", 2, "Tin mẫu thế giới về phê duyệt"),
  story("p6", "vietnam", "recall_safety", 2, "Tin mẫu thu hồi một lô thuốc"),
  story("p7", "world", "other", 3, "Tin mẫu về nguyên liệu nhập khẩu"),
  story("p5", "world", "research", 3, "Tin mẫu thế giới về nghiên cứu"),
  ...[1, 2, 3, 4].map((n) => story(`d${n}`, "world", "business", 2, `Tin nháp số ${n} với tiêu đề khá dài để thử xuống dòng`, "draft", "2026-12-21")),
];
let stories = seed();

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const user = (email) => ({
  id: "u1", aud: "authenticated", role: "authenticated", email, user_metadata: {}, created_at: "2026-01-01T00:00:00Z",
  app_metadata: email.startsWith("admin") ? { role: "admin" } : {},
});

http.createServer(async (req, res) => {
  const { pathname, searchParams: p } = new URL(req.url, "http://localhost");
  let body = "";
  for await (const chunk of req) body += chunk;
  const send = (data, { status = 200, total } = {}) => {
    res.writeHead(status, { "content-type": "application/json", ...(total === undefined ? {} : { "content-range": `0-49/${total}` }) });
    res.end(JSON.stringify(data));
  };

  if (pathname === "/reset") { stories = seed(); return send({}); }
  if (pathname === "/auth/v1/token") {
    const u = user(JSON.parse(body).email);
    const exp = Math.floor(Date.now() / 1000) + 3600;
    const token = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ ...u, sub: u.id, exp, session_id: "s" })}.${b64("gia")}`;
    return send({ access_token: token, token_type: "bearer", expires_in: 3600, expires_at: exp, refresh_token: "r", user: u });
  }
  if (pathname === "/auth/v1/user") return send(user("admin@example.com"));
  if (pathname === "/auth/v1/logout") return send({});
  if (pathname === "/rest/v1/runs") return send({ started_at: "2026-12-21T01:00:00Z", status: "success", stories_added: 4, duplicates_skipped: 0 });
  if (pathname !== "/rest/v1/stories") return send({ message: `Chưa giả lập ${pathname}` }, { status: 404 });

  const match = (s) => ["id", "slug", "region", "topic", "priority", "status"].every((key) => {
    const f = p.get(key);
    if (!f) return true;
    return f.startsWith("in.") ? f.slice(4, -1).split(",").includes(String(s[key])) : f === `eq.${s[key]}`;
  });
  const since = p.get("effective_on")?.replace("gte.", "");
  let rows = stories.filter((s) => match(s) && (!since || (s.effective_on ?? "") >= since));

  if (req.method === "PATCH") {
    const change = JSON.parse(body);
    if (change.title === "GÂY LỖI") return send({ message: "lỗi giả" }, { status: 500 });
    rows.forEach((s) => Object.assign(s, change, change.status === "published" && !s.published_at ? { published_at: new Date().toISOString() } : {}));
    return send(rows.map(({ id }) => ({ id })));
  }

  const words = [...(p.get("or") ?? "").matchAll(/ilike\.%(.*?)%/g)].map((m) => m[1].toLowerCase());
  if (words.length) rows = rows.filter((s) => words.some((w) => `${s.title} ${s.summary}`.toLowerCase().includes(w)));
  rows.sort((a, b) => b.news_date.localeCompare(a.news_date) || a.priority - b.priority);
  if (since) rows.sort((a, b) => a.effective_on.localeCompare(b.effective_on));
  const total = rows.length;
  const from = Number(p.get("offset") ?? 0);
  rows = rows.slice(from, from + Number(p.get("limit") ?? 1000));
  if (req.headers.accept?.includes("pgrst.object")) return send(rows[0] ?? null);
  send(rows, { total });
}).listen(54999, "127.0.0.1");
