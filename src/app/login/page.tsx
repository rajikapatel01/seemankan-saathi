import { redirect } from "next/navigation";
import { switchLocale } from "@/app/actions";
import { LoginForm } from "@/components/LoginForm";
import { getLocale, getUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { DEMO_PASSWORD } from "@/lib/schema";

export default async function LoginPage() {
  if (await getUser()) redirect("/");
  const locale = await getLocale();
  const t = getT(locale);

  return (
    <main className="flex-1 flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md">
        <div className="flex items-start justify-between gap-3 mb-5">
          <div>
            <h1 className="text-3xl font-bold text-brand leading-tight">{t("app_name")}</h1>
            <p className="text-muted mt-1 leading-snug">{t("app_tagline")}</p>
            <p className="text-sm text-muted mt-1">{t("office")}</p>
          </div>
          <form action={switchLocale}>
            <button className="btn btn-outline !min-h-10 !py-1 text-sm">{t("lang_switch")}</button>
          </form>
        </div>

        <div className="card p-5">
          <h2 className="text-xl font-bold mb-3">{t("login_title")}</h2>
          <LoginForm locale={locale} demoPassword={DEMO_PASSWORD} />
        </div>
        <p className="text-sm text-muted mt-4 text-center leading-snug">{t("demo_notice")}</p>
      </div>
    </main>
  );
}
