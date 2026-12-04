"use client";

import { useEffect, useRef, useState } from "react";

import styles from "./ScoreBug.module.css";

type Props = {
  /** The full lower third, in the hero. */
  children: React.ReactNode;
  /** The compact bug that pins to the corner once the hero is gone. */
  bug: React.ReactNode;
};

/**
 * Keeps the score bug on screen like a game clock: once the hero's lower third
 * scrolls off the top, a copy of the bug wipes into the corner.
 */
export function BugDock({ children, bug }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [docked, setDocked] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Only dock once it's gone off the top, not before it's scrolled into view.
    const observer = new IntersectionObserver(([entry]) => {
      setDocked(!entry.isIntersecting && entry.boundingClientRect.bottom < 0);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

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
        {bug}
      </button>
    </>
  );
}
