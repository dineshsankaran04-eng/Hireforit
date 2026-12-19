import type { Metadata } from "next";
import Link from "next/link";
import { ContactLine, LegalPage } from "@/components/shared/legal-page";
import { absoluteUrl } from "@/lib/config/site-url";

export const metadata: Metadata = {
  title: "Terms of use",
  description: "The rules for using HireForIt as a customer or a creator.",
  alternates: { canonical: absoluteUrl("/terms") },
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms of use">
      <p>
        These terms apply when you use HireForIt. By creating an account you agree to them and to our{" "}
        <Link href="/privacy" className="text-brand-600 underline underline-offset-2">
          privacy policy
        </Link>
        . You must be 18 or older.
      </p>

      <section>
        <h2>What HireForIt is</h2>
        <p>
          HireForIt is a directory where customers discover creators and contact them directly. We are not a
          party to any booking: we don&apos;t take bookings or payments, and we don&apos;t guarantee a
          creator&apos;s work, availability or prices. Prices on HireForIt are starting prices set by
          creators. Agree the final price and details with the creator yourself.
        </p>
      </section>

      <section>
        <h2>Your account</h2>
        <p>
          Keep your sign-in secure and give accurate details. One person, one account. You can delete your
          account at any time from your account page.
        </p>
      </section>

      <section>
        <h2>Creators</h2>
        <ul>
          <li>Only show work you made or have the right to show, and prices you actually offer.</li>
          <li>Phone and WhatsApp numbers you add are shown to signed-in people who tap to contact you.</li>
          <li>You are responsible for your services and your dealings with customers.</li>
        </ul>
      </section>

      <section>
        <h2>Customer experiences</h2>
        <ul>
          <li>Share only your own real experience, and only photos you took or may share.</li>
          <li>
            Be honest and fair. No fake experiences, paid reviews, or experiences about your own business.
          </li>
          <li>Experiences are published straight away and are not checked or &quot;verified&quot; by us.</li>
        </ul>
      </section>

      <section>
        <h2>Not allowed</h2>
        <ul>
          <li>
            Content that is false, hateful, sexual, violent, illegal, or that shares someone&apos;s private
            details.
          </li>
          <li>Spam, scraping, automated access, or attempts to get around our limits or security.</li>
          <li>Pretending to be someone else.</li>
        </ul>
        <p>
          Anyone can report content. Content reported by several people may be hidden until we review it. We
          may hide or remove content and suspend accounts that break these terms.
        </p>
      </section>

      <section>
        <h2>Your content</h2>
        <p>
          You keep ownership of what you post. You let HireForIt show it on the site, and in links and
          previews of the site, for as long as it is published. Deleting it ends that permission, apart from
          copies in backups, which expire within 30 days.
        </p>
      </section>

      <section>
        <h2>Liability</h2>
        <p>
          HireForIt is provided as it is. To the extent the law allows, we aren&apos;t liable for dealings
          between customers and creators, or for losses from using the site. Nothing in these terms limits
          rights you have under Indian consumer law.
        </p>
      </section>

      <section>
        <h2>Changes and contact</h2>
        <p>
          We may update these terms and will change the date at the top when we do. These terms are governed
          by the laws of India. Questions: <ContactLine />.
        </p>
      </section>
    </LegalPage>
  );
}
