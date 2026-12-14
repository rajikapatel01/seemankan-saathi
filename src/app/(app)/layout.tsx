import Link from "next/link";
import { BarChart3, ClipboardList, LogOut } from "lucide-react";
import { logout, switchLocale } from "@/app/actions";
import { getLocale, requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  const locale = await getLocale();
  const t = getT(locale);

  return (
    <>
      <header className="bg-brand text-white">
        <div className="mx-auto max-w-5xl px-4 py-2.5 flex items-center gap-3">
          <Link href="/" className="font-bold text-xl leading-tight mr-auto">
            {t("app_name")}
            <span className="block text-xs font-normal opacity-80">{t("office")}</span>
          </Link>
          <div className="text-right leading-tight hidden sm:block">
            <div className="font-semibold">{user.name}</div>
            <div className="text-xs opacity-80">{user.post}</div>
          </div>
          <form action={switchLocale}>
            <button className="rounded-lg border border-white/40 px-2.5 min-h-10 text-sm font-semibold cursor-pointer hover:bg-white/10">
              {t("lang_switch")}
            </button>
          </form>
          <form action={logout}>
            <button
              className="rounded-lg border border-white/40 px-2.5 min-h-10 inline-flex items-center gap-1.5 text-sm font-semibold cursor-pointer hover:bg-white/10"
              aria-label={t("logout")}
            >
              <LogOut size={16} aria-hidden />
              <span className="hidden sm:inline">{t("logout")}</span>
            </button>
          </form>
        </div>
        <nav className="mx-auto max-w-5xl px-4 flex gap-1 text-[0.95rem]">
          <Link href="/" className="inline-flex items-center gap-1.5 px-3 py-2 font-semibold rounded-t-lg hover:bg-white/10">
            <ClipboardList size={17} aria-hidden /> {t("nav_worklist")}
          </Link>
          <Link href="/impact" className="inline-flex items-center gap-1.5 px-3 py-2 font-semibold rounded-t-lg hover:bg-white/10">
            <BarChart3 size={17} aria-hidden /> {t("nav_impact")}
          </Link>
          <span className="sm:hidden ml-auto self-center text-xs opacity-90">{user.name}</span>
        </nav>
      </header>
      <main className="flex-1 mx-auto w-full max-w-5xl px-4 py-5">{children}</main>
    </>
  );
}
