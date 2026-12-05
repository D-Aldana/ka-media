"use client";

import { useState, type CSSProperties } from "react";

import styles from "./page.module.css";

export type FrameData = {
  label: string;
  value: string;
  note: string;
  href: string | null;
};

/**
 * Focus lands on whichever frame was last reached for and stays there, like an
 * AF point — leaving the frame doesn't release the lock, picking another does.
 */
export function FrameStrip({ frames }: { frames: FrameData[] }) {
  const [locked, setLocked] = useState<number | null>(null);

  return (
    <ul className={styles.strip}>
      {frames.map((frame, index) => (
        <li
          key={frame.label}
          className={styles.cell}
          style={{ "--i": index } as CSSProperties}
        >
          <Frame
            {...frame}
            locked={locked === index}
            onLock={() => setLocked(index)}
          />
        </li>
      ))}
    </ul>
  );
}

function Frame({
  label,
  value,
  note,
  href,
  locked,
  onLock,
}: FrameData & { locked: boolean; onLock: () => void }) {
  const body = (
    <>
      <span className={styles.viewfinder} aria-hidden="true">
        <span className={`${styles.bracket} ${styles.tl}`} />
        <span className={`${styles.bracket} ${styles.tr}`} />
        <span className={`${styles.bracket} ${styles.bl}`} />
        <span className={`${styles.bracket} ${styles.br}`} />
      </span>
      <span className={styles.label}>{label}</span>
      <span className={styles.value}>{value}</span>
      <span className={styles.note}>{note}</span>
    </>
  );

  const shared = {
    className: styles.frame,
    "data-locked": locked || undefined,
    onPointerEnter: onLock,
    onFocus: onLock,
  };

  const web = href?.startsWith("http");

  return href ? (
    <a
      href={href}
      {...shared}
      {...(web ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {body}
    </a>
  ) : (
    <div {...shared}>{body}</div>
  );
}
