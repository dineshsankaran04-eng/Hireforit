export const siteConfig = {
  name: "HireForIt",
  tagline: "Find trusted creators near you",
  description:
    "Discover photographers, makeup artists, mehndi artists and more. See their work and starting prices, then contact them directly.",
  /** Shown on the privacy and terms pages for questions and grievances. Set before public launch. */
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "",
  /** Date the privacy policy and terms last changed. */
  legalUpdated: "16 December 2026",
} as const;
