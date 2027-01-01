// Home page: static shell; session state streams in.
// Group list arrives in Milestone 4.

import { Suspense } from "react";

import SessionPanel from "./session-panel";

export default function Home() {
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-4">
      <h1 className="text-2xl font-semibold">Extended Family Dinner</h1>
      <Suspense fallback={<p className="opacity-60">Loading…</p>}>
        <SessionPanel />
      </Suspense>
    </div>
  );
}
