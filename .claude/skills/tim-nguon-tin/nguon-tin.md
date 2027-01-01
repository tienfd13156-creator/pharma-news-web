# Nguồn tin

## Cấp nguồn

1. **Cơ quan ban hành**: nơi ra chính văn bản, quyết định hoặc cảnh báo đó. Tệp PDF có số, ngày và chữ ký của văn bản cũng là cấp 1, dù trang trong bảng nào đăng nó.
2. **Chuyên ngành**: báo, trang chuyên về dược, y tế, pháp luật; bản sao toàn văn văn bản.
3. **Báo chung**.
4. **Tiếng nói một phía**: blog hãng luật, thông cáo của doanh nghiệp, kể cả khi trang cấp 2 đăng lại nguyên thông cáo.

## Nguồn cố định

`nguon.mts quet` đọc các bảng này: thêm, bớt hoặc sửa một dòng là đổi luôn nơi quét. Cột "Lưu ý" được in kèm khi nguồn có mục mới.

Cột "Từ khóa" quyết định mục nào được in; để trống là in hết. `thuốc` giữ mục có chữ đó, `-veterinary` loại mục có chữ đó, `~thuốc lá` bỏ qua cụm đó khi xét để "thuốc" không khớp nhầm. `#dược` là cả bộ từ khóa sau:

- `#dược`: thuốc, dược, vắc xin, vaccine, mỹ phẩm, sinh phẩm, ~thuốc lá, ~khói thuốc, ~hút thuốc, ~thầy thuốc, ~thuốc nam, ~thuốc nổ, ~thuốc diệt, ~thuốc bảo vệ, ~thuốc thú y

### Việt Nam

| Nguồn | Cấp | Địa chỉ | Từ khóa | Lưu ý |
| :-- | :-- | :-- | :-- | :-- |
| Văn bản Chính phủ, thông tư | 1 | https://vanban.chinhphu.vn/he-thong-van-ban?classid=1&mode=1&typegroupid=6 | #dược, byt, đấu thầu | Ngày trong danh sách là ngày ký. Mở trang chi tiết để lấy ngày hiệu lực, người ký và tệp PDF. Tệp lỗi hoặc là ảnh quét: chỉ viết điều trang chi tiết ghi. |
| Văn bản Chính phủ, nghị định | 1 | https://vanban.chinhphu.vn/he-thong-van-ban?classid=1&mode=1&typegroupid=4 | #dược, y tế, đấu thầu | Ngày trong danh sách là ngày ký. Mở trang chi tiết để lấy ngày hiệu lực, người ký và tệp PDF. Tệp lỗi hoặc là ảnh quét: chỉ viết điều trang chi tiết ghi. |
| Dự thảo Chính phủ lấy ý kiến | 1 | https://chinhphu.vn/du-thao-vbqppl | #dược, y tế, đấu thầu | Ngày trong danh sách là ngày bắt đầu lấy ý kiến. |
| Thanh tra Chính phủ, kết luận thanh tra | 1 | https://thanhtra.gov.vn/web/guest/ket-luan-thanh-tra?p_p_id=portal_cms_tintuc_PortalCmsTintucPortlet_INSTANCE_tjku&p_p_lifecycle=0&_portal_cms_tintuc_PortalCmsTintucPortlet_INSTANCE_tjku_delta=20 | #dược, y tế, bệnh viện, phòng bệnh, tiêm chủng, pasteur, dịch tễ | Ngày trong danh sách là ngày đăng. Lệnh `doc` với địa chỉ ở bảng này in 20 kết luận mới nhất rồi địa chỉ các tệp. Tệp là bản quét, phần chữ sai dấu và sai số: tải về rồi xem từng trang bằng công cụ Read. |
| LuatVietnam, dược phẩm | 2 | https://luatvietnam.vn/thuc-pham-duoc-pham-49-f1.html | #dược | Ngày đầu dòng là ngày đăng, ngày ký ở trong ngoặc. Chữ và số đôi khi bị chèn dấu cách: đọc kỹ từng con số. |
| LuatVietnam, y tế | 2 | https://luatvietnam.vn/y-te-suc-khoe-12-f1.html | #dược | Ngày đầu dòng là ngày đăng, ngày ký ở trong ngoặc. Chữ và số đôi khi bị chèn dấu cách: đọc kỹ từng con số. |
| Trung tâm DI&ADR Quốc gia, tin trong nước | 2 | https://canhgiacduoc.org.vn/Thongtinthuoc/ThongTinYDuoc.aspx | | Đăng lại thông báo của Cục Quản lý Dược, muộn 1-2 tuần, nhiều bài kèm PDF có chữ ký. Mục đầu danh sách không ghi ngày: mở bài để lấy số, ngày quyết định. |
| Trung tâm DI&ADR Quốc gia, điểm tin an toàn | 2 | https://canhgiacduoc.org.vn/CanhGiacDuoc/DiemTinCGD.aspx | | Bản dịch tin của cơ quan nước ngoài: nguồn chính là trang của cơ quan đó. Mục đầu danh sách không ghi ngày: ngày ở trong bài. |
| Sức khỏe & Đời sống, y tế | 2 | https://suckhoedoisong.vn/y-te.rss | #dược | Báo của Bộ Y tế. Tin về dự thảo, thông tư, quyết định: tìm thêm văn bản gốc. |
| Báo Đấu thầu | 2 | https://baodauthau.vn/rss/dau-thau-2.rss | #dược, vật tư y tế | Lấy bài về chính sách, thanh tra, giá thuốc; bỏ bài chỉ nói một gói thầu. |
| Doanh nhân Pháp luật Việt Nam, pháp luật | 2 | https://doanhnhan.baophapluat.vn/rss/chuyen-muc/phap-luat/feed.xml | #dược | Có bài riêng cho từng quyết định xử phạt, thu hồi của Cục Quản lý Dược, thường ghi số mà không ghi ngày quyết định. |
| VietTimes, y tế | 3 | https://viettimes.vn/rss/xa-hoi/y-te-120.rss | #dược | |
| Tuổi Trẻ, sức khỏe | 3 | https://tuoitre.vn/rss/suc-khoe.rss | #dược | |
| VnExpress, sức khỏe | 3 | https://vnexpress.net/rss/suc-khoe.rss | #dược | |
| VTV, y tế | 3 | https://vtv.vn/rss/y-te.rss | #dược | |
| Công an Nhân dân, xã hội | 3 | https://cand.vn/rss/xa-hoi-1434.rss | #dược | |

