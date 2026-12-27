-- Cho tài khoản có app_metadata.role = 'admin' đọc mọi tin và duyệt tin.
-- Khách và tài khoản thường vẫn chỉ đọc được tin đã đăng.
create policy "admin reads all stories" on public.stories for select to authenticated
  using ((select auth.jwt()) -> 'app_metadata' ->> 'role' = 'admin');

create policy "admin reads all articles" on public.articles for select to authenticated
  using ((select auth.jwt()) -> 'app_metadata' ->> 'role' = 'admin');

create policy "admin reads runs" on public.runs for select to authenticated
  using ((select auth.jwt()) -> 'app_metadata' ->> 'role' = 'admin');

create policy "admin updates stories" on public.stories for update to authenticated
  using ((select auth.jwt()) -> 'app_metadata' ->> 'role' = 'admin')
  with check ((select auth.jwt()) -> 'app_metadata' ->> 'role' = 'admin');

grant select on public.runs to authenticated;
-- Chỉ các cột nội dung; không cho sửa id, slug, run_id hay mốc thời gian.
grant update (title, summary, why_it_matters, region, topic, priority, status)
  on public.stories to authenticated;
