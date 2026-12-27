import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cache } from "react";
import { supabaseKey, supabaseUrl } from "./env";
import { STORY_COLUMNS, type Filters, type Story } from "./news";

export const STORIES_TAG = "stories";
export const PAGE_SIZE = 20;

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

export async function listStories({ region, topic, q, page }: Filters) {
  const from = (page - 1) * PAGE_SIZE;
  let query = publicClient(!q)
    .from("stories")
    .select(STORY_COLUMNS)
    .eq("status", "published")
    .order("news_date", { ascending: false, nullsFirst: false })
    .order("priority")
    .order("created_at", { ascending: false })
    .order("id")
    .range(from, from + PAGE_SIZE); // lấy dư 1 tin để biết còn trang sau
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
