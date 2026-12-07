"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input, Textarea, fieldBase } from "@/components/ui/input";
import { cn } from "@/lib/utils/cn";
import { deletePackage, savePackage } from "../actions";

type Option = { kind: "duration" | "addon"; label: string; priceDelta: string; isDefault: boolean };
export type PackageData = {
  id: string | null;
  name: string;
  price: string;
  inclusions: string;
  options: Option[];
};

/** One package with its planner options (decision D4). Prices are recomputed on the server. */
function PackageCard({
  serviceId,
  initial,
  index,
  onRemoved,
}: {
  serviceId: string;
  initial: PackageData;
  index: number;
  onRemoved: () => void;
}) {
  const router = useRouter();
  const [pkg, setPkg] = useState(initial);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const id = `pkg-${index}`;

  const setOption = (i: number, patch: Partial<Option>) =>
    setPkg((p) => ({
      ...p,
      options: p.options.map((o, j) => {
        if (j === i) return { ...o, ...patch };
        // Only one default duration.
        if (patch.isDefault && o.kind === "duration") return { ...o, isDefault: false };
        return o;
      }),
    }));

  function save() {
    setError(null);
    start(async () => {
      const result = await savePackage(serviceId, pkg.id, pkg);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setPkg((p) => ({ ...p, id: result.data?.id ?? p.id }));
      toast.success("Package saved");
      router.refresh();
    });
  }

  function remove() {
    if (!pkg.id) return onRemoved();
    start(async () => {
      const result = await deletePackage(serviceId, pkg.id!);
      if (!result.ok) return void toast.error(result.error);
      toast.success("Package removed");
      onRemoved();
      router.refresh();
    });
  }

  return (
    <Card>
      <CardBody className="gap-5">
        <div className="grid gap-4 md:grid-cols-2">
          <Field id={`${id}-name`} label="Package name" hint='e.g. "Classic"'>
            <Input
              id={`${id}-name`}
              value={pkg.name}
              maxLength={60}
              onChange={(e) => setPkg({ ...pkg, name: e.target.value })}
            />
          </Field>
          <Field id={`${id}-price`} label="Package price (₹)">
            <Input
              id={`${id}-price`}
              inputMode="numeric"
              value={pkg.price}
              onChange={(e) => setPkg({ ...pkg, price: e.target.value })}
            />
          </Field>
        </div>
        <Field id={`${id}-inclusions`} label="What's included" hint="One item per line">
          <Textarea
            id={`${id}-inclusions`}
            rows={3}
            value={pkg.inclusions}
            onChange={(e) => setPkg({ ...pkg, inclusions: e.target.value })}
          />
        </Field>

        <fieldset className="flex flex-col gap-3">
          <legend className="text-sm font-semibold text-ink-900">Planner options</legend>
          <p className="-mt-1 text-sm text-ink-500">
            Customers pick one duration and any add-ons to see an estimate. Leave the extra price at 0 for
            options included in the package price.
          </p>
          {pkg.options.map((o, i) => (
            <div
              key={i}
              className="grid grid-cols-[1fr_auto] gap-2 rounded-lg bg-surface-muted p-3 md:grid-cols-[9rem_1fr_8rem_auto_auto] md:items-center"
            >
              <select
                aria-label={`Option ${i + 1} type`}
                value={o.kind}
                onChange={(e) => setOption(i, { kind: e.target.value as Option["kind"], isDefault: false })}
                className={cn(fieldBase, "h-10 text-sm")}
              >
                <option value="duration">Duration</option>
                <option value="addon">Add-on</option>
              </select>
              <Input
                aria-label={`Option ${i + 1} name`}
                placeholder={o.kind === "duration" ? "Full day" : "Highlight reel"}
                value={o.label}
                maxLength={60}
                className="h-10 text-sm"
                onChange={(e) => setOption(i, { label: e.target.value })}
              />
              <Input
                aria-label={`Option ${i + 1} extra price`}
                inputMode="numeric"
                placeholder="+₹0"
                value={o.priceDelta}
                className="h-10 text-sm"
                onChange={(e) => setOption(i, { priceDelta: e.target.value })}
              />
              <label className={cn("flex items-center gap-2 text-sm", o.kind !== "duration" && "invisible")}>
                <input
                  type="radio"
                  name={`${id}-default`}
                  checked={o.isDefault}
                  onChange={() => setOption(i, { isDefault: true })}
                  className="accent-brand-500"
                />
                Default
              </label>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label={`Remove option ${i + 1}`}
                onClick={() => setPkg({ ...pkg, options: pkg.options.filter((_, j) => j !== i) })}
              >
                <Trash2 />
              </Button>
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={pkg.options.length >= 12}
              onClick={() =>
                setPkg({
                  ...pkg,
                  options: [
                    ...pkg.options,
                    {
                      kind: "duration",
                      label: "",
                      priceDelta: "0",
                      isDefault: !pkg.options.some((o) => o.kind === "duration"),
                    },
                  ],
                })
              }
            >
              <Plus /> Duration
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={pkg.options.length >= 12}
              onClick={() =>
                setPkg({
                  ...pkg,
                  options: [...pkg.options, { kind: "addon", label: "", priceDelta: "", isDefault: false }],
                })
              }
            >
              <Plus /> Add-on
            </Button>
          </div>
        </fieldset>

        {error ? (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        ) : null}
        <div className="flex gap-2">
          <Button type="button" loading={pending} onClick={save}>
            Save package
          </Button>
          <Button type="button" variant="ghost" disabled={pending} onClick={remove}>
            <Trash2 /> Remove package
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}

export function PackageEditor({ serviceId, packages }: { serviceId: string; packages: PackageData[] }) {
  const [list, setList] = useState(() => packages.map((p, i) => ({ key: p.id ?? `new-${i}`, data: p })));
  return (
    <div className="flex flex-col gap-4">
      {list.map((p, i) => (
        <PackageCard
          key={p.key}
          serviceId={serviceId}
          initial={p.data}
          index={i}
          onRemoved={() => setList((l) => l.filter((x) => x.key !== p.key))}
        />
      ))}
      <Button
        type="button"
        variant="secondary"
        className="self-start"
        disabled={list.length >= 5}
        onClick={() =>
          setList((l) => [
            ...l,
            {
              key: `new-${crypto.randomUUID()}`,
              data: { id: null, name: "", price: "", inclusions: "", options: [] },
            },
          ])
        }
      >
        <Plus /> Add package
      </Button>
    </div>
  );
}
