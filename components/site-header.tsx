// Site header: name links home; account area streams in behind
// Suspense so the shell pre-renders.

import { headers } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";

import SignOutButton from "@/components/sign-out-button";
import { auth } from "@/lib/auth";

// Account area: sigh-in link, or name + sign-out.
async function AccountArea() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    return (
      <Link
        href="/sign-in"
        className="rounded-lg bg-[#9a3412] px-3 py-2 text-sm font-medium text-[#fff7ed] transition hover:bg-[#7c2d12] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#431407]"
      >
        Sign in
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <span className="hidden text-sm sm:inline">{session.user.name}</span>

      <SignOutButton />
    </div>
  );
}

export default function SiteHeader() {
  return (
    <header className="border-b border-[#9a3412]/20 bg-[#ffedd5]/60">
      <div className="mx-auto flex w-full max-w-3xl items-center justify-between px-4 py-3">
        <Link
          href="/"
          className="font-semibold text-[#7c2d12] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#431407]"
        >
          Extended Family Dinner
        </Link>

        <Suspense
          fallback={<span className="text-sm opacity-60">Loading…</span>}
        >
          <AccountArea />
        </Suspense>
      </div>
    </header>
  );
}
