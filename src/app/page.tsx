import React from "react";
import { HomePageView } from "@/components/home/HomePageView";

export default function HomePage() {
  return (
    <>
      {/* Critical hero GPU assets — start before the client WebGL owner mounts. */}
      <link
        rel="preload"
        href="/assets/models/home/cross.buf"
        as="fetch"
        crossOrigin="anonymous"
        media="(min-width: 813px)"
      />
      <link
        rel="preload"
        href="/assets/models/home/cross_ld.buf"
        as="fetch"
        crossOrigin="anonymous"
        media="(max-width: 812px)"
      />
      <link
        rel="preload"
        href="/assets/textures/home/matcap.exr"
        as="fetch"
        crossOrigin="anonymous"
        media="(min-width: 813px)"
      />
      <link
        rel="preload"
        href="/assets/textures/home/matcap_ld.exr"
        as="fetch"
        crossOrigin="anonymous"
        media="(max-width: 812px)"
      />
      <link
        rel="preload"
        href="/assets/textures/LDR_RGB1_0.png"
        as="image"
        type="image/png"
        crossOrigin="anonymous"
      />
      <HomePageView />
    </>
  );
}
