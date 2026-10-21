import { useLayoutEffect } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Smooth (inertial) page scrolling via Lenis, driven by GSAP's ticker so
 * ScrollTrigger pins and scrubs stay in lockstep with the eased scroll
 * position. Skipped under `prefers-reduced-motion`. Fully torn down on unmount,
 * so the dashboards keep native scrolling.
 */
export default function useLenis() {
  useLayoutEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - 2 ** (-10 * t)),
      anchors: { offset: -10 }, // #features / #how / #report nav links glide too
    });

    lenis.on('scroll', ScrollTrigger.update);
    const tick = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(500, 33); // GSAP defaults
      lenis.destroy();
    };
  }, []);
}
