import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cache } from "react";
import { supabaseKey, supabaseUrl } from "./env";
import { padDates, relatedTo, searchForms, STORY_COLUMNS, today, TOP_PRIORITY, type Filters, type Story } from "./news";

export const STORIES_TAG = "stories";
export const PAGE_SIZE = 30;
const PANEL_SIZE = 5;
const PANEL_POOL = PANEL_SIZE * 3 + 1; // đủ dư sau khi bỏ tin đã nằm ở bảng khác
const RELATED_POOL = 100;

/** Client ẩn danh: RLS chỉ trả về tin đã đăng. Lưu cache 5 phút, trừ khi tìm kiếm. */
function publicClient(cached: boolean) {
  return createClient(supabaseUrl(), supabaseKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) =>
        fetch(input, {
          ...init,
          ...(cached ? { next: { revalidate: 300, tags: [STORIES_TAG] } } : { cache: "no-store" }),
        }),
    },
  });
}

/** Mọi tin ra khỏi file này đều viết ngày dạng DD/MM/YYYY. */
const tidy = (s: Story): Story => ({ ...s, title: padDates(s.title), summary: padDates(s.summary), why_it_matters: padDates(s.why_it_matters) });

const latest = (cached: boolean) => publicClient(cached)
  .from("stories")
  .select(STORY_COLUMNS)
  .eq("status", "published")
  .order("news_date", { ascending: false, nullsFirst: false })
  .order("priority")
  .order("created_at", { ascending: false })
  .order("id");

/** Văn bản chưa tới ngày áp dụng, gần nhất trước. */
export async function upcomingStories(limit = 100): Promise<Story[]> {
  const { data, error } = await publicClient(true)
    .from("stories")
    .select(STORY_COLUMNS)
    .eq("status", "published")
    .gte("effective_on", today())
    .order("effective_on")
    .order("priority")
    .order("news_date", { ascending: false, nullsFirst: false })
    .order("id")
    .limit(limit)
    .overrideTypes<Story[], { merge: false }>();
  if (error) throw new Error(`Không đọc được mốc áp dụng: ${error.message}`);
  return data.map(tidy);
}

/**
 * Trang chủ: các bảng tin và lưới tin mới nhất. Một tin chỉ hiện ở một chỗ, trừ tin chính:
 * bảng "Sắp có hiệu lực" phải đủ mốc gần nhất nên vẫn nhắc lại tin đó.
 */
export async function homeStories() {
  const [page, top, recall, upcoming] = await Promise.all([
    listStories({ page: 1 }),
    latest(true).eq("priority", TOP_PRIORITY).limit(PANEL_POOL).overrideTypes<Story[], { merge: false }>(),
    latest(true).eq("topic", "recall_safety").limit(PANEL_POOL).overrideTypes<Story[], { merge: false }>(),
    upcomingStories(PANEL_SIZE),
  ]);
  const error = top.error ?? recall.error;
  if (error) throw new Error(`Không đọc được tin trang chủ: ${error.message}`);
  const [topStories, recallStories] = [top.data!.map(tidy), recall.data!.map(tidy)];
  const lead = topStories[0] ?? page.stories[0];
  const shown = new Set([lead?.id, ...upcoming.map((s) => s.id)]);
  const take = (list: Story[], size = list.length) => {
    const items = list.filter((s) => !shown.has(s.id)).slice(0, size);
    items.forEach((s) => shown.add(s.id));
    return items;
  };
  const recalls = take(recallStories, PANEL_SIZE);
  // Dưới 3 tin thì bảng gần như trống: để chúng ở lưới, vẫn có nhãn "Nổi bật".
  const rest = topStories.filter((s) => !shown.has(s.id));
  const tops = rest.length > 2 ? take(rest, PANEL_SIZE) : [];
  return { lead, upcoming, recalls, tops, feed: take(page.stories), hasNext: page.hasNext };
}

export async function listStories({ region, topic, q, page }: Filters) {
  const from = (page - 1) * PAGE_SIZE;
  let query = latest(!q).range(from, from + PAGE_SIZE); // lấy dư 1 tin để biết còn trang sau
  if (region) query = query.eq("region", region);
  if (topic) query = query.eq("topic", topic);
  if (q) query = query.or(searchForms(q).map((w) => `title.ilike.%${w}%,summary.ilike.%${w}%`).join());

  const { data, error } = await query.overrideTypes<Story[], { merge: false }>();
  if (error) throw new Error(`Không đọc được danh sách tin: ${error.message}`);
  return { stories: data.slice(0, PAGE_SIZE).map(tidy), hasNext: data.length > PAGE_SIZE };
}

export const getStory = cache(async (slug: string): Promise<Story | null> => {
  const { data, error } = await publicClient(true)
    .from("stories")
    .select(STORY_COLUMNS)
    .eq("status", "published")
    .eq("slug", slug)
    .maybeSingle()
    .overrideTypes<Story, { merge: false }>();
  if (error) throw new Error(`Không đọc được tin: ${error.message}`);
  return data && tidy(data);
});

/** Chọn trong 100 tin mới nhất. Lỗi ở đây không được làm hỏng trang đọc, nên chỉ bỏ mục này. */
export async function relatedStories(story: Story): Promise<Story[]> {
  const { data, error } = await latest(true).limit(RELATED_POOL).overrideTypes<Story[], { merge: false }>();
  if (error) {
    console.error("Không đọc được tin liên quan", error.message);
    return [];
  }
  return relatedTo(story, data.map(tidy));
}
