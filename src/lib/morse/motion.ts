import { useLayoutEffect, type RefObject } from "react";
import gsap from "gsap";

export { gsap };

export function reducedMotion() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function overlayIn(el: HTMLElement, variant: "center" | "right") {
  const xPercent = variant === "center" ? -50 : 0;
  if (reducedMotion()) {
    gsap.set(el, { autoAlpha: 1, y: 0, scale: 1, xPercent });
    return;
  }
  gsap.fromTo(
    el,
    { autoAlpha: 0, y: -6, scale: 0.97, xPercent },
    { autoAlpha: 1, y: 0, scale: 1, xPercent, duration: 0.25, ease: "power3.out" },
  );
}

export type NodeMotion = "dim" | "idle" | "here" | "target" | "confirm" | "miss";

export function useSvgMotion(ref: RefObject<SVGGElement | null>, state: NodeMotion, pulse = 0) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ctx = gsap.context(() => {
      const reduced = reducedMotion();
      const opacity = state === "dim" ? 0.25 : 1;
      gsap.set(el, { transformOrigin: "0px 0px" });
      if (reduced) {
        gsap.set(el, { opacity, scale: state === "idle" || state === "dim" ? 1 : 1.14, x: 0 });
        return;
      }
      gsap.to(el, { opacity, duration: 0.16, ease: "power2.out" });
      if (state === "confirm") {
        gsap.fromTo(el, { scale: 1 }, { scale: 2, duration: 0.22, ease: "power2.out" });
        gsap.to(el, { scale: 1.2, duration: 0.34, delay: 0.22, ease: "power2.inOut" });
      } else if (state === "miss") {
        gsap.fromTo(el, { x: -3 }, { x: 3, duration: 0.055, repeat: 7, yoyo: true, ease: "none" });
        gsap.to(el, { x: 0, duration: 0.1, delay: 0.48, ease: "power2.out" });
      } else if (state === "target") {
        gsap.fromTo(
          el,
          { scale: 1.08 },
          { scale: 1.22, duration: 0.64, yoyo: true, repeat: -1, ease: "sine.inOut" },
        );
      } else if (state === "here") {
        gsap.to(el, { scale: 1.12, x: 0, duration: 0.18, ease: "power2.out" });
      } else {
        gsap.to(el, { scale: 1, x: 0, duration: 0.18, ease: "power2.out" });
      }
    }, el);
    return () => ctx.revert();
  }, [state, pulse]);
}

export function useTargetPulse<T extends HTMLElement>(letter: string | null, ref: RefObject<T | null>) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !letter) return;
    const ctx = gsap.context(() => {
      if (reducedMotion()) {
        gsap.set(el, { scale: 1, filter: "blur(0px)", opacity: 1 });
        return;
      }
      gsap.fromTo(
        el,
        { scale: 0.25, filter: "blur(4px)", opacity: 0 },
        { scale: 1, filter: "blur(0px)", opacity: 1, duration: 0.32, ease: "power3.out" },
      );
      gsap.to(el, {
        scale: 1.06,
        duration: 0.72,
        yoyo: true,
        repeat: -1,
        ease: "sine.inOut",
        delay: 0.32,
      });
    }, el);
    return () => ctx.revert();
  }, [letter]);
}
