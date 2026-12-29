import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cache } from "react";
import { supabaseKey, supabaseUrl } from "./env";
import { relatedTo, STORY_COLUMNS, TOP_PRIORITY, type Filters, type Story } from "./news";

export const STORIES_TAG = "stories";
export const PAGE_SIZE = 30;
const PANEL_SIZE = 5;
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

const latest = (cached: boolean) => publicClient(cached)
  .from("stories")
  .select(STORY_COLUMNS)
  .eq("status", "published")
  .order("news_date", { ascending: false, nullsFirst: false })
  .order("priority")
  .order("created_at", { ascending: false })
  .order("id");

/** Trang chủ: hai bảng tin quan trọng và lưới tin mới nhất. Một tin chỉ hiện ở một chỗ. */
export async function homeStories() {
  const [page, top, recall] = await Promise.all([
    listStories({ page: 1 }),
    latest(true).eq("priority", TOP_PRIORITY).limit(PANEL_SIZE + 1).overrideTypes<Story[], { merge: false }>(),
    latest(true).eq("topic", "recall_safety").limit(PANEL_SIZE * 2 + 1).overrideTypes<Story[], { merge: false }>(),
  ]);
  const error = top.error ?? recall.error;
  if (error) throw new Error(`Không đọc được tin trang chủ: ${error.message}`);
  const lead = top.data![0] ?? page.stories[0];
  const shown = new Set([lead?.id]);
  const take = (list: Story[], size = list.length) => {
    const items = list.filter((s) => !shown.has(s.id)).slice(0, size);
    items.forEach((s) => shown.add(s.id));
    return items;
  };
  const recalls = take(recall.data!, PANEL_SIZE);
  const tops = take(top.data!, PANEL_SIZE);
  return { lead, recalls, tops, feed: take(page.stories), hasNext: page.hasNext };
}

export async function listStories({ region, topic, q, page }: Filters) {
  const from = (page - 1) * PAGE_SIZE;
  let query = latest(!q).range(from, from + PAGE_SIZE); // lấy dư 1 tin để biết còn trang sau
  if (region) query = query.eq("region", region);
  if (topic) query = query.eq("topic", topic);
  if (q) query = query.or(`title.ilike.%${q}%,summary.ilike.%${q}%`);

  const { data, error } = await query.overrideTypes<Story[], { merge: false }>();
  if (error) throw new Error(`Không đọc được danh sách tin: ${error.message}`);
  return { stories: data.slice(0, PAGE_SIZE), hasNext: data.length > PAGE_SIZE };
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
  return data;
});

/** Chọn trong 100 tin mới nhất. Lỗi ở đây không được làm hỏng trang đọc, nên chỉ bỏ mục này. */
export async function relatedStories(story: Story): Promise<Story[]> {
  const { data, error } = await latest(true).limit(RELATED_POOL).overrideTypes<Story[], { merge: false }>();
  if (error) {
    console.error("Không đọc được tin liên quan", error.message);
    return [];
  }
  return relatedTo(story, data);
}
