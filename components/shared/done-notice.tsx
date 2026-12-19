"use client";

import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

/** Messages for one-off results passed in the address after a redirect. */
const NOTICES: Record<string, string> = {
  "account-deleted": "Your account and everything in it has been deleted.",
  "creator-deleted": "Your creator profile has been deleted. Your customer account is still here.",
};

/** Shows the notice once, then removes it from the address so a reload doesn't repeat it. */
export function DoneNotice() {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  useEffect(() => {
    const key = Object.keys(NOTICES).find((k) => params.get(k) === "1");
    if (!key) return;
    toast.success(NOTICES[key]);
    const rest = new URLSearchParams(params);
    rest.delete(key);
    const query = rest.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [params, pathname, router]);
  return null;
}
