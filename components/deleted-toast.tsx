// Deleted toast: shows briefly when arriving with ?deleted=1,
// then cleans the flag from the URL.

"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import Toast from "@/components/toast";

export default function DeletedToast() {
  const searchParams = useSearchParams();
  const arrivedDeleted = searchParams.get("deleted") === "1";
  const [hidden, setHidden] = useState(false);
  const [seenFlag, setSeenFlag] = useState(false);
  if (arrivedDeleted !== seenFlag) {
    setSeenFlag(arrivedDeleted);
    if (arrivedDeleted) {
      setHidden(false);
    }
  }

  useEffect(() => {
    if (!arrivedDeleted) {
      return;
    }
    const timer = setTimeout(() => {
      setHidden(true);
      const url = new URL(window.location.href);
      url.searchParams.delete("deleted");
      window.history.replaceState(null, "", url);
    }, 3000);
    return () => clearTimeout(timer);
  }, [arrivedDeleted]);

  return arrivedDeleted && !hidden ? <Toast message="Event deleted." /> : null;
}
