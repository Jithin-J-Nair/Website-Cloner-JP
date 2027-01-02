"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatedLoginDialog } from "@/components/home/animated-login/AnimatedLoginDialog";

/** Direct-link landing page; the existing project-grid interactions stay unchanged. */
export function FeaturedProjectPlaceholder({ title, kind }: { title: string; kind: "preview" | "venom" }) {
  const [open, setOpen] = useState(false);
  return (
    <main className="min-h-[100dvh] bg-[#f0f1fa] px-[var(--base-padding-x)] pt-36 pb-24 text-black">
      <p className="text-sm uppercase tracking-wider">Featured project</p>
      <h1 className="mt-6 text-5xl font-normal md:text-7xl">{title}</h1>
      <p className="mt-8 max-w-xl text-lg">
        {kind === "preview" ? "This project is under construction." : "Explore the Venom hover effect on the project card."}
      </p>
      <div className="mt-10 flex flex-wrap gap-4">
        {kind === "preview" && <button type="button" onClick={() => setOpen(true)} className="rounded-full bg-[#1a2ffb] px-6 py-4 text-sm text-white">Open animated login preview</button>}
        <Link href="/projects" className="rounded-full bg-white px-6 py-4 text-sm text-black">View projects</Link>
      </div>
      {open && <AnimatedLoginDialog onClose={() => setOpen(false)} />}
    </main>
  );
}
