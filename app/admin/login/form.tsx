"use client";

import { useActionState } from "react";
import { login } from "../actions";

export function LoginForm({ notice }: { notice?: string }) {
  const [state, action, pending] = useActionState(login, { error: notice });
  return (
    <form action={action} className="form">
      <label>Email<input name="email" type="email" autoComplete="username" required /></label>
      <label>Mật khẩu<input name="password" type="password" autoComplete="current-password" required /></label>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <button className="button primary" disabled={pending}>{pending ? "Đang đăng nhập…" : "Đăng nhập"}</button>
    </form>
  );
}
