// Read queries for pages. Every query is scoped by the signed-in
// user; membership/participation rows are the access boundary.

import { and, asc, desc, eq, isNull } from "drizzle-orm";

import { db } from "@/lib/db";
import {
  bringItems,
  eventParticipants,
  events,
  groups,
  memberships,
  rsvps,
  users,
} from "@/lib/db/schema";
import { isUuid } from "@/lib/permissions";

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

// One group, only if the user is a member; null otherwise.
// Callers turn null into a 404.
export async function getGroupForUser(groupId: string, userId: string) {
  if (!isUuid(groupId)) {
    return null;
  }
  const [row] = await db
    .select({
      id: groups.id,
      name: groups.name,
      description: groups.description,
      editingPolicy: groups.editingPolicy,
      timezone: groups.timezone,
      role: memberships.role,
    })
    .from(memberships)
    .innerJoin(groups, eq(groups.id, memberships.groupId))
    .where(
      and(eq(memberships.groupId, groupId), eq(memberships.userId, userId)),
    )
    .limit(1);
  return row ?? null;
}

// Members of a group, organizers first.
export async function listGroupMembers(groupId: string) {
  return db
    .select({
      id: users.id,
      name: users.name,
      role: memberships.role,
      joinedAt: memberships.joinedAt,
    })
    .from(memberships)
    .innerJoin(users, eq(users.id, memberships.userId))
    .where(eq(memberships.groupId, groupId))
    .orderBy(desc(memberships.role), asc(users.name));
}

// Events in a group, soonest first.
export async function listGroupEvents(groupId: string) {
  return db
    .select({
      id: events.id,
      title: events.title,
      theme: events.theme,
      startsAt: events.startsAt,
      timezone: events.timezone,
      status: events.status,
    })
    .from(events)
    .where(eq(events.groupId, groupId))
    .orderBy(asc(events.startsAt));
}

// RSVPs for an event with responder names, yes first.
export async function listEventRsvps(eventId: string) {
  return db
    .select({
      id: rsvps.id,
      status: rsvps.status,
      headcount: rsvps.headcount,
      note: rsvps.note,
      userId: rsvps.userId,
      userName: users.name,
      guestName: rsvps.guestName,
    })
    .from(rsvps)
    .leftJoin(users, eq(users.id, rsvps.userId))
    .where(eq(rsvps.eventId, eventId))
    .orderBy(asc(rsvps.status), asc(users.name));
}

// The viewer's own RSVP for an event, if any.
export async function getUserRsvp(eventId: string, userId: string) {
  const [row] = await db
    .select()
    .from(rsvps)
    .where(and(eq(rsvps.eventId, eventId), eq(rsvps.userId, userId)))
    .limit(1);
  return row ?? null;
}

// Bring items for an event with claimant names, in list order.
export async function listBringItems(eventId: string) {
  return db
    .select({
      id: bringItems.id,
      label: bringItems.label,
      quantity: bringItems.quantity,
      suggested: bringItems.suggested,
      claimedByUserId: bringItems.claimedByUserId,
      claimedByName: users.name,
      claimedByGuestName: bringItems.claimedByGuestName,
      createdByUserId: bringItems.createdByUserId,
      claimedByGuestTokenHash: bringItems.claimedByGuestTokenHash,
    })
    .from(bringItems)
    .leftJoin(users, eq(users.id, bringItems.claimedByUserId))
    .where(eq(bringItems.eventId, eventId))
    .orderBy(asc(bringItems.sortOrder), asc(bringItems.createdAt));
}
