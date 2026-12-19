import * as React from "react";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { siteConfig } from "@/lib/config/site";

/** Layout for the privacy policy and terms: readable line length, plain headings. */
export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Container className="max-w-3xl pb-12">
      <PageHeader title={title} description={`Last updated ${siteConfig.legalUpdated}`} />
      <div className="flex flex-col gap-6 leading-relaxed text-pretty [&_h2]:text-xl [&_h2]:font-bold [&_li]:ml-5 [&_li]:list-disc [&_section]:flex [&_section]:flex-col [&_section]:gap-2 [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1">
        {children}
      </div>
    </Container>
  );
}

/** How to reach us, or a note while the address isn't set. */
export function ContactLine() {
  return siteConfig.contactEmail ? (
    <a
      href={`mailto:${siteConfig.contactEmail}`}
      className="font-semibold text-brand-600 underline underline-offset-2"
    >
      {siteConfig.contactEmail}
    </a>
  ) : (
    <span>the contact address shown on this page (it will be added before public launch)</span>
  );
}
