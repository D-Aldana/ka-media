import { client, freshClient } from "@/sanity/client";
import { isSanityConfigured } from "@/sanity/env";

import { toContentImage, type RawImage } from "./image";
import * as placeholder from "./placeholder-content";
import {
  ABOUT_QUERY,
  CONTACT_QUERY,
  GAME_QUERY,
  HOME_QUERY,
  SETTINGS_QUERY,
  SINGLE_QUERY,
  SINGLE_SLUGS_QUERY,
  SLUGS_QUERY,
  WORK_QUERY,
} from "./queries";
import type {
  AboutPage,
  ContactPage,
  CrawlItem,
  FaqItem,
  GamePage,
  FeaturedGame,
  GameSummary,
  HomeData,
  Label,
  LatestGame,
  Service,
  Settings,
  Single,
  Sport,
  SportSummary,
  StoryItem,
  WorkData,
  WorkGame,
  WorkItem,
  WorkSingle,
} from "./types";
import { GAME_SPORTS } from "./types";

/**
 * The only seam between the UI and the CMS. Each function reads Sanity and
 * maps the projection onto the types the components already take.
 *
 * One rule about placeholders: `placeholder-content.ts` stands in only when no
 * project is configured, which is a local convenience. Once a project is set,
 * the site shows what is actually in the dataset — an empty dataset renders
 * empty sections rather than games that link nowhere.
 *
 * Reads are not caught. A failure during the build fails it loudly, and a
 * failure while revalidating leaves the last good page in place, both of which
 * beat quietly publishing an empty site.
 *
 * Three things are computed here rather than in GROQ: the `code` (01A, 02A …)
 * from each game's `rank` in date order, images mapped to `ContentImage`, and
 * the Work grid's merge of games and singles into one date order.
 */

/** Cache tags let the publish webhook revalidate without a redeploy. */
const TAGS = {
  game: "game",
  photo: "photo",
  label: "label",
  about: "about",
  contact: "contact",
  settings: "settings",
};

/**
 * An hour is the backstop; the webhook is what makes a publish appear. The
 * revalidate is what puts these reads in the data cache at all — without it
 * `/work`, which is dynamic, would hit Sanity on every request and ignore the
 * tags entirely.
 */
const REVALIDATE = 3600;

/**
 * In development nothing invalidates the tags — the publish webhook points at
 * the deployed site — so reads go straight to Sanity and an edit shows up on
 * the next refresh.
 */
const isDev = process.env.NODE_ENV === "development";

/**
 * Matches a blank settings document exactly: `SETTINGS_QUERY` coalesces every
 * field, because GROQ omits unset keys rather than projecting null — without
 * that, `Settings` would promise `string` and hand back `undefined`.
 */
const EMPTY_SETTINGS: Settings = {
  email: "",
  instagramUrl: "",
  instagramHandle: "",
  location: "",
  seo: { title: null, description: null, shareImage: null },
};

/** Every field null, which is what the page's built-in copy stands in for. */
const EMPTY_CONTACT: ContactPage = {
  eyebrow: null,
  headline: null,
  intro: null,
  emailLabel: null,
  emailNote: null,
  instagramLabel: null,
  instagramNote: null,
  locationLabel: null,
  locationNote: null,
  seo: { title: null, description: null },
  faq: [],
  updatedAt: null,
};

const EMPTY_ABOUT: AboutPage = {
  name: "",
  quote: "",
  bio: [],
  portrait: null,
  services: [],
  clients: [],
  photos: [],
  updatedAt: null,
};

function fetchFrom<T>(
  query: string,
  params: Record<string, unknown>,
  tags: string[],
  fresh = false,
): Promise<T> {
  const live = fresh || isDev;
  return (live ? freshClient : client).fetch<T>(query, params, {
    next: live ? { revalidate: 0 } : { revalidate: REVALIDATE, tags },
  });
}

/** Position in date-desc order becomes the 01A code the design prints. */
function codeFor(rank: number | null | undefined): string {
  return `${String((rank ?? 0) + 1).padStart(2, "0")}A`;
}

type RawSummary = {
  _id: string;
  title: string;
  slug: string;
  sport: Sport;
  rank: number | null;
  cover: RawImage | null;
};

type RawFeatured = RawSummary & { reel: string | null };

function toFeatured(raw: RawFeatured): FeaturedGame {
  return { ...toSummary(raw), reel: raw.reel ?? null };
}

function toSummary(raw: RawSummary): GameSummary {
  return {
    _id: raw._id,
    title: raw.title,
    slug: raw.slug,
    sport: raw.sport,
    code: codeFor(raw.rank),
    cover: toContentImage(raw.cover),
  };
}

