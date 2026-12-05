import type { Metadata } from "next";
import { Heart, Phone, Star } from "lucide-react";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardMeta, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { Price } from "@/components/ui/price";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { DesignSystemInteractive } from "./interactive";

export const metadata: Metadata = { title: "Design system", robots: { index: false } };

const swatches = [
  { name: "brand-500", hex: "#8731FF", className: "bg-brand-500" },
  { name: "brand-200", hex: "#D0BCFF", className: "bg-brand-200" },
  { name: "brand-50", hex: "#F7F2FA", className: "bg-brand-50" },
  { name: "accent-400", hex: "#FFEE00", className: "bg-accent-400" },
  { name: "accent-500", hex: "#FFB800", className: "bg-accent-500" },
  { name: "ink-900", hex: "#000000", className: "bg-ink-900" },
  { name: "ink-500", hex: "#575757", className: "bg-ink-500" },
  { name: "line", hex: "#E8E8E6", className: "bg-line" },
  { name: "surface-muted", hex: "#F5F5F3", className: "bg-surface-muted" },
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 border-t border-line py-8">
      <h2 className="text-xl">{title}</h2>
      {children}
    </section>
  );
}

/** Living reference of the design system, for the founder's review. Not linked from navigation. */
export default function DesignSystemPage() {
  return (
    <Container>
      <PageHeader title="Design system" description="Tokens and components used across HireForIt." />

      <Section title="Colours">
        <ul className="grid grid-cols-3 gap-4 sm:grid-cols-5 lg:grid-cols-9">
          {swatches.map((s) => (
            <li key={s.name} className="flex flex-col gap-2">
              <span className={`h-16 rounded-lg ring-1 ring-line ${s.className}`} />
              <span className="text-xs font-semibold">{s.name}</span>
              <span className="text-xs text-ink-500">{s.hex}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Typography">
        <p className="text-4xl font-bold">Find trusted creators</p>
        <p className="text-3xl font-bold">Desktop page title</p>
        <p className="text-2xl font-bold">Mobile page title</p>
        <p className="text-xl font-bold">Section title</p>
        <p className="text-lg font-bold">Card title</p>
        <p>Body text. Every creator lists their packages upfront.</p>
        <p className="text-sm text-ink-500">Secondary text · Wedding · Portrait · Events</p>
      </Section>

      <Section title="Buttons">
        <div className="flex flex-wrap items-center gap-3">
          <Button>Continue</Button>
          <Button variant="cta">Contact</Button>
          <Button variant="secondary">Past work</Button>
          <Button variant="dark">Services</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="link">See all</Button>
          <Button loading>Saving</Button>
          <Button disabled>Disabled</Button>
          <Button variant="secondary" size="icon" aria-label="Save">
            <Heart />
          </Button>
        </div>
        <div className="flex max-w-md items-center gap-2 rounded-full bg-ink-900 p-1.5 pl-5">
          <span className="text-sm font-semibold text-white">From ₹2,500</span>
          <Button variant="cta" size="sm" className="ml-auto">
            <Phone /> Contact
          </Button>
        </div>
      </Section>

      <Section title="Inputs">
        <div className="grid max-w-2xl gap-4 md:grid-cols-2">
          <Field id="ds-name" label="What's your full name" hint="Help us to identify you">
            <Input id="ds-name" placeholder="Enter your name" aria-describedby="ds-name-hint" />
          </Field>
          <Field id="ds-email" label="Email" error="Enter a valid email address">
            <Input
              id="ds-email"
              type="email"
              defaultValue="dinesh@"
              aria-invalid
              aria-describedby="ds-email-error"
            />
          </Field>
          <Field id="ds-notes" label="Special requirements" className="md:col-span-2">
            <Textarea id="ds-notes" placeholder="Outdoor ceremony, candid style" />
          </Field>
        </div>
      </Section>

      <Section title="Chips, tabs, dialog, menu, toast">
        <DesignSystemInteractive />
      </Section>

      <Section title="Badges">
        <div className="flex flex-wrap gap-2">
          <Badge tone="brand">Portfolio</Badge>
          <Badge tone="accent">Customer experience</Badge>
          <Badge>Draft</Badge>
          <Badge tone="success">Published</Badge>
          <Badge tone="warning">Pending review</Badge>
          <Badge tone="danger">Hidden</Badge>
        </div>
      </Section>

      <Section title="Cards and prices">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {[1, 2].map((n) => (
            <Card key={n}>
              <div className="aspect-[4/3] bg-gradient-to-br from-brand-200 to-accent-400" aria-hidden />
              <CardBody>
                <CardTitle>Photography by Arun</CardTitle>
                <CardMeta>Wedding · Portrait · Events</CardMeta>
                <div className="flex items-center justify-between">
                  <Price amount={2500} format="short" className="text-sm" />
                  <span className="flex items-center gap-1 text-sm font-semibold text-brand-500">
                    <Star className="size-3.5 fill-accent-500 text-accent-500" aria-hidden /> 4.8
                  </span>
                </div>
              </CardBody>
            </Card>
          ))}
          <Card>
            <Skeleton className="aspect-[4/3] rounded-none" />
            <CardBody className="gap-2">
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </CardBody>
          </Card>
        </div>
        <p>
          <Price amount={125000} />
        </p>
      </Section>

      <Section title="Empty and error states">
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <EmptyState
              title="No saved creators yet"
              description="Tap the heart on a creator to keep them here."
            />
          </Card>
          <Card>
            <ErrorState title="Something went wrong" description="Please try again." />
          </Card>
        </div>
      </Section>
    </Container>
  );
}
