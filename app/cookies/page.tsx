import type { Metadata } from "next";
import { Policy } from "@/components/policy";

export const metadata: Metadata = { title: "Cookies", description: "Pharma News lưu gì trên trình duyệt của bạn." };

export default function CookiesPage() {
  return (
    <Policy title="Cookies">
      <p>Đọc tin trên web không tạo cookie. Web chỉ ghi hai mục vào bộ nhớ trình duyệt (localStorage) và không gửi chúng đi đâu.</p>
      <h2>Khi đọc tin</h2>
      <ul>
        <li><code>theme</code>: giao diện sáng hoặc tối bạn đã chọn.</li>
        <li><code>visit</code>: lần ghé này và lần trước, để gắn nhãn “Mới” cho tin bạn chưa xem.</li>
      </ul>
      <h2>Khi duyệt tin</h2>
      <p>Người duyệt tin có thêm cookie của Supabase, tên bắt đầu bằng <code>sb-</code>, để giữ đăng nhập.</p>
      <h2>Cách xóa</h2>
      <p>Xóa dữ liệu của trang này trong phần cài đặt trình duyệt. Web vẫn chạy bình thường, chỉ mất lựa chọn giao diện và nhãn “Mới”.</p>
    </Policy>
  );
}
