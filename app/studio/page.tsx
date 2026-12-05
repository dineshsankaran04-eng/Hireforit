import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { PageHeader } from "@/components/layout/page-header";
import { requireCreator } from "@/lib/auth/guards";

export default async function StudioOverviewPage() {
  const { creator } = await requireCreator("/studio");
  return (
    <>
      <PageHeader
        title={`Hi, ${creator.displayName}`}
        description="This is your creator studio. Your overview with profile views and contact clicks arrives in Milestone 7."
      />
      <Card>
        <CardBody className="gap-3">
          <div className="flex items-center gap-2">
            <h2 className="text-lg">Your profile</h2>
            <Badge tone={creator.status === "published" ? "success" : "neutral"}>
              {creator.status === "published" ? "Published" : "Draft"}
            </Badge>
          </div>
          <p className="text-sm text-ink-500">
            Address: <span className="font-semibold text-ink-900">/creator/{creator.slug}</span>. Add your
            photo, portfolio and services to publish it (Milestone 3).
          </p>
          <Button asChild variant="secondary" className="self-start">
            <Link href="/studio/profile">Go to profile</Link>
          </Button>
        </CardBody>
      </Card>
    </>
  );
}
