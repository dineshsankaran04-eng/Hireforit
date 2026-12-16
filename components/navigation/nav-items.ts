import {
  Compass,
  Heart,
  Home,
  LayoutDashboard,
  Image,
  Package,
  Settings,
  Star,
  Bell,
  BarChart3,
  User,
  Flag,
  Users,
  Tags,
  ScrollText,
  ShieldCheck,
  Store,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon };

/** Customer navigation: bottom bar on mobile/tablet, top bar on desktop. */
export const primaryNav: NavItem[] = [
  { href: "/", label: "Home", icon: Home },
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/saved", label: "Saved", icon: Heart },
  { href: "/account", label: "Profile", icon: User },
];

/** Creator Studio side navigation (PRD module 12). */
export const studioNav: NavItem[] = [
  { href: "/studio", label: "Overview", icon: LayoutDashboard },
  { href: "/studio/profile", label: "Profile", icon: Store },
  { href: "/studio/portfolio", label: "Portfolio", icon: Image },
  { href: "/studio/services", label: "Services", icon: Package },
  { href: "/studio/experiences", label: "Experiences", icon: Star },
  { href: "/studio/notifications", label: "Notifications", icon: Bell },
  { href: "/studio/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/studio/settings", label: "Settings", icon: Settings },
];

/** Admin side navigation (PRD module 13). */
export const adminNav: NavItem[] = [
  { href: "/admin", label: "Overview", icon: ShieldCheck },
  { href: "/admin/reports", label: "Reports", icon: Flag },
  { href: "/admin/content", label: "Content", icon: Image },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/categories", label: "Categories and cities", icon: Tags },
  { href: "/admin/audit", label: "Audit log", icon: ScrollText },
];

/** True when `pathname` is the item's page or one of its sub-pages. */
export function isActive(pathname: string, href: string, exact = href === "/"): boolean {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}
