import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { ServiceForm } from "@/features/studio/components/service-form";
import { requireCreator } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "New service" };

export default async function NewServicePage() {
  await requireCreator("/studio/services/new");
  return (
    <>
      <PageHeader title="New service" description="You'll add packages and planner options next." />
      <Card>
        <CardBody>
          <ServiceForm />
        </CardBody>
      </Card>
    </>
  );
}
