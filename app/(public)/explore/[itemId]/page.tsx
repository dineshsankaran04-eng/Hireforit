import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Container } from "@/components/layout/container";
import { ExploreDetail } from "@/features/explore/components/explore-detail";
import { getExploreItem, listRelatedItems } from "@/features/explore/queries";
import { absoluteUrl } from "@/lib/config/site-url";
import { mediaUrl } from "@/lib/media/url";

export async function generateMetadata({ params }: PageProps<"/explore/[itemId]">): Promise<Metadata> {
  const { itemId } = await params;
  const item = await getExploreItem(itemId);
  if (!item) return { title: "Image not found" };
  const title = item.caption ? `${item.caption} · ${item.creator_name}` : `Work by ${item.creator_name}`;
  const description = [
    item.kind === "experience"
      ? `Customer photo of work by ${item.creator_name}`
      : `Portfolio image by ${item.creator_name}`,
    item.category_name,
    item.city_name,
  ]
    .filter(Boolean)
    .join(" · ");
  const image = mediaUrl(item.image_path)!;
  return {
    title,
    description,
    alternates: { canonical: absoluteUrl(`/explore/${item.id}`) },
    openGraph: {
      title,
      description,
      url: absoluteUrl(`/explore/${item.id}`),
      images: [
        { url: image.startsWith("/") ? absoluteUrl(image) : image, width: item.width, height: item.height },
      ],
    },
  };
}

/** Image detail on a direct visit or refresh. */
export default async function ExploreItemPage({ params }: PageProps<"/explore/[itemId]">) {
  const { itemId } = await params;
  const [item, related] = await Promise.all([getExploreItem(itemId), listRelatedItems(itemId)]);
  if (!item) notFound();
  return (
    <Container className="py-8">
      <ExploreDetail item={item} related={related} />
    </Container>
  );
}
