// Invite link button: creates a fresh link and shows it once
// with a copy button.

"use client";

import { useState } from "react";

import { regenerateGroupInvite } from "./actions";

export default function InviteButton({ groupId }: { groupId: string }) {
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, setPending] = useState(false);

  // Mint a new invite link, replacing the previous one.
  async function createLink() {
    setPending(true);
    setError(null);
    setCopied(false);
    const result = await regenerateGroupInvite(groupId);
    setPending(false);
    if (result.ok) {
      setInviteUrl(`${window.location.origin}/invite/${result.inviteToken}`);
    } else {
      setError(result.error);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={createLink}
        disabled={pending}
        className="cursor-pointer self-start rounded-lg border border-[#9a3412] px-3 py-2 text-sm font-medium text-[#9a3412] transition hover:bg-[#ffedd5] active:scale-[0.98] disabled:cursor-wait disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#431407]"
      >
        {pending ? "Creating…" : "Create invite link"}
      </button>
      <p className="text-xs opacity-70">
        Creates a new link and replaces the previous one.
      </p>
      {inviteUrl && (
        <div className="flex gap-2">
          <input
            readOnly
            value={inviteUrl}
            onFocus={(event) => event.target.select()}
            className="w-full rounded-lg border border-[#9a3412]/40 bg-white/60 px-3 py-2 text-sm"
          />
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(inviteUrl);
              setCopied(true);
            }}
            className="cursor-pointer rounded-lg bg-[#9a3412] px-4 py-2 font-medium text-[#fff7ed] transition hover:bg-[#7c2d12] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#431407]"
          >
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
