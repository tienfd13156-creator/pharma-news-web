-- Mốc áp dụng của văn bản, cho bảng "Sắp có hiệu lực". Null: tin không có mốc nào.
alter table public.stories add column effective_on date;
comment on column public.stories.effective_on is
  'Ngày văn bản trong tin bắt đầu áp dụng, đúng như nguồn ghi. Null nếu không có, hoặc mới là dự thảo.';
create index stories_effective_on on public.stories (effective_on) where status = 'published';

-- Người duyệt được sửa thêm cột này; RLS cũ vẫn quyết định ai là người duyệt.
grant update (effective_on) on public.stories to authenticated;

-- Hàm ghi tin nháp: như cũ, chỉ nhận thêm effective_on (không bắt buộc).
create or replace function internal.ingest_story(p_run uuid, p jsonb)
 returns jsonb
 language plpgsql
 set search_path to ''
as $function$
declare a jsonb; v_story uuid; v_source uuid; v_slug text; v_domain text; v_added int := 0; v_n int;
begin
 if jsonb_array_length(coalesce(p->'articles','[]'::jsonb))=0 then raise exception 'story needs at least one article'; end if;
 select ar.story_id into v_story from public.articles ar
  where ar.url_key in (select internal.url_key(x->>'url') from jsonb_array_elements(p->'articles') x) limit 1;
 if v_story is not null then
  update public.runs set duplicates_skipped=duplicates_skipped+1 where id=p_run;
  return jsonb_build_object('result','duplicate','story_id',v_story);
 end if;
 v_story := nullif(p->>'existing_story_id','')::uuid;
 if v_story is null then
  v_slug := p->>'slug';
  if exists(select 1 from public.stories where slug=v_slug) then v_slug := v_slug||'-'||left(gen_random_uuid()::text,8); end if;
  insert into public.stories(slug,title,summary,why_it_matters,region,topic,organizations,priority,news_date,effective_on,run_id)
  values(v_slug,p->>'title',p->>'summary',p->>'why_it_matters',p->>'region',p->>'topic',
   array(select jsonb_array_elements_text(coalesce(p->'organizations','[]'::jsonb))),
   coalesce((p->>'priority')::smallint,2::smallint),(p->>'news_date')::date,nullif(p->>'effective_on','')::date,p_run) returning id into v_story;
  update public.runs set stories_added=stories_added+1 where id=p_run;
 end if;
 for a in select * from jsonb_array_elements(p->'articles') loop
  v_domain := lower(split_part(split_part(internal.url_key(a->>'url'),'/',1),'?',1));
  insert into public.sources(domain,name) values(v_domain,coalesce(a->>'source',v_domain))
   on conflict(domain) do update set domain=excluded.domain returning id into v_source;
  insert into public.articles(story_id,source_id,title,url,url_key,published_on)
   values(v_story,v_source,a->>'title',a->>'url',internal.url_key(a->>'url'),(a->>'published_on')::date)
   on conflict(url_key) do nothing;
  get diagnostics v_n = row_count; v_added := v_added+v_n;
 end loop;
 return jsonb_build_object('result','saved','story_id',v_story,'articles_added',v_added);
end $function$;

-- Điền mốc cho 9 tin đã có, lấy đúng ngày đang ghi trong tóm tắt của chính tin đó.
update public.stories s set effective_on = v.day::date
from (values
  ('luat-54-2026-qh16-sua-luat-duoc-gia-ban-buon-sinh-pham-tuong-tu-2026-12-25', '2027-03-01'),
  ('thong-tu-63-2026-gacp-viet-nam-nuoi-trong-thu-hai-duoc-lieu-2026-12-27', '2027-03-01'),
  ('thong-tu-65-2026-tt-byt-che-bien-duoc-lieu-bao-che-thuoc-co-truyen-2026-12-25', '2027-03-01'),
  ('thong-tu-66-2026-tt-byt-chat-luong-thuoc-co-truyen-duoc-lieu-2026-12-25', '2027-03-01'),
  ('thong-tu-68-2026-tt-byt-dang-ky-thuoc-co-truyen-duoc-lieu-2026-12-28', '2027-03-01'),
  ('ich-q1-do-on-dinh-ema-thong-qua-hieu-luc-10-6-2027-2026-12-10', '2027-06-10'),
  ('cat-giam-thu-tuc-duoc-my-pham-phan-cap-dia-phuong-2026-12-27', '2027-07-01'),
  ('nganh-duoc-2027-cuc-quan-ly-duoc-du-kien-7-thong-tu-2026-12-28', '2027-07-01'),
  ('eu-luat-duoc-moi-co-hieu-luc-2026-12-23', '2028-12-24')
) as v(slug, day)
where s.slug = v.slug and s.effective_on is null;
