# Checklist kiểm tra nguồn tin

Dùng cho từng **bài** (một địa chỉ) trước khi nó làm nguồn cho một tin. Bài đạt khi qua đủ 7 mục; mục 7 chỉ áp dụng cho tin từ Cục Quản lý Dược và Bộ Y tế.

1. **Đọc được.** Đã mở đúng địa chỉ của bài và đọc nội dung. Trang chủ, trang danh sách và đoạn trích của công cụ tìm kiếm chưa được tính là bài.
2. **Cấp nguồn.** Biết bài thuộc cấp nào theo [nguon-tin.md](nguon-tin.md#cấp-nguồn). Bài nhắc tới văn bản, quyết định, cảnh báo của một cơ quan thì đã [tìm bản gốc](nguon-tin.md#tìm-bản-gốc): có bản gốc thì nó là nguồn chính, bài này là nguồn phụ. **Bản gốc** là chính văn bản đó: bản có chữ ký, trang công bố của cơ quan ban hành, hoặc toàn văn ở LuatVietnam hay Trung tâm DI&ADR Quốc gia; trang danh sách và bài dẫn lại thì không phải. So số, tên và nội dung trước khi nhận là bản gốc: nhiều dự thảo có tên gần giống nhau. Tin chỉ có nguồn cấp 4 thì tóm tắt nói rõ "theo thông cáo của <công ty>" hoặc "theo hãng luật <tên>".
3. **Ngày.** Biết cả ngày sự kiện (ngày ký, ngày ban hành, ngày cơ quan công bố) và ngày đăng bài. Ngày của tin là ngày sự kiện. Bài kể về một quyết định, chương trình hay danh mục mà không ghi số và ngày thì tra ra hai điều đó trước, vì báo có thể viết về văn bản cũ như tin mới. Đã tra mà không nguồn nào ghi ngày sự kiện thì dùng ngày đăng và nói rõ trong tóm tắt. Sự kiện đã quá 30 ngày là không đạt.
4. **Dữ kiện.** Mọi tên thuốc, tên công ty, số liệu, số văn bản, mốc thời gian định viết đều có trong bài. Dữ kiện không có trong bài thì bỏ khỏi tin. Hai nguồn ghi khác nhau thì theo bản gốc, chưa có bản gốc thì theo nguồn cấp cao hơn, và báo lại chỗ khác.
5. **Độc lập.** Biết bài tự đưa tin hay chép lại. Nhiều bài chép cùng một thông cáo, hoặc dẫn lại nhau, được tính là một nguồn.
6. **Hiệu lực và phạm vi.** Biết văn bản là dự thảo, đã ban hành nhưng chưa có hiệu lực, hay đang có hiệu lực, và áp dụng ở nước nào. Tin nêu đúng như vậy: dự thảo ghi rõ ở cả tiêu đề và tóm tắt, kèm hạn góp ý, hoặc ghi "nguồn không nêu hạn góp ý"; quyết định của nước khác chỉ nói về nước đó. Văn bản đã ban hành thì ghi ngày bắt đầu áp dụng vào cả tóm tắt và `effective_on`; có nhiều mốc thì `effective_on` là mốc áp dụng chung gần nhất chưa tới, các mốc khác để trong tóm tắt. Hạn góp ý, hạn báo cáo và ngày họp không phải là ngày áp dụng. `effective_on` để trống khi là dự thảo, khi nguồn không ghi ngày cụ thể, hoặc khi tin không nói về một văn bản. Văn bản đã ban hành mà nguồn không ghi ngày áp dụng thì tóm tắt nói đúng như vậy: "thông báo không nêu ngày áp dụng".
7. **Tin từ Cục Quản lý Dược và Bộ Y tế.** Đã tìm toàn văn theo số văn bản: thông tư ở trang Văn bản Chính phủ; thu hồi, cảnh báo thuốc ở Trung tâm DI&ADR Quốc gia; còn lại ở LuatVietnam. Có toàn văn là đã đối chiếu bản gốc. Không có thì dùng báo dẫn lại, với đủ ba điều kiện:
   - tin nêu số và ngày của văn bản;
   - tóm tắt có câu "theo báo <tên báo>, chưa đối chiếu được văn bản gốc";
   - số lô, số đăng ký chỉ được ghi khi ít nhất 2 báo độc lập (mục 5) ghi giống nhau.

## Ghi kết quả

Mỗi bài một dòng:

```
đạt | cấp 1 | <địa chỉ>
loại | mục 3 | sự kiện từ tháng 10/2026 | <địa chỉ>
```
