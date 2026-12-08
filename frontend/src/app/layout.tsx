import type { Metadata } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SessionProvider } from "@/lib/session";

export const metadata: Metadata = {
  title: "LearnLoop — Learn at your pace",
  description: "A dental hygiene learning portal with practical lessons and progress tracking.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <SessionProvider>
          <SiteHeader />
          <main className="mx-auto min-h-[calc(100vh-150px)] max-w-6xl px-5 py-10">{children}</main>
          <footer className="border-t border-slate-200 bg-white px-5 py-6 text-center text-sm text-slate-500">
            LearnLoop · Dental hygiene learning · All plans are demo plans at €0
          </footer>
        </SessionProvider>
      </body>
    </html>
  );
}
