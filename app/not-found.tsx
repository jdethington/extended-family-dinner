// Not-found page: shown for unknown routes and for groups/events
// the visitor has no access to, indistinguishably.

import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-col items-start gap-4">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p>
        This page does not exist, or you do not have access to it. If someone
        invited you, check that you are signed in with the right account and
        using the latest invite link.
      </p>
      <Link
        href="/"
        className="rounded-lg bg-[#9a3412] px-4 py-3 font-medium text-[#fff7ed] transition hover:bg-[#7c2d12] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#431407]"
      >
        Back to home
      </Link>
    </div>
  );
}