### Thế giới

| Nguồn | Cấp | Địa chỉ | Từ khóa | Lưu ý |
| :-- | :-- | :-- | :-- | :-- |
| FDA, tin mới về thuốc | 1 | https://www.fda.gov/drugs/news-events-human-drugs/whats-new-related-drugs | | "Draft" là dự thảo; "Final" là khuyến nghị của FDA, không bắt buộc. |
| FDA, thư cảnh báo | 1 | https://www.fda.gov/inspections-compliance-enforcement-and-criminal-investigations/compliance-actions-and-activities/warning-letters?search_api_fulltext=Drug+Evaluation | cgmp, active pharmaceutical, data integrity, -tobacco, -medical device | Ngày thứ nhất là ngày đăng, ngày thứ hai là ngày ký thư. "Close-out" là đóng hồ sơ cũ, không phải cảnh báo mới. |
| FDA, thu hồi thuốc | 1 | https://www.fda.gov/drugs/drug-safety-and-availability/drug-recalls | -veterinary | Thông báo do công ty phát hành, FDA đăng lại. |
| Công báo Liên bang Mỹ, FDA và HHS | 1 | https://www.federalregister.gov/api/v1/documents.json?per_page=200&order=newest&conditions%5Bagencies%5D%5B%5D=food-and-drug-administration&conditions%5Bagencies%5D%5B%5D=health-and-human-services-department&conditions%5Bpublication_date%5D%5Bgte%5D={MOC}&fields%5B%5D=title&fields%5B%5D=type&fields%5B%5D=publication_date&fields%5B%5D=abstract&fields%5B%5D=html_url | drug, biolog, pharmac, compounding, biosimilar, -information collection, -tobacco, -medical device, -animal, -notice of meeting, -closed meeting, -medicare | Chỉ đọc được phần tóm tắt; hạn góp ý, ngày họp ở mục `dates` của https://www.federalregister.gov/api/v1/documents/<số văn bản>.json. Văn bản công bố guidance: lấy trang guidance ở www.fda.gov làm nguồn chính. |
| EMA, hướng dẫn khoa học | 1 | https://www.ema.europa.eu/en/scientific-guidelines.xml | -veterinary | |
| EMA, thanh tra và GMP | 1 | https://www.ema.europa.eu/en/inspections.xml | -veterinary | Nhiều mục là trang hỏi đáp được sửa trên cùng một địa chỉ: chỉ lấy khi xác định được phần mới thêm. |
| EMA, lấy ý kiến | 1 | https://www.ema.europa.eu/en/public-consultations.xml | -veterinary | |
| EMA, thủ tục đăng ký | 1 | https://www.ema.europa.eu/en/regulatory-and-procedural-guideline.xml | -veterinary, -tracked change | Nhiều mục là trang hỏi đáp được sửa trên cùng một địa chỉ: chỉ lấy khi xác định được phần mới thêm. |
| EMA, tin tức | 1 | https://www.ema.europa.eu/en/news.xml | -veterinary | |
| ICH | 1 | https://ich.org/feed/ | | Bước 2 là dự thảo lấy ý kiến; bước 4 là bản được thông qua, có hiệu lực khi từng nước áp dụng. |
| WHO, cảnh báo sản phẩm y tế | 1 | https://www.who.int/teams/regulation-prequalification/incidents-and-SF/full-list-of-who-medical-product-alerts | | |
| WHO Prequalification | 1 | https://extranet.who.int/prequal/news | -vector control, -in vitro diagnostic | |
| PIC/S | 1 | https://picscheme.org/en/news?dateselect={NAM} | | Tin không có địa chỉ riêng: dùng địa chỉ của tài liệu nêu trong tin. |
| HSA Singapore | 1 | https://www.hsa.gov.sg/announcements | -etomidate, -vaporiser, -blood, -speech, -medical device | |
| MHRA, cảnh báo thuốc | 1 | https://www.gov.uk/drug-device-alerts.atom | -field safety, -device | Ưu tiên mức 1 và 2. Thông báo trước đó về cùng một thuốc: https://www.gov.uk/api/search.json?filter_format=medical_safety_alert&fields=title,link,public_timestamp&q=<tên thuốc> |
| MHRA, cập nhật an toàn thuốc | 1 | https://www.gov.uk/drug-safety-update.atom | | |
| MHRA, tin tức | 1 | https://www.gov.uk/search/news-and-communications.atom?organisations[]=medicines-and-healthcare-products-regulatory-agency | -medical device | |
| MHRA, blog thanh tra | 1 | https://mhrainspectorate.blog.gov.uk/feed/ | | Kinh nghiệm và kỳ vọng của thanh tra, không phải quy định mới. |
| ECA, tin GMP | 2 | https://www.gmp-compliance.org/files/ajax/ajax-all-news.php | | Đăng sau sự kiện 1-4 tuần: tìm ngày sự kiện và văn bản gốc nêu trong bài. Bỏ phần giới thiệu khóa học. |
| BioPharma Dive | 2 | https://www.biopharmadive.com/feeds/news/ | | |
| BioSpace, mục FDA | 2 | https://www.biospace.com/fda.rss | | |
| Big Molecule Watch | 4 | https://www.bigmoleculewatch.com/feed/ | | Blog hãng luật, đăng sau sự kiện 1-4 tuần. Biosimilar được duyệt: đối chiếu ở https://www.fda.gov/drugs/biosimilars/biosimilar-product-information |
| FDA Law Blog | 4 | https://www.thefdalawblog.com/feed/ | -tobacco, -marijuana, -feed | Blog hãng luật: tách sự việc khỏi ý kiến tác giả. |

