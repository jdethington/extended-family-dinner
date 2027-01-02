// Guest manage page: personal link returns a guest to their
// RSVP without an account.

import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { db } from "@/lib/db";
import { events, rsvps } from "@/lib/db/schema";
import { hashGuestToken } from "@/lib/guest";
import { isUuid } from "@/lib/permissions";
import GuestEventContent from "../../guest-event-content";

// Resolve the manage token to its event and RSVP, or 404.
async function ManageContent({
  params,
}: {
  params: Promise<{ id: string; token: string }>;
}) {
  const { id, token } = await params;
  if (!isUuid(id)) {
    notFound();
  }
  const [event] = await db
    .select()
    .from(events)
    .where(eq(events.id, id))
    .limit(1);
  if (!event || !event.guestRsvpAllowed) {
    notFound();
  }
  const [rsvp] = await db
    .select()
    .from(rsvps)
    .where(
      and(
        eq(rsvps.eventId, id),
        eq(rsvps.guestTokenHash, hashGuestToken(token)),
      ),
    )
    .limit(1);
  if (!rsvp) {
    notFound();
  }
  return (
    <GuestEventContent event={event} inviteToken={token} currentRsvp={rsvp} />
  );
}

export default function GuestManagePage({
  params,
}: {
  params: Promise<{ id: string; token: string }>;
}) {
  return (
    <Suspense fallback={<p className="opacity-60">Loading…</p>}>
      <ManageContent params={params} />
    </Suspense>
  );
}
