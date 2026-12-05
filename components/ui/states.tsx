import * as React from "react";
import { AlertTriangle, Inbox } from "lucide-react";
import { cn } from "@/lib/utils/cn";

type StateProps = {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
};

function StateBlock({
  title,
  description,
  icon,
  action,
  className,
  tone,
}: StateProps & { tone: "brand" | "danger" }) {
  return (
    <div className={cn("flex flex-col items-center gap-3 px-6 py-12 text-center", className)}>
      <div
        className={cn(
          "grid size-14 place-items-center rounded-full [&_svg]:size-6",
          tone === "brand" ? "bg-brand-50 text-brand-500" : "bg-danger/10 text-danger",
        )}
        aria-hidden
      >
        {icon}
      </div>
      <h2 className="text-lg font-bold">{title}</h2>
      {description ? <p className="max-w-sm text-ink-500">{description}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

export function EmptyState(props: StateProps) {
  return <StateBlock tone="brand" {...props} icon={props.icon ?? <Inbox />} />;
}

export function ErrorState(props: StateProps) {
  return <StateBlock tone="danger" {...props} icon={props.icon ?? <AlertTriangle />} />;
}
