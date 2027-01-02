// Permission checks. Order: organizer, then open policy, then
// active temporary edit grant.

import { and, eq, gt, isNull, or } from "drizzle-orm";

import { db } from "@/lib/db";
import {
  editGrants,
  eventParticipants,
  events,
  groups,
  memberships,
} from "@/lib/db/schema";

// Everything the Event page needs to know about the viewer.
export type EventAccess = {
  event: typeof events.$inferSelect;
  isOrganizer: boolean;
  canEdit: boolean;
  isGroupMember: boolean;
};

// UUID format check so malformed URLs 404 instead of erroring
// in Postgres.
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

// Resolve a signed-in user's access to an event, or null if
// they have none (callers 404).
export async function getEventAccess(
  eventId: string,
  userId: string,
): Promise<EventAccess | null> {
  if (!isUuid(eventId)) {
    return null;
  }

  const [event] = await db
    .select()
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);
  if (!event) {
    return null;
  }

  const [participant] = await db
    .select({ role: eventParticipants.role })
    .from(eventParticipants)
    .where(
      and(
        eq(eventParticipants.eventId, eventId),
        eq(eventParticipants.userId, userId),
      ),
    )
    .limit(1);

  let groupRole: "organizer" | "member" | null = null;
  let groupPolicy: "open" | "organizer_only" | null = null;

  if (event.groupId) {
    const [row] = await db
      .select({
        role: memberships.role,
        editingPolicy: groups.editingPolicy,
      })
      .from(memberships)
      .innerJoin(groups, eq(groups.id, memberships.groupId))
      .where(
        and(
          eq(memberships.groupId, event.groupId),
          eq(memberships.userId, userId),
        ),
      )
      .limit(1);
    groupRole = row?.role ?? null;
    groupPolicy = row?.editingPolicy ?? null;
  }

  const hasAccess = Boolean(participant || Boolean(groupRole));
  if (!hasAccess) {
    return null;
  }

  const isOrganizer =
    participant?.role === "organizer" || groupRole === "organizer";
  const policy = event.editingPolicy ?? groupPolicy ?? "organizer_only";

  let canEdit = isOrganizer || policy === "open";
  if (!canEdit) {
    const [grant] = await db
      .select({ id: editGrants.id })
      .from(editGrants)
      .where(
        and(
          eq(editGrants.eventId, eventId),
          eq(editGrants.userId, userId),
          or(
            isNull(editGrants.expiresAt),
            gt(editGrants.expiresAt, new Date()),
          ),
        ),
      )
      .limit(1);
    canEdit = Boolean(grant);
  }

  return {
    event,
    isOrganizer,
    canEdit,
    isGroupMember: Boolean(groupRole),
  };
}
