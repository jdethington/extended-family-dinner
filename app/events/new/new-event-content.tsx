// One-off event content island: requires sign-in, defaults the
// form timezone to the creator's timezone.

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import EventForm from "@/components/event-form";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";

export default async function NewEventContent() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session) {
    redirect("/sign-in?callbackURL=/events/new");
  }

  const [user] = await db
    .select({ timezone: users.timezone })
    .from(users)
    .where(eq(users.id, session.user.id))
    .limit(1);

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-4">
      <h1 className="text-2xl font-semibold">Create an event</h1>
      <EventForm
        groupId={null}
        defaultTimezone={user?.timezone ?? "America/Phoenix"}
      />
    </div>
  );
}
