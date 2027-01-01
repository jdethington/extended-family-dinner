// Create-group server action: creates the group, organizer
// membership, and first invite link.

"use server";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { groups, memberships, users } from "@/lib/db/schema";
import { createInviteLink } from "@/lib/invites";

// Result returned to the form.
export type CreateGroupResult =
  | { ok: true; groupId: string; inviteToken: string }
  | { ok: false; error: string };

export async function createGroup(
  _previous: CreateGroupResult | null,
  formData: FormData,
): Promise<CreateGroupResult> {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session) {
    return { ok: false, error: "Sign in to create a group." };
  }

  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const editingPolicy = String(formData.get("editingPolicy") ?? "open");

  if (!name) {
    return { ok: false, error: "Group name is required." };
  }
  if (editingPolicy !== "open" && editingPolicy !== "organizer_only") {
    return { ok: false, error: "Choose who can edit event details." };
  }

  // Group timezone defaults to the creator's timezone.
  const [creator] = await db
    .select({ timezone: users.timezone })
    .from(users)
    .where(eq(users.id, session.user.id))
    .limit(1);

  const [group] = await db
    .insert(groups)
    .values({
      name,
      description: description || null,
      createdBy: session.user.id,
      editingPolicy,
      timezone: creator?.timezone ?? "America/Phoenix",
    })
    .returning({ id: groups.id });

  await db.insert(memberships).values({
    groupId: group.id,
    userId: session.user.id,
    role: "organizer",
  });

  const inviteToken = await createInviteLink({
    groupId: group.id,
    createdBy: session.user.id,
  });

  return { ok: true, groupId: group.id, inviteToken };
}
