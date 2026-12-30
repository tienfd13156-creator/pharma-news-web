@AGENTS.md

# Pharma News

## Cách viết chữ trong tin

Áp dụng cho `title`, `summary`, `why_it_matters`, khi tìm tin, duyệt tin hay sửa tin. Người đọc là người làm RA/QA ở Việt Nam, đọc trên điện thoại.

- **Ngày** viết đủ DD/MM/YYYY: `01/03/2027`. Nguồn không ghi năm thì suy ra từ ngày đăng bài; nguồn chỉ có tháng thì viết `tháng 7/2026`.
- **Đơn vị** theo hệ mét. Nguồn dùng fl oz, oz, lb, gallon, °F thì tính đổi: 1 fl oz Mỹ = 29,57 mL; 1 oz = 28,35 g; 1 lb = 453,6 g; 1 gallon Mỹ = 3,785 L; °C = (°F − 32) / 1,8. Quy cách sản phẩm và nhiệt độ bảo quản kèm số gốc trong ngoặc ở `summary` để đối chiếu được với nhãn và nguồn: tiêu đề "hộp 237 mL", tóm tắt "hộp 237 mL (8 fl oz)".
- **Số** cách đơn vị một dấu cách, phần thập phân dùng dấu phẩy: `0,3 mg/kg`, `3,8 tỷ USD`.

Riêng `news_date`, `effective_on`, `published_on` trong database là YYYY-MM-DD.

## Khi sửa web

- Chữ của tin lấy qua `lib/stories.ts`, hoặc bọc `tidyText` (`lib/news.ts`) nếu đọc thẳng từ Supabase như ở `/admin`. Hàm này thêm số 0 cho ngày và giữ số cùng đơn vị trên một dòng. Gặp đơn vị mới bị tách dòng thì thêm vào `MEASURE`.
- Ngày hiện bằng `numericDay`, có giờ thì `formatMoment`.
- Người dùng báo một lỗi hiển thị: tìm nguyên nhân gốc, sửa cho mọi tin, rồi thêm phép thử bắt được đúng lỗi đó.
- Đưa lên `main` là lên web thật ngay, và các agent chạy theo lịch cũng đọc hướng dẫn từ `main`.
