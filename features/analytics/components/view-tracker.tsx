"use client";

import { useEffect } from "react";
import { recordView } from "../actions";

/** Records one view when the page is actually shown in a browser. Renders nothing. */
export function ViewTracker({ slug, event }: { slug: string; event: "profile_view" | "portfolio_view" }) {
  useEffect(() => {
    void recordView(slug, event);
  }, [slug, event]);
  return null;
}
