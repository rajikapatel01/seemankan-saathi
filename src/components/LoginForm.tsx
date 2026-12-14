"use client";

import { useActionState, useState } from "react";
import { login, type FormState } from "@/app/actions";
import { getT } from "@/lib/i18n";
import type { Locale } from "@/lib/types";

const DEMO = [
  { username: "patwari", role: "role_patwari", hint: "demo_patwari_hint", name: "रमेश अहिरवार" },
  { username: "tehsildar", role: "role_tehsildar", hint: "demo_tehsildar_hint", name: "सुनीता वर्मा" },
] as const;

export function LoginForm({ locale, demoPassword }: { locale: Locale; demoPassword: string }) {
  const t = getT(locale);
  const [state, action, pending] = useActionState<FormState, FormData>(login, {});
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  return (
    <form action={action} className="space-y-4">
      <div>
        <p className="text-sm font-semibold text-muted mb-2">{t("demo_accounts")}</p>
        <div className="grid grid-cols-2 gap-2">
          {DEMO.map((d) => {
            const active = username === d.username;
            return (
              <button
                key={d.username}
                type="button"
                onClick={() => {
                  setUsername(d.username);
                  setPassword(demoPassword);
                }}
                aria-pressed={active}
                className={`text-left rounded-xl border-[1.5px] px-3 py-2.5 leading-snug cursor-pointer ${
                  active ? "border-brand bg-brand-soft" : "border-line bg-white hover:border-muted"
                }`}
              >
                <span className="block font-bold">{t(d.role)}</span>
                <span className="block text-sm">{d.name}</span>
                <span className="block text-xs text-muted mt-1">{t(d.hint)}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="label" htmlFor="username">{t("username")}</label>
        <input
          id="username" name="username" className="field" autoComplete="username" autoCapitalize="none"
          value={username} onChange={(e) => setUsername(e.target.value)} required
        />
      </div>
      <div>
        <label className="label" htmlFor="password">{t("password")}</label>
        <input
          id="password" name="password" type="password" className="field" autoComplete="current-password"
          value={password} onChange={(e) => setPassword(e.target.value)} required
        />
      </div>

      {state.error && (
        <p role="alert" className="rounded-lg bg-urgent-soft text-urgent px-3 py-2 font-medium">
          {t(state.error)}
        </p>
      )}

      <button className="btn btn-primary w-full" disabled={pending}>
        {pending ? t("saving") : t("login_btn")}
      </button>
    </form>
  );
}
