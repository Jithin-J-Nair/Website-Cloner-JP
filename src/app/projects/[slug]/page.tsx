import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LUSION_PROJECT_DETAILS, getLusionProjectBySlug } from "@/data/reference";
import { LusionProjectDetailView } from "@/components/pages/LusionProjectDetailView";

interface ProjectDetailProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return LUSION_PROJECT_DETAILS.map((project) => ({ slug: project.id }));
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

function firstPaintMediaUrls(project: NonNullable<ReturnType<typeof getLusionProjectBySlug>>): string[] {
  const urls: string[] = [];
  if (project.thumbnail) urls.push(project.thumbnail);
  for (const item of project.media) {
    if (item.type === "image" && "desktopSrc" in item && typeof item.desktopSrc === "string") {
      urls.push(item.desktopSrc);
      break;
    }
    if (item.type === "video" && "desktopSrc" in item) {
      // Poster path mirrors LusionProjectDetailView fallback for replaced case studies.
      urls.push(project.thumbnail);
      break;
    }
  }
  return [...new Set(urls)].slice(0, 2);
}

export default async function ProjectDetailPage({ params }: ProjectDetailProps) {
  const { slug } = await params;
  const lusionProject = getLusionProjectBySlug(slug);

  if (!lusionProject) {
    notFound();
  }

  const preloadUrls = firstPaintMediaUrls(lusionProject);

  return (
    <>
      {preloadUrls.map((href) => (
        <link key={href} rel="preload" as="image" href={href} crossOrigin="anonymous" />
      ))}
      <LusionProjectDetailView project={lusionProject} />
    </>
  );
}
