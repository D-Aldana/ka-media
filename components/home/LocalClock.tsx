"use client";

import { useSyncExternalStore } from "react";

/**
 * Prince George keeps Pacific time, so the score bug reads the studio's own
 * clock rather than the visitor's.
 */
const formatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Vancouver",
  hour: "numeric",
  minute: "2-digit",
});

/** en-CA prints "4:18 p.m."; a broadcast clock reads "4:18 PM". */
const read = () => formatter.format(new Date()).replace(/\./g, "").toUpperCase();

/** Often enough that the minute never visibly lags; the string only changes once a minute. */
const subscribe = (onChange: () => void) => {
  const id = setInterval(onChange, 15_000);
  return () => clearInterval(id);
};

/** The server can't know the minute the page will be read at, so it sends a placeholder. */
const serverSnapshot = () => null;

export function LocalClock({ className }: { className?: string }) {
  const now = useSyncExternalStore(subscribe, read, serverSnapshot);

  return (
    <span className={className} aria-hidden={now === null || undefined}>
      {now ?? "--:--"}
    </span>
  );
}
