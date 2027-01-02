// Event page shell; content streams in behind Suspense.

import { Suspense } from "react";

import EventContent from "./event-content";

export default function EventPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<p className="opacity-60">Loading…</p>}>
      <EventContent params={params} />
    </Suspense>
  );
}
