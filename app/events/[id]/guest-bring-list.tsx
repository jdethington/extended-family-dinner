// Guest bring list: claim/unclaim own items and add items.
// Editing and removing stay with creators and organizers.

"use client";

import { useActionState } from "react";

import {
  addGuestBringItem,
  claimGuestBringItem,
  unclaimGuestBringItem,
  type GuestRsvpResult,
} from "@/app/events/guest-actions";

export type GuestBringListItem = {
  id: string;
  label: string;
  quantity: string | null;
  claimant: string | null;
  mine: boolean;
};

const smallButton =
  "cursor-pointer rounded-lg border border-[#9a3412] px-3 py-1 text-sm font-medium text-[#9a3412] transition hover:bg-[#ffedd5] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#431407]";
const inputClass =
  "rounded-lg border border-[#9a3412]/40 px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#431407]";

export default function GuestBringList({
  eventId,
  guestToken,
  items,
  rsvpStatus,
}: {
  eventId: string;
  guestToken: string | null;
  items: GuestBringListItem[];
  rsvpStatus: string | null;
}) {
  const [result, formAction, pending] = useActionState<
    GuestRsvpResult | null,
    FormData
  >(addGuestBringItem.bind(null, eventId, guestToken), null);

  return (
    <div className="flex flex-col gap-4">
      {rsvpStatus !== "yes" && (
        <p className="text-sm opacity-80">RSVP yes above to claim an item.</p>
      )}
      {items.length === 0 ? (
        <p className="opacity-80">
          Nothing on the list yet. Add the first item.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center gap-3 rounded-lg border border-[#9a3412]/30 bg-white/60 px-4 py-3"
            >
              <span className="font-medium">
                {item.label}
                {item.quantity && (
                  <span className="font-normal opacity-80">
                    {" "}
                    ({item.quantity})
                  </span>
                )}
              </span>
              {item.claimant ? (
                <span className="text-sm opacity-80">
                  {item.mine
                    ? "You're bringing this"
                    : `${item.claimant} is bringing this`}
                </span>
              ) : (
                <span className="text-sm font-medium text-[#9a3412]">
                  Still needed
                </span>
              )}
              <span className="ml-auto flex gap-2">
                {!item.claimant && rsvpStatus === "yes" && (
                  <form
                    action={claimGuestBringItem.bind(
                      null,
                      eventId,
                      guestToken,
                      item.id,
                    )}
                  >
                    <button type="submit" className={smallButton}>
                      I&apos;ll bring it
                    </button>
                  </form>
                )}
                {item.mine && (
                  <form
                    action={unclaimGuestBringItem.bind(
                      null,
                      eventId,
                      guestToken,
                      item.id,
                    )}
                  >
                    <button type="submit" className={smallButton}>
                      Unclaim
                    </button>
                  </form>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
      <form action={formAction} className="flex flex-wrap gap-2">
        <input
          name="label"
          required
          maxLength={120}
          placeholder="Add an item, e.g. Salad"
          aria-label="New item name"
          className={`${inputClass} flex-1`}
        />
        <input
          name="quantity"
          maxLength={60}
          placeholder="Quantity (optional)"
          aria-label="New item quantity"
          className={inputClass}
        />
        <button
          type="submit"
          disabled={pending}
          className="cursor-pointer rounded-lg bg-[#9a3412] px-4 py-2 font-medium text-[#fff7ed] transition hover:bg-[#7c2d12] active:scale-[0.98] disabled:cursor-wait disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#431407]"
        >
          {pending ? "Adding…" : "Add item"}
        </button>
      </form>
      {result && !result.ok && (
        <p role="alert" className="text-sm text-red-700">
          {result.error}
        </p>
      )}
    </div>
  );
}
