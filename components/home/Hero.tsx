import { Pill } from "@/components/ui/Pill";
import { NAV } from "@/lib/transitions";
import type { CrawlItem, FeaturedGame, Settings } from "@/lib/types";

import { Filmstrip } from "./Filmstrip";
import styles from "./Hero.module.css";
import { ScoreBug } from "./ScoreBug";

type Props = {
  featured: FeaturedGame[];
  settings: Settings;
  total: number;
  crawl: CrawlItem[];
};

export function Hero({ featured, settings, total, crawl }: Props) {
  return (
    <section className={styles.hero}>
      {/* The chyron carries the caption visually; the heading stays for
          screen readers and search. */}
      <h1 className="sr-only">
        Game-day photo &amp; film: basketball, soccer, football and hockey
        {settings.location && ` in ${settings.location}`}
      </h1>

      <Filmstrip games={featured} />

      <div className={styles.foot}>
        <ScoreBug total={total} location={settings.location} crawl={crawl} />
        <Pill
          href="/contact"
          variant="solid"
          className={styles.cta}
          transitionTypes={NAV.page}
        >
          Get in touch
        </Pill>
      </div>
    </section>
  );
}
