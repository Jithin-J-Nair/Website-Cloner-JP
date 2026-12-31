/** Repository titles for Home-only placeholders; archive project data is unchanged. */
const COMING_SOON_TITLES: Readonly<Record<string, string>> = {
  synthetic_human: "KOMOREBI",
  spatial_fusion: "Animated-login",
  spaace: "LAYERA",
  ddd_2024: "Tokyo-Concept",
  choo_choo_world: "Tokyo-Station-3D",
  soda_experience: "Trail-Forge",
};

export function getHomeComingSoonTitle(id: string): string | undefined {
  return COMING_SOON_TITLES[id];
}

export function isHomeComingSoon(id: string): boolean {
  return getHomeComingSoonTitle(id) !== undefined;
}
