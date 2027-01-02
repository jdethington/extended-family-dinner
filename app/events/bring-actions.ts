// Bring list server actions: add, claim, unclaim, edit, remove.
// Anyone with event access adds and claims; the item creator or
// an organizer edits and removes.

"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { bringItems, rsvps } from "@/lib/db/schema";
import { getEventAccess, isUuid } from "@/lib/permissions";

// Result returned to bring list forms.
export type BringActionResult = { ok: true } | { ok: false; error: string };

// Resolve session and event access for a bring action.
async function requireAccess(eventId: string) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session) {
    return null;
  }
  const access = await getEventAccess(eventId, session.user.id);
  if (!access) {
    return null;
  }
  return { session, access };
}

// Add an item to the bring list.
export async function addBringItem(
  eventId: string,
  _previous: BringActionResult | null,
  formData: FormData,
): Promise<BringActionResult> {
  const resolved = await requireAccess(eventId);
  if (!resolved) {
    return { ok: false, error: "You do not have access to this event." };
  }
  const label = String(formData.get("label") ?? "").trim();
  const quantity = String(formData.get("quantity") ?? "").trim();
  if (!label) {
    return { ok: false, error: "Item name is required." };
  }
  await db.insert(bringItems).values({
    eventId,
    label: label.slice(0, 120),
    quantity: quantity ? quantity.slice(0, 60) : null,
    createdByUserId: resolved.session.user.id,
  });
  revalidatePath(`/events/${eventId}`);
  return { ok: true };
}

// Claim an unclaimed item.
export async function claimBringItem(
  eventId: string,
  itemId: string,
): Promise<void> {
  const resolved = await requireAccess(eventId);
  if (!resolved || !isUuid(itemId)) {
    return;
  }
  // Only a "yes" RSVP can claim items.
  const [rsvp] = await db
    .select({ status: rsvps.status })
    .from(rsvps)
    .where(
      and(
        eq(rsvps.eventId, eventId),
        eq(rsvps.userId, resolved.session.user.id),
      ),
    )
    .limit(1);
  if (rsvp?.status !== "yes") {
    return;
  }
  await db
    .update(bringItems)
    .set({
      claimedByUserId: resolved.session.user.id,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(bringItems.id, itemId),
        eq(bringItems.eventId, eventId),
        isNull(bringItems.claimedByUserId),
        isNull(bringItems.claimedByGuestTokenHash),
      ),
    );
  revalidatePath(`/events/${eventId}`);
}

// Release a claim: your own, or anyone's if organizer.
export async function unclaimBringItem(
  eventId: string,
  itemId: string,
): Promise<void> {
  const resolved = await requireAccess(eventId);
  if (!resolved || !isUuid(itemId)) {
    return;
  }
  const conditions = [
    eq(bringItems.id, itemId),
    eq(bringItems.eventId, eventId),
  ];
  if (!resolved.access.isOrganizer) {
    conditions.push(eq(bringItems.claimedByUserId, resolved.session.user.id));
  }
  await db
    .update(bringItems)
    .set({
      claimedByUserId: null,
      claimedByGuestName: null,
      claimedByGuestTokenHash: null,
      updatedAt: new Date(),
    })
    .where(and(...conditions));
  revalidatePath(`/events/${eventId}`);
}

// Edit an item's label and quantity. Creator or organizer.
export async function updateBringItem(
  eventId: string,
  itemId: string,
  formData: FormData,
): Promise<void> {
  const resolved = await requireAccess(eventId);
  if (!resolved || !isUuid(itemId)) {
    return;
  }
  const label = String(formData.get("label") ?? "").trim();
  const quantity = String(formData.get("quantity") ?? "").trim();
  if (!label) {
    return;
  }
  const conditions = [
    eq(bringItems.id, itemId),
    eq(bringItems.eventId, eventId),
  ];
  if (!resolved.access.isOrganizer) {
    conditions.push(eq(bringItems.createdByUserId, resolved.session.user.id));
  }
  await db
    .update(bringItems)
    .set({
      label: label.slice(0, 120),
      quantity: quantity ? quantity.slice(0, 60) : null,
      updatedAt: new Date(),
    })
    .where(and(...conditions));
  revalidatePath(`/events/${eventId}`);
}

// Remove an item. Creator or organizer.
export async function removeBringItem(
  eventId: string,
  itemId: string,
): Promise<void> {
  const resolved = await requireAccess(eventId);
  if (!resolved || !isUuid(itemId)) {
    return;
  }
  const conditions = [
    eq(bringItems.id, itemId),
    eq(bringItems.eventId, eventId),
  ];
  if (!resolved.access.isOrganizer) {
    conditions.push(eq(bringItems.createdByUserId, resolved.session.user.id));
  }
  await db.delete(bringItems).where(and(...conditions));
  revalidatePath(`/events/${eventId}`);
}
