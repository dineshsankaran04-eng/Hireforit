import * as React from "react";
import { BottomNav } from "@/components/navigation/bottom-nav";
import { SiteHeader } from "@/components/navigation/site-header";
import { DoneNotice } from "@/components/shared/done-notice";
import { SiteFooter } from "./site-footer";

/** Customer-facing frame: header, content, footer, and the mobile bottom bar. */
export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main id="main" className="pb-[calc(var(--nav-bottom-height)+env(safe-area-inset-bottom))] lg:pb-0">
        {children}
      </main>
      <div className="pb-[calc(var(--nav-bottom-height)+env(safe-area-inset-bottom))] lg:pb-0">
        <SiteFooter />
      </div>
      <BottomNav />
      <React.Suspense fallback={null}>
        <DoneNotice />
      </React.Suspense>
    </>
  );
}
