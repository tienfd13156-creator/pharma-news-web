/** Thông tin về web, hiện ở chân trang và các trang chính sách. Mục để trống thì không hiện. Repo này công khai: chỉ điền thứ muốn cho mọi người thấy. */
export const SITE: {
  name: string;
  description: string;
  email: string;
  phone: string;
  publisher: string[];
  social: { name: string; url: string }[];
} = {
  name: "Pharma News",
  description: "Tóm tắt tin ngành dược Việt Nam và thế giới mỗi ngày, luôn kèm nguồn gốc.",
  email: "tienfd13156@gmail.com",
  phone: "",
  // Mỗi dòng một ý: đơn vị chủ quản, số giấy phép, người chịu trách nhiệm nội dung, địa chỉ.
  publisher: [],
  // Ví dụ: { name: "Facebook", url: "https://www.facebook.com/..." }
  social: [],
};

/** Sửa nội dung trang chính sách nào thì đổi ngày này. */
export const POLICY_DAY = "2026-12-30";
