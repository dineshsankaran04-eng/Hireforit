import * as React from "react";
import { Container } from "./container";

type DashboardShellProps = { title: string; nav: React.ReactNode; children: React.ReactNode };

/** Two-column layout for Studio and Admin: side navigation on desktop, pill row on mobile. */
export function DashboardShell({ title, nav, children }: DashboardShellProps) {
  return (
    <Container className="grid grid-cols-[minmax(0,1fr)] gap-6 py-6 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10 lg:py-10">
      <aside className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-[calc(var(--nav-top-height)+2.5rem)] lg:self-start">
        <p className="text-xs font-bold tracking-wider text-ink-500 uppercase">{title}</p>
        {nav}
      </aside>
      <div className="min-w-0">{children}</div>
    </Container>
  );
}
