import Link from "next/link";

import { CoverImage } from "@/components/ui/CoverImage";
import { Reveal } from "@/components/ui/Reveal";
import { sportLabel } from "@/lib/format";
import { NAV } from "@/lib/transitions";
import type { SportSummary } from "@/lib/types";

import { Multiview } from "./Multiview";
import styles from "./SportTiles.module.css";

/**
 * The Work section as a broadcast multiview: one monitor per sport, the most
 * shot sport on the big screen. Hovering a monitor puts it on air.
 */
export function SportTiles({ sports }: { sports: SportSummary[] }) {
  /* A tile reading "0 games" advertises what isn't there yet. */
  const shot = sports
    .filter((tile) => tile.count > 0)
    .sort((a, b) => b.count - a.count);
  if (shot.length === 0) return null;

  return (
    <section
      className={styles.section}
      data-segment={`Work · ${shot.reduce((n, tile) => n + tile.count, 0)} games`}
    >
      <Reveal className={styles.head}>
        <h2 className={styles.heading}>Work</h2>
        <span className={styles.label}>
          multiview · {String(shot.length).padStart(2, "0")}{" "}
          {shot.length === 1 ? "feed" : "feeds"}
        </span>
      </Reveal>

      <Multiview className={styles.wall} feeds={shot.length}>
        {shot.map((tile, i) => {
          const name = sportLabel(tile.sport);
          const games = `${tile.count} ${tile.count === 1 ? "game" : "games"}`;

          return (
            <Link
              key={tile.sport}
              href={`/work?sport=${tile.sport}`}
              className={styles.tile}
              transitionTypes={NAV.forward}
              aria-label={`${name}, ${games}`}
              data-feed
              style={{ "--i": i } as React.CSSProperties}
            >
              <CoverImage
                image={tile.cover}
                decorative
                className={styles.media}
                sizes={
                  i === 0
                    ? "(max-width: 860px) calc(100vw - 32px), (max-width: 1440px) 64vw, 880px"
                    : "(max-width: 860px) calc(100vw - 32px), (max-width: 1440px) 32vw, 440px"
                }
              />
              <span className={styles.scan} aria-hidden />

              <span className={styles.tally} aria-hidden>
                <span className={styles.lamp} />
                <span className={styles.onAir}>On air</span>
              </span>

              <span className={styles.gp} aria-hidden>
                <span className={styles.gpLabel}>GP</span>
                <span data-count={tile.count}>
                  {String(tile.count).padStart(2, "0")}
                </span>
              </span>

              <span className={styles.lower} aria-hidden>
                <span className={styles.slate}>
                  <span className={styles.cam}>Cam {i + 1}</span>
                  <span className={styles.name}>{name}</span>
                </span>
                <span className={styles.meta}>
                  <span data-timecode>00:00:00:00</span>
                  <span className={styles.arrow}>{games} →</span>
                </span>
              </span>
            </Link>
          );
        })}
      </Multiview>
    </section>
  );
}