type RawStory = {
  _key: string;
  _type: "storyImage" | "storyVideo";
  caption: string | null;
  image?: RawImage | null;
  url?: string | null;
  poster?: RawImage | null;
};

/** A reel whose file never finished uploading is left out. */
function toStories(raw: RawStory[] | null | undefined): StoryItem[] {
  return (raw ?? []).flatMap((item): StoryItem[] => {
    if (item._type === "storyImage") {
      return [
        {
          _key: item._key,
          _type: "storyImage",
          image: toContentImage(item.image),
          caption: item.caption ?? null,
        },
      ];
    }

    if (!item.url) return [];
    return [
      {
        _key: item._key,
        _type: "storyVideo",
        url: item.url,
        poster: toContentImage(item.poster),
        caption: item.caption ?? null,
      },
    ];
  });
}

type RawGame = RawSummary & {
  date: string;
  statLine: string | null;
  blurb: string | null;
  labels: Label[] | null;
  stories: RawStory[] | null;
};

function toGame(raw: RawGame): LatestGame {
  return {
    ...toSummary(raw),
    date: raw.date,
    statLine: raw.statLine ?? null,
    blurb: raw.blurb ?? null,
    labels: raw.labels ?? [],
    stories: toStories(raw.stories),
  };
}

type RawSingle = {
  _id: string;
  title: string;
  slug: string;
  sport: Sport;
  date: string;
  caption: string | null;
  image: RawImage | null;
};

/** Dangling references come back as null slugs; they filter nothing. */
function slugs(raw: (string | null)[] | null | undefined): string[] {
  return (raw ?? []).filter((slug): slug is string => Boolean(slug));
}

function toSingleFields(raw: RawSingle) {
  return {
    _id: raw._id,
    title: raw.title,
    slug: raw.slug,
    sport: raw.sport,
    date: raw.date,
    caption: raw.caption ?? null,
    image: toContentImage(raw.image),
  };
}

/** Newest first; on the same day a game comes before a single. */
function byDate(a: WorkItem, b: WorkItem): number {
  if (a.date !== b.date) return a.date < b.date ? 1 : -1;
  if (a.kind !== b.kind) return a.kind === "game" ? -1 : 1;
  return 0;
}

type RawService = { _key: string; title: string; description: string | null };

function toServices(raw: RawService[] | null | undefined): Service[] {
  return (raw ?? []).map((service) => ({
    _key: service._key,
    title: service.title,
    description: service.description ?? "",
  }));
}

export async function getSettings(): Promise<Settings> {
  if (!isSanityConfigured) return placeholder.settings;

  type RawSettings = Omit<Settings, "seo"> & {
    seo: { title: string | null; description: string | null; shareImage: RawImage | null };
  };

  const raw = await fetchFrom<RawSettings | null>(SETTINGS_QUERY, {}, [TAGS.settings]);
  if (!raw) return EMPTY_SETTINGS;

  return {
    ...raw,
    seo: {
      title: raw.seo?.title ?? null,
      description: raw.seo?.description ?? null,
      shareImage: toContentImage(raw.seo?.shareImage),
    },
  };
}

type RawCrawlItem = Omit<CrawlItem, "statLine"> & { statLine?: string | null };

function toCrawlItem(raw: RawCrawlItem): CrawlItem {
  return {
    _id: raw._id,
    title: raw.title,
    slug: raw.slug,
    sport: raw.sport,
    date: raw.date,
    statLine: raw.statLine ?? null,
  };
}

export async function getHomeData(): Promise<HomeData> {
  if (!isSanityConfigured) {
    return {
      featured: placeholder.featured,
      sports: placeholder.sports,
      total: placeholder.games.length,
      crawl: placeholder.games.map(toCrawlItem),
      latest: placeholder.latest,
      about: placeholder.about,
    };
  }

  const raw = await fetchFrom<{
    featured: RawFeatured[] | null;
    sports: { sport: Sport; count: number; cover: RawImage | null }[] | null;
    total: number | null;
    crawl: RawCrawlItem[] | null;
    latest: RawGame | null;
    about: {
      name: string | null;
      headline: string | null;
      portrait: RawImage | null;
      services: RawService[] | null;
      clients: string[] | null;
    } | null;
  }>(HOME_QUERY, {}, [TAGS.game, TAGS.label, TAGS.about, TAGS.settings]);

  const sports: SportSummary[] = GAME_SPORTS.map((sport) => {
    const match = raw.sports?.find((entry) => entry.sport === sport);
    return {
      sport,
      count: match?.count ?? 0,
      cover: toContentImage(match?.cover),
    };
  });

  return {
    featured: (raw.featured ?? []).map(toFeatured),
    sports,
    total: raw.total ?? 0,
    crawl: (raw.crawl ?? []).map(toCrawlItem),
    latest: raw.latest ? toGame(raw.latest) : null,
    about: {
      name: raw.about?.name ?? "",
      headline: raw.about?.headline ?? "",
      portrait: toContentImage(raw.about?.portrait),
      services: toServices(raw.about?.services),
      clients: raw.about?.clients ?? [],
    },
  };
}

