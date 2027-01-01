// Group page shell; content streams in behind Suspense.

import { Suspense } from "react";

import GroupContent from "./group-content";

export default function GroupPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<p className="opacity-60">Loading…</p>}>
      <GroupContent params={params} />
    </Suspense>
  );
}
