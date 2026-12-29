import type { Metadata } from "next";
import { MoleculeCanvas } from "@/components/molecule-canvas";
import { Specimen } from "@/components/specimen";
import { LoginForm } from "./form";

export const metadata: Metadata = { title: "Đăng nhập duyệt tin", robots: { index: false } };

export default async function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  const { loi } = await searchParams;
  return (
    <main className="login">
      <MoleculeCanvas />
      <Specimen figure="aspirin" />
      <h1>Duyệt tin</h1>
      <div className="card"><LoginForm notice={loi === "quyen" ? "Tài khoản này chưa được cấp quyền duyệt tin." : undefined} /></div>
    </main>
  );
}
