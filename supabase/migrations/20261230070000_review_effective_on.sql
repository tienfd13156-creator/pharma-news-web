-- Agent duyệt tin sửa được mốc áp dụng (effective_on): "from" là ngày đang có, "to" là ngày đúng; trống là không có mốc.
-- Mỗi lần sửa vẫn ghi vào reviews.changes. Phần còn lại của hàm giữ nguyên như 20261230000000_agent_review.sql.
create or replace function internal.review_story(p_story uuid, p_seen timestamptz, p jsonb) returns jsonb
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
      elsif f = 'effective_on' then
        if v_from <> coalesce(s.effective_on::text, '') then raise exception 'effective_on: đang là %, không phải %', coalesce(s.effective_on::text, 'trống'), v_from; end if;
        if v_to !~ '^(20\d\d-\d\d-\d\d)?$' then raise exception 'effective_on: phải là YYYY-MM-DD hoặc để trống, không phải %', v_to; end if;
        v_new := coalesce(to_jsonb(nullif(v_to, '')), 'null');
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
      topic = s.topic, priority = s.priority, news_date = s.news_date, effective_on = s.effective_on, organizations = s.organizations, status = 'published'
    where id = s.id;
  end if;

  insert into public.reviews (story_id, verdict, note, changes) values (s.id, p ->> 'verdict', btrim(p ->> 'note'), v_changes);
  return jsonb_build_object('result', p ->> 'verdict', 'changes', jsonb_array_length(v_changes));
end $$;
