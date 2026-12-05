"use client";

import { Toaster as Sonner } from "sonner";

/** Mounted once in the root layout. Call toast.success("…") from "sonner" anywhere. */
export function Toaster() {
  return (
    <Sonner
      position="top-center"
      toastOptions={{
        classNames: {
          toast: "!rounded-lg !border-line !font-sans !shadow-md",
          title: "!font-semibold",
        },
      }}
    />
  );
}
