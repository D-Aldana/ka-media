import Link from "next/link";

import { splitStatLine } from "@/components/story/statLine";
import { formatDate } from "@/lib/format";
import { NAV } from "@/lib/transitions";
import type { CrawlItem, Sport } from "@/lib/types";

import { Bug } from "./Bug";
import { BugDock } from "./BugDock";
import styles from "./ScoreBug.module.css";

/** Broadcast-style sport abbreviations for the crawl's tags. */
const TAG: Record<Sport, string> = {
  basketball: "BBALL",
  soccer: "SOC",
  football: "FB",
  hockey: "HKY",
  other: "MISC",
};

/**
 * Each copy of the crawl has to be wider than the viewport, or the loop shows
 * a gap before the second copy arrives. A short list repeats until it's long
 * enough.
 */
const MIN_ITEMS = 8;

type Props = {
  total: number;
  location: string;
  crawl: CrawlItem[];
};

/**
 * The hero's caption, styled as a TV lower third: a score bug on the left
 * (games shot, home city, the local time) and a crawl of the newest games
 * beside it.
 */
export function ScoreBug({ total, location, crawl }: Props) {
  const loop =
    crawl.length === 0
      ? []
      : Array.from(
          { length: Math.max(crawl.length, Math.ceil(MIN_ITEMS / crawl.length) * crawl.length) },
          (_, i) => crawl[i % crawl.length],
        );

  return (
    <BugDock total={total} location={location}>
      <div className={styles.chyron}>
        <Bug total={total} location={location} />

        {loop.length > 0 && (
          <div
            className={styles.crawl}
            style={{ "--items": loop.length } as React.CSSProperties}
          >
            <div className={styles.belt}>
              {[0, 1].map((copy) => (
                <ul
                  key={copy}
                  className={styles.list}
                  aria-label={copy === 0 ? "Recent games" : undefined}
                  aria-hidden={copy === 1 || undefined}
                >
                  {loop.map((game, i) => {
                    // Only the first pass through the real list is reachable;
                    // repeats and the second copy are there for the loop.
                    const echo = copy === 1 || i >= crawl.length;
                    const stat = game.statLine ? splitStatLine(game.statLine)[0] : null;

                    return (
                      <li key={`${game._id}-${i}`} aria-hidden={(copy === 0 && echo) || undefined}>
                        <Link
                          href={`/work/${game.slug}`}
                          className={styles.item}
                          tabIndex={echo ? -1 : undefined}
                          transitionTypes={NAV.forward}
                        >
                          <span className={styles.tag}>{TAG[game.sport]}</span>
                          <span className={styles.title}>{game.title}</span>
                          {stat && <span className={styles.stat}>{stat}</span>}
                          <span>{formatDate(game.date)}</span>
                        </Link>
                        <span className={styles.sep} aria-hidden>
                          ▸
                        </span>
                      </li>
                    );
                  })}
                </ul>
              ))}
            </div>
          </div>
        )}
      </div>
    </BugDock>
  );
}
