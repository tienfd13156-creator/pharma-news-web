export const REGIONS = { vietnam: "Việt Nam", world: "Thế giới" } as const;

export const TOPICS = {
  regulatory: "Pháp lý",
  registration: "Đăng ký thuốc",
  gmp_quality: "GMP & chất lượng",
  approval: "Phê duyệt thuốc",
  recall_safety: "Thu hồi & an toàn",
  patent_generic: "Patent & generic",
  tender_pricing: "Đấu thầu & giá",
  supply_chain: "Chuỗi cung ứng",
  business: "Doanh nghiệp & M&A",
  research: "Nghiên cứu",
  other: "Khác",
} as const;

export const STATUSES = { draft: "Nháp", published: "Đã đăng", archived: "Lưu trữ" } as const;

/** Schema chỉ quy định 1..3; web hiểu 1 là quan trọng nhất. */
export const TOP_PRIORITY = 1;

export type Region = keyof typeof REGIONS;
export type Topic = keyof typeof TOPICS;
export type Status = keyof typeof STATUSES;

export type Article = {
  id: string;
  title: string;
  url: string;
  published_on: string | null;
  sources: { name: string; domain: string } | null;
};

export type Story = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  why_it_matters: string;
  region: Region;
  topic: Topic;
  organizations: string[];
  priority: number;
  status: Status;
  news_date: string | null;
  effective_on: string | null; // ngày văn bản trong tin bắt đầu áp dụng
  published_at: string | null;
  created_at: string;
  articles: Article[];
};

export const STORY_COLUMNS =
  "id,slug,title,summary,why_it_matters,region,topic,organizations,priority,status,news_date,effective_on,published_at,created_at,articles(id,title,url,published_on,sources(name,domain))";

const has = <T extends object>(obj: T, key: unknown): key is keyof T =>
  typeof key === "string" && Object.hasOwn(obj, key);

export const isRegion = (v: unknown): v is Region => has(REGIONS, v);
export const isTopic = (v: unknown): v is Topic => has(TOPICS, v);
export const isStatus = (v: unknown): v is Status => has(STATUSES, v);

export type Filters = { region?: Region; topic?: Topic; q?: string; page: number };
type Params = Record<string, string | string[] | undefined>;

export function parseFilters(params: Params): Filters {
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const region = one(params.khu_vuc);
  const topic = one(params.chu_de);
  const page = Number(one(params.trang));
  return {
    region: isRegion(region) ? region : undefined,
    topic: isTopic(topic) ? topic : undefined,
    q: cleanSearch(one(params.q) ?? "") || undefined,
    page: Number.isInteger(page) && page > 1 && page <= 1000 ? page : 1,
  };
}

