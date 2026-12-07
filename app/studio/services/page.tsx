import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { ImageFrame } from "@/components/ui/image-frame";
import { Price } from "@/components/ui/price";
import { EmptyState } from "@/components/ui/states";
import { listMyServices } from "@/features/studio/queries";
import { requireCreator } from "@/lib/auth/guards";
import { mediaUrl } from "@/lib/media/url";

export const metadata: Metadata = { title: "Services" };

export default async function StudioServicesPage() {
  const { creator } = await requireCreator("/studio/services");
  const services = await listMyServices(creator.id);
  const newButton = (
    <Button asChild>
      <Link href="/studio/services/new">
        <Plus /> New service
      </Link>
    </Button>
  );
  return (
    <>
      <PageHeader
        title="Services"
        description="What you offer, with packages customers can plan around."
        actions={newButton}
      />
      {services.length === 0 ? (
        <EmptyState
          title="No services yet"
          description='Add what you offer, e.g. "Wedding photography" or "Bridal mehndi".'
          action={newButton}
        />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {services.map((s) => (
            <li key={s.id}>
              <Link href={`/studio/services/${s.id}`} className="block rounded-xl focus-visible:outline-2">
                <Card className="h-full transition-shadow hover:shadow-md">
                  <CardBody className="flex-row items-center gap-4">
                    {s.cover_path ? (
                      <ImageFrame
                        src={mediaUrl(s.cover_path)!}
                        alt=""
                        ratio="1/1"
                        className="size-20 shrink-0"
                      />
                    ) : null}
                    <div className="flex min-w-0 flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <h2 className="truncate text-lg">{s.name}</h2>
                        <Badge tone={s.status === "published" ? "success" : "neutral"}>
                          {s.status === "published" ? "Shown" : "Hidden"}
                        </Badge>
                      </div>
                      <Price amount={s.starting_price_inr} className="text-sm" />
                      <span className="text-sm text-ink-500">
                        {s.packageCount} {s.packageCount === 1 ? "package" : "packages"}
                      </span>
                    </div>
                  </CardBody>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
