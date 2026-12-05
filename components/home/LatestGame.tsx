import { MiniStory } from "@/components/story/MiniStory";
import { Reveal } from "@/components/ui/Reveal";
import { UnderlineLink } from "@/components/ui/UnderlineLink";
import { formatDate } from "@/lib/format";
import { NAV } from "@/lib/transitions";
import type { LatestGame as LatestGameType, Settings } from "@/lib/types";

import styles from "./LatestGame.module.css";

type Props = {
  game: LatestGameType;
  settings: Settings;
};

/** Each character in its own cell so it can roll in like a scoreboard digit. */
function Roll({ text, from }: { text: string; from: number }) {
  return [...text].map((char, at) => (
    <span
      key={at}
      className={styles.cell}
      style={{ "--i": from + at } as React.CSSProperties}
    >
      <span>{char}</span>
    </span>
  ));
}

export function LatestGame({ game, settings }: Props) {
  const href = `/work/${game.slug}`;
  const date = formatDate(game.date);

  return (
    <section
      className={styles.section}
      id="latest"
      data-segment={`Latest · ${game.sport}`}
    >
      <div className={styles.inner}>
        <div className={styles.text}>
          <span className={styles.label}>
            <span className="sr-only">
              latest · {game.code} · {game.sport} · {date}
            </span>
            <span className={styles.edge} aria-hidden />
            <span className={styles.strip} aria-hidden>
              latest · <Roll text={game.code} from={0} /> · {game.sport} ·{" "}
              <Roll text={date} from={game.code.length} />
            </span>
          </span>
          <h2 className={styles.title}>{game.title}</h2>
          {game.blurb && <p className={styles.blurb}>{game.blurb}</p>}
          <UnderlineLink
            href={href}
            className={styles.watch}
            transitionTypes={NAV.forward}
          >
            Watch the story <span className={styles.arrow}>→</span>
          </UnderlineLink>
        </div>

        <Reveal className={styles.mini}>
          <MiniStory
            stories={game.stories}
            statLine={game.statLine}
            href={href}
            label={`Watch the story from ${game.title}`}
            handle={settings.instagramHandle}
            className={styles.fill}
            sizes="(max-width: 860px) calc(100vw - 32px), 360px"
          />
        </Reveal>
      </div>
    </section>
  );
}
