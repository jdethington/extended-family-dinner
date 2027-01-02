// Guest RSVP form: name, optional email, status, headcount,
// note. On first save, shows the personal manage link once.

"use client";

import { useActionState, useState } from "react";

import {
  saveGuestRsvp,
  type GuestRsvpResult,
} from "@/app/events/guest-actions";

const inputClass =
  "rounded-lg border border-[#9a3412]/40 px-4 py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#431407]";
const labelClass = "text-sm font-medium";

export default function GuestRsvpForm({
  eventId,
  inviteToken,
  current,
}: {
  eventId: string;
  inviteToken: string | null;
  current: {
    guestName: string | null;
    guestEmail: string | null;
    status: string;
    headcount: number;
    note: string | null;
  } | null;
}) {
  const [result, formAction, pending] = useActionState<
    GuestRsvpResult | null,
    FormData
  >(saveGuestRsvp.bind(null, eventId, inviteToken), null);
  const [copied, setCopied] = useState(false);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label htmlFor="guest-name" className={labelClass}>
          Your name
        </label>
        <input
          id="guest-name"
          name="name"
          required
          maxLength={120}
          defaultValue={current?.guestName ?? ""}
          className={inputClass}
        />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="guest-email" className={labelClass}>
          Email (optional, for reminders)
        </label>
        <input
          id="guest-email"
          name="email"
          type="email"
          maxLength={200}
          defaultValue={current?.guestEmail ?? ""}
          className={inputClass}
        />
      </div>
      <fieldset className="flex gap-4">
        <legend className={labelClass}>Are you coming?</legend>
        {(["yes", "maybe", "no"] as const).map((value) => (
          <label key={value} className="flex items-center gap-2">
            <input
              type="radio"
              name="status"
              value={value}
              required={value === "yes"}
              defaultChecked={current?.status === value}
            />
            {value === "yes" ? "Yes" : value === "maybe" ? "Maybe" : "No"}
          </label>
        ))}
      </fieldset>
      <div className="flex flex-col gap-1">
        <label htmlFor="guest-headcount" className={labelClass}>
          How many, including you?
        </label>
        <input
          id="guest-headcount"
          name="headcount"
          type="number"
          min={1}
          max={50}
          defaultValue={current?.headcount ?? 1}
          className={inputClass}
        />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="guest-note" className={labelClass}>
          Note (optional)
        </label>
        <input
          id="guest-note"
          name="note"
          maxLength={200}
          defaultValue={current?.note ?? ""}
          className={inputClass}
        />
      </div>
      {result && !result.ok && (
        <p role="alert" className="text-sm text-red-700">
          {result.error}
        </p>
      )}
      {result?.ok && !result.manageToken && (
        <p role="status" className="text-sm">
          RSVP saved.
        </p>
      )}
      {result?.ok && result.manageToken && (
        <div className="flex flex-col gap-2">
          <p role="status" className="font-medium">
            RSVP saved. Save this personal link to change your RSVP later:
          </p>
          <div className="flex gap-2">
            <input
              readOnly
              value={`${window.location.origin}/events/${eventId}/guest/${result.manageToken}`}
              onFocus={(event) => event.target.select()}
              className="w-full rounded-lg border border-[#9a3412]/40 bg-white/60 px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(
                  `${window.location.origin}/events/${eventId}/guest/${result.manageToken}`,
                );
                setCopied(true);
              }}
              className="cursor-pointer rounded-lg bg-[#9a3412] px-4 py-2 font-medium text-[#fff7ed] transition hover:bg-[#7c2d12] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#431407]"
            >
              {copied ? "Copied" : "Copy"}
            </button>
            <button
              type="button"
              onClick={async () => {
                const url = `${window.location.origin}/events/${eventId}/guest/${result.manageToken}`;
                if (navigator.share) {
                  await navigator
                    .share({
                      title: "My RSVP",
                      text: "Link to change my RSVP:",
                      url,
                    })
                    .catch(() => {});
                } else {
                  await navigator.clipboard.writeText(url);
                  setCopied(true);
                }
              }}
              className="cursor-pointer rounded-lg border border-[#9a3412] px-4 py-2 font-medium text-[#9a3412] transition hover:bg-[#ffedd5] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#431407]"
            >
              Share
            </button>
          </div>
          <p className="text-sm opacity-80">
            On this device, you&apos;re remembered automatically. The link is
            for returning on another device.
          </p>
        </div>
      )}
      <button
        type="submit"
        disabled={pending}
        className="cursor-pointer self-start rounded-lg bg-[#9a3412] px-4 py-3 font-medium text-[#fff7ed] transition hover:bg-[#7c2d12] active:scale-[0.98] disabled:cursor-wait disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#431407]"
      >
        {pending ? "Saving…" : "Save RSVP"}
      </button>
    </form>
  );
}
