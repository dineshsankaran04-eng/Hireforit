"use client";

import { Suspense, useState } from "react";
import { Flag, Heart, MoreHorizontal, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProtectedAction } from "@/features/auth/components/protected-action";

const interests = ["Personal styling", "Photography", "Murals", "Nail arts", "Weddings", "Birthday parties"];

export function DesignSystemInteractive() {
  const [picked, setPicked] = useState<string[]>(["Photography"]);
  const [filter, setFilter] = useState(false);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap gap-2 rounded-xl bg-brand-500 p-4">
        {interests.map((name) => (
          <Chip
            key={name}
            look="interest"
            selected={picked.includes(name)}
            onSelectedChange={(on) => setPicked((p) => (on ? [...p, name] : p.filter((x) => x !== name)))}
          >
            {name}
          </Chip>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <Chip selected={filter} onSelectedChange={setFilter}>
          Filters
        </Chip>
        <Chip>Price range</Chip>
        <Chip>Sort</Chip>
      </div>

      <Tabs defaultValue="work" className="flex max-w-md flex-col gap-4">
        <TabsList>
          <TabsTrigger value="work">Past work</TabsTrigger>
          <TabsTrigger value="about">About studio</TabsTrigger>
        </TabsList>
        <TabsContent value="work" className="text-ink-500">
          Portfolio grid goes here.
        </TabsContent>
        <TabsContent value="about" className="text-ink-500">
          Wedding, portrait and event photography.
        </TabsContent>
      </Tabs>

      <div className="flex flex-wrap gap-3">
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="secondary">Open sign-in dialog</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogTitle>Sign in to continue</DialogTitle>
            <DialogDescription>
              Sign in to contact creators, save favourites and share experiences.
            </DialogDescription>
            <Button block>Continue with Google</Button>
            <Button block variant="secondary">
              Continue with email
            </Button>
          </DialogContent>
        </Dialog>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="secondary" size="icon" aria-label="More actions">
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem>
              <Share2 /> Share
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-danger">
              <Flag /> Report
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Button variant="secondary" onClick={() => toast.success("Creator saved")}>
          Show toast
        </Button>

        <Suspense>
          <ProtectedAction
            onAction={() => toast.success("You're signed in, so this would save")}
            reason="Sign in to save creators."
          >
            {({ onClick, disabled }) => (
              <Button variant="secondary" onClick={onClick} disabled={disabled}>
                <Heart /> Protected save
              </Button>
            )}
          </ProtectedAction>
        </Suspense>
      </div>
    </div>
  );
}
