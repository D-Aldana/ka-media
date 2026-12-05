"use client";

import { useEffect, useRef, useState } from "react";

import { Bug } from "./Bug";
import styles from "./ScoreBug.module.css";

type Props = {
  /** The full lower third, in the hero. */
  children: React.ReactNode;
  total: number;
  location: string;
};

/** Marks the closing section; the bug leaves once it arrives. */
const END = "end";

/**
 * Keeps the score bug on screen like a game clock: once the hero's lower third
 * scrolls off the top, a copy of the bug wipes into the corner. Its bottom line
 * names whichever `[data-segment]` section is crossing the middle of the screen.
 */
export function BugDock({ children, total, location }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [past, setPast] = useState(false);
  const [segment, setSegment] = useState<string | null>(null);
  // Held through the exit at the end, so the wipe-out doesn't flash the city.
  const [readout, setReadout] = useState<string | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Only dock once it's gone off the top, not before it's scrolled into view.
    const observer = new IntersectionObserver(([entry]) => {
      setPast(!entry.isIntersecting && entry.boundingClientRect.bottom < 0);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const sections = document.querySelectorAll<HTMLElement>("[data-segment]");
    const crossing = new Set<HTMLElement>();

    // A zero-height band across the middle: at most one section is in it.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const target = entry.target as HTMLElement;
          if (entry.isIntersecting) crossing.add(target);
          else crossing.delete(target);
        }
        const [current] = crossing;
        const next = current?.dataset.segment ?? null;
        setSegment(next);
        if (next !== END) setReadout(next);
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  const docked = past && segment !== END;

  const toTop = () => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <>
      <div ref={ref}>{children}</div>
      <button
        type="button"
        className={styles.dock}
        data-docked={docked || undefined}
        onClick={toTop}
        tabIndex={docked ? undefined : -1}
        aria-hidden={!docked || undefined}
        aria-label="Back to top"
      >
        <Bug total={total} location={location} readout={readout} />
      </button>
    </>
  );
}
