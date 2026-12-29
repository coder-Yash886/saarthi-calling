"use client";

import { useEffect } from "react";
import { animate, inView } from "framer-motion";
import Lenis from "lenis";

export default function LandingScroll() {
  useEffect(() => {
    const visibility = new IntersectionObserver(entries => {
      for (const entry of entries) {
        entry.target.toggleAttribute("data-offscreen", !entry.isIntersecting);
      }
    }, { rootMargin: "100px" });
    document.querySelectorAll(".calling :is(.cap-voice,.sc-live-preview,.sc-queue)").forEach(el => visibility.observe(el));

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let dispose = () => {};

    function sync() {
      dispose();
      if (preference.matches) return;

      const lenis = new Lenis({
        autoRaf: true,
        lerp: 0.12,
        syncTouch: false,
        prevent: node => node.closest(".ks-clean-nav.is-open") !== null,
        smoothWheel: true,
        anchors: true,
      });
      // Keep content visible before hydration. Each element animates only on first entry.
      const running = new Set<ReturnType<typeof animate>>();
      const stopWatching = inView(".calling [data-reveal]", (element) => {
        const animation = animate(element, { opacity: [0, 1], y: [18, 0] }, {
          duration: 0.38,
          delay: (Number(element.getAttribute("data-reveal")) || 0) * 0.045,
          ease: [0.22, 0.74, 0.3, 1],
        });
        running.add(animation);
        animation.then(() => running.delete(animation));
      }, { margin: "0px 0px 32px 0px" });

      dispose = () => {
        stopWatching();
        running.forEach(animation => animation.complete());
        running.clear();
        lenis.destroy();
      };
    }

    sync();
    preference.addEventListener("change", sync);
    return () => {
      visibility.disconnect();
      preference.removeEventListener("change", sync);
      dispose();
    };
  }, []);
  return null;
}
