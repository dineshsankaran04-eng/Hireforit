import type { Metadata } from "next";
import Link from "next/link";
import { ContactLine, LegalPage } from "@/components/shared/legal-page";
import { absoluteUrl } from "@/lib/config/site-url";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "What HireForIt collects, why, who it is shared with, and how to delete your data.",
  alternates: { canonical: absoluteUrl("/privacy") },
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy">
      <p>
        HireForIt helps people in India find creators such as photographers, makeup artists and mehndi
        artists, see their work and starting prices, and contact them directly. This policy explains what
        personal data we collect, why, and the choices you have. It is written to meet India&apos;s Digital
        Personal Data Protection Act, 2023.
      </p>

      <section>
        <h2>What we collect</h2>
        <ul>
          <li>
            <strong>Your account:</strong> your email address, your name, your city and the categories
            you&apos;re interested in. If you sign in with Google, we receive your name and email from Google.
          </li>
          <li>
            <strong>If you are a creator:</strong> your public profile (name, photo, bio, city, categories,
            services, packages, prices and portfolio photos) and the phone and WhatsApp numbers you choose to
            add.
          </li>
          <li>
            <strong>What you post:</strong> customer experiences, their photos and ratings, and reports you
            send about content.
          </li>
          <li>
            <strong>How you use HireForIt:</strong> creators you save, plans you make, when you tap Call or
            WhatsApp on a creator&apos;s page, and notifications we send you.
          </li>
          <li>
            <strong>Visit counts:</strong> to show creators how many people viewed their page, we store a code
            that changes every day and can&apos;t be turned back into who you are. We never store your IP
            address for this.
          </li>
          <li>
            <strong>Security:</strong> short-lived records used to stop abuse, such as too many sign-in
            attempts. Email addresses in these records are stored as codes, not in readable form.
          </li>
        </ul>
        <p>
          We don&apos;t collect customers&apos; phone numbers, and we remove location data from photos before
          they are stored.
        </p>
      </section>

      <section>
        <h2>Why we use it</h2>
        <ul>
          <li>To sign you in and keep your account secure.</li>
          <li>To show creators&apos; public profiles and customers&apos; experiences to everyone.</li>
          <li>To let signed-in customers contact creators and save creators and plans.</li>
          <li>To show creators their own visit and contact numbers.</li>
          <li>To review reports, remove content that breaks our rules and prevent abuse.</li>
        </ul>
        <p>We don&apos;t sell your data, show ads or use your data to train AI models.</p>
      </section>

      <section>
        <h2>What is public</h2>
        <p>
          A published creator profile, its photos, services and prices are public. Phone and WhatsApp numbers
          are shown only to signed-in people who tap Call or WhatsApp. Customer experiences are public and
          show the author&apos;s first name and the first letter of their last name. When you share an
          experience you confirm it is your own and that you may share its photos.
        </p>
      </section>

      <section>
        <h2>Who we share it with</h2>
        <p>
          We use a small number of service providers to run HireForIt: Supabase (database, sign-in and image
          storage, hosted in Mumbai, India), Vercel (website hosting) and Google (only if you choose Google
          sign-in). They process data for us under their own security and privacy terms. We share data with
          authorities only when the law requires it.
        </p>
        <p>
          Bookings and payments happen directly between you and the creator, outside HireForIt. Once you
          contact a creator by phone or WhatsApp, that conversation is between you and them.
        </p>
      </section>

      <section>
        <h2>How long we keep it</h2>
        <p>
          We keep your data while your account exists. When you delete your account we delete your profile,
          creator profile, saved creators, plans, experiences, notifications and photos straight away. Reports
          you sent are kept without your name so moderation decisions still make sense. Backups are kept for
          up to 30 days and then deleted.
        </p>
      </section>

      <section>
        <h2>Your choices and rights</h2>
        <ul>
          <li>
            See and correct your details on your{" "}
            <Link href="/account" className="text-brand-600 underline underline-offset-2">
              account page
            </Link>
            , and your creator profile in Studio.
          </li>
          <li>Delete a customer experience, your creator profile or your whole account at any time.</li>
          <li>
            Ask us for a copy of your data, a correction, or to withdraw consent, by writing to{" "}
            <ContactLine />.
          </li>
        </ul>
        <p>
          We reply within 30 days. If you&apos;re not satisfied, you can complain to the Data Protection Board
          of India.
        </p>
      </section>

      <section>
        <h2>Cookies</h2>
        <p>
          We use only the cookies needed to keep you signed in. There are no advertising or tracking cookies.
        </p>
      </section>

      <section>
        <h2>Children</h2>
        <p>HireForIt is for people aged 18 and over.</p>
      </section>

      <section>
        <h2>Changes and contact</h2>
        <p>
          If we change this policy we&apos;ll update the date at the top, and tell signed-in users about
          important changes. Questions and grievances: <ContactLine />.
        </p>
      </section>
    </LegalPage>
  );
}
