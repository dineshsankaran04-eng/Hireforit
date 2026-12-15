"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { deleteService } from "../actions";

export function DeleteServiceButton({ serviceId }: { serviceId: string }) {
  const [confirming, setConfirming] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();
  if (!confirming) {
    return (
      <Button type="button" variant="ghost" onClick={() => setConfirming(true)}>
        <Trash2 /> Remove service
      </Button>
    );
  }
  return (
    <Button
      type="button"
      variant="danger"
      loading={pending}
      onClick={() =>
        start(async () => {
          const result = await deleteService(serviceId);
          if (!result.ok) return void toast.error(result.error);
          toast.success("Service removed");
          router.push("/studio/services");
        })
      }
    >
      Confirm remove
    </Button>
  );
}
