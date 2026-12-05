"use client";
import { useActionState } from "react";
import { login } from "./actions";
import { Alert, Button, Field, Input } from "@/components/ui";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(login, undefined);
  return (
    <form action={formAction} className="space-y-4">
      <Field label="Kode tutor, username, atau email" hint="Tutor: kode Anda (mis. UL). Orang tua: username dari admin. Admin: email.">
        <Input name="id" autoComplete="username" autoCapitalize="none" required />
      </Field>
      <Field label="Password">
        <Input name="password" type="password" autoComplete="current-password" required />
      </Field>
      {state?.error && <Alert tone="error">{state.error}</Alert>}
      <Button type="submit" className="w-full" disabled={pending}>{pending ? "Memproses…" : "Masuk"}</Button>
    </form>
  );
}
