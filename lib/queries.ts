// Read queries for pages. Every query is scoped by the signed-in
// user; membership/participation rows are the access boundary.

import { and, asc, eq, isNull } from "drizzle-orm";

import { db } from "@/lib/db";
import {
  eventParticipants,
  events,
  groups,
  memberships,
} from "@/lib/db/schema";

// Groups the user belongs to, with their role.
export async function listUserGroups(userId: string) {
  return db
    .select({
      id: groups.id,
      name: groups.name,
      description: groups.description,
      role: memberships.role,
    })
    .from(memberships)
    .innerJoin(groups, eq(groups.id, memberships.groupId))
    .where(eq(memberships.userId, userId))
    .orderBy(asc(groups.name));
}

// Upcoming one-off events the user participates in.
export async function listUserOneOffEvents(userId: string) {
  return db
    .select({
      id: events.id,
      title: events.title,
      startsAt: events.startsAt,
      timezone: events.timezone,
      status: events.status,
    })
    .from(eventParticipants)
    .innerJoin(events, eq(events.id, eventParticipants.eventId))
    .where(and(eq(eventParticipants.userId, userId), isNull(events.groupId)))
    .orderBy(asc(events.startsAt));
}
