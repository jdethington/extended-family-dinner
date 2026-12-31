// Home page: static shell; session state streams in.
// Group list arrives in Milestone 4.

import { Suspense } from "react";

import SessionPanel from "./session-panel";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-full w-full max-w-sm flex-col justify-center gap-4 px-6 py-16">
      <h1 className="text-2xl font-semibold">Extended Family Dinner</h1>
      <Suspense fallback={<p className="opacity-60">Loading…</p>}>
        <SessionPanel />
      </Suspense>
    </main>
  );
}
