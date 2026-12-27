import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { supabaseKey, supabaseUrl } from "./env";

export async function sessionClient() {
  const store = await cookies();
  return createServerClient(supabaseUrl(), supabaseKey(), {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Server Component không ghi được cookie; proxy.ts đã làm mới phiên.
        }
      },
    },
  });
}

/** Chặn sớm ở web; quyền thật vẫn do RLS trong database quyết định. */
export async function requireAdmin() {
  const supabase = await sessionClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/admin/login");
  if (data.claims.app_metadata?.role !== "admin") redirect("/admin/login?loi=quyen");
  return supabase;
}
