// Group event content island: members only; timezone defaults
// to the group's timezone.

import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";

import EventForm from "@/components/event-form";
import { auth } from "@/lib/auth";
import { getGroupForUser } from "@/lib/queries";

export default async function NewGroupEventContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session) {
    redirect(`/sign-in?callbackURL=/groups/${id}/events/new`);
  }

  const group = await getGroupForUser(id, session.user.id);
  if (!group) {
    notFound();
  }

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-4">
      <h1 className="text-2xl font-semibold">
        Create an event for {group.name}
      </h1>
      <EventForm groupId={group.id} defaultTimezone={group.timezone} />
    </div>
  );
}
