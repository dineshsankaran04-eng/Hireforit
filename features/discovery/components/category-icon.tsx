import {
  Brush,
  Camera,
  Hand,
  Heart,
  Palette,
  PaintRoller,
  PartyPopper,
  Scissors,
  Shirt,
  Sparkles,
  Tag,
  type LucideIcon,
} from "lucide-react";

/** Category icon keys are stored in the database; unknown keys fall back to a tag. Server-side only. */
const icons: Record<string, LucideIcon> = {
  camera: Camera,
  brush: Brush,
  hand: Hand,
  scissors: Scissors,
  sparkles: Sparkles,
  shirt: Shirt,
  palette: Palette,
  "paint-roller": PaintRoller,
  heart: Heart,
  "party-popper": PartyPopper,
};

export function CategoryIcon({ icon, className }: { icon: string | null; className?: string }) {
  const Icon = (icon && icons[icon]) || Tag;
  return <Icon className={className} aria-hidden />;
}
