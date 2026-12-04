"use client";

import { useEffect, useRef } from "react";

type Props = {
  children: React.ReactNode;
  className?: string;
  feeds: number;
};

const FPS = 30;
const STAGGER = 90;
const COUNT_DELAY = 200;
const COUNT_DURATION = 500;
/* Spreads each feed's timecode so the monitors never tick in sync. */
const FEED_OFFSET = 2137;
const MOBILE = "(max-width: 860px)";

/**
 * Drives the multiview's motion. The markup works without it: monitors render
 * powered on, with real counts and a still timecode. This adds the power-on
 * as the wall scrolls in, the count-up, the running timecode while it's on
 * screen, and — on touch, where there's no hover — puts the snapped feed on air.
 */
export function Multiview({ children, className, feeds }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wall = ref.current;
    if (!wall) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tiles = Array.from(wall.querySelectorAll<HTMLElement>("[data-feed]"));
    const counts = Array.from(wall.querySelectorAll<HTMLElement>("[data-count]"));
    const timecodes = Array.from(wall.querySelectorAll<HTMLElement>("[data-timecode]"));
    const mobile = window.matchMedia(MOBILE);

    let frame = 0;
    let live = false;
    let powered = reduce;

    if (!reduce) {
      wall.dataset.power = "armed";
      counts.forEach((el) => (el.textContent = "00"));
    }

    const countUp = () => {
      const start = performance.now();
      const tick = (now: number) => {
        let running = false;
        counts.forEach((el, i) => {
          const target = Number(el.dataset.count);
          const t = (now - start - i * STAGGER - COUNT_DELAY) / COUNT_DURATION;
          const p = Math.min(1, Math.max(0, t));
          if (p < 1) running = true;
          const eased = 1 - (1 - p) ** 3;
          el.textContent = String(Math.round(target * eased)).padStart(2, "0");
        });
        if (running) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    const epoch = performance.now();
    let lastFrame = -1;
    const runClock = (now: number) => {
      const f = Math.floor(((now - epoch) / 1000) * FPS);
      if (f !== lastFrame) {
        lastFrame = f;
        timecodes.forEach((el, i) => {
          const x = f + i * FEED_OFFSET;
          const parts = [
            Math.floor(x / (FPS * 3600)) % 24,
            Math.floor(x / (FPS * 60)) % 60,
            Math.floor(x / FPS) % 60,
            x % FPS,
          ];
          el.textContent = parts.map((n) => String(n).padStart(2, "0")).join(":");
        });
      }
      frame = requestAnimationFrame(runClock);
    };

    const setClock = (on: boolean) => {
      cancelAnimationFrame(frame);
      if (on && !reduce && !document.hidden) frame = requestAnimationFrame(runClock);
    };

    const pickAir = () => {
      if (!mobile.matches || !live) {
        tiles.forEach((tile) => delete tile.dataset.air);
        return;
      }
      const edge =
        wall.getBoundingClientRect().left + parseFloat(getComputedStyle(wall).paddingLeft);
      let best = tiles[0];
      let gap = Infinity;
      for (const tile of tiles) {
        const d = Math.abs(tile.getBoundingClientRect().left - edge);
        if (d < gap) {
          gap = d;
          best = tile;
        }
      }
      tiles.forEach((tile) => {
        if (tile === best) tile.dataset.air = "";
        else delete tile.dataset.air;
      });
    };

    let scrollFrame = 0;
    const onScroll = () => {
      cancelAnimationFrame(scrollFrame);
      scrollFrame = requestAnimationFrame(pickAir);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        live = entry.isIntersecting;
        wall.toggleAttribute("data-live", live);
        if (live && !powered) {
          powered = true;
          wall.dataset.power = "on";
          countUp();
        }
        setClock(live);
        pickAir();
      },
      { threshold: 0.3 },
    );
    observer.observe(wall);

    const onVisibility = () => setClock(live);
    document.addEventListener("visibilitychange", onVisibility);
    wall.addEventListener("scroll", onScroll, { passive: true });
    mobile.addEventListener("change", pickAir);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      cancelAnimationFrame(scrollFrame);
      document.removeEventListener("visibilitychange", onVisibility);
      wall.removeEventListener("scroll", onScroll);
      mobile.removeEventListener("change", pickAir);
    };
  }, []);

  return (
    <div ref={ref} className={className} data-feeds={feeds}>
      {children}
    </div>
  );
}