## Tìm trên web

Chạy đủ các câu dưới đây bằng công cụ tìm kiếm web, thay `<tháng>` bằng tháng và năm hiện tại, giới hạn theo thời gian từ mốc và theo tên miền khi công cụ cho phép.

| Việc cần tìm | Câu tìm | Tên miền |
| :-- | :-- | :-- |
| Thu hồi, đình chỉ, xử phạt | `Cục Quản lý Dược thu hồi đình chỉ lưu hành thuốc <tháng>` | mọi báo Việt Nam |
| Đăng ký thuốc | `Cục Quản lý Dược cấp gia hạn giấy đăng ký lưu hành thuốc đợt <tháng>` | mọi báo Việt Nam |
| Văn bản, dự thảo | `Bộ Y tế thông tư nghị định dự thảo thuốc <tháng>` | mọi báo Việt Nam |
| GMP, cơ sở sản xuất | `nhà máy dược GMP Cục Quản lý Dược đánh giá thực hành tốt <tháng>` | mọi báo Việt Nam |
| Giá thuốc, đấu thầu | `giá thuốc kê khai đấu thầu thuốc bệnh viện <tháng>` | mọi báo Việt Nam |
| Quy định thế giới | `FDA EMA drug regulatory news <tháng>` | www.raps.org |
| Chất lượng, nguyên liệu | `API GMP import alert drug shortage India China <tháng>` | www.pharmabiz.com, www.raps.org |
| Sự kiện đang theo dõi | `<tên> <điều còn thiếu>`, mỗi sự kiện có `tim_tiep` là true một câu; có số văn bản thì chạy thêm câu dưới | mọi báo Việt Nam, hoặc trang của cơ quan ban hành |
| Toàn văn một văn bản | `"<số văn bản>" <tên thuốc hoặc trích yếu>`, chạy khi có số văn bản mà chưa có bản gốc; so lại số trong kết quả, vì công cụ hay trả về văn bản khác | canhgiacduoc.org.vn, luatvietnam.vn |