/** Bỏ ký tự có nghĩa đặc biệt trong bộ lọc PostgREST và LIKE. */
export function cleanSearch(q: string): string {
  return q.replace(/[,()"'\\%*:_]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
}

export function filterHref(f: Partial<Filters>): string {
  const p = new URLSearchParams();
  if (f.region) p.set("khu_vuc", f.region);
  if (f.topic) p.set("chu_de", f.topic);
  if (f.q) p.set("q", f.q);
  if (f.page && f.page > 1) p.set("trang", String(f.page));
  const s = p.toString();
  return s ? `/?${s}` : "/";
}

const VN = "Asia/Ho_Chi_Minh";

/** Ngày của tin, dạng YYYY-MM-DD theo giờ Việt Nam. */
export function storyDay(s: Pick<Story, "news_date" | "created_at">): string {
  return s.news_date ?? new Date(s.created_at).toLocaleDateString("en-CA", { timeZone: VN });
}

/** 2027-03-01 thành 01/03/2027. */
export const numericDay = (day: string) => day.split("-").reverse().join("/");

/** Thời điểm theo giờ Việt Nam: 05/03/2026, 08:02. */
export const formatMoment = (iso: string) => new Date(iso).toLocaleString("en-GB", { timeZone: VN, day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

const FULL_DATE = /(?<![\d/])(\d{1,2})\/(\d{1,2})\/(20\d\d|19\d\d)(?![\d/])/g;

/** Ngày viết trong nội dung tin: 1/3/2027 thành 01/03/2027. Ngày không có năm và số văn bản như 68/2026/TT-BYT giữ nguyên. */
export const padDates = (text: string) => text.replace(FULL_DATE, (all, d: string, m: string, y: string) =>
  +d >= 1 && +d <= 31 && +m >= 1 && +m <= 12 ? `${d.padStart(2, "0")}/${m.padStart(2, "0")}/${y}` : all);

const MEASURE = /(\d) (?:(?:tỷ|triệu|nghìn) (?:USD|EUR|đồng)|fl oz|tỷ|triệu|nghìn|oz|mg|mcg|µg|μg|ng|g|kg|mL|ml|L|lít|IU|UI|USD|EUR|đồng|%|°C)(?![\p{L}\p{N}])/gu;

/** Số và đơn vị nối bằng dấu cách không ngắt, nên "8 fl oz" hay "250 mg" không bị tách ra hai dòng. */
export const keepUnits = (text: string) => text.replace(MEASURE, (all) => all.replaceAll(" ", "\u00a0"));

/** Cách hiện mọi đoạn chữ của tin. */
export const tidyText = (text: string) => keepUnits(padDates(text));

/** Kho tin có cả 1/3/2027 lẫn 01/03/2027, nên tìm ngày thì tìm cả hai cách viết. */
export const searchForms = (q: string) => [...new Set([q, padDates(q), q.replace(FULL_DATE, (_, d: string, m: string, y: string) => `${+d}/${+m}/${y}`)])];

export const isDay = (v: string) => /^20\d\d-\d\d-\d\d$/.test(v) && new Date(`${v}T00:00:00Z`).toJSON()?.startsWith(v) === true;

export const today = (now = new Date()) => now.toLocaleDateString("en-CA", { timeZone: VN });

/** Thời gian còn lại tới một ngày chưa qua: đếm ngày trong 3 tháng cuối, xa hơn thì đếm tháng. */
export function countdown(day: string, from = today()): string {
  const days = Math.round((Date.parse(day) - Date.parse(from)) / 86_400_000);
  if (days <= 0) return "từ hôm nay";
  return days <= 90 ? `còn ${days} ngày` : `còn khoảng ${Math.round(days / 30.4)} tháng`;
}

/** Gom các tin đã xếp theo mốc áp dụng thành từng ngày. */
export function byEffectiveDay<T extends Pick<Story, "effective_on">>(stories: T[]): [string, T[]][] {
  const days = new Map<string, T[]>();
  for (const s of stories) if (s.effective_on) days.set(s.effective_on, [...(days.get(s.effective_on) ?? []), s]);
  return [...days];
}

export function sourceNames(s: Story): string[] {
  return [...new Set(s.articles.map((a) => a.sources?.name ?? new URL(a.url).hostname))];
}

type Linkable = Pick<Story, "id" | "topic" | "region" | "organizations">;

/** Tin cùng chủ đề hoặc cùng đơn vị, sát nhất trước; điểm bằng nhau thì giữ thứ tự mới trước. Chỉ cùng khu vực thì chưa tính là liên quan. */
export function relatedTo<T extends Linkable>(story: Linkable, others: T[], size = 4): T[] {
  const orgs = new Set(story.organizations);
  return others
    .filter((o) => o.id !== story.id)
    .map((o) => ({ o, link: (o.topic === story.topic ? 3 : 0) + 2 * new Set(o.organizations.filter((n) => orgs.has(n))).size, near: o.region === story.region ? 1 : 0 }))
    .filter(({ link }) => link > 0)
    .sort((a, b) => b.link + b.near - a.link - a.near)
    .slice(0, size)
    .map(({ o }) => o);
}
