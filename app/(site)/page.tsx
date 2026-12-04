import { AboutCredential } from "@/components/home/AboutCredential";
import { ContactCta } from "@/components/home/ContactCta";
import { Hero } from "@/components/home/Hero";
import { LatestGame } from "@/components/home/LatestGame";
import { SportTiles } from "@/components/home/SportTiles";
import { JsonLd } from "@/components/site/JsonLd";
import { PageTransition } from "@/components/site/PageTransition";
import { getHomeData, getSettings } from "@/lib/content";

import styles from "./page.module.css";

export default async function HomePage() {
  const [home, settings] = await Promise.all([getHomeData(), getSettings()]);

  return (
    <PageTransition>
      <div className={styles.page} data-route="home">
        <JsonLd settings={settings} about={home.about} />
        <Hero
          featured={home.featured}
          settings={settings}
          total={home.total}
          crawl={home.crawl}
        />
        <SportTiles sports={home.sports} />
        {home.latest && <LatestGame game={home.latest} settings={settings} />}
        <AboutCredential about={home.about} settings={settings} />
        <ContactCta settings={settings} />
      </div>
    </PageTransition>
  );
}
