import type { NextConfig } from "next";
import { RENAMED_PROJECT_SLUGS, isComingSoonProjectId } from "./src/lib/project-slugs";
import { FEATURED_SPECIAL_PROJECTS } from "./src/lib/home-coming-soon";

const nextConfig: NextConfig = {
  output: "standalone",
  redirects() {
    // Legacy IDs on the visible grids now refer to the customized projects,
    // not the separately retained reference case studies.
    const featuredSlugs = Object.fromEntries(FEATURED_SPECIAL_PROJECTS.map(project => [project.id, project.slug]));
    const legacySlugs = Object.fromEntries(Object.entries(RENAMED_PROJECT_SLUGS).filter(([id]) => !isComingSoonProjectId(id)));
    return Object.entries({ ...legacySlugs, ...featuredSlugs }).map(([oldSlug, slug]) => ({
      source: `/projects/${oldSlug}`,
      destination: `/projects/${slug}`,
      permanent: true,
    }));
  },
  devIndicators: false,
  transpilePackages: ["three"],
  allowedDevOrigins: [
    "localhost",
    "127.0.0.1",
    "*.e2b.app",
    "*.arena.ai",
  ],
};

export default nextConfig;
