// Event server actions: create (group or one-off) for now;
// edit/cancel join in later pieces.

"use server";

import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { eventParticipants, events, memberships } from "@/lib/db/schema";
import { createInviteLink } from "@/lib/invites";
import { zonedTimeToUtc } from "@/lib/time";

// Result returned to the event form.
export type CreateEventResult =
  | { ok: true; eventId: string; inviteToken: string }
  | { ok: false; error: string };

// Create an event. With groupId, the creator must be a group
// member; without, it is a one-off. Creator becomes organizer.
export async function createEvent(
  groupId: string | null,
  _previous: CreateEventResult | null,
  formData: FormData,
): Promise<CreateEventResult> {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session) {
    return { ok: false, error: "Sign in to create an event." };
  }

  if (groupId) {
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
    if (!membership) {
      return { ok: false, error: "You are not a member of this group." };
    }
  }

  const title = String(formData.get("title") ?? "").trim();
  const theme = String(formData.get("theme") ?? "").trim();
  const location = String(formData.get("location") ?? "").trim();
  const hostName = String(formData.get("hostName") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim();
  const date = String(formData.get("date") ?? "");
  const startTime = String(formData.get("startTime") ?? "");
  const endTime = String(formData.get("endTime") ?? "");
  const timezone = String(formData.get("timezone") ?? "America/Phoenix");
  const guestRsvpAllowed = formData.get("guestRsvpAllowed") === "on";
  const policyValue = String(formData.get("editingPolicy") ?? "inherit");

  if (!title) {
    return { ok: false, error: "Event title is required." };
  }
  if (!date || !startTime) {
    return { ok: false, error: "Date and start time are required." };
  }

  let startsAt: Date;
  let endsAt: Date | null = null;
  try {
    startsAt = zonedTimeToUtc(`${date}T${startTime}`, timezone);
    if (endTime) {
      endsAt = zonedTimeToUtc(`${date}T${endTime}`, timezone);
    }
  } catch {
    return { ok: false, error: "That date or timezone is not valid." };
  }
  // An end time at or before the start means the event runs
  // past midnight; treat it as the next day.
  if (endsAt && endsAt <= startsAt) {
    endsAt = new Date(endsAt.getTime() + 24 * 60 * 60 * 1000);
  }

  // Group events inherit policy unless overridden; one-offs
  // default to organizer-only.
  const editingPolicy =
    policyValue === "open" || policyValue === "organizer_only"
      ? policyValue
      : groupId
        ? null
        : "organizer_only";

  const [event] = await db
    .insert(events)
    .values({
      groupId,
      createdBy: session.user.id,
      title,
      theme: theme || null,
      location: location || null,
      hostName: hostName || null,
      notes: notes || null,
      startsAt,
      endsAt,
      timezone,
      editingPolicy,
      guestRsvpAllowed,
    })
    .returning({ id: events.id });

  await db.insert(eventParticipants).values({
    eventId: event.id,
    userId: session.user.id,
    role: "organizer",
  });

  const inviteToken = await createInviteLink({
    eventId: event.id,
    createdBy: session.user.id,
  });

  return { ok: true, eventId: event.id, inviteToken };
}
