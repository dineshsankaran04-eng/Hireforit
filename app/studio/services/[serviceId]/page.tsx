import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { ImageFrame } from "@/components/ui/image-frame";
import { uploadServiceCover } from "@/features/studio/actions";
import { DeleteServiceButton } from "@/features/studio/components/delete-service-button";
import { ImageUploadButton } from "@/features/studio/components/image-upload-button";
import { PackageEditor } from "@/features/studio/components/package-editor";
import { ServiceForm } from "@/features/studio/components/service-form";
import { ServiceImages } from "@/features/studio/components/service-images";
import { getMyService, listMyPortfolio } from "@/features/studio/queries";
import { requireCreator } from "@/lib/auth/guards";
import { mediaUrl } from "@/lib/media/url";

export const metadata: Metadata = { title: "Edit service" };

export default async function EditServicePage({ params }: PageProps<"/studio/services/[serviceId]">) {
  const { serviceId } = await params;
  const { creator } = await requireCreator(`/studio/services/${serviceId}`);
  if (!/^[0-9a-f-]{36}$/.test(serviceId)) notFound();
  const [service, portfolio] = await Promise.all([
    getMyService(creator.id, serviceId),
    listMyPortfolio(creator.id),
  ]);
  if (!service) notFound();

  return (
    <>
      <PageHeader title={service.name} actions={<DeleteServiceButton serviceId={service.id} />} />
      <div className="flex flex-col gap-8">
        <Card>
          <CardBody className="gap-6">
            <div className="flex flex-wrap items-center gap-4">
              {service.cover_path ? (
                <ImageFrame
                  src={mediaUrl(service.cover_path)!}
                  alt="Service cover"
                  ratio="4/3"
                  className="w-40"
                />
              ) : null}
              <ImageUploadButton
                kind="services"
                label={service.cover_path ? "Change cover photo" : "Add cover photo"}
                action={uploadServiceCover.bind(null, service.id)}
                inputId="cover-upload"
              />
            </div>
            <ServiceForm
              serviceId={service.id}
              defaults={{
                name: service.name,
                description: service.description ?? "",
                startingPrice: String(service.starting_price_inr),
                durationMinutes: service.duration_minutes?.toString() ?? "",
                published: service.status === "published",
              }}
            />
          </CardBody>
        </Card>

        <section className="flex flex-col gap-4" aria-labelledby="packages-heading">
          <div>
            <h2 id="packages-heading" className="text-xl">
              Packages
            </h2>
            <p className="text-sm text-ink-500">
              Up to 5 tiers, each with what&apos;s included and options customers can pick in the planner.
            </p>
          </div>
          <PackageEditor
            serviceId={service.id}
            packages={service.packages.map((p) => ({
              id: p.id,
              name: p.name,
              price: String(p.price_inr),
              inclusions: p.inclusions.join("\n"),
              options: p.package_options.map((o) => ({
                kind: o.kind as "duration" | "addon",
                label: o.label,
                priceDelta: String(o.price_delta_inr),
                isDefault: o.is_default,
              })),
            }))}
          />
        </section>

        <section className="flex flex-col gap-4" aria-labelledby="photos-heading">
          <h2 id="photos-heading" className="text-xl">
            Photos for this service
          </h2>
          <ServiceImages serviceId={service.id} items={portfolio} linked={service.linkedImageIds} />
        </section>
      </div>
    </>
  );
}
