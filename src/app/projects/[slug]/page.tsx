import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import {
  LUSION_PROJECT_DETAILS,
  PROJECT_PUBLIC_SLUG_BY_ID,
  getLusionProjectBySlug,
  getProjectPublicSlug,
} from "@/data/reference";
import { LusionProjectDetailView } from "@/components/pages/LusionProjectDetailView";

interface ProjectDetailProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  const slugs = new Set<string>();
  for (const project of LUSION_PROJECT_DETAILS) {
    slugs.add(getProjectPublicSlug(project.id));
    slugs.add(project.id);
  }
  return [...slugs].map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: ProjectDetailProps): Promise<Metadata> {
  const { slug } = await params;
  const lusionProject = getLusionProjectBySlug(slug);
  if (!lusionProject) {
    return {
      title: {
        absolute: "Lusion - Page Not Found",
      },
    };
  }

  return {
    title: {
      absolute: lusionProject.meta.title,
    },
    description: lusionProject.meta.description,
    alternates: {
      canonical: lusionProject.route,
    },
    openGraph: {
      title: lusionProject.meta.ogTitle,
      description: lusionProject.meta.ogDescription,
      url: lusionProject.route,
    },
  };
}

export default async function ProjectDetailPage({ params }: ProjectDetailProps) {
  const { slug } = await params;
  const publicSlug = PROJECT_PUBLIC_SLUG_BY_ID[slug];
  if (publicSlug && publicSlug !== slug) {
    redirect(`/projects/${publicSlug}`);
  }

  const lusionProject = getLusionProjectBySlug(slug);

  if (!lusionProject) {
    notFound();
  }

  return <LusionProjectDetailView project={lusionProject} />;
}
