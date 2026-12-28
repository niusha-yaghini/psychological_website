import { useEffect, useRef, useState } from "react";
export default function useRail() {
  const rail = useRef(null);
  function move(direction) {
    const row = rail.current;
    const step = row.children[0].offsetWidth + parseFloat(getComputedStyle(row).gap);
    row.scrollBy({ left: direction * step, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }
  const [edges, setEdges] = useState({ start: true, end: true });
  useEffect(() => {
    const row = rail.current;
    if (!row) return;
    function syncEdges() {
      const offset = Math.abs(row.scrollLeft);
      const start = offset < 1;
      const end = offset + row.clientWidth >= row.scrollWidth - 1;
      setEdges(prev => prev.start === start && prev.end === end ? prev : { start, end });
    }
    const observer = new ResizeObserver(syncEdges);
    observer.observe(row);
    if (row.firstElementChild) observer.observe(row.firstElementChild);
    row.addEventListener("scroll", syncEdges);
    return () => {
      observer.disconnect();
      row.removeEventListener("scroll", syncEdges);
    };
  }, []);

  return {rail, edges, move};
}
