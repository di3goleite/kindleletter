import {
  boolean,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  vector,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name"),
  locale: text("locale").notNull().default("en"),
  timezone: text("timezone").notNull().default("America/Bahia"),
  kindleEmail: text("kindle_email"),
  kindleStore: text("kindle_store").notNull().default("com.br"),
  deviceType: text("device_type").notNull().default("kindle"),
  layoutPreset: text("layout_preset").notNull().default("standard"),
  koboEmail: text("kobo_email"),
  koboChannel: text("kobo_channel").notNull().default("email"),
  opdsToken: text("opds_token"),
  onboardingStep: text("onboarding_step").notNull().default("interests"),
  onboardedAt: timestamp("onboarded_at", { withTimezone: true }),
  deliveryHour: integer("delivery_hour").notNull().default(6),
  deliveryMinute: integer("delivery_minute").notNull().default(0),
  cadence: text("cadence").notNull().default("daily"),
  weeklyDay: integer("weekly_day").notNull().default(1),
  readingMinutes: integer("reading_minutes").notNull().default(30),
  language: text("language").notNull().default("both"),
  plan: text("plan").notNull().default("free"),
  topics: jsonb("topics").$type<string[]>().notNull().default([]),
  freeText: text("free_text").notNull().default(""),
  topicWeights: jsonb("topic_weights").$type<Record<string, number>>().notNull().default({}),
  sourceWeights: jsonb("source_weights").$type<Record<string, number>>().notNull().default({}),
  lastSentOn: text("last_sent_on"),
  editionCount: integer("edition_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const magicLinks = pgTable("magic_links", {
  id: text("id").primaryKey(),
  email: text("email").notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sources = pgTable("sources", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  title: text("title").notNull(),
  url: text("url").notNull(),
  feedUrl: text("feed_url"),
  kind: text("kind").notNull().default("rss"),
  enabled: boolean("enabled").notNull().default(true),
  blocked: boolean("blocked").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const savedItems = pgTable("saved_items", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  url: text("url").notNull(),
  title: text("title"),
  note: text("note"),
  consumedEditionId: text("consumed_edition_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const articles = pgTable(
  "articles",
  {
    id: text("id").primaryKey(),
    url: text("url").notNull(),
    title: text("title").notNull(),
    source: text("source").notNull(),
    author: text("author"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    html: text("html"),
    text: text("text").notNull().default(""),
    summary: text("summary"),
    takeaways: jsonb("takeaways").$type<string[]>().notNull().default([]),
    why: text("why"),
    imageUrl: text("image_url"),
    wordCount: integer("word_count").notNull().default(0),
    language: text("language"),
    embedding: vector("embedding", { dimensions: 128 }),
    fetchedAt: timestamp("fetched_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("articles_url_idx").on(table.url)],
);

export const editions = pgTable("editions", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  editionNumber: integer("edition_number").notNull(),
  dateKey: text("date_key").notNull(),
  title: text("title").notNull(),
  status: text("status").notNull().default("ready"),
  epubKey: text("epub_key"),
  layoutPreset: text("layout_preset").notNull().default("standard"),
  readingMinutes: integer("reading_minutes").notNull().default(0),
  previewHtml: text("preview_html"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  sendStatus: text("send_status").notNull().default("pending"),
  sendError: text("send_error"),
});

export const editionArticles = pgTable("edition_articles", {
  id: text("id").primaryKey(),
  editionId: text("edition_id").notNull(),
  userId: text("user_id").notNull(),
  articleId: text("article_id").notNull(),
  position: integer("position").notNull(),
  section: text("section").notNull(),
  why: text("why").notNull(),
  fullText: boolean("full_text").notNull().default(false),
  feedback: text("feedback"),
});

export const deliveries = pgTable("deliveries", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  editionId: text("edition_id").notNull(),
  toAddress: text("to_address").notNull(),
  fromAddress: text("from_address").notNull(),
  channel: text("channel").notNull().default("kindle_email"),
  format: text("format").notNull().default("epub"),
  status: text("status").notNull().default("queued"),
  providerId: text("provider_id"),
  error: text("error"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const deviceTargets = pgTable("device_targets", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  deviceType: text("device_type").notNull(),
  label: text("label"),
  email: text("email"),
  channel: text("channel").notNull().default("email"),
  enabled: boolean("enabled").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const cloudAccounts = pgTable(
  "cloud_accounts",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull(),
    provider: text("provider").notNull(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    folderPath: text("folder_path"),
    mock: boolean("mock").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("cloud_accounts_user_provider").on(table.userId, table.provider)],
);

export const feedbackEvents = pgTable("feedback_events", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  editionId: text("edition_id"),
  articleId: text("article_id"),
  url: text("url"),
  vote: text("vote").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const emailEvents = pgTable("email_events", {
  id: text("id").primaryKey(),
  userId: text("user_id"),
  kind: text("kind").notNull(),
  payload: jsonb("payload").$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const jobs = pgTable("jobs", {
  id: text("id").primaryKey(),
  type: text("type").notNull(),
  payload: jsonb("payload").$type<Record<string, unknown>>().notNull().default({}),
  runAt: timestamp("run_at", { withTimezone: true }).notNull().defaultNow(),
  status: text("status").notNull().default("queued"),
  attempts: integer("attempts").notNull().default(0),
  lastError: text("last_error"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sentUrls = pgTable(
  "sent_urls",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull(),
    url: text("url").notNull(),
    sentAt: timestamp("sent_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("sent_urls_user_url").on(table.userId, table.url)],
);

export const appSecrets = pgTable("app_secrets", {
  name: text("name").primaryKey(),
  value: text("value").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const epubFiles = pgTable("epub_files", {
  key: text("key").primaryKey(),
  bytes: text("bytes").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const weatherCache = pgTable("weather_cache", {
  id: text("id").primaryKey(),
  timezone: text("timezone").notNull(),
  summary: text("summary").notNull(),
  fetchedAt: timestamp("fetched_at", { withTimezone: true }).notNull().defaultNow(),
});

export type User = typeof users.$inferSelect;
export type DeviceTarget = typeof deviceTargets.$inferSelect;
export type CloudAccount = typeof cloudAccounts.$inferSelect;
export type Edition = typeof editions.$inferSelect;
