# Pharma News

Web đọc tin ngành dược Việt Nam và thế giới. Mỗi sáng, một agent tìm tin và ghi nháp vào Supabase (`pharma-news`), một agent khác đối chiếu từng tin nháp với nguồn rồi đăng, hoặc giữ lại để người duyệt quyết định tại `/admin`.

```
6:00 /tim-nguon-tin -> tin nháp trong Supabase -> 7:00 /duyet-tin -> đạt: đăng lên web này
                                                                  -> chưa đạt: giữ nháp kèm lý do, quyết định ở /admin
```

## Tìm tin mới

Mở một phiên Claude Code trên repo này, có kết nối Supabase, rồi gõ `/tim-nguon-tin`. Gõ `/tim-nguon-tin chạy thử` để xem kết quả mà không ghi vào database. Mỗi lượt lấy tin từ lượt trước đến nay (lượt đầu tiên lùi 30 ngày), tối đa 10 tin. Muốn quét từ một ngày cụ thể thì nói ngày đó khi gọi.

Hướng dẫn cho agent nằm trong `.claude/skills/tim-nguon-tin/`:

- `SKILL.md`: các bước và giới hạn.
- `nguon-tin.md`: danh sách nguồn. Thêm, bớt nguồn bằng cách sửa bảng trong file này.
- `checklist.md`: 7 mục kiểm tra mỗi bài trước khi dùng làm nguồn.
- `nguon.mts`: script đọc các nguồn trong bảng và đọc nội dung một bài.

Môi trường chạy phải cho phép các tên miền có trong `nguon-tin.md`.

## Duyệt tin tự động

Gõ `/duyet-tin` để duyệt mọi tin nháp chưa xem, hoặc `/duyet-tin chạy thử` để xem kết quả mà không ghi. Agent mở lại nguồn của từng tin rồi chọn một trong ba: đăng, sửa đúng theo nguồn rồi đăng, hoặc giữ nháp. Lý do và những chỗ đã sửa hiện ngay dưới tin ở `/admin`. Tin giữ lại chỉ được xem lại khi tin hoặc bài nguồn của nó thay đổi; tin từng đăng rồi gỡ về nháp thì agent không đụng tới.

Hướng dẫn cho agent nằm trong `.claude/skills/duyet-tin/`:

- `SKILL.md`: các bước và giới hạn.
- `checklist.md`: 5 điều phải giữ nháp ngay và 8 mục phải đạt để được đăng.

Agent chỉ đổi được tin qua hàm `internal.review_story`; mỗi lần duyệt có một dòng trong bảng `reviews`. Bảng nằm trong `supabase/migrations/20261230000000_agent_review.sql`, bản hàm đang dùng nằm trong `supabase/migrations/20261230070000_review_effective_on.sql`; cả hai đã có trong project `pharma-news`.

## Lịch chạy hằng ngày

Lịch 6:00 (tìm tin) và 7:00 (duyệt tin) nằm ở https://claude.ai/code/routines. Mỗi lịch phải được gắn connector Supabase thì mới đọc và ghi được tin. Tắt lịch 7:00 thì mọi tin nháp lại chờ duyệt tay.

## Chạy trên máy

```bash
npm install
cp .env.example .env.local
npm run dev
```

Kiểm tra: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.

Phép thử giao diện: `npx playwright install chromium` (lần đầu), rồi `npm run test:e2e`. Chúng chạy trên Supabase giả trong `e2e/fake-supabase.mjs`, không chạm vào dữ liệu thật.

GitHub tự chạy tất cả mỗi khi đẩy code (`.github/workflows/kiem-tra.yml`). Khi lỗi, tải ảnh chụp ở mục Artifacts của lần chạy. Vercel vẫn deploy song song, không chờ kết quả này.

## Bật trang duyệt tin

1. Cột mốc áp dụng (`supabase/migrations/20261230020000_effective_on.sql`) phải có trong database trước khi đưa bản web dùng nó lên `main`.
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

Web đang chạy tại https://pharma-news-web.vercel.app (project Vercel `pharma-news-web`, vùng Singapore). Project đã nối với repo này: đẩy code lên `main` là web tự cập nhật.

## Quy ước

- Ngày trên web luôn là DD/MM/YYYY. Ngày đầy đủ viết trong nội dung tin (1/3/2027) được web tự thêm số 0 khi hiện; kho tin giữ nguyên. Số và đơn vị (8 fl oz, 250 mg) luôn nằm trên cùng một dòng (`tidyText` trong `lib/news.ts`).
- Đăng hoặc gỡ tin ở `/admin` có hiệu lực ngay. Tin do agent đăng, hoặc sửa thẳng trong Supabase, thì web cập nhật sau khoảng 5 phút.
- `priority = 1` được hiểu là quan trọng nhất và gắn nhãn "Nổi bật".

## Trang tin dạng lưới

