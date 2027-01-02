// Event server actions: create (group or one-off) for now;
// edit/cancel join in later pieces.

"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  bringItems,
  eventParticipants,
  events,
  memberships,
  rsvps,
} from "@/lib/db/schema";
import { createInviteLink } from "@/lib/invites";
import { getEventAccess } from "@/lib/permissions";
import { zonedTimeToUtc } from "@/lib/time";

// Result returned to the event form.
export type EventActionResult =
  | { ok: true; eventId: string; inviteToken?: string }
  | { ok: false; error: string };

// Create an event. With groupId, the creator must be a group
// member; without, it is a one-off. Creator becomes organizer.
export async function createEvent(
  groupId: string | null,
  _previous: EventActionResult | null,
  formData: FormData,
): Promise<EventActionResult> {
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

  const parsed = parseEventForm(formData);
  if (!parsed.ok) {
    return { ok: false, error: parsed.error };
  }
  const { policyValue, ...values } = parsed.values;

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
      ...values,
      editingPolicy,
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

// Save or update the signed-in user's RSVP for an event.
export async function saveRsvp(
  eventId: string,
  _previous: { ok: boolean; error?: string } | null,
  formData: FormData,
): Promise<{ ok: boolean; error?: string }> {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session) {
    return { ok: false, error: "Sign in to RSVP." };
  }

  const access = await getEventAccess(eventId, session.user.id);
  if (!access) {
    return { ok: false, error: "You do not have access to this event." };
  }

  const status = String(formData.get("status") ?? "");
  const headcount = Number(formData.get("headcount") ?? 1);
  const note = String(formData.get("note") ?? "").trim();

  if (status !== "yes" && status !== "maybe" && status !== "no") {
    return { ok: false, error: "Choose yes, maybe, or no." };
  }
  if (!Number.isInteger(headcount) || headcount < 1 || headcount > 50) {
    return { ok: false, error: "Headcount must be between 1 and 50." };
  }

  await db
    .insert(rsvps)
    .values({
      eventId,
      userId: session.user.id,
      status,
      headcount,
      note: note || null,
    })
    .onConflictDoUpdate({
      target: [rsvps.eventId, rsvps.userId],
      targetWhere: sql`${rsvps.userId} is not null`,
      set: { status, headcount, note: note || null, updatedAt: new Date() },
    });

  // Changing from "yes" releases any items this user claimed.
  if (status !== "yes") {
    await db
      .update(bringItems)
      .set({ claimedByUserId: null, updatedAt: new Date() })
      .where(
        and(
          eq(bringItems.eventId, eventId),
          eq(bringItems.claimedByUserId, session.user.id),
        ),
      );
  }

  revalidatePath(`/events/${eventId}`);
  return { ok: true };
}

// Parsed event form: either an error message or clean values.
type ParsedEventForm =
  | { ok: false; error: string }
  | {
      ok: true;
      values: {
        title: string;
        theme: string | null;
        location: string | null;
        hostName: string | null;
        notes: string | null;
        startsAt: Date;
        endsAt: Date | null;
        timezone: string;
        guestRsvpAllowed: boolean;
        policyValue: string;
      };
    };

// Parse and validate shared event form fields.
function parseEventForm(formData: FormData): ParsedEventForm {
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

  const quarterHour = (value: string) => Number(value.split(":")[1]) % 15 === 0;
  if (!quarterHour(startTime) || (endTime && !quarterHour(endTime))) {
    return {
      ok: false,
      error: "Times must be on the quarter hour (:00, :15, :30, :45).",
    };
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
  if (endsAt && endsAt <= startsAt) {
    endsAt = new Date(endsAt.getTime() + 24 * 60 * 60 * 1000);
  }

  return {
    ok: true,
    values: {
      title,
      theme: theme || null,
      location: location || null,
      hostName: hostName || null,
      notes: notes || null,
      startsAt,
      endsAt,
      timezone,
      guestRsvpAllowed,
      policyValue,
    },
  };
}

// Update an event's details. Requires edit permission.
export async function updateEvent(
  eventId: string,
  _previous: EventActionResult | null,
  formData: FormData,
): Promise<EventActionResult> {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session) {
    return { ok: false, error: "Sign in first." };
  }
  const access = await getEventAccess(eventId, session.user.id);
  if (!access?.canEdit) {
    return { ok: false, error: "You cannot edit this event." };
  }

  const parsed = parseEventForm(formData);
  if (!parsed.ok) {
    return { ok: false, error: parsed.error };
  }
  const { policyValue, ...values } = parsed.values;

  const editingPolicy =
    policyValue === "open" || policyValue === "organizer_only"
      ? policyValue
      : access.event.groupId
        ? null
        : "organizer_only";

  await db
    .update(events)
    .set({ ...values, editingPolicy, updatedAt: new Date() })
    .where(eq(events.id, eventId));

  revalidatePath(`/events/${eventId}`);
  if (access.event.groupId) {
    revalidatePath(`/groups/${access.event.groupId}`);
  }
  return { ok: true, eventId };
}

// Cancel an event and schedule its deletion. Organizers only.
// deleteTiming: now | week | month | quarter | never.
export async function cancelEvent(
  eventId: string,
  formData: FormData,
): Promise<void> {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session) {
    return;
  }
  const access = await getEventAccess(eventId, session.user.id);
  if (!access?.isOrganizer) {
    return;
  }

  const timing = String(formData.get("deleteTiming") ?? "quarter");
  if (timing === "now") {
    await db.delete(events).where(eq(events.id, eventId));
    redirect(
      access.event.groupId
        ? `/groups/${access.event.groupId}?deleted=1`
        : "/?deleted=1",
    );
  }

  const days =
    timing === "week"
      ? 7
      : timing === "month"
        ? 30
        : timing === "never"
          ? null
          : 90;
  await db
    .update(events)
    .set({
      status: "cancelled",
      deleteAfter:
        days === null
          ? null
          : new Date(Date.now() + days * 24 * 60 * 60 * 1000),
      updatedAt: new Date(),
    })
    .where(eq(events.id, eventId));

  revalidatePath(`/events/${eventId}`);
  redirect(`/events/${eventId}`);
}

// Restore a cancelled event. Organizers only.
export async function uncancelEvent(eventId: string): Promise<void> {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session) {
    return;
  }
  const access = await getEventAccess(eventId, session.user.id);
  if (!access?.isOrganizer) {
    return;
  }
  await db
    .update(events)
    .set({ status: "scheduled", deleteAfter: null, updatedAt: new Date() })
    .where(eq(events.id, eventId));
  revalidatePath(`/events/${eventId}`);
  redirect(`/events/${eventId}`);
}
