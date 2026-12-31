// Sign-in page: static shell; the form streams in once the
// callback destination is read and validated.

import { Suspense } from "react";

import SignInForm from "./sign-in-form";

// Accept only internal paths as callback destinations.
function safeCallbackURL(value: string | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return "/";
  }
  return value;
}

// Read the callback destination and render the form with it.
async function SignInFormWithCallback({
  searchParams,
}: {
  searchParams: Promise<{ callbackURL?: string }>;
}) {
  const { callbackURL } = await searchParams;
  return <SignInForm callbackURL={safeCallbackURL(callbackURL)} />;
}

export default function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackURL?: string }>;
}) {
  return (
    <main className="mx-auto flex min-h-full w-full max-w-sm flex-col justify-center gap-4 px-6 py-16">
      <h1 className="text-2xl font-semibold">Sign in</h1>
      <p className="text-sm opacity-80">
        Sign in to plan dinners with your groups.
      </p>
      <Suspense fallback={<p className="opacity-60">Loading…</p>}>
        <SignInFormWithCallback searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
