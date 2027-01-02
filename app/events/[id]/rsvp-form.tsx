// RSVP form: yes/maybe/no, headcount including responder, note.

"use client";

import { useActionState } from "react";

import { saveRsvp } from "@/app/events/actions";

type RsvpState = { ok: boolean; error?: string } | null;

export default function RsvpForm({
  eventId,
  current,
}: {
  eventId: string;
  current: { status: string; headcount: number; note: string | null } | null;
}) {
  const [result, formAction, pending] = useActionState<RsvpState, FormData>(
    saveRsvp.bind(null, eventId),
    null,
  );

  const radioClass = "flex items-center gap-2";
  const inputClass =
    "rounded-lg border border-[#9a3412]/40 px-4 py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#431407]";

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <fieldset className="flex gap-4">
        <legend className="text-sm font-medium">Are you coming?</legend>
        <label className={radioClass}>
          <input
            type="radio"
            name="status"
            value="yes"
            defaultChecked={current?.status === "yes"}
            required
          />
          Yes
        </label>
        <label className={radioClass}>
          <input
            type="radio"
            name="status"
            value="maybe"
            defaultChecked={current?.status === "maybe"}
          />
          Maybe
        </label>
        <label className={radioClass}>
          <input
            type="radio"
            name="status"
            value="no"
            defaultChecked={current?.status === "no"}
          />
          No
        </label>
      </fieldset>
      <div className="flex flex-col gap-1">
        <label htmlFor="headcount" className="text-sm font-medium">
          How many, including you?
        </label>
        <input
          id="headcount"
          name="headcount"
          type="number"
          min={1}
          max={50}
          defaultValue={current?.headcount ?? 1}
          className={inputClass}
        />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="note" className="text-sm font-medium">
          Note (optional)
        </label>
        <input
          id="note"
          name="note"
          maxLength={200}
          defaultValue={current?.note ?? ""}
          placeholder="Bringing the kids; arriving a little late."
          className={inputClass}
        />
      </div>
      {result && !result.ok && (
        <p role="alert" className="text-sm text-red-700">
          {result.error}
        </p>
      )}
      {result?.ok && (
        <p role="status" className="text-sm">
          RSVP saved.
        </p>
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
