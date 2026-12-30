import type { Metadata } from "next";
import { Policy } from "@/components/policy";

export const metadata: Metadata = { title: "Điều khoản sử dụng", description: "Tin trên Pharma News được làm thế nào và nên dùng ra sao." };

export default function TermsPage() {
  return (
    <Policy title="Điều khoản sử dụng">
      <h2>Tin được làm thế nào</h2>
      <p>AI tìm bài từ nguồn công khai, tóm tắt và đối chiếu lại trước khi đăng. Phần lớn tin không qua người duyệt nên vẫn có thể sai sót. Nếu có khác biệt, hãy theo nguồn gốc.</p>
      <h2>Dùng để tham khảo</h2>
      <p>Tin ở đây không thay cho tư vấn y tế, dược hay pháp lý. Trước khi đổi hoặc ngừng thuốc, hãy hỏi bác sĩ hay dược sĩ. Khi cần số lô, số đăng ký hoặc ngày áp dụng cho công việc, hãy xem văn bản chính thức.</p>
      <h2>Bản quyền và trích dẫn</h2>
      <p>Bài gốc thuộc về nơi đăng và luôn được dẫn ở mục “Nguồn gốc”. Khi chia sẻ bản tóm tắt, bạn vui lòng kèm đường dẫn tới tin.</p>
      <h2>Thay đổi</h2>
      <p>Tin có thể được sửa hoặc gỡ khi phát hiện sai. Điều khoản cũng có thể thay đổi, ngày cập nhật ghi ở đầu trang.</p>
    </Policy>
  );
}
