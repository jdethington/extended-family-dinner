// Home page: shows sign-in state; group list arrives Milestone 4.

import { headers } from "next/headers";
import Link from "next/link";

import { auth } from "@/lib/auth";
import SignOutButton from "./sign-out-button";

export default async function Home() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  return (
    <main className="mx-auto flex min-h-full w-full max-w-sm flex-col justify-center gap-4 px-6 py-16">
      <h1 className="text-2xl font-semibold">Extended Family Dinner</h1>
      {session ? (
        <>
          <p>
            Signed in as {session.user.name} ({session.user.email}).
          </p>
          <SignOutButton />
        </>
      ) : (
        <Link
          href="/sign-in"
          className="rounded-lg bg-[#9a3412] px-4 py-3 text-center font-medium text-[#fff7ed] transition hover:bg-[#7c2d12] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#431407]"
        >
          Sign in
        </Link>
      )}
    </main>
  );
}