- Tin chính là tin "Nổi bật" mới nhất. Bảng "Thu hồi & an toàn" và bảng "Nổi bật" hiện tối đa 5 tin mỗi bảng (dưới 3 tin nổi bật thì chúng nằm trong lưới), phần còn lại là tin mới nhất. Trong một trang, mỗi tin chỉ hiện một lần, trừ khi tin chính cũng nằm trong bảng "Sắp có hiệu lực".
- Mỗi trang 30 tin. Màu nền hình theo nhóm chủ đề: pháp lý và đăng ký xanh dương, chất lượng và cung ứng xanh lơ, phê duyệt và nghiên cứu tím, kinh doanh và giá vàng, thu hồi đỏ.
- Nhãn "Mới" gắn vào tin đăng sau lần ghé trước (nghỉ quá 30 phút là một lần ghé mới). Mốc này chỉ lưu trên trình duyệt của người đọc; lần đầu vào web thì chưa có nhãn.
- "Điểm tin nhanh" trên trang chủ mở 7 thẻ: tin đăng sau lần ghé trước lên đầu, rồi tới tin quan trọng. Người đọc tự chuyển bằng nút, phím mũi tên hoặc vuốt; thẻ không tự chạy.
- Bảng "Sắp có hiệu lực" hiện 5 văn bản gần ngày áp dụng nhất, lấy từ cột `effective_on`; đủ các mốc ở `/hieu-luc`. Agent tìm tin điền cột này, agent duyệt tin đối chiếu và sửa theo nguồn, người duyệt sửa được ở `/admin`. Qua ngày áp dụng thì tin tự rời bảng.
- Cuối trang đọc có tối đa 4 tin liên quan: cùng chủ đề hoặc cùng đơn vị, chọn trong 100 tin mới nhất.

## Chân trang, chính sách và RSS

- Email, điện thoại, đơn vị chủ quản và mạng xã hội điền trong `lib/site.ts`; mục để trống thì không hiện.
- Ba trang `/dieu-khoan`, `/bao-mat`, `/cookies` mô tả đúng những gì web đang làm. Thêm công cụ đo truy cập, quảng cáo, biểu mẫu, cookie hoặc mục `localStorage` mới thì sửa các trang này và đổi `POLICY_DAY` trong `lib/site.ts`.
- `/rss.xml` có 30 tin mới nhất. Đường dẫn trong đó lấy từ `NEXT_PUBLIC_SITE_URL`; trên Vercel, chưa đặt biến này thì dùng tên miền chính của project.

## Giao diện

Trình bày tin theo tinh thần tờ hướng dẫn sử dụng thuốc:

- Chữ Radio Canada (`app/layout.tsx`), vì chữ I, l và số 1 khác hẳn nhau, dễ đọc số lô và số đăng ký.
- Màu nào cũng có việc: xanh dương để bấm và định hướng, đỏ chỉ dành cho thu hồi và lỗi, vàng và xanh lá chỉ là trạng thái ở `/admin`; nền nhạt sau hình cho biết nhóm chủ đề. Các màu nằm ở đầu `app/globals.css`, cả sáng lẫn tối.
- Không đặt gì phía sau chữ. Hình 3D nằm trong khung riêng, có ghi tên và công thức.
- Trang chủ là lưới ô tin, màn hình rộng thì ô tìm và bộ lọc nằm trên đầu trang. Trang đọc để bài và tin liên quan ở giữa, hình và nguồn gốc bên phải. Điện thoại xếp một cột.

Hình 3D:

- `components/molecule-scene.ts` vẽ bằng Three.js; `molecule-data.ts` là tọa độ 3D của aspirin, artemisinin và penicillin G; `medicine.ts` dựng viên nang, viên nén và lọ thuốc tiêm.
- `figureOf` trong `lib/figures.ts` chọn hình: tin nói về hoạt chất, nguyên liệu thì dùng phân tử; nói về thuốc thì dùng hình thuốc.
- Mỗi trang có một khung `Specimen`; `data-figure` của khung quyết định hình. Đổi bộ lọc thì hình cũ tan ra, ráp thành hình mới. Nguyên tử tô theo quy ước CPK: cacbon xám, oxy đỏ, nitơ xanh, lưu huỳnh vàng, hydro trắng.
- Các ô tin nhỏ dùng ảnh chụp sẵn của chính các hình này trong `public/hinh/` (mỗi hình 3 góc, nền trong suốt). Thêm hình mới thì phải thêm đủ 3 ảnh.
- Three.js tải sau phần chữ. Tab ẩn hoặc hình đã cuộn khỏi màn hình thì dừng vẽ; máy bật "giảm chuyển động" thấy hình tĩnh; máy không có WebGL thấy ảnh chụp sẵn.
- Sáng/tối theo máy, đổi bằng nút trên đầu trang.

## Duyệt nhiều tin

Ở tab Nháp, đánh dấu từng tin hoặc bấm "Chọn tất cả", rồi "Đăng N tin". Mỗi lần tối đa 50 tin đang hiện. Tin đang sửa dở phải lưu trước.

## Học gì từ LiAi

| LiAi | Bằng chứng | Áp dụng ở đây |
| :-- | :-- | :-- |
| Trang liai.app dùng Flask-AppBuilder (Python), Bootstrap, jQuery | HTML tải từ `/static/appbuilder/` | Next.js, vì ở đây web là nơi đọc tin chính |
| File tĩnh trên Google Cloud Storage | URL `storage.googleapis.com/lightsum-app-prod-public` | Chưa cần lưu file |
| Gom tin theo cụm, tóm tắt 12 giờ gần nhất, 3-4 lần/ngày, bằng GPT-4 | [Video của tác giả, 10/2023](https://www.youtube.com/watch?v=Oq-6QRBek5Y) | Một `story` gồm nhiều `articles`, chạy khi được gọi |
| Tóm tắt từng bài bằng model mở của Google, tự chạy trên GPU Nvidia 2060 | Cùng video | Bản tin tự động đã tóm tắt sẵn |
| Nghe bản tóm tắt | Cùng video và trang Google Play | Đã bỏ: giọng đọc có sẵn trên máy không tự nhiên |
| Luôn dẫn link nguồn | liai.app | Mục "Nguồn gốc" ở mỗi tin |

Chưa tìm thấy thông tin công khai về database hay framework của app di động LiAi. Thông tin về model là của năm 2023, có thể đã thay đổi.
