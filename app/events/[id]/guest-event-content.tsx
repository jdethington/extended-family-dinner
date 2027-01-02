// Guest event view: details, attendee summary, bring list
// (read-only in 7a), and the guest RSVP form.

import { listBringItems, listEventRsvps } from "@/lib/queries";
import { formatInTimezone } from "@/lib/time";
import GuestRsvpForm from "./guest-rsvp-form";

export default async function GuestEventContent({
  event,
  inviteToken,
  currentRsvp,
}: {
  event: {
    id: string;
    title: string;
    theme: string | null;
    startsAt: Date;
    endsAt: Date | null;
    timezone: string;
    hostName: string | null;
    location: string | null;
    notes: string | null;
    status: string;
  };
  inviteToken: string | null;
  currentRsvp: {
    guestName: string | null;
    guestEmail: string | null;
    status: string;
    headcount: number;
    note: string | null;
  } | null;
}) {
  const [eventRsvps, bringItems] = await Promise.all([
    listEventRsvps(event.id),
    listBringItems(event.id),
  ]);
  const yesTotal = eventRsvps
    .filter((rsvp) => rsvp.status === "yes")
    .reduce((sum, rsvp) => sum + rsvp.headcount, 0);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{event.title}</h1>
        {event.status === "cancelled" && (
          <p className="font-semibold text-red-700">
            This event has been cancelled.
          </p>
        )}
        {event.theme && <p>{event.theme}</p>}
        <p>
          {formatInTimezone(event.startsAt, event.timezone)}
          {event.endsAt &&
            ` – ${formatInTimezone(event.endsAt, event.timezone)}`}{" "}
          ({event.timezone.replace("_", " ")})
        </p>
        {event.hostName && <p>Host: {event.hostName}</p>}
        {event.location && <p>Location: {event.location}</p>}
        {event.notes && <p>{event.notes}</p>}
        <p className="text-sm opacity-80">{yesTotal} coming so far</p>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">Your RSVP</h2>
        <GuestRsvpForm
          eventId={event.id}
          inviteToken={inviteToken}
          current={currentRsvp}
        />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">Bring list</h2>
        {bringItems.length === 0 ? (
          <p className="opacity-80">Nothing on the list yet.</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {bringItems.map((item) => {
              const claimant =
                item.claimedByName ?? item.claimedByGuestName ?? null;
              return (
                <li key={item.id}>
                  <span className="font-medium">{item.label}</span>
                  {item.quantity && (
                    <span className="opacity-80"> ({item.quantity})</span>
                  )}{" "}
                  — {claimant ? `${claimant} is bringing this` : "still needed"}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