export async function getAboutPage(): Promise<AboutPage> {
  if (!isSanityConfigured) return placeholder.aboutPage;

  const raw = await fetchFrom<{
    name: string | null;
    quote: string | null;
    bio: string[] | null;
    portrait: RawImage | null;
    services: RawService[] | null;
    clients: string[] | null;
    photos: (RawImage | null)[] | null;
    updatedAt: string | null;
  } | null>(ABOUT_QUERY, {}, [TAGS.about]);

  if (!raw) return EMPTY_ABOUT;

  return {
    name: raw.name ?? "",
    quote: raw.quote ?? "",
    bio: raw.bio ?? [],
    portrait: toContentImage(raw.portrait),
    services: toServices(raw.services),
    clients: raw.clients ?? [],
    photos: (raw.photos ?? []).map(toContentImage),
    updatedAt: raw.updatedAt ?? null,
  };
}

export async function getContactPage(): Promise<ContactPage> {
  if (!isSanityConfigured) return placeholder.contactPage;

  // GROQ projects an unset array field as null, not [] — coalesced below
  // the same way `services` is on the About page.
  type RawContact = Omit<ContactPage, "faq"> & { faq: FaqItem[] | null };

  const raw = await fetchFrom<RawContact | null>(CONTACT_QUERY, {}, [TAGS.contact]);
  if (!raw) return EMPTY_CONTACT;

  return { ...raw, faq: raw.faq ?? [] };
}

export async function getWork(): Promise<WorkData> {
  if (!isSanityConfigured) return placeholder.work;

  const raw = await fetchFrom<{
    games: (RawSummary & {
      date: string;
      statLine: string | null;
      hasVideo: boolean;
      labels: (string | null)[] | null;
    })[] | null;
    singles: (RawSingle & { labels: (string | null)[] | null })[] | null;
    labels: Label[] | null;
  }>(WORK_QUERY, {}, [TAGS.game, TAGS.photo, TAGS.label]);

  const games = (raw.games ?? []).map(
    (game): WorkGame => ({
      ...toSummary(game),
      kind: "game",
      date: game.date,
      statLine: game.statLine ?? null,
      hasVideo: game.hasVideo,
      labels: slugs(game.labels),
    }),
  );

  const singles = (raw.singles ?? []).map(
    (single): WorkSingle => ({
      ...toSingleFields(single),
      kind: "single",
      labels: slugs(single.labels),
    }),
  );

  return {
    // Both arrive sorted; sort is stable, so ties keep query order.
    items: [...games, ...singles].sort(byDate),
    labels: raw.labels ?? [],
  };
}

export async function getSingleSlugs(): Promise<string[]> {
  if (!isSanityConfigured) return placeholder.singles.map((single) => single.slug);

  return fetchFrom<string[]>(SINGLE_SLUGS_QUERY, {}, [TAGS.photo], true);
}

export async function getSingle(slug: string): Promise<Single | null> {
  if (!isSanityConfigured) {
    return placeholder.singles.find((single) => single.slug === slug) ?? null;
  }

  const raw = await fetchFrom<(RawSingle & { labels: Label[] | null }) | null>(
    SINGLE_QUERY,
    { slug },
    [TAGS.photo, TAGS.label],
  );

  if (!raw) return null;
  return { ...toSingleFields(raw), labels: raw.labels ?? [] };
}

export async function getGameSlugs(): Promise<string[]> {
  if (!isSanityConfigured) return placeholder.games.map((game) => game.slug);

  return fetchFrom<string[]>(SLUGS_QUERY, {}, [TAGS.game], true);
}

export async function getGame(slug: string): Promise<GamePage | null> {
  if (!isSanityConfigured) {
    const games = placeholder.games;
    const at = games.findIndex((game) => game.slug === slug);
    if (at === -1) return null;

    const next = games.length > 1 ? games[(at + 1) % games.length] : null;
    return {
      game: games[at],
      next: next ? placeholder.toSummary(next) : null,
    };
  }

  const raw = await fetchFrom<(RawGame & { next: RawSummary | null }) | null>(
    GAME_QUERY,
    { slug },
    [TAGS.game, TAGS.label],
  );

  if (!raw) return null;
  return {
    game: toGame(raw),
    next: raw.next ? toSummary(raw.next) : null,
  };
}
