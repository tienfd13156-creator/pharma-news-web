import type { Metadata } from "next";
import { LoginForm } from "./form";

export const metadata: Metadata = { title: "Đăng nhập duyệt tin", robots: { index: false } };

export default async function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  const { loi } = await searchParams;
  return (
    <main className="narrow">
      <h1>Duyệt tin</h1>
      <LoginForm notice={loi === "quyen" ? "Tài khoản này chưa được cấp quyền duyệt tin." : undefined} />
    </main>
  );
}
