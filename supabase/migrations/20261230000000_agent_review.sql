-- Agent duyệt tin (/duyet-tin): ghi lại tin nào đã đăng, tin nào giữ nháp, vì sao, và đã sửa gì.
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.stories(id) on delete cascade,
  verdict text not null check (verdict in ('published', 'held')),
  note text not null check (btrim(note) <> ''),
  changes jsonb not null default '[]',
  created_at timestamptz not null default now()
);
create index on public.reviews (story_id, created_at desc);

alter table public.reviews enable row level security;
revoke all on public.reviews from anon, authenticated;
grant select on public.reviews to authenticated;
create policy "admin reads reviews" on public.reviews for select to authenticated
  using ((select auth.jwt()) -> 'app_metadata' ->> 'role' = 'admin');

-- Tin nháp agent cần xem: chưa xem lần nào, hoặc tin hay bài nguồn đã đổi từ lần xem trước.
-- Tin từng đăng rồi được gỡ về nháp là quyết định của người dùng, nên không vào đây.
create view internal.review_queue with (security_invoker = true) as
select s.id, v.seen, s.title, s.summary, s.why_it_matters, s.region, s.topic, s.priority, s.news_date,
  s.organizations, v.articles, s.created_at
from public.stories s
cross join lateral (
  select greatest(s.updated_at, max(a.created_at)) as seen,
    coalesce(jsonb_agg(jsonb_build_object('url', a.url, 'title', a.title, 'source', src.name, 'published_on', a.published_on)
      order by a.created_at, a.id), '[]') as articles
  from public.articles a join public.sources src on src.id = a.source_id
  where a.story_id = s.id
) v
where s.status = 'draft' and s.published_at is null
  and not exists (select 1 from public.reviews r where r.story_id = s.id and r.created_at >= v.seen);

-- Cách duy nhất agent được đổi tin. p_seen là `seen` lấy từ hàng chờ: tin đã đổi từ lúc đó thì không làm gì.
-- p: {"verdict": "published" | "held", "note": "...",
--     "edits": [{"field": "...", "from": "câu cũ", "to": "câu mới"}], "articles": [bài thêm, như ingest_story]}
create function internal.review_story(p_story uuid, p_seen timestamptz, p jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare
  s public.stories;
  e jsonb; f text; v_from text; v_to text; v_old text; v_new jsonb;
  v_changes jsonb := '[]';
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  if coalesce(p ->> 'verdict', '') not in ('published', 'held') then
    raise exception 'verdict phải là published hoặc held';
  end if;
  select * into s from public.stories where id = p_story for update;
  if not found then raise exception 'không có tin %', p_story; end if;
  if s.status <> 'draft' or s.published_at is not null then
    return jsonb_build_object('result', 'skipped', 'reason', 'tin không còn là nháp chưa đăng');
  end if;
  if p_seen is distinct from (select greatest(s.updated_at, max(a.created_at)) from public.articles a where a.story_id = s.id) then
    return jsonb_build_object('result', 'changed', 'reason', 'tin đã đổi từ lúc đọc, hãy đọc lại từ hàng chờ');
  end if;

  if p ->> 'verdict' = 'held' then
    if jsonb_array_length(coalesce(p -> 'edits', '[]')) + jsonb_array_length(coalesce(p -> 'articles', '[]')) > 0 then
      raise exception 'giữ nháp thì để nguyên tin, chỉ ghi note';
    end if;
  else
    for e in select * from jsonb_array_elements(coalesce(p -> 'edits', '[]')) loop
      f := e ->> 'field'; v_from := coalesce(e ->> 'from', ''); v_to := btrim(coalesce(e ->> 'to', ''));
      v_new := null;
      if f in ('title', 'summary', 'why_it_matters') then
        v_old := to_jsonb(s) ->> f;
        if v_from = '' or length(v_old) - length(replace(v_old, v_from, '')) <> length(v_from) then
          raise exception '%: "from" phải có đúng một lần trong tin: %', f, v_from;
        end if;
        v_new := to_jsonb(btrim(regexp_replace(replace(v_old, v_from, v_to), ' {2,}', ' ', 'g')));
        if v_new = '""' then raise exception '%: không được để trống', f; end if;
      elsif f in ('news_date', 'region', 'topic', 'priority') then
        if v_from <> coalesce(to_jsonb(s) ->> f, '') then raise exception '%: đang là %, không phải %', f, to_jsonb(s) ->> f, v_from; end if;
        v_new := to_jsonb(v_to);
      elsif f = 'organizations' then
        if v_from <> all (s.organizations) then raise exception 'organizations: không có %', v_from; end if;
        v_new := to_jsonb(case when v_to = '' then array_remove(s.organizations, v_from) else array_replace(s.organizations, v_from, v_to) end);
      elsif f = 'articles' and v_to = '' then
        delete from public.articles a where a.story_id = s.id and a.url = v_from;
        if not found then raise exception 'articles: tin không có bài %', v_from; end if;
      else
        raise exception 'không sửa được trường %', f;
      end if;
      if v_new is not null then s := jsonb_populate_record(s, jsonb_build_object(f, v_new)); end if;
      v_changes := v_changes || jsonb_build_object('field', f, 'from', v_from, 'to', v_to);
    end loop;

    if jsonb_array_length(coalesce(p -> 'articles', '[]')) > 0 then
      v_new := internal.ingest_story(null, jsonb_build_object('existing_story_id', s.id, 'articles', p -> 'articles'));
      if v_new ->> 'result' <> 'saved' then raise exception 'articles: địa chỉ đã gắn với tin %', v_new ->> 'story_id'; end if;
      select v_changes || jsonb_agg(jsonb_build_object('field', 'articles', 'from', '', 'to', x ->> 'url')) into v_changes
        from jsonb_array_elements(p -> 'articles') x;
    end if;
    if not exists (select 1 from public.articles a where a.story_id = s.id) then
      raise exception 'tin phải còn ít nhất một bài nguồn';
    end if;
    if s.news_date is null or s.news_date not between v_today - 30 and v_today then
      raise exception 'news_date phải nằm trong 30 ngày gần đây, đang là %', s.news_date;
    end if;
    update public.stories set title = s.title, summary = s.summary, why_it_matters = s.why_it_matters, region = s.region,
      topic = s.topic, priority = s.priority, news_date = s.news_date, organizations = s.organizations, status = 'published'
    where id = s.id;
  end if;

  insert into public.reviews (story_id, verdict, note, changes) values (s.id, p ->> 'verdict', btrim(p ->> 'note'), v_changes);
  return jsonb_build_object('result', p ->> 'verdict', 'changes', jsonb_array_length(v_changes));
end $$;
revoke all on function internal.review_story(uuid, timestamptz, jsonb) from public, anon, authenticated;
