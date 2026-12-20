"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ProtectedAction } from "@/features/auth/components/protected-action";
import { cn } from "@/lib/utils/cn";
import { setCreatorSaved } from "../actions";

/**
 * Heart toggle. Visitors get the sign-in dialog; after signing in they come back with
 * ?intent=save:<id> and the save finishes on its own.
 */
export function SaveCreatorButton({ creatorId, initialSaved }: { creatorId: string; initialSaved: boolean }) {
  const [saved, setSaved] = useState(initialSaved);
  const [pending, start] = useTransition();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const resumed = useRef(false);

  const [popped, setPopped] = useState(false);

  const toggle = (next: boolean) =>
    start(async () => {
      setSaved(next);
      setPopped(next);
      const result = await setCreatorSaved(creatorId, next);
      if (!result.ok) {
        setSaved(!next);
        toast.error(result.error);
      } else {
        toast.success(next ? "Saved. Find them under Saved." : "Removed from Saved.");
      }
    });

  useEffect(() => {
    if (resumed.current || searchParams.get("intent") !== `save:${creatorId}`) return;
    resumed.current = true;
    const params = new URLSearchParams(searchParams.toString());
    params.delete("intent");
    router.replace(params.size ? `${pathname}?${params}` : pathname, { scroll: false });
    if (!initialSaved) toggle(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once for the returning intent
  }, []);

  return (
    <ProtectedAction
      intent={`save:${creatorId}`}
      reason="Sign in to save creators and find them later."
      onAction={() => toggle(!saved)}
    >
      {({ onClick, disabled }) => (
        <Button
          type="button"
          variant="secondary"
          onClick={onClick}
          disabled={disabled || pending}
          aria-pressed={saved}
        >
          <Heart
            key={saved ? "on" : "off"}
            className={cn(
              "transition-colors",
              saved && "fill-danger text-danger",
              popped && saved && "animate-heart",
            )}
            aria-hidden
          />
          {saved ? "Saved" : "Save"}
        </Button>
      )}
    </ProtectedAction>
  );
}
