"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import gsap from "gsap";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useStudioStore } from "@/lib/store";
import { navigateStudioRoute, shouldTransitionAnchor } from "@/lib/route-navigation";
import { soundEngine } from "@/lib/audio";

export type PillVariant = "cobalt" | "dark" | "light" | "glass" | "outline";

interface MagneticPillProps {
  children: string;
  href?: string;
  onClick?: (e: React.MouseEvent<HTMLElement>) => void;
  variant?: PillVariant;
  size?: "sm" | "md" | "lg";
  className?: string;
  cursorText?: string;
  transitionLabel?: string;
  showDot?: boolean;
  type?: "button" | "submit" | "reset";
  ariaLabel?: string;
  disabled?: boolean;
}

const VARIANT_STYLES: Record<PillVariant, string> = {
  cobalt:
    "bg-[#2434ff] text-white hover:bg-[#1926e6] shadow-[0_10px_30px_-8px_rgba(36,52,255,0.65)] border border-white/15",
  dark:
    "bg-[#0a0c12] text-[#f4f6fb] hover:bg-[#2434ff] border border-white/12 shadow-[0_10px_28px_-10px_rgba(9,11,16,0.5)]",
  light:
    "bg-[#f4f6fb] text-[#0a0c12] hover:bg-[#2434ff] hover:text-white border border-black/8 shadow-[0_10px_28px_-10px_rgba(9,11,16,0.22)]",
  glass:
    "bg-white/12 backdrop-blur-md text-current hover:bg-[#2434ff] hover:text-white border border-current/15",
  outline:
    "bg-transparent text-current hover:bg-current hover:text-[var(--surface-bg)] border border-current/25",
};

const SIZE_STYLES = {
  sm: "h-10 px-4 text-xs tracking-[0.08em]",
  md: "h-12 px-6 text-xs tracking-[0.09em]",
  lg: "h-14 px-8 text-sm tracking-[0.08em]",
};

export function MagneticPill({
  children,
  href,
  onClick,
  variant = "dark",
  size = "md",
  className,
  cursorText,
  transitionLabel,
  showDot = true,
  type = "button",
  ariaLabel,
  disabled = false,
}: MagneticPillProps) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLSpanElement>(null);
  const outerX = useRef<ReturnType<typeof gsap.quickTo> | null>(null);
  const outerY = useRef<ReturnType<typeof gsap.quickTo> | null>(null);
  const innerX = useRef<ReturnType<typeof gsap.quickTo> | null>(null);
  const innerY = useRef<ReturnType<typeof gsap.quickTo> | null>(null);
  const center = useRef({ x: 0, y: 0 });
  const router = useRouter();
  const pathname = usePathname();
  const reducedMotion = useStudioStore((s) => s.reducedMotion);
  const setCursor = useStudioStore((s) => s.setCursor);
  const resetCursor = useStudioStore((s) => s.resetCursor);
  const setMenuOpen = useStudioStore((s) => s.setMenuOpen);

  // Reuse one tween per axis — avoids allocating transforms on every pointer move.
  useEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner || reducedMotion) return;
    outerX.current = gsap.quickTo(outer, "x", { duration: 0.32, ease: "power3" });
    outerY.current = gsap.quickTo(outer, "y", { duration: 0.32, ease: "power3" });
    innerX.current = gsap.quickTo(inner, "x", { duration: 0.42, ease: "power3" });
    innerY.current = gsap.quickTo(inner, "y", { duration: 0.42, ease: "power3" });
    return () => {
      gsap.killTweensOf([outer, inner]);
      outerX.current = outerY.current = innerX.current = innerY.current = null;
    };
  }, [reducedMotion]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion || disabled) return;
    // Use enter-time center so transform updates do not re-layout / feedback.
    const relX = e.clientX - center.current.x;
    const relY = e.clientY - center.current.y;
    outerX.current?.(relX * 0.24);
    outerY.current?.(relY * 0.28);
    innerX.current?.(relX * 0.1);
    innerY.current?.(relY * 0.12);
  };

  const handleMouseEnter = () => {
    if (outerRef.current) {
      const rect = outerRef.current.getBoundingClientRect();
      center.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    }
    // Pill chips use the high liquid plink.
    soundEngine.playHoverTick();
    if (cursorText) {
      setCursor("badge", cursorText);
    } else {
      setCursor("interactive");
    }
  };

  const handleMouseLeave = () => {
    resetCursor();
    outerX.current?.(0);
    outerY.current?.(0);
    innerX.current?.(0);
    innerY.current?.(0);
  };

  const handleNavigate = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (onClick) onClick(e);
    resetCursor();
    if (!href || !shouldTransitionAnchor(e, e.currentTarget)) return;
    if (href === pathname) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
      return;
    }
    e.preventDefault();
    soundEngine.playChime(523.25, 0.08);
    setMenuOpen(false);

    navigateStudioRoute(href, router, transitionLabel || children);
  };

  const innerContent = (
    <span
      ref={innerRef}
      className="inline-flex items-center gap-3 font-mono font-medium uppercase will-change-transform"
    >
      <span className="kn-pill-swap">
        <span>{children}</span>
        <span>{children}</span>
      </span>
      {showDot && (
        <span className="relative flex h-4 w-4 items-center justify-center">
          <span className="h-1.5 w-1.5 rounded-full bg-current transition-all duration-300 group-hover:scale-0 group-hover:opacity-0" />
          <ArrowUpRight
            className="absolute h-3.5 w-3.5 scale-50 opacity-0 transition-all duration-300 group-hover:scale-100 group-hover:opacity-100"
            aria-hidden="true"
          />
        </span>
      )}
    </span>
  );

  const sharedClasses = cn(
    "tool group relative inline-flex cursor-pointer select-none items-center justify-center rounded-full whitespace-nowrap transition-[background-color,color,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] disabled:pointer-events-none disabled:opacity-50",
    VARIANT_STYLES[variant],
    SIZE_STYLES[size],
    className
  );

  return (
    <div
      ref={outerRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="inline-block will-change-transform"
    >
      {href ? (
        <Link href={href} onClick={handleNavigate} aria-label={ariaLabel} className={sharedClasses}>
          {innerContent}
        </Link>
      ) : (
        <button
          type={type}
          disabled={disabled}
          aria-label={ariaLabel}
          onClick={(e) => {
            soundEngine.playChime(659.25, 0.06);
            onClick?.(e);
          }}
          className={sharedClasses}
        >
          {innerContent}
        </button>
      )}
    </div>
  );
}
