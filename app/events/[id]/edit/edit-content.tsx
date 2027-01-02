// Edit event content island: form prefilled from the event,
// plus organizer-only cancel/restore. No edit permission = 404.

import { headers } from "next/headers";
import { notFound } from "next/navigation";

import { cancelEvent, uncancelEvent } from "@/app/events/actions";
import EventForm from "@/components/event-form";
import { auth } from "@/lib/auth";
import { getEventAccess } from "@/lib/permissions";
import { zonedDateTimeParts } from "@/lib/time";

export default async function EditContent({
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
  if (!access?.canEdit) {
    notFound();
  }
  const { event } = access;

  const start = zonedDateTimeParts(event.startsAt, event.timezone);
  const end = event.endsAt
    ? zonedDateTimeParts(event.endsAt, event.timezone)
    : null;

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-8">
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-semibold">Edit event</h1>
        <EventForm
          groupId={event.groupId}
          defaultTimezone={event.timezone}
          initial={{
            eventId: event.id,
            title: event.title,
            theme: event.theme ?? "",
            date: start.date,
            startTime: start.time,
            endTime: end?.time ?? "",
            timezone: event.timezone,
            hostName: event.hostName ?? "",
            location: event.location ?? "",
            notes: event.notes ?? "",
            editingPolicy: event.editingPolicy ?? "inherit",
            guestRsvpAllowed: event.guestRsvpAllowed,
          }}
        />
      </div>

      {access.isOrganizer && event.status !== "cancelled" && (
        <form
          action={cancelEvent.bind(null, event.id)}
          className="flex flex-col gap-3 border-t border-[#9a3412]/20 pt-6"
        >
          <h2 className="text-lg font-semibold">Cancel this event</h2>
          <label className="flex flex-col gap-1 text-sm font-medium">
            Delete the cancelled event
            <select
              name="deleteTiming"
              defaultValue="quarter"
              className="rounded-lg border border-[#9a3412]/40 px-4 py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#431407]"
            >
              <option value="now">Immediately</option>
              <option value="week">In 1 week</option>
              <option value="month">In 1 month</option>
              <option value="quarter">In 3 months</option>
              <option value="never">Never</option>
            </select>
          </label>
          <button
            type="submit"
            className="cursor-pointer self-start rounded-lg border border-red-700 px-4 py-3 font-medium text-red-700 transition hover:bg-red-50 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
          >
            Cancel event
          </button>
        </form>
      )}

      {access.isOrganizer && event.status === "cancelled" && (
        <form
          action={uncancelEvent.bind(null, event.id)}
          className="border-t border-[#9a3412]/20 pt-6"
        >
          <button
            type="submit"
            className="cursor-pointer rounded-lg border border-[#9a3412] px-4 py-3 font-medium text-[#9a3412] transition hover:bg-[#ffedd5] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#431407]"
          >
            Restore event
          </button>
        </form>
      )}
    </div>
  );
}
