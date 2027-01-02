import Link from "next/link";

/** A neutral, link-free placeholder for a project that is not ready yet. */
export function ComingSoonProject({ nextHref, nextTitle }: { nextHref: string; nextTitle: string }) {
  return (
    <main className="min-h-[100dvh] bg-[#f0f1fa] px-[var(--base-padding-x)] pt-36 pb-24 text-black">
      <p className="text-sm uppercase tracking-wider">Project</p>
      <h1 className="mt-6 text-5xl font-normal md:text-7xl">Coming Soon</h1>
      <p className="mt-8 max-w-xl text-lg">This project is coming soon.</p>
      <div className="mt-10 flex flex-wrap gap-4">
        <Link href="/projects" className="rounded-full bg-white px-6 py-4 text-sm text-black">View projects</Link>
        <Link href={nextHref} data-next-project className="rounded-full bg-[#1a2ffb] px-6 py-4 text-sm text-white">
          Next project: {nextTitle}
        </Link>
      </div>
    </main>
  );
}
