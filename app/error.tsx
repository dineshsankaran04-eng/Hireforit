"use client";

import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/states";

/** Shown when a page fails. Never displays technical details to visitors. */
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="main" className="grid min-h-[60dvh] place-items-center">
      <ErrorState
        title="Something went wrong"
        description="Please try again. If it keeps happening, come back in a few minutes."
        action={<Button onClick={reset}>Try again</Button>}
      />
    </main>
  );
}
