import type { Metadata, Viewport } from "next";
import { Mukta } from "next/font/google";
import { getLocale } from "@/lib/auth";
import "./globals.css";

const mukta = Mukta({
  variable: "--font-mukta",
  subsets: ["devanagari", "latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "सीमांकन साथी — Seemankan Saathi",
  description: "पटवारी और तहसीलदार के लिए सीमांकन प्रकरणों का कार्य-साथी (डेमो)",
  robots: { index: false },
};

export const viewport: Viewport = {
  themeColor: "#1d5c4a",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();
  return (
    <html lang={locale} className={`${mukta.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
