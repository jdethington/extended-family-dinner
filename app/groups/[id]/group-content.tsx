// Group content island: details, members, events. Non-members
// get the same 404 as a nonexistent group.

import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";

import { auth } from "@/lib/auth";
import {
  getGroupForUser,
  listGroupEvents,
  listGroupMembers,
} from "@/lib/queries";
import InviteButton from "./invite-button";

export default async function GroupContent({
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

  const group = await getGroupForUser(id, session.user.id);
  if (!group) {
    notFound();
  }

  const [members, groupEvents] = await Promise.all([
    listGroupMembers(id),
    listGroupEvents(id),
  ]);
  const isOrganizer = group.role === "organizer";

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{group.name}</h1>
        {group.description && <p>{group.description}</p>}
        <p className="text-sm opacity-80">
          {group.editingPolicy === "open"
            ? "Any member can edit event details."
            : "Only organizers can edit event details."}{" "}
          Times in {group.timezone}.
        </p>
      </div>

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Events</h2>
          <Link
            href={`/groups/${group.id}/events/new`}
            className="rounded-lg bg-[#9a3412] px-3 py-2 text-sm font-medium text-[#fff7ed] transition hover:bg-[#7c2d12] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#431407]"
          >
            Create event
          </Link>
        </div>
        {groupEvents.length === 0 ? (
          <p className="opacity-80">No events yet.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {groupEvents.map((event) => (
              <li key={event.id}>
                <Link
                  href={`/events/${event.id}`}
                  className="block rounded-lg border border-[#9a3412]/30 bg-white/60 px-4 py-3 transition hover:border-[#9a3412] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#431407]"
                >
                  <span className="font-medium">{event.title}</span>
                  {event.status === "cancelled" && (
                    <span className="ml-2 text-xs font-semibold uppercase tracking-wide text-red-700">
                      Cancelled
                    </span>
                  )}
                  <span className="block text-sm opacity-80">
                    {event.startsAt.toLocaleString("en-US", {
                      timeZone: event.timezone,
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                    {event.theme ? ` · ${event.theme}` : ""}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">Members</h2>
        <ul className="flex flex-col gap-1">
          {members.map((member) => (
            <li key={member.id} className="flex items-baseline gap-2">
              <span>{member.name}</span>
              {member.role === "organizer" && (
                <span className="text-xs uppercase tracking-wide opacity-70">
                  Organizer
                </span>
              )}
            </li>
          ))}
        </ul>
        {isOrganizer && <InviteButton groupId={group.id} />}
      </section>
    </div>
  );
}
