import { useEffect, useRef, useState } from "react";

export default function useRail() {
  const rail = useRef(null);
  const controller = useRef(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  useEffect(() => {
    const row = rail.current;
    if (!row) return;
    const belt = row.firstElementChild;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let motion = null;
    let destination = null;
    const step = () => belt.firstElementChild.getBoundingClientRect().width + parseFloat(getComputedStyle(belt).gap);
    // In RTL the first card starts at zero and scrollLeft becomes negative.
    const offset = () => Math.abs(row.scrollLeft);
    const limit = () => belt.scrollWidth - row.clientWidth;

    function syncEdges() {
      const start = offset() < 1;
      const end = offset() >= limit() - 1;
      setEdges(prev => prev.start === start && prev.end === end ? prev : { start, end });
    }

    function reset() {
      if (motion) {
        const dx = new DOMMatrixReadOnly(getComputedStyle(belt).transform).m41;
        motion.cancel();
        motion = null;
        row.scrollLeft -= dx;
      }
      destination = null;
      delete row.dataset.moving;
      syncEdges();
    }

    // Animate one layer with subpixel precision. Only commit the native
    // scroll position at the end, keeping touch and keyboard scrolling intact.
    function advance() {
      const stride = step();
      const from = offset();
      const index = Math.round(from / stride);
      if (index === destination) return reset();
      const target = Math.min(limit(), (index + Math.sign(destination - index)) * stride);
      row.dataset.moving = "true";
      const animation = belt.animate([
        { transform: "translate3d(0,0,0)" },
        { transform: `translate3d(${target - from}px,0,0)` },
      ], { duration: 980, easing: "cubic-bezier(.42,0,.28,1)", fill: "forwards" });
      motion = animation;
      animation.onfinish = () => {
        if (motion !== animation) return;
        animation.cancel();
        motion = null;
        row.scrollLeft = -target;
        advance();
      };
    }

    controller.current = direction => {
      const stride = step();
      const index = destination ?? Math.round(offset() / stride);
      destination = Math.max(0, Math.min(Math.round(limit() / stride), index + direction));
      if (reduced.matches) {
        row.scrollLeft = -destination * stride;
        reset();
      } else if (!motion) {
        advance();
      }
    };

    const observer = new ResizeObserver(reset);
    observer.observe(row);
    observer.observe(belt.firstElementChild);
    row.addEventListener("scroll", syncEdges);
    const manual = ["pointerdown", "wheel", "keydown"];
    manual.forEach(event => row.addEventListener(event, reset, {passive:true}));
    return () => {
      motion?.cancel();
      controller.current = null;
      observer.disconnect();
      row.removeEventListener("scroll", syncEdges);
      manual.forEach(event => row.removeEventListener(event, reset));
    };
  }, []);

  return {rail, edges, move: direction => controller.current?.(direction)};
}
