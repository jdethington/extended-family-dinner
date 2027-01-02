// Guest identity: a random token per event, hashed in the
// database, raw value in an httpOnly cookie and manage link.

import { createHash, randomBytes } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { cookies } from "next/headers";

import { db } from "@/lib/db";
import { rsvps } from "@/lib/db/schema";

// Cookie name holding the guest token for one event.
export function guestCookieName(eventId: string): string {
  return `efd_guest_${eventId}`;
}

// Hash a raw guest token for storage and lookup.
export function hashGuestToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

// Create a fresh guest token.
export function createGuestToken(): string {
  return randomBytes(32).toString("base64url");
}

// The guest RSVP for this event from the cookie, if any.
export async function getGuestRsvp(eventId: string) {
  const store = await cookies();
  const token = store.get(guestCookieName(eventId))?.value;
  if (!token) {
    return null;
  }
  const [row] = await db
    .select()
    .from(rsvps)
    .where(
      and(
        eq(rsvps.eventId, eventId),
        eq(rsvps.guestTokenHash, hashGuestToken(token)),
      ),
    )
    .limit(1);
  return row ?? null;
}
