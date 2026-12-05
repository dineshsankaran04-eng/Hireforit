import { notFound } from "next/navigation";
import { PlannedSection } from "@/components/shared/planned-section";
import { adminNav } from "@/components/navigation/nav-items";

export function generateStaticParams() {
  return adminNav.filter((i) => i.href !== "/admin").map((i) => ({ section: i.href.split("/").pop()! }));
}

export default async function AdminSectionPage({ params }: PageProps<"/admin/[section]">) {
  const { section } = await params;
  const item = adminNav.find((i) => i.href === `/admin/${section}`);
  if (!item) notFound();
  return <PlannedSection title={item.label} milestone={7} />;
}
