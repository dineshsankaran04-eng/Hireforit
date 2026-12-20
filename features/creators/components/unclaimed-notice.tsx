import Link from "next/link";
import { ExternalLink, Info } from "lucide-react";
import { Button } from "@/components/ui/button";

function checkedOn(date: string | null) {
  if (!date) return null;
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(
    new Date(`${date}T00:00:00Z`),
  );
}

/** The "see their work" link for an unclaimed listing. Opens the creator's own public page. */
export function PublicPageLink({ url, source }: { url: string; source: string | null }) {
  return (
    <Button asChild variant="cta">
      <a href={url} target="_blank" rel="nofollow noopener noreferrer ugc">
        <ExternalLink aria-hidden /> See their work{source ? ` on ${source}` : ""}
      </a>
    </Button>
  );
}

/**
 * Shown on a listing made from public information before the creator joined.
 * Says where the details came from and lets the creator claim the page or have it removed.
 */
export function UnclaimedNotice({
  name,
  slug,
  source,
  checked,
}: {
  name: string;
  slug: string;
  source: string | null;
  checked: string | null;
}) {
  const when = checkedOn(checked);
  return (
    <section
      aria-labelledby="unclaimed-heading"
      className="flex flex-col gap-3 rounded-lg border border-line bg-surface-muted p-5"
    >
      <h2 id="unclaimed-heading" className="inline-flex items-center gap-2 text-lg">
        <Info className="size-5 text-brand-500" aria-hidden /> This page hasn&apos;t been claimed yet
      </h2>
      <p className="max-w-2xl text-sm text-ink-800">
        We listed {name} from their public {source ?? "business"} page
        {when ? ` (checked ${when})` : ""} so people in their city can find them. {name} hasn&apos;t joined
        HireForIt yet, and we haven&apos;t verified these details. Photos, services and contact numbers appear
        once they claim the page.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="secondary" size="sm">
          <Link href={`/creator/${slug}/claim`}>Is this you? Claim this page</Link>
        </Button>
        <Button asChild variant="link" size="sm">
          <Link href={`/creator/${slug}/claim?request=remove`}>Ask us to remove it</Link>
        </Button>
      </div>
    </section>
  );
}
