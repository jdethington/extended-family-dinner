// Group organizer actions: invite link regeneration.

"use server";

import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { memberships } from "@/lib/db/schema";
import { createInviteLink } from "@/lib/invites";

// Result returned to the invite button.
export type RegenerateInviteResult =
  { ok: true; inviteToken: string } | { ok: false; error: string };

// Create a fresh invite link, replacing the previous one.
// Organizers only.
export async function regenerateGroupInvite(
  groupId: string,
): Promise<RegenerateInviteResult> {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session) {
    return { ok: false, error: "Sign in first." };
  }

  const [membership] = await db
    .select({ role: memberships.role })
    .from(memberships)
    .where(
      and(
        eq(memberships.groupId, groupId),
        eq(memberships.userId, session.user.id),
      ),
    )
    .limit(1);

  if (membership?.role !== "organizer") {
    return {
      ok: false,
      error: "Only organizers can create invite links.",
    };
  }

  const inviteToken = await createInviteLink({
    groupId,
    createdBy: session.user.id,
  });
  return { ok: true, inviteToken };
}
