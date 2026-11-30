"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useStudioStore } from "@/lib/store";
import { navigateStudioRoute, shouldTransitionAnchor } from "@/lib/route-navigation";
import { soundEngine } from "@/lib/audio";

interface TransitionLinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  transitionLabel?: string;
  cursorBadge?: string;
  children: React.ReactNode;
}

export function TransitionLink({
  href,
  transitionLabel,
  cursorBadge,
  children,
  onClick,
  onMouseEnter,
  onMouseLeave,
  className,
  ...rest
}: TransitionLinkProps) {
  const router = useRouter();
  const pathname = usePathname();
  const reducedMotion = useStudioStore((s) => s.reducedMotion);
  const setMenuOpen = useStudioStore((s) => s.setMenuOpen);
  const setCursor = useStudioStore((s) => s.setCursor);
  const resetCursor = useStudioStore((s) => s.resetCursor);

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    resetCursor();
    if (!shouldTransitionAnchor(e, e.currentTarget)) return;

    if (href === pathname) {
      e.preventDefault();
      setMenuOpen(false);
      window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
      return;
    }

    e.preventDefault();
    soundEngine.playChime(523.25, 0.08);
    setMenuOpen(false);

    const anchor = e.currentTarget;
    const project = anchor.classList.contains("project-item") && anchor.dataset.id
      ? { id: anchor.dataset.id, direction: "open" as const, anchor } : undefined;
    if (project) router.prefetch(href);
    navigateStudioRoute(href, router, transitionLabel || (href === "/" ? "Home" : href.split("/").filter(Boolean).join(" ")), project);
  };

  return (
    <Link
      href={href}
      onClick={handleClick}
      onMouseEnter={(e) => {
        const el = e.currentTarget;
        // Case-study / project cards → bubble; normal anchors → drip.
        if (el.classList.contains("project-item") || el.classList.contains("ai-card")) {
          soundEngine.playHoverBubble();
        } else {
          soundEngine.playHoverDrop();
        }
        if (cursorBadge) setCursor("badge", cursorBadge);
        else setCursor("interactive");
        onMouseEnter?.(e);
      }}
      onMouseLeave={(e) => {
        resetCursor();
        onMouseLeave?.(e);
      }}
      className={className}
      {...rest}
    >
      {children}
    </Link>
  );
}
