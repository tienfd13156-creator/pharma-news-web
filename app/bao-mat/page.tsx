import type { Metadata } from "next";
import Link from "next/link";
import { Policy } from "@/components/policy";

export const metadata: Metadata = { title: "Chính sách bảo mật", description: "Pharma News biết gì về người đọc và dùng vào việc gì." };

export default function PrivacyPage() {
  return (
    <Policy title="Chính sách bảo mật">
      <p>Bạn đọc tin mà không cần tài khoản. Web không hỏi thông tin cá nhân, không có quảng cáo và không theo dõi người đọc.</p>
      <h2>Dữ liệu khi bạn mở web</h2>
      <ul>
        <li>Máy chủ nhận địa chỉ IP, loại trình duyệt, thời điểm và trang bạn mở để hiển thị nội dung, tìm lỗi và chặn truy cập xấu.</li>
        <li>Từ khóa tìm kiếm nằm trong đường dẫn và được gửi tới kho tin. Bạn đừng nhập thông tin cá nhân vào ô tìm.</li>
        <li>Giao diện sáng tối và lần ghé gần nhất chỉ lưu trên trình duyệt của bạn. Xem thêm ở <Link href="/cookies">trang Cookies</Link>.</li>
      </ul>
      <h2>Đơn vị lưu trữ</h2>
      <p>Web chạy trên Vercel, kho tin đặt tại Supabase. Hai bên có thể giữ nhật ký truy cập theo quy định của họ, trên máy chủ ngoài Việt Nam. Chúng tôi không bán dữ liệu cho ai.</p>
      <h2>Tài khoản duyệt tin</h2>
      <p>Chỉ người duyệt tin có tài khoản. Email và phiên đăng nhập của họ được lưu tại Supabase.</p>
      <h2>Quyền của bạn</h2>
      <p>Bạn có thể xóa dữ liệu trên trình duyệt bất cứ lúc nào, và yêu cầu xem hoặc xóa dữ liệu cá nhân của mình theo luật Việt Nam.</p>
    </Policy>
  );
}
