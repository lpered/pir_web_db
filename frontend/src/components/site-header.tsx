"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useSession } from "@/lib/session";

const planName = (plan: string) => plan[0] + plan.slice(1).toLowerCase();

export function SiteHeader() {
  const { user, loading, error: sessionError, logout } = useSession();
  const router = useRouter();
  const [error, setError] = useState("");

  async function handleLogout() {
    setError("");
    try {
      await logout();
      router.push("/");
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not log out.");
    }
  }

  return (
    <header className="border-b border-slate-200 bg-white/90">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
        <Link href="/" className="text-xl font-extrabold tracking-tight text-teal-800">
          LearnLoop<span className="text-teal-500">.</span>
        </Link>
        <nav className="flex items-center gap-4 text-sm font-medium text-slate-600">
          <Link className="hover:text-teal-700" href="/plans">Plans</Link>
          {user && <Link className="hover:text-teal-700" href="/">My learning</Link>}
          {user?.role === "ADMIN" && <Link className="hover:text-teal-700" href="/admin">Admin</Link>}
          {loading ? (
            <span className="text-slate-400">Loading…</span>
          ) : user ? (
            <>
              <span className="hidden rounded-full bg-teal-50 px-3 py-1 text-xs text-teal-800 sm:inline">
                {planName(user.plan)}
              </span>
              <button onClick={handleLogout} className="button-secondary px-3 py-2">Log out</button>
            </>
          ) : (
            <>
              <Link className="hover:text-teal-700" href="/login">Log in</Link>
              <Link className="button-primary px-3 py-2" href="/register">Get started</Link>
            </>
          )}
        </nav>
      </div>
      {(error || sessionError) && <p role="alert" className="mx-auto max-w-6xl px-5 pb-3 text-sm text-rose-700">{error || `Session check failed: ${sessionError}`}</p>}
    </header>
  );
}
