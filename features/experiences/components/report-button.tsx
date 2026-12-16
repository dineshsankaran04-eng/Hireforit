"use client";

import { useState, useTransition } from "react";
import { Flag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/input";
import { ProtectedAction } from "@/features/auth/components/protected-action";
import { reportContent } from "../actions";
import { reportReasons, type ReportTarget } from "../schema";

const NOUN: Record<ReportTarget, string> = {
  experience: "experience",
  experience_photo: "photo",
  portfolio_item: "photo",
  creator: "profile",
};

/** "Report" link that opens a short form. Visitors are asked to sign in first. */
export function ReportButton({ targetType, targetId }: { targetType: ReportTarget; targetId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string>("");
  const [details, setDetails] = useState("");
  const [pending, start] = useTransition();
  const noun = NOUN[targetType];

  const submit = () =>
    start(async () => {
      const result = await reportContent({ targetType, targetId, reason, details });
      if (!result.ok) return void toast.error(result.error);
      toast.success(result.message);
      setOpen(false);
      setReason("");
      setDetails("");
    });

  return (
    <>
      <ProtectedAction reason={`Sign in to report this ${noun}.`} onAction={() => setOpen(true)}>
        {({ onClick, disabled }) => (
          <Button type="button" variant="ghost" size="sm" onClick={onClick} disabled={disabled}>
            <Flag aria-hidden /> Report
          </Button>
        )}
      </ProtectedAction>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogTitle>Report this {noun}</DialogTitle>
          <DialogDescription>
            Reports are private. Our team reviews them, and content reported by several people is hidden until
            then.
          </DialogDescription>
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-sm font-semibold">What&apos;s wrong?</legend>
              {reportReasons.map((r) => (
                <label key={r.value} className="flex items-center gap-3 text-sm">
                  <input
                    type="radio"
                    name="reason"
                    value={r.value}
                    checked={reason === r.value}
                    onChange={() => setReason(r.value)}
                    className="size-5 accent-brand-500"
                  />
                  {r.label}
                </label>
              ))}
            </fieldset>
            <div className="flex flex-col gap-2">
              <Label htmlFor={`report-details-${targetId}`}>More details (optional)</Label>
              <Textarea
                id={`report-details-${targetId}`}
                rows={3}
                maxLength={500}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
              />
            </div>
            <Button
              type="submit"
              variant="danger"
              loading={pending}
              disabled={!reason}
              className="self-start"
            >
              Send report
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
