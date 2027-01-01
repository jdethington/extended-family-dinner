// Home page: static shell; dashboard streams in behind Suspense.

import { Suspense } from "react";

import Dashboard from "./dashboard";

export default function Home() {
  return (
    <Suspense fallback={<p className="opacity-60">Loading…</p>}>
      <Dashboard />
    </Suspense>
  );
}
