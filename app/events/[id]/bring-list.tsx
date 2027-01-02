// Bring list: items with claim/unclaim, creator/organizer
// edit/remove, and an add-item form.

"use client";

import { useActionState } from "react";

import {
  addBringItem,
  claimBringItem,
  removeBringItem,
  unclaimBringItem,
  updateBringItem,
  type BringActionResult,
} from "@/app/events/bring-actions";

export type BringListItem = {
  id: string;
  label: string;
  quantity: string | null;
  suggested: boolean;
  claimedByUserId: string | null;
  claimedByName: string | null;
  claimedByGuestName: string | null;
  createdByUserId: string | null;
};

const smallButton =
  "cursor-pointer rounded-lg border border-[#9a3412] px-3 py-1 text-sm font-medium text-[#9a3412] transition hover:bg-[#ffedd5] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#431407]";
const inputClass =
  "rounded-lg border border-[#9a3412]/40 px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#431407]";

export default function BringList({
  eventId,
  items,
  viewerId,
  isOrganizer,
  viewerRsvpStatus,
}: {
  eventId: string;
  items: BringListItem[];
  viewerId: string;
  isOrganizer: boolean;
  viewerRsvpStatus: string | null;
}) {
  const [result, formAction, pending] = useActionState<
    BringActionResult | null,
    FormData
  >(addBringItem.bind(null, eventId), null);

  return (
    <div className="flex flex-col gap-4">
      {viewerRsvpStatus !== "yes" && (
        <p className="text-sm opacity-80">RSVP yes above to claim an item.</p>
      )}
      {items.length === 0 ? (
        <p className="opacity-80">
          Nothing on the list yet. Add the first item.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((item) => {
            const claimant =
              item.claimedByName ?? item.claimedByGuestName ?? null;
            const mine = item.claimedByUserId === viewerId;
            const canManage = isOrganizer || item.createdByUserId === viewerId;
            return (
              <li
                key={item.id}
                className="flex flex-col gap-2 rounded-lg border border-[#9a3412]/30 bg-white/60 px-4 py-3"
              >
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-medium">
                    {item.label}
                    {item.quantity && (
                      <span className="font-normal opacity-80">
                        {" "}
                        ({item.quantity})
                      </span>
                    )}
                  </span>
                  {claimant ? (
                    <span className="text-sm opacity-80">
                      {mine
                        ? "You're bringing this"
                        : `${claimant} is bringing this`}
                    </span>
                  ) : (
                    <span className="text-sm font-medium text-[#9a3412]">
                      Still needed
                    </span>
                  )}
                  <span className="ml-auto flex gap-2">
                    {!claimant && viewerRsvpStatus === "yes" && (
                      <form
                        action={claimBringItem.bind(null, eventId, item.id)}
                      >
                        <button type="submit" className={smallButton}>
                          I&apos;ll bring it
                        </button>
                      </form>
                    )}
                    {claimant && (mine || isOrganizer) && (
                      <form
                        action={unclaimBringItem.bind(null, eventId, item.id)}
                      >
                        <button type="submit" className={smallButton}>
                          Unclaim
                        </button>
                      </form>
                    )}
                    {canManage && (
                      <form
                        action={removeBringItem.bind(null, eventId, item.id)}
                      >
                        <button type="submit" className={smallButton}>
                          Remove
                        </button>
                      </form>
                    )}
                  </span>
                </div>
                {canManage && (
                  <details>
                    <summary className="cursor-pointer text-sm text-[#9a3412] underline">
                      Edit item
                    </summary>
                    <form
                      action={updateBringItem.bind(null, eventId, item.id)}
                      className="mt-2 flex flex-wrap gap-2"
                    >
                      <input
                        name="label"
                        required
                        maxLength={120}
                        defaultValue={item.label}
                        aria-label="Item name"
                        className={inputClass}
                      />
                      <input
                        name="quantity"
                        maxLength={60}
                        defaultValue={item.quantity ?? ""}
                        placeholder="Quantity (optional)"
                        aria-label="Quantity"
                        className={inputClass}
                      />
                      <button type="submit" className={smallButton}>
                        Save
                      </button>
                    </form>
                  </details>
                )}
              </li>
            );
          })}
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
