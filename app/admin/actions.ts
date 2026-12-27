"use server";

import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, sessionClient } from "@/lib/admin";
import { isRegion, isStatus, isTopic } from "@/lib/news";
import { STORIES_TAG } from "@/lib/stories";

export type FormState = { error?: string; ok?: string };

const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const supabase = await sessionClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: text(form, "email"),
    password: String(form.get("password") ?? ""),
  });
  if (error) return { error: "Không đăng nhập được. Kiểm tra lại email và mật khẩu." };
  if (data.user.app_metadata?.role !== "admin") {
    await supabase.auth.signOut();
    return { error: "Tài khoản này chưa được cấp quyền duyệt tin." };
  }
  redirect("/admin");
}

export async function logout() {
  await (await sessionClient()).auth.signOut();
  redirect("/admin/login");
}

export async function saveStory(_: FormState, form: FormData): Promise<FormState> {
  const supabase = await requireAdmin();
  const [title, summary, why] = [text(form, "title").replace(/\s+/g, " "), text(form, "summary"), text(form, "why_it_matters")];
  const [region, topic, status] = [text(form, "region"), text(form, "topic"), text(form, "status")];
  const priority = Number(text(form, "priority"));
  if (!title || !summary || !why) return { error: "Tiêu đề, tóm tắt và lý do quan trọng không được để trống." };
  if (!isRegion(region) || !isTopic(topic) || !isStatus(status) || ![1, 2, 3].includes(priority))
    return { error: "Phân loại không hợp lệ." };

  // .select() để biết RLS có thật sự cho sửa hay không: bị chặn thì trả về 0 dòng.
  const { data, error } = await supabase
    .from("stories")
    .update({ title, summary, why_it_matters: why, region, topic, status, priority })
    .eq("id", text(form, "id"))
    .select("id");
  if (error || !data.length) {
    console.error("saveStory", error?.message ?? "0 rows");
    return { error: "Chưa lưu được. Hãy thử lại hoặc kiểm tra quyền trong database." };
  }
  updateTag(STORIES_TAG);
  refresh();
  return { ok: "Đã lưu." };
}

/** Duyệt nhiều tin nháp một lần. Chỉ đổi trạng thái, và chỉ với tin còn là nháp. */
export async function moveDrafts(_: FormState, form: FormData): Promise<FormState> {
  const supabase = await requireAdmin();
  const status = text(form, "status");
  const ids = form.getAll("ids").map(String);
  if (!ids.length) return { error: "Chưa chọn tin nào." };
  if (status !== "published" && status !== "archived") return { error: "Thao tác không hợp lệ." };

  const { data, error } = await supabase
    .from("stories").update({ status }).in("id", ids).eq("status", "draft").select("id");
  if (error || !data.length) {
    console.error("moveDrafts", error?.message ?? "0 rows");
    return { error: "Chưa lưu được tin nào. Hãy tải lại trang rồi thử lại." };
  }
  updateTag(STORIES_TAG);
  refresh();
  const missed = ids.length - data.length;
  return { ok: `${status === "published" ? "Đã đăng" : "Đã bỏ qua"} ${data.length} tin.${missed ? ` ${missed} tin không còn là nháp nên giữ nguyên.` : ""}` };
}
