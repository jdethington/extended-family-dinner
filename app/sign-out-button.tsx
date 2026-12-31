// Sign-out button: ends the session and refreshes the page state.

"use client";

import { useRouter } from "next/navigation";

import { authClient } from "@/lib/auth-client";

export default function SignOutButton() {
  const router = useRouter();

  // Sign out, the re-render server components with no session.
  async function signOut() {
    await authClient.signOut();
    router.refresh();
  }

  return (
    <button
      type="button"

      onClick={signOut}

      className="cursor-pointer rounded-lg border border-[#9a3412] px-4 py-3 font-medium text-[#9a3412] transition hover:bg-[#ffedd5] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#431407]"
    >
      Sign out
    </button>
  );
}
