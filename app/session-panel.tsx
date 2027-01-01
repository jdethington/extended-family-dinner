// Session panel: sign-in state, streamed behind Suspense so the
// page shell can prerender.

import { headers } from "next/headers";
import Link from "next/link";

import { auth } from "@/lib/auth";
import SignOutButton from "./components/sign-out-button";

export default async function SessionPanel() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    return (
      <Link
        href="/sign-in"
        className="rounded-lg bg-[#9a3412] px-4 py-3 text-center font-medium text-[#fff7ed] transition hover:bg-[#7c2d12] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#431407]"
      >
        Sign in
      </Link>
    );
  }

  return (
    <>
      <p>
        Signed in as {session.user.name} ({session.user.email}).
      </p>
      <SignOutButton />
    </>
  );
}
