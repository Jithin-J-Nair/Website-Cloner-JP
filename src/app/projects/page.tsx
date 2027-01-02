import type { Metadata } from "next";
import { JITHIN_PROJECTS_ARCHIVE } from "@/data/reference";
import { ProjectsArchiveView } from "@/components/pages/ProjectsArchiveView";

export const metadata: Metadata = {
  title: {
    absolute: JITHIN_PROJECTS_ARCHIVE.meta.title,
  },
  description: JITHIN_PROJECTS_ARCHIVE.meta.description,
  alternates: {
    canonical: "/projects",
  },
  openGraph: {
    title: JITHIN_PROJECTS_ARCHIVE.meta.ogTitle,
    description: JITHIN_PROJECTS_ARCHIVE.meta.ogDescription,
    url: "/projects",
  },
};

export default function ProjectsPage() {
  return <ProjectsArchiveView />;
}
