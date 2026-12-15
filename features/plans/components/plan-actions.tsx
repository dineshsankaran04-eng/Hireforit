"use client";

import { useTransition } from "react";
import { Copy, MessageCircle, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { openExternal } from "@/lib/utils/whatsapp";
import { deletePlan, sharePlan } from "../actions";

/** Share again, copy or delete a saved plan. `text` is built on the server from the saved snapshot. */
export function PlanActions({ planId, text, canShare }: { planId: string; text: string; canShare: boolean }) {
  const [pending, start] = useTransition();

  return (
    <div className="flex flex-wrap gap-2">
      {canShare ? (
        <Button
          type="button"
          variant="cta"
          size="sm"
          loading={pending}
          onClick={() =>
            start(async () => {
              const result = await sharePlan(planId);
              if (!result.ok || !result.data)
                return void toast.error(result.ok ? "Please try again." : result.error);
              openExternal(result.data.href);
            })
          }
        >
          <MessageCircle /> Share on WhatsApp
        </Button>
      ) : null}
      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={() =>
          navigator.clipboard.writeText(text).then(
            () => toast.success("Plan copied."),
            () => toast.error("Your browser blocked copying."),
          )
        }
      >
        <Copy /> Copy plan
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const result = await deletePlan(planId);
            if (!result.ok) toast.error(result.error);
            else toast.success("Plan deleted.");
          })
        }
      >
        <Trash2 /> Delete
      </Button>
    </div>
  );
}
