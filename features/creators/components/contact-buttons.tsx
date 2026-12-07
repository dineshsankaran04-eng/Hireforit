"use client";

import { useTransition } from "react";
import { MessageCircle, Phone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ProtectedAction } from "@/features/auth/components/protected-action";
import { revealContact } from "../actions";

/** Call and WhatsApp, behind sign-in (PRD module 10). Contact never confirms a booking. */
export function ContactButtons({
  creatorId,
  hasPhone,
  hasWhatsapp,
}: {
  creatorId: string;
  hasPhone: boolean;
  hasWhatsapp: boolean;
}) {
  const [pending, start] = useTransition();
  const open = (channel: "call" | "whatsapp") =>
    start(async () => {
      const result = await revealContact(creatorId, channel);
      if (!result.ok || !result.data) return void toast.error(result.ok ? "Please try again." : result.error);
      if (channel === "whatsapp") window.open(result.data.href, "_blank", "noopener");
      else window.location.href = result.data.href;
    });

  return (
    <div className="flex flex-wrap gap-2">
      {hasWhatsapp ? (
        <ProtectedAction
          reason="Sign in to message this creator on WhatsApp."
          onAction={() => open("whatsapp")}
        >
          {({ onClick, disabled }) => (
            <Button type="button" variant="cta" onClick={onClick} disabled={disabled} loading={pending}>
              <MessageCircle /> WhatsApp
            </Button>
          )}
        </ProtectedAction>
      ) : null}
      {hasPhone ? (
        <ProtectedAction reason="Sign in to call this creator." onAction={() => open("call")}>
          {({ onClick, disabled }) => (
            <Button type="button" variant="secondary" onClick={onClick} disabled={disabled}>
              <Phone /> Call
            </Button>
          )}
        </ProtectedAction>
      ) : null}
    </div>
  );
}
