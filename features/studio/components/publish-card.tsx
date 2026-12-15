"use client";

import Link from "next/link";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Circle, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { setPublished } from "../actions";

export type Gap = "photo" | "intro" | "city" | "contact" | "price" | "category" | "portfolio" | "service";

const steps: { gap: Gap; label: string; href: string }[] = [
  { gap: "photo", label: "Profile photo", href: "/studio/profile" },
  { gap: "intro", label: "Intro (20+ characters)", href: "/studio/profile" },
  { gap: "city", label: "City", href: "/studio/profile" },
  { gap: "contact", label: "Phone or WhatsApp number", href: "/studio/profile" },
  { gap: "price", label: "Starting price", href: "/studio/profile" },
  { gap: "category", label: "At least one category", href: "/studio/profile" },
  { gap: "portfolio", label: "At least 3 portfolio photos", href: "/studio/portfolio" },
  { gap: "service", label: "At least one published service", href: "/studio/services" },
];

/** Publish checklist (PRD module 3): goes live as soon as the required parts are done. */
export function PublishCard({ status, slug, gaps }: { status: string; slug: string; gaps: Gap[] }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  const live = status === "published";
  const ready = gaps.length === 0;

  function toggle() {
    start(async () => {
      const result = await setPublished(!live);
      if (result.ok) {
        toast.success(result.message ?? "Saved");
        router.refresh();
      } else toast.error(result.error);
    });
  }

  return (
    <Card>
      <CardBody className="gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg">Your public profile</h2>
          <Badge tone={live ? "success" : "neutral"}>{live ? "Published" : "Draft"}</Badge>
        </div>
        {live ? (
          <p className="text-sm text-ink-500">Customers can find you in search and open your page.</p>
        ) : (
          <ul className="flex flex-col gap-2" aria-label="Before you publish">
            {steps.map((s) => {
              const done = !gaps.includes(s.gap);
              return (
                <li key={s.gap} className="flex items-center gap-2 text-sm">
                  {done ? (
                    <CheckCircle2 className="size-4 text-success" aria-hidden />
                  ) : (
                    <Circle className="size-4 text-ink-300" aria-hidden />
                  )}
                  <span className={done ? "text-ink-500 line-through" : "text-ink-900"}>{s.label}</span>
                  {!done ? (
                    <Link href={s.href} className="ml-auto text-brand-500 hover:underline">
                      Add
                    </Link>
                  ) : null}
                  <span className="sr-only">{done ? "done" : "to do"}</span>
                </li>
              );
            })}
          </ul>
        )}
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant={live ? "secondary" : "cta"}
            disabled={!live && !ready}
            loading={pending}
            onClick={toggle}
          >
            {live ? "Hide profile" : "Publish profile"}
          </Button>
          <Button asChild variant="ghost">
            <Link href={`/creator/${slug}`} target="_blank">
              <ExternalLink /> {live ? "View public page" : "Preview"}
            </Link>
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}
