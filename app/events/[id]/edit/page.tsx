// Edit Event Page shell; content streams in behind Suspense.

import { Suspense } from "react";

import EditEventContent from "./edit-content";

export default function EditEventPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<p className="opacity-60">Loading…</p>}>
      <EditEventContent params={params} />
    </Suspense>
  );
}
