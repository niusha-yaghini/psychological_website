import { useEffect, useRef, useState } from "react";

const duration = 700;

export default function useRail() {
  const rail = useRef(null);
  const controller = useRef(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  useEffect(() => {
    const row = rail.current;
    if (!row) return;

    let frame = 0;
    let destination = null;
    const limit = () => row.scrollWidth - row.clientWidth;
    const step = () => row.firstElementChild.getBoundingClientRect().width + parseFloat(getComputedStyle(row).gap);
    // In RTL the rightmost card starts at zero and scrollLeft becomes negative.
    const offset = () => Math.abs(row.scrollLeft);
    function syncEdges() {
      const start = offset() < 1;
      const end = offset() >= limit() - 1;
      setEdges(prev => prev.start === start && prev.end === end ? prev : { start, end });
    }
    function stop() {
      cancelAnimationFrame(frame);
      frame = 0;
      destination = null;
      delete row.dataset.moving;
    }

    // Complete each card before advancing again, even after several quick clicks.
    function advance() {
      const from = offset();
      const stride = step();
      const index = Math.round(from / stride);
      if (index === destination) return stop();
      const next = index + Math.sign(destination - index);
      const to = Math.min(limit(), next * stride);
      const started = performance.now();
      function tick(now) {
        const t = Math.min(1, Math.max(0, (now - started) / duration));
        const eased = (1 - Math.cos(Math.PI * t)) / 2;
        row.scrollLeft = -(from + (to - from) * eased);
        if (t < 1) frame = requestAnimationFrame(tick);
        else advance();
      }
      frame = requestAnimationFrame(tick);
    }

    controller.current = direction => {
      const stride = step();
      const index = destination ?? Math.round(offset() / stride);
      destination = Math.max(0, Math.min(Math.round(limit() / stride), index + direction));
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        row.scrollLeft = -destination * stride;
        stop();
      } else if (!frame) {
        row.dataset.moving = "true";
        advance();
      }
    };
    const observer = new ResizeObserver(() => {
      stop();
      syncEdges();
    });
    observer.observe(row);
    observer.observe(row.firstElementChild);
    row.addEventListener("scroll", syncEdges);
    const manual = ["pointerdown", "wheel", "keydown"];
    manual.forEach(event => row.addEventListener(event, stop, {passive:true}));
    return () => {
      stop();
      controller.current = null;
      observer.disconnect();
      row.removeEventListener("scroll", syncEdges);
      manual.forEach(event => row.removeEventListener(event, stop));
    };
  }, []);

  return {rail, edges, move: direction => controller.current?.(direction)};
}
