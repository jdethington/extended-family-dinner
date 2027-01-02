// Event form: shared by group and one-off creation. On success,
// shows the invite link once with a copy button.

"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";

import {
  createEvent,
  updateEvent,
  type EventActionResult,
} from "@/app/events/actions";
import Toast from "@/components/toast";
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

export type EventFormInitial = {
  eventId: string;
  title: string;
  theme: string;
  date: string;
  startTime: string;
  endTime: string;
  timezone: string;
  hostName: string;
  location: string;
  notes: string;
  editingPolicy: "inherit" | "open" | "organizer_only";
  guestRsvpAllowed: boolean;
};

export default function EventForm({
  groupId,
  defaultTimezone,
  initial,
}: {
  groupId: string | null;
  defaultTimezone: string;
  initial?: EventFormInitial;
}) {
  const [result, formAction, pending] = useActionState<
    EventActionResult | null,
    FormData
  >(
    initial
      ? updateEvent.bind(null, initial.eventId)
      : createEvent.bind(null, groupId),
    null,
  );
  const [copied, setCopied] = useState(false);
  const [startTime, setStartTime] = useState(initial?.startTime ?? "");
  const [endTime, setEndTime] = useState(initial?.endTime ?? "");
  const [showSaved, setShowSaved] = useState(false);
  const [seenResult, setSeenResult] = useState<EventActionResult | null>(null);
  // Every quarter hour of the day as "HH:MM" values with
  // 12-hour labels for the time dropdowns.
  const TIME_OPTIONS = Array.from({ length: 96 }, (_, index) => {
    const hours24 = Math.floor(index / 4);
    const minutes = (index % 4) * 15;
    const value = `${String(hours24).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
    const suffix = hours24 < 12 ? "AM" : "PM";
    const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
    const label = `${hours12}:${String(minutes).padStart(2, "0")} ${suffix}`;
    return { value, label };
  });

  // Show the saved message when a new successful result arrives.
  if (result !== seenResult) {
    setSeenResult(result);
    if (result?.ok && initial) {
      setShowSaved(true);
    }
  }

  // Hide the saved message after three seconds.
  useEffect(() => {
    if (!showSaved) {
      return;
    }
    const timer = setTimeout(() => setShowSaved(false), 3000);
    return () => clearTimeout(timer);
  }, [showSaved]);

  const timezones = COMMON_TIMEZONES.includes(defaultTimezone)
    ? COMMON_TIMEZONES
    : [defaultTimezone, ...COMMON_TIMEZONES];

  if (result?.ok && result.inviteToken) {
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
          defaultValue={initial?.title}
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
          defaultValue={initial?.theme}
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
          defaultValue={initial?.date}
        />
      </div>
      <div className="flex gap-3">
        <div className="flex flex-1 flex-col gap-1">
          <label htmlFor="startTime" className={labelClass}>
            Start time
          </label>
          <select
            id="startTime"
            name="startTime"
            required
            value={startTime}
            onChange={(event) => setStartTime(event.target.value)}
            className={inputClass}
          >
            <option value="" disabled>
              Select time
            </option>
            {TIME_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>{" "}
        </div>
        <div className="flex flex-1 flex-col gap-1">
          <label htmlFor="endTime" className={labelClass}>
            End time (optional)
          </label>
          <select
            id="endTime"
            name="endTime"
            value={endTime}
            onChange={(event) => setEndTime(event.target.value)}
            className={inputClass}
          >
            <option value="">No end time</option>
            {TIME_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>{" "}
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
          defaultValue={initial?.timezone ?? defaultTimezone}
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
          defaultValue={initial?.hostName}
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
          defaultValue={initial?.location}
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
          defaultValue={initial?.notes}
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
              defaultChecked={!initial || initial.editingPolicy === "inherit"}
            />
            Use the group setting
          </label>
        )}
        <label className="flex items-center gap-2">
          <input
            type="radio"
            name="editingPolicy"
            value="open"
            defaultChecked={initial?.editingPolicy === "open"}
          />
          Any member/participant
        </label>
        <label className="flex items-center gap-2">
          <input
            type="radio"
            name="editingPolicy"
            value="organizer_only"
            defaultChecked={
              initial ? initial.editingPolicy === "organizer_only" : !groupId
            }
          />
          Organizers only
        </label>
      </fieldset>
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          name="guestRsvpAllowed"
          defaultChecked={initial?.guestRsvpAllowed ?? true}
        />
        Allow guest RSVP without an account
      </label>
      {result && !result.ok && (
        <p role="alert" className="text-sm text-red-700">
          {result.error}
        </p>
      )}
      {showSaved && <Toast message="Changes saved." />}{" "}
      <button
        type="submit"
        disabled={pending}
        className="cursor-pointer rounded-lg bg-[#9a3412] px-4 py-3 font-medium text-[#fff7ed] transition hover:bg-[#7c2d12] active:scale-[0.98] disabled:cursor-wait disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#431407]"
      >
        {pending ? "Saving…" : initial ? "Save changes" : "Create event"}
      </button>
    </form>
  );
}
