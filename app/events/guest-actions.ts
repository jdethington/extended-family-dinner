// Guest RSVP action: save a guest response for an event with
// guest RSVP allowed. Identity is the guest token cookie; a
// first response mints the token and returns a manage link.

"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";

import { db } from "@/lib/db";
import { bringItems, events, rsvps } from "@/lib/db/schema";
import { createGuestToken, guestCookieName, hashGuestToken } from "@/lib/guest";
import { getInviteTarget } from "@/lib/invites";
import { isUuid } from "@/lib/permissions";

// Result returned to the guest RSVP form. manageToken is set
// only when a new guest identity was created.
export type GuestRsvpResult =
  { ok: true; manageToken?: string } | { ok: false; error: string };

// Save or update a guest RSVP. Authorization: a valid invite
// token for this event, or an existing guest cookie.
export async function saveGuestRsvp(
  eventId: string,
  inviteToken: string | null,
  _previous: GuestRsvpResult | null,
  formData: FormData,
): Promise<GuestRsvpResult> {
  if (!isUuid(eventId)) {
    return { ok: false, error: "This event is not available." };
  }
  const [event] = await db
    .select()
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);
  if (!event || !event.guestRsvpAllowed) {
    return { ok: false, error: "Guest RSVP is not open for this event." };
  }

  const store = await cookies();
  const existingToken = store.get(guestCookieName(eventId))?.value;

  let token = existingToken;
  if (!token && inviteToken) {
    // Manage link: token matches an existing guest RSVP.
    const [existing] = await db
      .select({ id: rsvps.id })
      .from(rsvps)
      .where(
        and(
          eq(rsvps.eventId, eventId),
          eq(rsvps.guestTokenHash, hashGuestToken(inviteToken)),
        ),
      )
      .limit(1);
    if (existing) {
      token = inviteToken;
    }
  }

  if (!token) {
    if (!inviteToken) {
      return { ok: false, error: "Use your invite link to RSVP." };
    }
    const target = await getInviteTarget(inviteToken);
    if (!target || target.kind !== "event" || target.event.id !== eventId) {
      return { ok: false, error: "This invite link is not valid." };
    }
    token = createGuestToken();
  }

  const isNewIdentity = !existingToken && token !== inviteToken;
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const status = String(formData.get("status") ?? "");
  const headcount = Number(formData.get("headcount") ?? 1);
  const note = String(formData.get("note") ?? "").trim();

  if (!name) {
    return { ok: false, error: "Your name is required." };
  }
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return { ok: false, error: "That email does not look valid." };
  }
  if (status !== "yes" && status !== "maybe" && status !== "no") {
    return { ok: false, error: "Choose yes, maybe, or no." };
  }
  if (!Number.isInteger(headcount) || headcount < 1 || headcount > 50) {
    return { ok: false, error: "Headcount must be between 1 and 50." };
  }

  const tokenHash = hashGuestToken(token);

  await db
    .insert(rsvps)
    .values({
      eventId,
      guestName: name.slice(0, 120),
      guestEmail: email ? email.slice(0, 200) : null,
      guestTokenHash: tokenHash,
      status,
      headcount,
      note: note ? note.slice(0, 200) : null,
    })
    .onConflictDoUpdate({
      target: [rsvps.eventId, rsvps.guestTokenHash],
      targetWhere: sql`${rsvps.guestTokenHash} is not null`,
      set: {
        guestName: name.slice(0, 120),
        guestEmail: email ? email.slice(0, 200) : null,
        status,
        headcount,
        note: note ? note.slice(0, 200) : null,
        updatedAt: new Date(),
      },
    });

  // Changing away from "yes" releases guest bring claims.
  if (status !== "yes") {
    await db
      .update(bringItems)
      .set({
        claimedByGuestName: null,
        claimedByGuestTokenHash: null,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(bringItems.eventId, eventId),
          eq(bringItems.claimedByGuestTokenHash, tokenHash),
        ),
      );
  }

  // Cookie lasts until a month after the event.
  const expires = new Date(
    (event.endsAt ?? event.startsAt).getTime() + 30 * 24 * 60 * 60 * 1000,
  );
  store.set(guestCookieName(eventId), token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });

  revalidatePath(`/events/${eventId}`);

  return isNewIdentity ? { ok: true, manageToken: token } : { ok: true };
}

// Resolve the guest identity for bring actions: cookie first,
// then a manage token passed from the manage page.
async function resolveGuest(eventId: string, token: string | null) {
  if (!isUuid(eventId)) {
    return null;
  }
  const store = await cookies();
  const raw = store.get(guestCookieName(eventId))?.value ?? token;
  if (!raw) {
    return null;
  }
  const [rsvp] = await db
    .select()
    .from(rsvps)
    .where(
      and(
        eq(rsvps.eventId, eventId),
        eq(rsvps.guestTokenHash, hashGuestToken(raw)),
      ),
    )
    .limit(1);
  return rsvp ?? null;
}

// Claim an unclaimed item. Requires a "yes" guest RSVP.
export async function claimGuestBringItem(
  eventId: string,
  token: string | null,
  itemId: string,
): Promise<void> {
  const guest = await resolveGuest(eventId, token);
  if (!guest || guest.status !== "yes" || !isUuid(itemId)) {
    return;
  }
  await db
    .update(bringItems)
    .set({
      claimedByGuestName: guest.guestName,
      claimedByGuestTokenHash: guest.guestTokenHash,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(bringItems.id, itemId),
        eq(bringItems.eventId, eventId),
        sql`${bringItems.claimedByUserId} is null`,
        sql`${bringItems.claimedByGuestTokenHash} is null`,
      ),
    );
  revalidatePath(`/events/${eventId}`);
}

// Release the guest's own claim.
export async function unclaimGuestBringItem(
  eventId: string,
  token: string | null,
  itemId: string,
): Promise<void> {
  const guest = await resolveGuest(eventId, token);
  if (!guest || !isUuid(itemId)) {
    return;
  }
  await db
    .update(bringItems)
    .set({
      claimedByGuestName: null,
      claimedByGuestTokenHash: null,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(bringItems.id, itemId),
        eq(bringItems.eventId, eventId),
        eq(bringItems.claimedByGuestTokenHash, guest.guestTokenHash as string),
      ),
    );
  revalidatePath(`/events/${eventId}`);
}

// Add an item as a guest. Creator is null; organizers manage it.
export async function addGuestBringItem(
  eventId: string,
  token: string | null,
  _previous: GuestRsvpResult | null,
  formData: FormData,
): Promise<GuestRsvpResult> {
  const guest = await resolveGuest(eventId, token);
  if (!guest) {
    return { ok: false, error: "RSVP first, then add items." };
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
  });
  revalidatePath(`/events/${eventId}`);
  return { ok: true };
}
