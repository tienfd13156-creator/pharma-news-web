# Pharma News

Web đọc tin ngành dược Việt Nam và thế giới. Tin do bản tin tự động 7:00 sáng ghi vào Supabase (`pharma-news`) ở trạng thái nháp; người duyệt đăng tin tại `/admin`.

```
Bản tin 7:00 -> Supabase (stories, articles, sources, runs) -> web này
```

## Chạy trên máy

```bash
npm install
cp .env.example .env.local
npm run dev
```

Kiểm tra: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.

## Bật trang duyệt tin

1. Quyền duyệt tin (`supabase/migrations/20261227090000_admin_review.sql`) đã được thêm vào project `pharma-news` ngày 27/12/2026, không cần chạy lại.
2. Trong Supabase, vào Authentication > Users > Add user, tạo tài khoản với email và mật khẩu.
3. Cấp quyền trong SQL Editor, rồi đăng nhập tại `/admin`:

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}') || '{"role":"admin"}'
where email = 'EMAIL_CUA_BAN';
```

Quyền do RLS trong database quyết định, web chỉ chặn thêm một lớp. Không đặt secret key hay service_role key vào web.

## Deploy lên Vercel

Web đang chạy tại https://pharma-news-web.vercel.app (project Vercel `pharma-news-web`, vùng Singapore). Muốn tự deploy khi đẩy code: vào Settings > Git của project và nối với repo này.

## Quy ước

- Đăng hoặc gỡ tin ở `/admin` có hiệu lực ngay. Sửa thẳng trong Supabase thì web cập nhật sau khoảng 5 phút.
- `priority = 1` được hiểu là quan trọng nhất và gắn nhãn "Nổi bật".
- Nút "Nghe" dùng giọng đọc có sẵn trên thiết bị; máy không có giọng tiếng Việt sẽ báo cho người dùng.

## Học gì từ LiAi

| LiAi | Bằng chứng | Áp dụng ở đây |
| :-- | :-- | :-- |
| Trang liai.app dùng Flask-AppBuilder (Python), Bootstrap, jQuery | HTML tải từ `/static/appbuilder/` | Next.js, vì ở đây web là nơi đọc tin chính |
| File tĩnh trên Google Cloud Storage | URL `storage.googleapis.com/lightsum-app-prod-public` | Chưa cần lưu file |
| Gom tin theo cụm, tóm tắt 12 giờ gần nhất, 3-4 lần/ngày, bằng GPT-4 | [Video của tác giả, 10/2023](https://www.youtube.com/watch?v=Oq-6QRBek5Y) | Một `story` gồm nhiều `articles`, chạy 1 lần/ngày |
| Tóm tắt từng bài bằng model mở của Google, tự chạy trên GPU Nvidia 2060 | Cùng video | Bản tin tự động đã tóm tắt sẵn |
| Nghe bản tóm tắt | Cùng video và trang Google Play | Nút "Nghe" theo ngày và theo tin |
| Luôn dẫn link nguồn | liai.app | Mục "Nguồn gốc" ở mỗi tin |

Chưa tìm thấy thông tin công khai về database hay framework của app di động LiAi. Thông tin về model là của năm 2023, có thể đã thay đổi.
