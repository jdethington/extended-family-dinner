// Sign-in page: Google now, email magic link added nest piece.

"use client";

import { useState } from "react";

import { authClient } from "@/lib/auth-client";

export default function SignInPage() {
  const [error, setError] = useState<string | null>(null);

  // Start Google sign-in; return to home on success.
  async function signInWithGoogle() {
    setError(null);
    const { error } = await authClient.signIn.social({
      provider: "google",
      callbackURL: "/",
    });
    if (error) {
      setError(error.message ?? "Sign-in failed. Please try again.");
    }
  }

  return (
    <main className="mx-auto flex min-h-full w-full max-w-sm flex-col justify-center gap-4 px-6 py-16">
      <h1 className="text-2xl font-semibold">Sign in</h1>

      <p className="text-sm opacity-80">
        Sign in to plan dinners with your groups.
      </p>

      <button
        type="button"

        onClick={signInWithGoogle}

        className="cursor-pointer rounded-lg bg-[#9a3412] px-4 py-3 font-medium text-[#fff7ed] transition hover:bg-[#7c2d12] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#431407]"
      >
        Continue with Google
      </button>

      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </main>
  );
}
