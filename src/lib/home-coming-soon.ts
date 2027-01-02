/** Featured-card identities are separate from the retained reference case studies. */
export const FEATURED_SPECIAL_PROJECTS = [
  { id: "porsche_dream_machine", slug: "venom", title: "Venom", kind: "venom" },
  { id: "synthetic_human", slug: "komorebi", title: "KOMOREBI", kind: "preview" },
  { id: "spatial_fusion", slug: "animated-login", title: "Animated-login", kind: "preview" },
  { id: "spaace", slug: "layera", title: "LAYERA", kind: "preview" },
  { id: "ddd_2024", slug: "tokyo-concept", title: "Tokyo-Concept", kind: "preview" },
  { id: "choo_choo_world", slug: "tokyo-station-3d", title: "Tokyo-Station-3D", kind: "preview" },
  { id: "soda_experience", slug: "trail-forge", title: "Trail-Forge", kind: "preview" },
] as const;

export function getFeaturedSpecialById(id: string) {
  return FEATURED_SPECIAL_PROJECTS.find(project => project.id === id);
}

export function getFeaturedSpecialBySlug(slug: string) {
  return FEATURED_SPECIAL_PROJECTS.find(project => project.slug === slug);
}

export function getHomeComingSoonTitle(id: string): string | undefined {
  const project = getFeaturedSpecialById(id);
  return project?.kind === "preview" ? project.title : undefined;
}

export function isHomeComingSoon(id: string): boolean {
  return getHomeComingSoonTitle(id) !== undefined;
}
