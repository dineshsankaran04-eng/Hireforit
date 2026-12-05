import * as React from "react";
import { cn } from "@/lib/utils/cn";

type PageHeaderProps = {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
};

export function PageHeader({ title, description, actions, className }: PageHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 py-6 md:flex-row md:items-end md:justify-between lg:py-10",
        className,
      )}
    >
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl lg:text-3xl">{title}</h1>
        {description ? <p className="max-w-2xl text-ink-500">{description}</p> : null}
      </div>
      {actions ? <div className="flex gap-2">{actions}</div> : null}
    </div>
  );
}
