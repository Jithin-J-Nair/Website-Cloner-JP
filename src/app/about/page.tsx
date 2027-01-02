import type { Metadata } from "next";
import { JITHIN_ABOUT } from "@/data/reference";
import { AboutPageView } from "@/components/pages/AboutPageView";

export const metadata: Metadata = {
  title: {
    absolute: JITHIN_ABOUT.meta.title,
  },
  description: JITHIN_ABOUT.meta.description,
  alternates: {
    canonical: "/about",
  },
  openGraph: {
    title: JITHIN_ABOUT.meta.ogTitle,
    description: JITHIN_ABOUT.meta.ogDescription,
    url: "/about",
  },
};

export default function AboutPage() {
  return <AboutPageView />;
}
