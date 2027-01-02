// Invite links: create, regenerate, and redeem group/event join
// links. Only the token hash is stored; the raw token travels in
// the URL and is shown once at creation.

import { createHash, randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";

import { db } from "@/lib/db";
import {
  eventParticipants,
  events,
  groups,
  inviteLinks,
  memberships,
} from "@/lib/db/schema";

// Hash a raw invite token for storage and lookup.
function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

// Create a fresh invite link for a group or event, replacing any
// existing link for that target. Returns the raw token for the URL.
export async function createInviteLink(options: {
  groupId?: string;
  eventId?: string;
  createdBy: string;
  expiresAt?: Date;
}): Promise<string> {
  const token = randomBytes(32).toString("base64url");

  // Regeneration revokes the old link by deleting its row.
  if (options.groupId) {
    await db
      .delete(inviteLinks)
      .where(eq(inviteLinks.groupId, options.groupId));
  }
  if (options.eventId) {
    await db
      .delete(inviteLinks)
      .where(eq(inviteLinks.eventId, options.eventId));
  }

  await db.insert(inviteLinks).values({
    groupId: options.groupId,
    eventId: options.eventId,
    tokenHash: hashToken(token),
    createdBy: options.createdBy,
    expiresAt: options.expiresAt,
  });

  return token;
}

// Result of redeeming an invite link.
export type RedeemResult =
  | { ok: true; kind: "group"; groupId: string; groupName: string }
  | { ok: true; kind: "event"; eventId: string; eventTitle: string }
  | { ok: false; reason: "invalid" | "expired" };

// Redeem an invite token for a signed-in user: joins the group or
// grants event participation. Safe to redeem twice.
export async function redeemInviteLink(
  token: string,
  userId: string,
): Promise<RedeemResult> {
  const [link] = await db
    .select()
    .from(inviteLinks)
    .where(eq(inviteLinks.tokenHash, hashToken(token)))
    .limit(1);

  if (!link) {
    return { ok: false, reason: "invalid" };
  }
  if (link.expiresAt && link.expiresAt < new Date()) {
    return { ok: false, reason: "expired" };
  }

  if (link.groupId) {
    const [group] = await db
      .select()
      .from(groups)
      .where(eq(groups.id, link.groupId))
      .limit(1);
    if (!group) {
      return { ok: false, reason: "invalid" };
    }
    await db
      .insert(memberships)
      .values({ groupId: link.groupId, userId, role: "member" })
      .onConflictDoNothing();
    return {
      ok: true,
      kind: "group",
      groupId: group.id,
      groupName: group.name,
    };
  }

  const [event] = await db
    .select()
    .from(events)
    .where(eq(events.id, link.eventId as string))
    .limit(1);
  if (!event) {
    return { ok: false, reason: "invalid" };
  }
  await db
    .insert(eventParticipants)
    .values({ eventId: event.id, userId })
    .onConflictDoNothing();
  return {
    ok: true,
    kind: "event",
    eventId: event.id,
    eventTitle: event.title,
  };
}

// Look up an invite link's target without redeeming it, so the
// landing page can offer guest RSVP where allowed.
export async function getInviteTarget(token: string) {
  const [link] = await db
    .select()
    .from(inviteLinks)
    .where(eq(inviteLinks.tokenHash, hashToken(token)))
    .limit(1);
  if (!link || (link.expiresAt && link.expiresAt < new Date())) {
    return null;
  }
  if (link.groupId) {
    return { kind: "group" as const, groupId: link.groupId };
  }
  const [event] = await db
    .select()
    .from(events)
    .where(eq(events.id, link.eventId as string))
    .limit(1);
  if (!event) {
    return null;
  }
  return { kind: "event" as const, event };
}