## Tìm bản gốc

Tìm theo thứ tự: liên kết trong bài, trang của cơ quan ban hành, rồi số văn bản (dòng "Toàn văn một văn bản" ở bảng trên). Trang của cơ quan ban hành là trang của họ ở bảng nguồn, kể cả kết luận của Thanh tra Chính phủ, hoặc một trong hai trang sau:

| Bản gốc | Nơi tìm | Cách đọc |
| :-- | :-- | :-- |
| Dự thảo, hướng dẫn, quy định của FDA | https://www.federalregister.gov/api/v1/documents.json?per_page=5&order=newest&conditions%5Bagencies%5D%5B%5D=food-and-drug-administration&conditions%5Bterm%5D=<từ trong tên> | `html_url` là địa chỉ của thông báo: thêm vào tin, vì ngày đăng và hạn góp ý ở đó. Lệnh `doc` in phần tóm tắt rồi toàn văn. |
| Thư phê duyệt, nhãn thuốc của FDA | https://api.fda.gov/drug/drugsfda.json?limit=5&search=products.brand_name:"<tên thuốc>" | Dấu cách trong tên viết thành `+`. Trong `application_docs`, `Letter` là thư, `Label` là nhãn; thuốc vừa duyệt vài ngày sau mới có. |

## Mở một trang

Mở mọi địa chỉ, kể cả tệp PDF, bằng lệnh này; nhiều trang, như FDA, từ chối `curl` gọi trực tiếp:

```bash
node .claude/skills/tim-nguon-tin/nguon.mts doc '<địa chỉ>'
```

Lệnh in phần chữ của trang web, PDF hoặc tệp Word, rồi các liên kết tới tệp đính kèm và trang của cơ quan quản lý: đi theo chúng để tới bản gốc. Văn bản dài thì ghi ra tệp tạm rồi đọc phần cần. Các trang cùng một tên miền thì mở lần lượt; www.fda.gov xin 30 giây giữa hai lần mở, nên xen kẽ với nguồn khác. Trang chỉ được ghi là không mở được khi lệnh `doc` đã báo lỗi hai lần.

Môi trường chạy chỉ mở được các tên miền trong tệp này: mọi trang ở các bảng trên, www.accessdata.fda.gov (thư và nhãn thuốc của FDA), www.govinfo.gov (toàn văn Công báo Liên bang Mỹ), datafiles.chinhphu.vn (tệp gốc của Chính phủ), baochinhphu.vn, baodautu.vn, cafef.vn, www.raps.org, www.pharmabiz.com, medcitynews.com, www.drugtopics.com, www.genengnews.com. Kết quả ở trang khác chỉ giúp dò ra sự kiện: tìm bài về sự kiện đó trên một trang mở được.

Các trang không mở được:

- `dav.gov.vn`, `moh.gov.vn` ngắt kết nối từ môi trường chạy. Thay bằng LuatVietnam, Trung tâm DI&ADR Quốc gia và báo, theo mục 7 của [checklist.md](checklist.md).
- `www.edqm.eu`, `thuvienphapluat.vn` chặn đọc tự động. Tin về Dược điển châu Âu lấy qua ECA; văn bản Việt Nam lấy qua LuatVietnam.
