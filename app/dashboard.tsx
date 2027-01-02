// Dashboard island: signed-out welcome, or the user's groups and
// one-off events with create entry points.

import { headers } from "next/headers";
import Link from "next/link";

import InstallPrompt from "@/components/install-prompt";
import { auth } from "@/lib/auth";
import { listUserGroups, listUserOneOffEvents } from "@/lib/queries";

export default async function Dashboard() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    return (
      <div className="flex flex-col items-start gap-4">
        <h1 className="text-2xl font-semibold">
          Plan dinners with your people
        </h1>
        <p>
          Create a group for recurring dinners or a one-off event for a single
          gathering. Invite by link; collect RSVPs and a bring list. No
          administrator needed.
        </p>
        <Link
          href="/sign-in"
          className="rounded-lg bg-[#9a3412] px-4 py-3 font-medium text-[#fff7ed] transition hover:bg-[#7c2d12] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#431407]"
        >
          Sign in to get started
        </Link>
      </div>
    );
  }

  const [userGroups, oneOffs] = await Promise.all([
    listUserGroups(session.user.id),
    listUserOneOffEvents(session.user.id),
  ]);

  return (
    <div className="flex flex-col gap-8">
      <InstallPrompt />
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold">Your groups</h1>
          <Link
            href="/groups/new"
            className="rounded-lg bg-[#9a3412] px-3 py-2 text-sm font-medium text-[#fff7ed] transition hover:bg-[#7c2d12] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#431407]"
          >
            Create group
          </Link>
        </div>
        {userGroups.length === 0 ? (
          <p className="opacity-80">
            No groups yet. Create one, or join through an invite link someone
            sends you.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {userGroups.map((group) => (
              <li key={group.id}>
                <Link
                  href={`/groups/${group.id}`}
                  className="block rounded-lg border border-[#9a3412]/30 bg-white/60 px-4 py-3 transition hover:border-[#9a3412] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#431407]"
                >
                  <span className="font-medium">{group.name}</span>
                  {group.role === "organizer" && (
                    <span className="ml-2 text-xs uppercase tracking-wide opacity-70">
                      Organizer
                    </span>
                  )}
                  {group.description && (
                    <span className="block text-sm opacity-80">
                      {group.description}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">One-off events</h2>
          <Link
            href="/events/new"
            className="rounded-lg border border-[#9a3412] px-3 py-2 text-sm font-medium text-[#9a3412] transition hover:bg-[#ffedd5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#431407]"
          >
            Create event
          </Link>
        </div>
        {oneOffs.length === 0 ? (
          <p className="opacity-80">No one-off events yet.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {oneOffs.map((event) => (
              <li key={event.id}>
                <Link
                  href={`/events/${event.id}`}
                  className="block rounded-lg border border-[#9a3412]/30 bg-white/60 px-4 py-3 transition hover:border-[#9a3412] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#431407]"
                >
                  <span className="font-medium">{event.title}</span>
                  <span className="block text-sm opacity-80">
                    {event.startsAt.toLocaleString("en-US", {
                      timeZone: event.timezone,
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}{" "}
                    ({event.timezone})
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
