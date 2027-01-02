/** Five independent placeholders need unique URLs despite sharing one title. */
export const COMING_SOON_PROJECTS: Readonly<Record<string, string>> = {
  ddd_2024: "coming-soon",
  zero_tech: "coming-soon-2",
  lusion_labs: "coming-soon-3",
  my_little_story_book: "coming-soon-4",
  infinite_passerella: "coming-soon-5",
};

export function isComingSoonProjectId(id: string): boolean {
  return Object.hasOwn(COMING_SOON_PROJECTS, id);
}

/** Public paths for renamed case studies. Internal IDs still identify their
 * source assets, effects and transition state; they are not URL slugs. */
export const RENAMED_PROJECT_SLUGS: Readonly<Record<string, string>> = {
  oryzo_ai: "prompt-forge",
  atlas_motion: "xray-excell",
  devin_ai: "silent-fleet",
  of_the_oak: "luna-v5-ai",
  everswap: "japanese-llm-evaluation-dashboard",
  porsche_dream_machine: "porsche-dream-machine",
  synthetic_human: "synthetic-human",
  ddd_2024: COMING_SOON_PROJECTS.ddd_2024,
  spaace: "spaace-nft-marketplace",
  choo_choo_world: "choo-choo-world",
  zero_tech: COMING_SOON_PROJECTS.zero_tech,
  spatial_fusion: "meta-spatial-fusion",
  worldcoin: "worldcoin-globe",
  lusion_labs: COMING_SOON_PROJECTS.lusion_labs,
  my_little_story_book: COMING_SOON_PROJECTS.my_little_story_book,
  soda_experience: "soda-experience",
  infinite_passerella: COMING_SOON_PROJECTS.infinite_passerella,
  the_turn_of_the_screw: "the-turn-of-the-screw",
  maxmara_bearings_gifts: "max-mara-bearing-gifts",
};

export function projectSlugForId(id: string): string {
  return RENAMED_PROJECT_SLUGS[id] ?? id;
}

export function projectPathForId(id: string): string {
  return `/projects/${projectSlugForId(id)}`;
}
