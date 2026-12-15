import { notFound } from "next/navigation";
import { ExploreDetail } from "@/features/explore/components/explore-detail";
import { ExploreModal } from "@/features/explore/components/explore-modal";
import { getExploreItem, listRelatedItems } from "@/features/explore/queries";

/** Image detail opened from the feed: shown over it, with its own URL. */
export default async function ExploreItemModal({ params }: PageProps<"/explore/[itemId]">) {
  const { itemId } = await params;
  const [item, related] = await Promise.all([getExploreItem(itemId), listRelatedItems(itemId)]);
  if (!item) notFound();
  return (
    <ExploreModal key={itemId}>
      <ExploreDetail item={item} related={related} inModal />
    </ExploreModal>
  );
}
