import { siteConfig } from "@/lib/config/site";
import { Container } from "./container";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line bg-surface-muted">
      <Container className="flex flex-col gap-2 py-8 text-sm text-ink-500 md:flex-row md:justify-between">
        <p>
          <span className="font-bold text-ink-900">{siteConfig.name}</span> helps you discover creators.
          Bookings and payments happen directly between you and the creator.
        </p>
        <p>
          © {new Date().getFullYear()} {siteConfig.name}
        </p>
      </Container>
    </footer>
  );
}
