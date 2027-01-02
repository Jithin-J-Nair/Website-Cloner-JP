import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JITHIN_PROJECT_DETAILS, getJithinProjectBySlug } from "@/data/reference";
import { JithinProjectDetailView } from "@/components/pages/JithinProjectDetailView";
import { FeaturedProjectPlaceholder } from "@/components/pages/FeaturedProjectPlaceholder";
import { ComingSoonProject } from "@/components/pages/ComingSoonProject";
import { isComingSoonProjectId } from "@/lib/project-slugs";
import { getCanonicalProjectTitle } from "@/lib/clean-media-synthesizer";
import { FEATURED_SPECIAL_PROJECTS, getFeaturedSpecialBySlug } from "@/lib/home-coming-soon";

interface ProjectDetailProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return [
    ...JITHIN_PROJECT_DETAILS.map((project) => ({ slug: project.route.slice("/projects/".length) })),
    ...FEATURED_SPECIAL_PROJECTS.map((project) => ({ slug: project.slug })),
  ];
}

export async function generateMetadata({ params }: ProjectDetailProps): Promise<Metadata> {
  const { slug } = await params;
  const featured = getFeaturedSpecialBySlug(slug);
  if (featured) {
    const route = `/projects/${featured.slug}`;
    return {
      title: { absolute: `Jithin - ${featured.title}` },
      alternates: { canonical: route },
      openGraph: { title: `Jithin - ${featured.title}`, url: route },
    };
  }
  const jithinProject = getJithinProjectBySlug(slug);
  if (!jithinProject) {
    return {
      title: {
        absolute: "Jithin - Page Not Found",
      },
    };
  }

  return {
    title: {
      absolute: jithinProject.meta.title,
    },
    description: jithinProject.meta.description,
    alternates: {
      canonical: jithinProject.route,
    },
    openGraph: {
      title: jithinProject.meta.ogTitle,
      description: jithinProject.meta.ogDescription,
      url: jithinProject.route,
    },
  };
}

export default async function ProjectDetailPage({ params }: ProjectDetailProps) {
  const { slug } = await params;
  const featured = getFeaturedSpecialBySlug(slug);
  if (featured) return <FeaturedProjectPlaceholder title={featured.title} kind={featured.kind} />;
  const jithinProject = getJithinProjectBySlug(slug);

  if (!jithinProject) {
    notFound();
  }

  if (isComingSoonProjectId(jithinProject.id)) {
    return <ComingSoonProject nextHref={jithinProject.nextProject.href} nextTitle={getCanonicalProjectTitle(jithinProject.nextProject.id, jithinProject.nextProject.title)} />;
  }
  return <JithinProjectDetailView project={jithinProject} />;
}
