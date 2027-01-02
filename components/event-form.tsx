// Event form: shared by group and one-off creation. On success,
// shows the invite link once with a copy button.

"use client";

import Link from "next/link";
import { useActionState, useState } from "react";



import { createEvent, type CreateEventResult } from "@/app/events/actions";
import { COMMON_TIMEZONES } from "@/lib/time";


const inputClass =
  "rounded-lg border border-[#9a3412]/40 px-4 py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#431407]";
const labelClass = "text-sm font-medium";

// Describe the span between start and end times, treating an
// end at or before the start as the next day.
function durationLabel(startTime: string, endTime: string): string {
  const toMinutes = (value: string) => {
    const [hours, minutes] = value.split(":").map(Number);
    return hours * 60 + minutes;
  };
  let span = toMinutes(endTime) - toMinutes(startTime);
  const nextDay = span <= 0;
  if (nextDay) {
    span += 24 * 60;
  }
  const hours = Math.floor(span / 60);
  const minutes = span % 60;
  const length =
    hours > 0
      ? `${hours} hour${hours === 1 ? "" : "s"}${minutes ? ` ${minutes} min` : ""}`
      : `${minutes} min`;
  return nextDay ? `Ends the next day · ${length} long` : `Lasts ${length}`;
}

export default function EventForm({
  groupId,
  defaultTimezone,
}: {
  groupId: string | null;
  defaultTimezone: string;
}) {
  const [result, formAction, pending] = useActionState<
    CreateEventResult | null,
    FormData
  >(createEvent.bind(null, groupId), null);
  const [copied, setCopied] = useState(false);
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");

  const timezones = COMMON_TIMEZONES.includes(defaultTimezone)
    ? COMMON_TIMEZONES
    : [defaultTimezone, ...COMMON_TIMEZONES];

  if (result?.ok) {
    const inviteUrl = `${window.location.origin}/invite/${result.inviteToken}`;
    return (
      <div className="flex flex-col gap-4">
        <p role="status" className="font-medium">
          Event created. Share this invite link:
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
          Anyone with this link can join this event. It is shown once; creating
          a new link later replaces this one.
        </p>
        <Link
          href={`/events/${result.eventId}`}
          className="font-medium text-[#9a3412] underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#431407]"
        >
          Go to your event
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label htmlFor="title" className={labelClass}>
          Title
        </label>
        <input
          id="title"
          name="title"
          required
          maxLength={120}
          placeholder="January family dinner"
          className={inputClass}
        />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="theme" className={labelClass}>
          Theme (optional)
        </label>
        <input
          id="theme"
          name="theme"
          maxLength={120}
          placeholder="Soup and bread night"
          className={inputClass}
        />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="date" className={labelClass}>
          Date
        </label>
        <input
          id="date"
          name="date"
          type="date"
          required
          className={inputClass}
        />
      </div>
      <div className="flex gap-3">
        <div className="flex flex-1 flex-col gap-1">
          <label htmlFor="startTime" className={labelClass}>
            Start time
          </label>
          <input
            id="startTime"
            name="startTime"
            type="time"
            required
            className={inputClass}
            value={startTime}
            onChange={(event) => setStartTime(event.target.value)}
          />
        </div>
        <div className="flex flex-1 flex-col gap-1">
          <label htmlFor="endTime" className={labelClass}>
            End time (optional)
          </label>
          <input
            id="endTime"
            name="endTime"
            type="time"
            value={endTime}
            onChange={(event) => setEndTime(event.target.value)}
            className={inputClass}
          />
        </div>
      </div>
      {startTime && endTime && (
        <p className="text-sm opacity-80" role="status">
          {durationLabel(startTime, endTime)}
        </p>
      )}
      <div className="flex flex-col gap-1">
        <label htmlFor="timezone" className={labelClass}>
          Timezone
        </label>
        <select
          id="timezone"
          name="timezone"
          defaultValue={defaultTimezone}
          className={inputClass}
        >
          {timezones.map((zone) => (
            <option key={zone} value={zone}>
              {zone.replace("_", " ")}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="hostName" className={labelClass}>
          Host (optional)
        </label>
        <input
          id="hostName"
          name="hostName"
          maxLength={120}
          placeholder="Jacob and Sandi"
          className={inputClass}
        />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="location" className={labelClass}>
          Location (optional)
        </label>
        <input
          id="location"
          name="location"
          maxLength={200}
          placeholder="123 Main St, Gilbert"
          className={inputClass}
        />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="notes" className={labelClass}>
          Notes (optional)
        </label>
        <textarea
          id="notes"
          name="notes"
          rows={3}
          maxLength={1000}
          className={inputClass}
        />
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className={labelClass}>Who can edit event details?</legend>
        {groupId && (
          <label className="flex items-center gap-2">
            <input
              type="radio"
              name="editingPolicy"
              value="inherit"
              defaultChecked
            />
            Use the group setting
          </label>
        )}
        <label className="flex items-center gap-2">
          <input
            type="radio"
            name="editingPolicy"
            value="open"
            defaultChecked={!groupId ? false : undefined}
          />
          Any member/participant
        </label>
        <label className="flex items-center gap-2">
          <input
            type="radio"
            name="editingPolicy"
            value="organizer_only"
            defaultChecked={!groupId}
          />
          Organizers only
        </label>
      </fieldset>
      <label className="flex items-center gap-2">
        <input type="checkbox" name="guestRsvpAllowed" defaultChecked />
        Allow guest RSVP without an account
      </label>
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
        {pending ? "Creating…" : "Create event"}
      </button>
    </form>
  );
}