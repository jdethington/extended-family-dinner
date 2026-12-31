// Invite landing page: redeems the link for the signed-in user,
// or sends signed-out visitors to sign in first.

import { headers } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";

import { auth } from "@/lib/auth";
import { redeemInviteLink } from "@/lib/invites";

// Redeem the token and report the result.
async function InviteResult({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    return (
      <>
        <p>Sign in to accept this invitation.</p>
        <Link
          href={`/sign-in?callbackURL=/invite/${token}`}
          className="rounded-lg bg-[#9a3412] px-4 py-3 text-center font-medium text-[#fff7ed] transition hover:bg-[#7c2d12] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#431407]"
        >
          Sign in
        </Link>
      </>
    );
  }

  const result = await redeemInviteLink(token, session.user.id);

  if (!result.ok) {
    return (
      <p>
        {result.reason === "expired"
          ? "This invite link has expired. Ask the organizer for a new one."
          : "This invite link is not valid. It may have been replaced."}
      </p>
    );
  }

  return (
    <p>
      {result.kind === "group"
        ? `You joined ${result.groupName}.`
        : `You joined ${result.eventTitle}.`}
    </p>
  );
}

export default function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <main className="mx-auto flex min-h-full w-full max-w-sm flex-col justify-center gap-4 px-6 py-16">
      <h1 className="text-2xl font-semibold">Invitation</h1>
      <Suspense fallback={<p className="opacity-60">Loading…</p>}>
        <InviteResult params={params} />
      </Suspense>
    </main>
  );
}
