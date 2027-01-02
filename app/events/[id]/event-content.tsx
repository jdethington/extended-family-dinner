// Event content island: details, RSVP form, attendee list.
// No access = same 404 as a nonexistent event.

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";

import BringList from "@/app/events/[id]/bring-list";
import RsvpForm from "@/app/events/[id]/rsvp-form";
import { uncancelEvent } from "@/app/events/actions";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { getEventAccess } from "@/lib/permissions";
import { getUserRsvp, listBringItems, listEventRsvps } from "@/lib/queries";
import { formatInTimezone } from "@/lib/time";

export default async function EventContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session) {
    notFound();
  }

  const access = await getEventAccess(id, session.user.id);
  if (!access) {
    notFound();
  }
  const { event } = access;

  const [viewer] = await db
    .select({ timezone: users.timezone })
    .from(users)
    .where(eq(users.id, session.user.id))
    .limit(1);
  const viewerTimezone = viewer?.timezone ?? event.timezone;

  const [eventRsvps, myRsvp, bringItems] = await Promise.all([
    listEventRsvps(id),
    getUserRsvp(id, session.user.id),
    listBringItems(id),
  ]);

  const yesTotal = eventRsvps
    .filter((rsvp) => rsvp.status === "yes")
    .reduce((sum, rsvp) => sum + rsvp.headcount, 0);
  const maybeTotal = eventRsvps
    .filter((rsvp) => rsvp.status === "maybe")
    .reduce((sum, rsvp) => sum + rsvp.headcount, 0);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{event.title}</h1>
        {event.status === "cancelled" && (
          <div className="flex flex-wrap items-center gap-3">
            <p className="font-semibold text-red-700">
              This event has been cancelled.
            </p>
            {access.isOrganizer && (
              <form action={uncancelEvent.bind(null, event.id)}>
                <button
                  type="submit"
                  className="cursor-pointer rounded-lg border border-[#9a3412] px-3 py-1 text-sm font-medium text-[#9a3412] transition hover:bg-[#ffedd5] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#431407]"
                >
                  Restore event
                </button>
              </form>
            )}
          </div>
        )}{" "}
        {event.theme && <p>{event.theme}</p>}
        <p>
          {formatInTimezone(event.startsAt, event.timezone)}
          {event.endsAt &&
            ` – ${formatInTimezone(event.endsAt, event.timezone)}`}{" "}
          ({event.timezone.replace("_", " ")})
        </p>
        {viewerTimezone !== event.timezone && (
          <p className="text-sm opacity-80">
            {formatInTimezone(event.startsAt, viewerTimezone)} your time (
            {viewerTimezone.replace("_", " ")})
          </p>
        )}
        {event.hostName && <p>Host: {event.hostName}</p>}
        {event.location && <p>Location: {event.location}</p>}
        {event.notes && <p>{event.notes}</p>}
        {access.canEdit && (
          <Link
            href={`/events/${event.id}/edit`}
            className="mt-2 self-start rounded-lg border border-[#9a3412] px-3 py-2 text-sm font-medium text-[#9a3412] transition hover:bg-[#ffedd5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#431407]"
          >
            Edit event
          </Link>
        )}
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">Your RSVP</h2>
        <RsvpForm
          eventId={event.id}
          current={
            myRsvp
              ? {
                  status: myRsvp.status,
                  headcount: myRsvp.headcount,
                  note: myRsvp.note,
                }
              : null
          }
        />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">Who&apos;s coming</h2>
        <p className="text-sm opacity-80">
          {yesTotal} yes{maybeTotal > 0 && `, ${maybeTotal} maybe`}
        </p>
        {eventRsvps.length === 0 ? (
          <p className="opacity-80">No RSVPs yet.</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {eventRsvps.map((rsvp) => (
              <li key={rsvp.id}>
                <span className="font-medium">
                  {rsvp.userName ?? rsvp.guestName ?? "Guest"}
                </span>{" "}
                — {rsvp.status}
                {rsvp.headcount > 1 && ` (${rsvp.headcount} people)`}
                {rsvp.note && (
                  <span className="block text-sm opacity-80">{rsvp.note}</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">Bring list</h2>
        <BringList
          eventId={event.id}
          items={bringItems}
          viewerId={session.user.id}
          isOrganizer={access.isOrganizer}
          viewerRsvpStatus={myRsvp?.status ?? null}
        />
      </section>
    </div>
  );
}
