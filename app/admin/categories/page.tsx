import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { ReferenceForm } from "@/features/admin/components/reference-form";
import { listReferenceData } from "@/features/admin/queries";

export const metadata: Metadata = { title: "Categories and cities" };

export default async function AdminCategoriesPage() {
  const { categories, cities } = await listReferenceData();
  const sections = [
    { kind: "category" as const, title: "Categories", rows: categories, add: "Add a category" },
    { kind: "city" as const, title: "Cities", rows: cities, add: "Add a city" },
  ];
  return (
    <>
      <PageHeader
        title="Categories and cities"
        description="Switch one off instead of deleting it: creators who use it keep it, and it disappears from menus and filters."
      />
      <div className="flex flex-col gap-6">
        {sections.map((s) => (
          <Card key={s.kind}>
            <CardBody className="gap-4">
              <h2 className="text-lg leading-tight font-bold">{s.title}</h2>
              <ul className="flex flex-col divide-y divide-line">
                {s.rows.map((r) => (
                  <li key={r.id} className="py-3">
                    <ReferenceForm kind={s.kind} row={r} />
                  </li>
                ))}
              </ul>
              <div className="flex flex-col gap-2 rounded-md bg-surface-muted p-3">
                <h3 className="text-sm font-bold">{s.add}</h3>
                <ReferenceForm kind={s.kind} />
              </div>
            </CardBody>
          </Card>
        ))}
      </div>
    </>
  );
}
