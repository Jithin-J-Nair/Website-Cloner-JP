"use client"

import React, { useEffect, useRef, type ReactNode, type CSSProperties } from "react"

type GlowColor = "blue" | "purple" | "green" | "red" | "orange" | "brand"
interface GlowCardProps {
  children?: ReactNode
  className?: string
  glowColor?: GlowColor
  size?: "sm" | "md" | "lg"
  width?: string | number
  height?: string | number
  customSize?: boolean
  variant?: "card" | "surface"
  radius?: number
}

const glowColorMap: Record<GlowColor, { base: number; spread: number }> = {
  blue: { base: 220, spread: 200 },
  purple: { base: 280, spread: 300 },
  green: { base: 120, spread: 200 },
  red: { base: 0, spread: 200 },
  orange: { base: 30, spread: 200 },
  brand: { base: 241, spread: 40 },
}
const sizeMap = { sm: "w-48 h-64", md: "w-64 h-80", lg: "w-80 h-96" }

// ---- one shared pointer controller for all cards ----
const registry = new Map<HTMLElement, boolean>() // element -> isVisible
let px = -9999, py = -9999, rafId = 0, bound = false, io: IntersectionObserver | null = null

function flush() {
  rafId = 0
  const vw = window.innerWidth || 1
  registry.forEach((visible, el) => {
    if (!visible) return
    const r = el.getBoundingClientRect()
    el.style.setProperty("--x", (px - r.left).toFixed(1))
    el.style.setProperty("--y", (py - r.top).toFixed(1))
    el.style.setProperty("--xp", (px / vw).toFixed(3))
  })
}
function onMove(e: PointerEvent) {
  px = e.clientX; py = e.clientY
  if (!rafId) rafId = requestAnimationFrame(flush)
}
function register(el: HTMLElement) {
  if (!bound) {
    window.addEventListener("pointermove", onMove, { passive: true })
    io = new IntersectionObserver((entries) => entries.forEach((en) => registry.set(en.target as HTMLElement, en.isIntersecting)), { rootMargin: "200px" })
    bound = true
  }
  registry.set(el, false)
  io!.observe(el)
}
function unregister(el: HTMLElement) {
  io?.unobserve(el)
  registry.delete(el)
  if (registry.size === 0 && bound) {
    window.removeEventListener("pointermove", onMove)
    cancelAnimationFrame(rafId); rafId = 0
    io?.disconnect(); io = null; bound = false
  }
}

export function GlowCard({
  children, className = "", glowColor = "brand", size = "md", width, height,
  customSize = false, variant = "card", radius = 14,
}: GlowCardProps) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    register(el)
    return () => unregister(el)
  }, [])

  const { base, spread } = glowColorMap[glowColor]
  const style = {
    "--base": base,
    "--spread": spread,
    "--radius": radius,
    width: width !== undefined ? (typeof width === "number" ? `${width}px` : width) : undefined,
    height: height !== undefined ? (typeof height === "number" ? `${height}px` : height) : undefined,
  } as CSSProperties

  const layout =
    variant === "card"
      ? `${customSize ? "" : sizeMap[size]} ${customSize ? "" : "aspect-[3/4]"} grid grid-rows-[1fr_auto] gap-4 p-4 backdrop-blur-[5px] shadow-[0_1rem_2rem_-1rem_black]`
      : ""

  return (
    <div ref={ref} data-glow tabIndex={0} style={style} className={`glow-card relative rounded-2xl ${layout} ${className}`}>
      <div data-glow className="glow-card__halo" aria-hidden="true" />
      {children}
    </div>
  )
}
export default GlowCard
