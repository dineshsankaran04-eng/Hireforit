import type { MediaKind } from "./keys";

/** Longest edge in pixels for each upload kind (browser resizes; server re-checks). */
export const imageSizes: Record<MediaKind, { display: number; thumb: number }> = {
  avatars: { display: 512, thumb: 160 },
  portfolio: { display: 1600, thumb: 600 },
  services: { display: 1600, thumb: 600 },
  experiences: { display: 1600, thumb: 600 },
};
