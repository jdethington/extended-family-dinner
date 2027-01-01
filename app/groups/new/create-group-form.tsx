// Create-group form: on success, shows the one-time invite link
// with a copy button and a link into the group.

"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import { createGroup, type CreateGroupResult } from "./actions";

export default function CreateGroupForm() {
  const [result, formAction, pending] = useActionState<
    CreateGroupResult | null,
    FormData
  >(createGroup, null);
  const [copied, setCopied] = useState(false);

  if (result?.ok) {
    const inviteUrl = `${window.location.origin}/invite/${result.inviteToken}`;
    return (
      <div className="flex flex-col gap-4">
        <p role="status" className="font-medium">
          Group created. Share this invite link with your people:
        </p>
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
        <p className="text-sm opacity-80">
          Anyone with this link can join the group. It is shown once; creating a
          new link later replaces this one.
        </p>
        <Link
          href={`/groups/${result.groupId}`}
          className="font-medium text-[#9a3412] underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#431407]"
        >
          Go to your group
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label htmlFor="name" className="text-sm font-medium">
          Group name
        </label>
        <input
          id="name"
          name="name"
          required
          maxLength={100}
          placeholder="Ethington Family"
          className="rounded-lg border border-[#9a3412]/40 px-4 py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#431407]"
        />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="description" className="text-sm font-medium">
          Description (optional)
        </label>
        <textarea
          id="description"
          name="description"
          rows={3}
          maxLength={500}
          placeholder="Monthly family dinner, usually the third Sunday."
          className="rounded-lg border border-[#9a3412]/40 px-4 py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#431407]"
        />
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium">
          Who can edit event details?
        </legend>
        <label className="flex items-start gap-2">
          <input
            type="radio"
            name="editingPolicy"
            value="open"
            defaultChecked
            className="mt-1"
          />
          <span>
            Any member
            <span className="block text-sm opacity-80">
              Members can update the date, host, location, and other details.
              Good for family groups.
            </span>
          </span>
        </label>
        <label className="flex items-start gap-2">
          <input
            type="radio"
            name="editingPolicy"
            value="organizer_only"
            className="mt-1"
          />
          <span>
            Organizers only
            <span className="block text-sm opacity-80">
              Members can still RSVP and use the bring list.
            </span>
          </span>
        </label>
      </fieldset>
      {result && !result.ok && (
        <p role="alert" className="text-sm text-red-700">
          {result.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="cursor-pointer rounded-lg bg-[#9a3412] px-4 py-3 font-medium text-[#fff7ed] transition hover:bg-[#7c2d12] active:scale-[0.98] disabled:cursor-wait disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#431407]"
      >
        {pending ? "Creating…" : "Create group"}
      </button>
    </form>
  );
}
