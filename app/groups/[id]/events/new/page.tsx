// Create group event page shell.

import { Suspense } from "react";

import NewGroupEventContent from "./new-group-event-content";

export default function NewGroupEventPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<p className="opacity-60">Loading…</p>}>
      <NewGroupEventContent params={params} />
    </Suspense>
  );
}
