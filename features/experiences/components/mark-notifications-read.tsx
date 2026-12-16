"use client";

import { useEffect } from "react";
import { markNotificationsRead } from "../actions";

/** Marks the inbox read once it has been seen (after the page shows what was new). */
export function MarkNotificationsRead({ unread }: { unread: number }) {
  useEffect(() => {
    if (unread > 0) void markNotificationsRead();
  }, [unread]);
  return null;
}
