// Sign-in page: reads and validates the post-sign-in destination,
// then renders the sign-in form.

import { Suspense } from "react";

import SignInForm from "./sign-in-form";

// Accept only internal paths as callback destinations.
function safeCallbackURL(value: string | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return "/";
  }
  return value;
}

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackURL?: string }>;
}) {
  const { callbackURL } = await searchParams;

  return (
    <main className="mx-auto flex min-h-full w-full max-w-sm flex-col justify-center gap-4 px-6 py-16">
      <h1 className="text-2xl font-semibold">Sign in</h1>
      <p className="text-sm opacity-80">
        Sign in to plan dinners with your groups.
      </p>
      <Suspense fallback={<p className="opacity-60">Loading…</p>}>
        <SignInForm callbackURL={safeCallbackURL(callbackURL)} />
      </Suspense>
    </main>
  );
}
