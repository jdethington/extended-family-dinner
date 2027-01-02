// Create one-off event page shell.

import { Suspense } from "react";

import NewEventContent from "./new-event-content";

export default function NewEventPage() {
  return (
    <Suspense fallback={<p className="opacity-60">Loading…</p>}>
      <NewEventContent />
    </Suspense>
  );
}
