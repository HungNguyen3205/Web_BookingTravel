import { relations, sql } from "drizzle-orm";
import type { ArticleData, ArticleSeo, BrandSettings } from "../lib/blog/types";
import type { DocNode } from "../lib/blog/doc";
import type { TourProgram } from "../lib/tour-program";
import {
  bigint,
  boolean,
  customType,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  type AnyPgColumn,
  serial,
  smallint,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/* ---------- enums ---------- */
export const roleEnum = pgEnum("role", ["admin", "manager", "sales", "dispatcher", "accountant", "marketing", "blog"]);
export const serviceTypeEnum = pgEnum("service_type", ["tour", "transfer"]);
export const bookingStatusEnum = pgEnum("booking_status", [
  "new",
  "consulting",
  "confirmed",
  "assigned",
  "in_progress",
  "completed",
  "cancelled",
]);
export const paymentStatusEnum = pgEnum("payment_status", ["unpaid", "partial", "paid"]);
export const currencyEnum = pgEnum("currency", ["VND", "USD"]);

const id = () => text("id").primaryKey().$defaultFn(() => crypto.randomUUID());
const money = (name: string) => bigint(name, { mode: "number" });
const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

/* ---------- auth ---------- */
export const users = pgTable("users", {
  id: id(),
  username: text("username").notNull().unique(),
  fullName: text("full_name"),
  /** scrypt "salt:hash" — same format as the legacy app so imported accounts keep working */
  passwordHash: text("password_hash").notNull(),
  role: roleEnum("role").notNull().default("sales"),
  active: boolean("active").notNull().default(true),
  ...timestamps,
});

export const sessions = pgTable(
  "sessions",
  {
    /** sha256 of the cookie token — the raw token is never stored */
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

/* ---------- website ---------- */
export const siteSettings = pgTable("site_settings", {
  id: text("id").primaryKey().default("site"),
  brand: text("brand").notNull(),
  phone: text("phone").notNull(),
  whatsapp: text("whatsapp").notNull(),
  zalo: text("zalo"),
  contact: text("contact"),
  hero: text("hero").notNull(),
  heroVi: text("hero_vi").notNull(),
  description: text("description").notNull(),
  descriptionVi: text("description_vi").notNull(),
  /** home page "about" collage: four media ids in frame order, or empty (Admin → Ảnh trang chủ) */
  aboutPhotos: text("about_photos").array().notNull().default(sql`'{}'::text[]`),
  updatedAt: timestamps.updatedAt,
});

export const contentBlocks = pgTable("content_blocks", {
  id: id(),
  title: text("title").notNull(),
  titleVi: text("title_vi"),
  body: text("body").notNull(),
  bodyVi: text("body_vi"),
  published: boolean("published").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  ...timestamps,
});

/* ---------- catalog ---------- */
export const services = pgTable(
  "services",
  {
    /** human-readable slug, e.g. "5-day", "airport" */
    id: text("id").primaryKey(),
    type: serviceTypeEnum("type").notNull(),
    name: text("name").notNull(),
    nameVi: text("name_vi").notNull(),
    /** Korean columns are optional: empty = the built-in translation (lib/customer-tours, lib/ko-content), else English */
    nameKo: text("name_ko"),
    duration: text("duration"),
    durationVi: text("duration_vi"),
    durationKo: text("duration_ko"),
    description: text("description"),
    descriptionVi: text("description_vi"),
    descriptionKo: text("description_ko"),
    image: text("image"),
    /** length in days: 1 = day tour, 3 = "3N2Đ". null = taken from the built-in itinerary (lib/customer-tours), else a day tour */
    days: smallint("days"),
    /** null = "personalized quote" */
    price: money("price"),
    active: boolean("active").notNull().default(true),
    featured: boolean("featured").notNull().default(false),
    /** also sold as a join-in daily tour ("tour ghép", shared with other guests) besides private car + guide — lib/tour-formats */
    joinTour: boolean("join_tour").notNull().default(false),
    /** hour-by-hour programme, included / not included, children prices, flyer images — see lib/tour-program */
    program: jsonb("program").$type<TourProgram>(),
    sortOrder: integer("sort_order").notNull().default(0),
    ...timestamps,
  },
  (t) => [index("services_type_idx").on(t.type, t.active)],
);

export const itineraryDays = pgTable(
  "itinerary_days",
  {
    id: serial("id").primaryKey(),
    serviceId: text("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "cascade" }),
    dayNumber: smallint("day_number").notNull(),
    title: text("title").notNull(),
    titleVi: text("title_vi").notNull(),
    titleKo: text("title_ko"),
    details: text("details").notNull(),
    detailsVi: text("details_vi").notNull(),
    detailsKo: text("details_ko"),
    image: text("image"),
  },
  (t) => [uniqueIndex("itinerary_service_day_uq").on(t.serviceId, t.dayNumber)],
);

export const pricing = pgTable("pricing", {
  id: id(),
  name: text("name").notNull(),
  serviceId: text("service_id").references(() => services.id, { onDelete: "set null" }),
  /** free-text route when not tied to a catalog service, e.g. "Da Nang → Hue" */
  route: text("route"),
  vehicleSeats: smallint("vehicle_seats"),
  amount: money("amount").notNull(),
  currency: currencyEnum("currency").notNull().default("VND"),
  notes: text("notes"),
  ...timestamps,
});

/* ---------- operations ---------- */
export const customers = pgTable(
  "customers",
  {
    id: id(),
    name: text("name").notNull(),
    contact: text("contact"),
    email: text("email"),
    phone: text("phone"),
    nationality: text("nationality"),
    language: text("language"),
    source: text("source"),
    notes: text("notes"),
    ...timestamps,
  },
  (t) => [index("customers_contact_idx").on(t.contact)],
);

export const bookings = pgTable(
  "bookings",
  {
    /** public reference shown to the guest, e.g. "DN-0E3C074BFC" */
    id: text("id").primaryKey(),
    serviceId: text("service_id").references(() => services.id, { onDelete: "set null" }),
    /** snapshot of the service name at booking time */
    serviceName: text("service_name").notNull(),
    customerId: text("customer_id").references(() => customers.id, { onDelete: "set null" }),
    customerName: text("customer_name").notNull(),
    contact: text("contact").notNull(),
    nationality: text("nationality"),
    travelDate: date("travel_date").notNull(),
    pickupTime: text("pickup_time"),
    guests: smallint("guests").notNull(),
    vehicleSeats: smallint("vehicle_seats").notNull(),
    pickup: text("pickup").notNull(),
    destination: text("destination"),
    notes: text("notes"),
    source: text("source").notNull().default("website"),
    status: bookingStatusEnum("status").notNull().default("new"),
    paymentStatus: paymentStatusEnum("payment_status").notNull().default("unpaid"),
    amount: money("amount").notNull().default(0),
    ...timestamps,
  },
  (t) => [
    index("bookings_date_idx").on(t.travelDate),
    index("bookings_status_idx").on(t.status),
    index("bookings_customer_idx").on(t.customerId),
  ],
);

export const payments = pgTable(
  "payments",
  {
    id: id(),
    bookingId: text("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" }),
    amount: money("amount").notNull(),
    currency: currencyEnum("currency").notNull().default("VND"),
    method: text("method"),
    paidAt: timestamp("paid_at", { withTimezone: true }).notNull().defaultNow(),
    note: text("note"),
    createdBy: text("created_by").references(() => users.id, { onDelete: "set null" }),
  },
  (t) => [index("payments_booking_idx").on(t.bookingId)],
);

export const expenses = pgTable(
  "expenses",
  {
    id: id(),
    name: text("name").notNull(),
    category: text("category"),
    bookingId: text("booking_id").references(() => bookings.id, { onDelete: "set null" }),
    amount: money("amount").notNull(),
    spentOn: date("spent_on").notNull().default(sql`CURRENT_DATE`),
    notes: text("notes"),
    ...timestamps,
  },
  (t) => [index("expenses_date_idx").on(t.spentOn), index("expenses_booking_idx").on(t.bookingId)],
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    entity: text("entity").notNull(),
    entityId: text("entity_id"),
    data: jsonb("data"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("audit_entity_idx").on(t.entity, t.entityId)],
);

/* ---------- media library & destination guides ---------- */
/** Raw image bytes. PGlite returns Uint8Array, postgres.js returns Buffer — both are Uint8Array. */
const bytea = customType<{ data: Uint8Array; driverData: Uint8Array }>({ dataType: () => "bytea" });

/**
 * Website photos live in the database, not in the code repository.
 * id = first 16 hex chars of the sha256 of the stored image, so a URL never changes meaning (cache forever)
 * and the same photo uploaded twice is stored once. Served by app/media/[id]/[file]/route.ts.
 */
export const media = pgTable("media", {
  id: text("id").primaryKey(),
  /** SEO file name used in the URL, e.g. "cau-vang-ba-na" → /media/{id}/cau-vang-ba-na.webp */
  slug: text("slug").notNull(),
  mime: text("mime").notNull().default("image/webp"),
  width: integer("width").notNull(),
  height: integer("height").notNull(),
  data: bytea("data").notNull(),
  /** ≤ 760px wide copy for cards, phones and srcset */
  thumb: bytea("thumb").notNull(),
  thumbWidth: integer("thumb_width").notNull(),
  thumbHeight: integer("thumb_height").notNull(),
  alt: text("alt"),
  altVi: text("alt_vi"),
  altKo: text("alt_ko"),
  /** photographer + licence for photos that need attribution (Wikimedia Commons, etc.) */
  credit: text("credit"),
  /** where it came from: original file name or URL */
  source: text("source"),
  /** Admin → Kho ảnh & video: lower-case labels used to find a photo fast, e.g. {"biển","hội an"} */
  tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Video files uploaded in the admin (vertical clips, a few MB each). Kept apart from the `videos` rows so
 * listing videos never reads the bytes. Served in ranges by app/media/[id]/[file]/route.ts as /media/{id}/{slug}.mp4.
 */
export const videoFiles = pgTable("video_files", {
  /** first 16 hex chars of the sha256 of the file */
  id: text("id").primaryKey(),
  mime: text("mime").notNull().default("video/mp4"),
  size: integer("size").notNull(),
  data: bytea("data").notNull(),
  /** shown in Admin → Kho ảnh & video (the original file name, editable) */
  name: text("name"),
  /** file name in the URL: /media/{id}/{slug}.mp4 */
  slug: text("slug"),
  /** same lower-case labels as media.tags */
  tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** The "Video" reel on the home page and /videos. One of src / youtube / facebook says where the clip plays from. */
export const videos = pgTable("videos", {
  id: id(),
  /** an .mp4: "/videos/x.mp4" (file in /public) or "/media/{id}/{slug}.mp4" (uploaded, in video_files) */
  src: text("src"),
  /** YouTube video / Short id */
  youtube: text("youtube"),
  /** full URL of a public Facebook video or reel */
  facebook: text("facebook"),
  /** cover picture: "/videos/x.jpg" or "/media/{id}/{slug}.webp" */
  poster: text("poster"),
  title: text("title").notNull(),
  titleVi: text("title_vi").notNull(),
  titleKo: text("title_ko"),
  place: text("place"),
  placeVi: text("place_vi"),
  placeKo: text("place_ko"),
  /** tour the "Book this" button opens */
  serviceId: text("service_id").references(() => services.id, { onDelete: "set null" }),
  active: boolean("active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  ...timestamps,
});

/**
 * The photo gallery (/gallery, and the guest photos on /about). `src` is "/images/gallery/g001.webp" (the first
 * set, files in /public) or "/media/{id}/{slug}.webp" (uploaded in Admin → Thư viện ảnh). Width, height and the
 * tiny blur are stored so the masonry grid is laid out before any picture arrives.
 */
export const galleryPhotos = pgTable(
  "gallery_photos",
  {
    id: serial("id").primaryKey(),
    src: text("src").notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    blur: text("blur"),
    /** places = scenery, guests = trips with our guests, car = private cars & transfers */
    category: text("category").notNull().default("places"),
    caption: text("caption"),
    captionVi: text("caption_vi"),
    captionKo: text("caption_ko"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("gallery_photos_src_uq").on(t.src)],
);

/**
 * Blog posts (/blog, /blog/{slug}). English and Vietnamese are required, Korean falls back to English.
 * `body` is plain text with a few marks (## heading, - list, **bold**, [text](link), ![caption](photo)) — see lib/post-body.
 */
export const posts = pgTable(
  "posts",
  {
    id: id(),
    /** URL part, e.g. "best-time-to-visit-da-nang" */
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    titleVi: text("title_vi").notNull(),
    titleKo: text("title_ko"),
    excerpt: text("excerpt"),
    excerptVi: text("excerpt_vi"),
    excerptKo: text("excerpt_ko"),
    body: text("body").notNull(),
    bodyVi: text("body_vi").notNull(),
    bodyKo: text("body_ko"),
    /** cover photo: "/media/{id}/{slug}.webp" or a file under /public/images */
    cover: text("cover"),
    /** photo album shown under the text, the same for every language: "/media/{id}/{slug}.webp" paths, in order */
    photos: jsonb("photos").$type<string[]>().notNull().default([]),
    /** a public Facebook post shown as it is on Facebook (embedded) under the text */
    fbUrl: text("fb_url"),
    published: boolean("published").notNull().default(false),
    /** shown date and list order; set the first time the post is published */
    publishedAt: timestamp("published_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [uniqueIndex("posts_slug_uq").on(t.slug), index("posts_published_idx").on(t.published, t.publishedAt)],
);

/** The four signature destinations (Đà Nẵng, Hội An, Huế, Quảng Bình): home showcase + /destinations/{id} story page. */
export const destinations = pgTable("destinations", {
  /** URL slug, e.g. "da-nang" */
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  nameVi: text("name_vi").notNull(),
  nameKo: text("name_ko"),
  tagline: text("tagline").notNull(),
  taglineVi: text("tagline_vi").notNull(),
  taglineKo: text("tagline_ko"),
  intro: text("intro").notNull(),
  introVi: text("intro_vi").notNull(),
  introKo: text("intro_ko"),
  /** e.g. "30 km · 45 min from Da Nang" */
  distance: text("distance"),
  distanceVi: text("distance_vi"),
  distanceKo: text("distance_ko"),
  /** the artistic poster (several landmarks in one picture) */
  artId: text("art_id").references(() => media.id, { onDelete: "set null" }),
  /** the poster already has the place name painted in: don't print the name over it */
  artHasTitle: boolean("art_has_title").notNull().default(false),
  /** portrait (9:16) version of the poster for phones: fills the home hero instead of the landscape poster */
  artMobileId: text("art_mobile_id").references(() => media.id, { onDelete: "set null" }),
  active: boolean("active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  updatedAt: timestamps.updatedAt,
});

/** The stops of a destination's scroll story, in order. */
export const destinationSpots = pgTable(
  "destination_spots",
  {
    id: serial("id").primaryKey(),
    destinationId: text("destination_id")
      .notNull()
      .references(() => destinations.id, { onDelete: "cascade" }),
    sortOrder: integer("sort_order").notNull().default(0),
    name: text("name").notNull(),
    nameVi: text("name_vi").notNull(),
    nameKo: text("name_ko"),
    /** short label above the name, e.g. "UNESCO · 1999" or "Best at sunset" */
    kicker: text("kicker"),
    kickerVi: text("kicker_vi"),
    kickerKo: text("kicker_ko"),
    body: text("body").notNull(),
    bodyVi: text("body_vi").notNull(),
    bodyKo: text("body_ko"),
    mediaId: text("media_id").references(() => media.id, { onDelete: "set null" }),
    updatedAt: timestamps.updatedAt,
  },
  (t) => [uniqueIndex("destination_spots_order_uq").on(t.destinationId, t.sortOrder)],
);

/* ---------- Blog Studio: customers → websites → articles (lib/blog, docs/blog-studio.md) ---------- */
/** A customer of the studio. Owns one or more websites. */
export const organizations = pgTable("organizations", {
  id: id(),
  name: text("name").notNull(),
  active: boolean("active").notNull().default(true),
  ...timestamps,
});

/** owner = manages every website and member of the customer; member = only the websites given in site_roles */
export const memberships = pgTable(
  "memberships",
  {
    id: serial("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role").$type<"owner" | "member">().notNull().default("member"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("memberships_org_user_uq").on(t.organizationId, t.userId), index("memberships_user_idx").on(t.userId)],
);

export const sites = pgTable(
  "sites",
  {
    id: id(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    /** https://example.com — canonical links; empty until known */
    baseUrl: text("base_url").notNull().default(""),
    /** where the website shows an article */
    articlePath: text("article_path").notNull().default("/blog/{slug}"),
    locale: text("locale").notNull().default("vi"),
    /** this very application: its /blog reads the studio directly, its content staff get access without a membership */
    isHome: boolean("is_home").notNull().default(false),
    categories: text("categories").array().notNull().default(sql`'{}'::text[]`),
    webhookUrl: text("webhook_url"),
    webhookSecret: text("webhook_secret"),
    active: boolean("active").notNull().default(true),
    ...timestamps,
  },
  (t) => [index("sites_org_idx").on(t.organizationId)],
);

export const siteRoles = pgTable(
  "site_roles",
  {
    id: serial("id").primaryKey(),
    siteId: text("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role").$type<"writer" | "publisher">().notNull(),
  },
  (t) => [uniqueIndex("site_roles_site_user_uq").on(t.siteId, t.userId), index("site_roles_user_idx").on(t.userId)],
);

export const brandSettings = pgTable("brand_settings", {
  siteId: text("site_id")
    .primaryKey()
    .references(() => sites.id, { onDelete: "cascade" }),
  settings: jsonb("settings").$type<BrandSettings>().notNull(),
  updatedAt: timestamps.updatedAt,
});

/** Photos of one website. The bytes live in the storage adapter (lib/blog/storage), never in this row. */
export const mediaAssets = pgTable(
  "media_assets",
  {
    id: id(),
    siteId: text("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    /** "local" | "s3" | "library" (a photo of the site's own table `media`; key = media.id) */
    storage: text("storage").notNull(),
    storageKey: text("storage_key").notNull(),
    filename: text("filename").notNull(),
    mime: text("mime").notNull().default("image/webp"),
    size: integer("size").notNull().default(0),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    smWidth: integer("sm_width").notNull(),
    alt: text("alt").notNull().default(""),
    /** true only while a published article uses the photo: anyone may then load it */
    isPublic: boolean("is_public").notNull().default(false),
    createdBy: text("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("media_assets_site_key_uq").on(t.siteId, t.storage, t.storageKey)],
);

/** The working copy. What the public sees is the revision `publishedRevisionId`, untouched by later edits. */
export const articles = pgTable(
  "articles",
  {
    id: id(),
    siteId: text("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    title: text("title").notNull().default(""),
    /** language it is written in; a translation is an article of its own (address, SEO, history) that names its original */
    locale: text("locale").notNull().default("vi"),
    translationOf: text("translation_of").references((): AnyPgColumn => articles.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    /** false = the address follows the title until the first publish */
    slugCustom: boolean("slug_custom").notNull().default(false),
    excerpt: text("excerpt").notNull().default(""),
    coverAssetId: text("cover_asset_id").references(() => mediaAssets.id, { onDelete: "set null" }),
    contentJson: jsonb("content_json").$type<DocNode>().notNull(),
    schemaVersion: integer("schema_version").notNull().default(1),
    category: text("category").notNull().default(""),
    tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
    author: text("author").notNull().default(""),
    seo: jsonb("seo").$type<ArticleSeo>().notNull().default({}),
    status: text("status").$type<"draft" | "pending" | "published" | "archived">().notNull().default("draft"),
    /** +1 on every change; a save must name the version it was based on (optimistic lock) */
    version: integer("version").notNull().default(1),
    publishedRevisionId: text("published_revision_id"),
    publishedVersion: integer("published_version"),
    publishedSlug: text("published_slug"),
    firstPublishedAt: timestamp("first_published_at", { withTimezone: true }),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    /** made from an old-style post (table posts), which is taken offline when this article is published */
    legacyPostId: text("legacy_post_id"),
    createdBy: text("created_by").references(() => users.id, { onDelete: "set null" }),
    updatedBy: text("updated_by").references(() => users.id, { onDelete: "set null" }),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("articles_site_slug_uq").on(t.siteId, t.slug),
    uniqueIndex("articles_site_published_slug_uq").on(t.siteId, t.publishedSlug),
    uniqueIndex("articles_translation_uq").on(t.translationOf, t.locale),
    index("articles_site_status_idx").on(t.siteId, t.status),
  ],
);

export const articleRevisions = pgTable(
  "article_revisions",
  {
    id: id(),
    articleId: text("article_id")
      .notNull()
      .references(() => articles.id, { onDelete: "cascade" }),
    version: integer("version").notNull(),
    kind: text("kind").$type<"auto" | "manual" | "submit" | "publish" | "restore" | "conflict">().notNull(),
    data: jsonb("data").$type<ArticleData>().notNull(),
    createdBy: text("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("article_revisions_article_idx").on(t.articleId, t.createdAt)],
);

/** Old public addresses → the article's current one. */
export const articleRedirects = pgTable(
  "article_redirects",
  {
    id: serial("id").primaryKey(),
    siteId: text("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    fromSlug: text("from_slug").notNull(),
    articleId: text("article_id")
      .notNull()
      .references(() => articles.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("article_redirects_site_slug_uq").on(t.siteId, t.fromSlug)],
);

/** Layouts saved by a website's team; the built-in ones are code (lib/blog/templates). */
export const articleTemplates = pgTable(
  "article_templates",
  {
    id: id(),
    siteId: text("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    contentJson: jsonb("content_json").$type<DocNode>().notNull(),
    createdBy: text("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("article_templates_site_idx").on(t.siteId)],
);

/** API keys of a website. Only the sha256 is stored; the key itself is shown once. */
export const siteCredentials = pgTable(
  "site_credentials",
  {
    id: id(),
    siteId: text("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    prefix: text("prefix").notNull(),
    hash: text("hash").notNull().unique(),
    scopes: text("scopes").array().notNull(),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdBy: text("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("site_credentials_site_idx").on(t.siteId)],
);

export const aiUsage = pgTable(
  "ai_usage",
  {
    id: serial("id").primaryKey(),
    siteId: text("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
    task: text("task").notNull(),
    provider: text("provider").notNull(),
    model: text("model").notNull(),
    status: text("status").notNull(),
    inputTokens: integer("input_tokens").notNull().default(0),
    outputTokens: integer("output_tokens").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("ai_usage_site_idx").on(t.siteId, t.createdAt)],
);

/** One row per event sent to a website. id = the event id the receiver uses to ignore repeats. */
export const webhookDeliveries = pgTable(
  "webhook_deliveries",
  {
    id: id(),
    siteId: text("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    event: text("event").notNull(),
    payload: jsonb("payload").notNull(),
    status: text("status").$type<"pending" | "delivered" | "failed">().notNull().default("pending"),
    attempts: integer("attempts").notNull().default(0),
    lastError: text("last_error"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    deliveredAt: timestamp("delivered_at", { withTimezone: true }),
  },
  (t) => [index("webhook_deliveries_site_idx").on(t.siteId, t.createdAt)],
);

/* ---------- relations (for db.query.* with joins) ---------- */
export const destinationsRelations = relations(destinations, ({ one, many }) => ({
  art: one(media, { fields: [destinations.artId], references: [media.id] }),
  spots: many(destinationSpots),
}));
export const destinationSpotsRelations = relations(destinationSpots, ({ one }) => ({
  destination: one(destinations, { fields: [destinationSpots.destinationId], references: [destinations.id] }),
  media: one(media, { fields: [destinationSpots.mediaId], references: [media.id] }),
}));
export const servicesRelations = relations(services, ({ many }) => ({
  itinerary: many(itineraryDays),
  bookings: many(bookings),
}));
export const itineraryRelations = relations(itineraryDays, ({ one }) => ({
  service: one(services, { fields: [itineraryDays.serviceId], references: [services.id] }),
}));
export const bookingsRelations = relations(bookings, ({ one, many }) => ({
  service: one(services, { fields: [bookings.serviceId], references: [services.id] }),
  customer: one(customers, { fields: [bookings.customerId], references: [customers.id] }),
  payments: many(payments),
  expenses: many(expenses),
}));
export const customersRelations = relations(customers, ({ many }) => ({ bookings: many(bookings) }));
export const paymentsRelations = relations(payments, ({ one }) => ({
  booking: one(bookings, { fields: [payments.bookingId], references: [bookings.id] }),
}));
export const expensesRelations = relations(expenses, ({ one }) => ({
  booking: one(bookings, { fields: [expenses.bookingId], references: [bookings.id] }),
}));
export const usersRelations = relations(users, ({ many }) => ({ sessions: many(sessions) }));
export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, { fields: [sessions.userId], references: [users.id] }),
}));
