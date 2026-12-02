import type { AdapterAccountType } from "next-auth/adapters";
import type { JSONContent } from "@tiptap/react";
import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  boolean,
  customType,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";
import type { AuthorPageData } from "../../lib/author-site/page-data";
import { documentStatuses } from "../../lib/documents/status";
import { tastingAudiences } from "../../lib/tasting/audience";
import { tastingCirculationStatuses } from "../../lib/tasting/circulation";
import { shopChannelKinds } from "../../lib/shop/channels";
import type { DocumentWorkspace } from "../../lib/documents/workspace";
import type { AuthorPanelSectionState } from "../../lib/dashboard/author-panel-sections";
import type { DashboardNavSections } from "../../lib/dashboard/nav-sections";
import type { EditorPreferences } from "../../lib/editor-preferences";
import type { ManuscriptStructure } from "../../lib/manuscript/types";
import type { PlotSnapshot } from "../../lib/plot/types";

export const users = pgTable("users", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name"),
  username: varchar("username", { length: 30 }).notNull().unique(),
  email: text("email").unique(),
  emailVerified: timestamp("emailVerified", { mode: "date" }),
  image: text("image"),
  subscriberAuthors: boolean("subscriberAuthors").notNull().default(false),
});

export const accounts = pgTable(
  "accounts",
  {
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").$type<AdapterAccountType>().notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("providerAccountId").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (account) => [
    primaryKey({
      columns: [account.provider, account.providerAccountId],
    }),
  ],
);

export const sessions = pgTable("sessions", {
  sessionToken: text("sessionToken").primaryKey(),
  userId: text("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date" }).notNull(),
});

export const verificationTokens = pgTable(
  "verificationTokens",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", { mode: "date" }).notNull(),
  },
  (verificationToken) => [
    primaryKey({
      columns: [verificationToken.identifier, verificationToken.token],
    }),
  ],
);

export const primaryRoles = ["reader", "author"] as const;
export const proseStyles = [
  "fast_paced",
  "dense_reflective",
  "experimental",
] as const;

export type PrimaryRole = (typeof primaryRoles)[number];
export type ProseStyle = (typeof proseStyles)[number];

export const userPreferences = pgTable("userPreferences", {
  userId: text("userId")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  primaryRole: varchar("primaryRole", {
    length: 32,
    enum: primaryRoles,
  }).notNull(),
  favoriteGenres: text("favoriteGenres")
    .array()
    .notNull()
    .default(sql`'{}'`),
  proseStyle: varchar("proseStyle", {
    length: 64,
    enum: proseStyles,
  }).notNull(),
  favoriteAuthors: text("favoriteAuthors")
    .array()
    .notNull()
    .default(sql`'{}'`),
  onboardingCompleted: boolean("onboardingCompleted").notNull().default(true),
  editor: jsonb("editor").$type<EditorPreferences>(),
  authorPanelSeenAt: timestamp("authorPanelSeenAt", { mode: "date" }),
  authorPanelSections: jsonb("authorPanelSections").$type<AuthorPanelSectionState>(),
  dashboardNavSections: jsonb("dashboardNavSections").$type<DashboardNavSections>(),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
});

const bytea = customType<{ data: Uint8Array; driverData: unknown }>({
  dataType() {
    return "bytea";
  },
  toDriver(value) {
    return Buffer.from(value);
  },
  fromDriver(value) {
    if (value instanceof Uint8Array) return value;
    if (Buffer.isBuffer(value)) return Uint8Array.from(value);
    if (typeof value === "string") {
      const hex = value.startsWith("\\x") ? value.slice(2) : value;
      return Uint8Array.from(Buffer.from(hex, "hex"));
    }
    if (
      value &&
      typeof value === "object" &&
      "data" in value &&
      Array.isArray((value as { data: unknown }).data)
    ) {
      return Uint8Array.from((value as { data: number[] }).data);
    }
    return Uint8Array.from(Buffer.from(value as ArrayBuffer));
  },
});

export const userAvatars = pgTable("userAvatars", {
  userId: text("userId")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  bytes: bytea("bytes").notNull(),
  mime: varchar("mime", { length: 16 }).notNull(),
  updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
});

export const documents = pgTable(
  "documents",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    status: varchar("status", {
      length: 32,
      enum: documentStatuses,
    })
      .notNull()
      .default("mesa_de_trabalho"),
    structure: jsonb("structure").$type<ManuscriptStructure>().notNull(),
    plot: jsonb("plot").$type<PlotSnapshot>(),
    workspace: jsonb("workspace").$type<DocumentWorkspace>(),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    index("documents_userId_idx").on(table.userId),
    index("documents_userId_updatedAt_idx").on(table.userId, table.updatedAt),
  ],
);

export const notes = pgTable(
  "notes",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    body: text("body").notNull(),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    index("notes_userId_updatedAt_idx").on(table.userId, table.updatedAt),
  ],
);

export const chapters = pgTable(
  "chapters",
  {
    id: text("id").primaryKey(),
    manuscriptId: text("manuscriptId")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    content: jsonb("content").$type<JSONContent>().notNull(),
    updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [index("chapters_manuscriptId_idx").on(table.manuscriptId)],
);

export const tastingChapters = pgTable(
  "tastingChapters",
  {
    chapterId: text("chapterId")
      .primaryKey()
      .references(() => chapters.id, { onDelete: "cascade" }),
    manuscriptId: text("manuscriptId")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    authorId: text("authorId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    bookTitle: text("bookTitle").notNull(),
    chapterTitle: text("chapterTitle").notNull(),
    authorName: text("authorName").notNull(),
    content: jsonb("content").$type<JSONContent>().notNull(),
    excerpt: text("excerpt").notNull(),
    synopsis: text("synopsis").notNull().default(""),
    wordCount: integer("wordCount").notNull(),
    truncated: boolean("truncated").notNull().default(false),
    audience: varchar("audience", {
      length: 16,
      enum: tastingAudiences,
    })
      .notNull()
      .default("public"),
    status: varchar("status", {
      length: 16,
      enum: tastingCirculationStatuses,
    })
      .notNull()
      .default("active"),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    index("tastingChapters_manuscriptId_idx").on(table.manuscriptId),
    index("tastingChapters_updatedAt_idx").on(table.updatedAt),
    index("tastingChapters_status_updatedAt_idx").on(table.status, table.updatedAt),
    index("tastingChapters_authorId_status_updatedAt_idx").on(
      table.authorId,
      table.status,
      table.updatedAt,
    ),
    index("tastingChapters_audience_status_idx").on(table.audience, table.status),
  ],
);

export const tastingBetaGrants = pgTable(
  "tastingBetaGrants",
  {
    chapterId: text("chapterId")
      .notNull()
      .references(() => tastingChapters.chapterId, { onDelete: "cascade" }),
    readerId: text("readerId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.chapterId, table.readerId] }),
    index("tastingBetaGrants_readerId_idx").on(table.readerId),
  ],
);

export const librarySaves = pgTable(
  "librarySaves",
  {
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    chapterId: text("chapterId")
      .notNull()
      .references(() => tastingChapters.chapterId, { onDelete: "cascade" }),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.chapterId] }),
    index("librarySaves_userId_idx").on(table.userId),
    index("librarySaves_chapterId_idx").on(table.chapterId),
  ],
);

export const tastingViews = pgTable(
  "tastingViews",
  {
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    chapterId: text("chapterId")
      .notNull()
      .references(() => tastingChapters.chapterId, { onDelete: "cascade" }),
    count: integer("count").notNull().default(1),
    lastViewedAt: timestamp("lastViewedAt", { mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.chapterId] }),
    index("tastingViews_chapterId_idx").on(table.chapterId),
  ],
);

export const tastingComments = pgTable(
  "tastingComments",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    chapterId: text("chapterId")
      .notNull()
      .references(() => tastingChapters.chapterId, { onDelete: "cascade" }),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    quote: text("quote"),
    paragraphIndex: integer("paragraphIndex"),
    startOffset: integer("startOffset"),
    endOffset: integer("endOffset"),
    featuredOnSite: boolean("featuredOnSite").notNull().default(false),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    index("tastingComments_chapterId_idx").on(table.chapterId),
    index("tastingComments_createdAt_idx").on(table.createdAt),
  ],
);

export const betaFeedbackDismissals = pgTable(
  "betaFeedbackDismissals",
  {
    commentId: text("commentId")
      .primaryKey()
      .references(() => tastingComments.id, { onDelete: "cascade" }),
    authorId: text("authorId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [index("betaFeedbackDismissals_authorId_idx").on(table.authorId)],
);

export const tastingRatings = pgTable(
  "tastingRatings",
  {
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    chapterId: text("chapterId")
      .notNull()
      .references(() => tastingChapters.chapterId, { onDelete: "cascade" }),
    score: integer("score").notNull(),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.chapterId] }),
    index("tastingRatings_chapterId_idx").on(table.chapterId),
  ],
);

export const tastingShares = pgTable(
  "tastingShares",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    chapterId: text("chapterId")
      .notNull()
      .references(() => tastingChapters.chapterId, { onDelete: "cascade" }),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    index("tastingShares_chapterId_idx").on(table.chapterId),
    index("tastingShares_userId_idx").on(table.userId),
  ],
);

export const dailyWords = pgTable(
  "dailyWords",
  {
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    date: date("date", { mode: "string" }).notNull(),
    words: integer("words").notNull().default(0),
  },
  (table) => [primaryKey({ columns: [table.userId, table.date] })],
);

export const authorCommunities = pgTable("authorCommunities", {
  userId: text("userId")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 80 }).notNull(),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
  updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
});

export const authorClubs = pgTable("authorClubs", {
  userId: text("userId")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 80 }).notNull(),
  caption: varchar("caption", { length: 160 }).notNull().default(""),
  hasCover: boolean("hasCover").notNull().default(false),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
  updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
});

export const authorClubCovers = pgTable("authorClubCovers", {
  userId: text("userId")
    .primaryKey()
    .references(() => authorClubs.userId, { onDelete: "cascade" }),
  bytes: bytea("bytes").notNull(),
  mime: varchar("mime", { length: 32 }).notNull(),
  updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
});

export const clubPosts = pgTable(
  "clubPosts",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    authorId: text("authorId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    hasCover: boolean("hasCover").notNull().default(false),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    index("clubPosts_authorId_createdAt_idx").on(table.authorId, table.createdAt),
    index("clubPosts_createdAt_idx").on(table.createdAt),
  ],
);

export const clubPostCovers = pgTable("clubPostCovers", {
  postId: text("postId")
    .primaryKey()
    .references(() => clubPosts.id, { onDelete: "cascade" }),
  bytes: bytea("bytes").notNull(),
  mime: varchar("mime", { length: 16 }).notNull(),
  updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
});

export const betaReaderInviteStatuses = ["pending", "accepted", "declined", "cancelled"] as const;
export type BetaReaderInviteStatus = (typeof betaReaderInviteStatuses)[number];

export const betaReaderInviteOrigins = ["invite", "request"] as const;
export type BetaReaderInviteOrigin = (typeof betaReaderInviteOrigins)[number];

export const betaReaderInvites = pgTable(
  "betaReaderInvites",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    authorId: text("authorId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    readerId: text("readerId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    status: varchar("status", {
      length: 16,
      enum: betaReaderInviteStatuses,
    })
      .notNull()
      .default("pending"),
    origin: varchar("origin", {
      length: 16,
      enum: betaReaderInviteOrigins,
    })
      .notNull()
      .default("invite"),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
    respondedAt: timestamp("respondedAt", { mode: "date" }),
  },
  (table) => [
    uniqueIndex("betaReaderInvites_author_reader_idx").on(table.authorId, table.readerId),
    index("betaReaderInvites_readerId_idx").on(table.readerId),
  ],
);

export const clubFollows = pgTable(
  "clubFollows",
  {
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    authorId: text("authorId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.authorId] }),
    index("clubFollows_authorId_idx").on(table.authorId),
  ],
);

export const clubComments = pgTable(
  "clubComments",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    postId: text("postId")
      .notNull()
      .references(() => clubPosts.id, { onDelete: "cascade" }),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    parentId: text("parentId").references((): AnyPgColumn => clubComments.id, {
      onDelete: "cascade",
    }),
    body: text("body").notNull(),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    index("clubComments_postId_createdAt_idx").on(table.postId, table.createdAt),
    index("clubComments_parentId_idx").on(table.parentId),
  ],
);

export const clubCommentLikes = pgTable("clubCommentLikes", {
  commentId: text("commentId")
    .primaryKey()
    .references(() => clubComments.id, { onDelete: "cascade" }),
  authorId: text("authorId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
});

export const clubPostLikes = pgTable(
  "clubPostLikes",
  {
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    postId: text("postId")
      .notNull()
      .references(() => clubPosts.id, { onDelete: "cascade" }),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.postId] }),
    index("clubPostLikes_postId_idx").on(table.postId),
  ],
);

export const clubPostShares = pgTable(
  "clubPostShares",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    postId: text("postId")
      .notNull()
      .references(() => clubPosts.id, { onDelete: "cascade" }),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    index("clubPostShares_postId_idx").on(table.postId),
    index("clubPostShares_userId_idx").on(table.userId),
  ],
);

export const authorSites = pgTable(
  "authorSites",
  {
    userId: text("userId")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    slug: varchar("slug", { length: 80 }).notNull(),
    pageData: jsonb("pageData").$type<AuthorPageData>().notNull(),
    publishedAt: timestamp("publishedAt", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("authorSites_slug_idx").on(table.slug)],
);

export const authorShopBooks = pgTable(
  "authorShopBooks",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    subtitle: text("subtitle"),
    synopsis: text("synopsis").notNull().default(""),
    pageCount: integer("pageCount"),
    isbn: varchar("isbn", { length: 17 }),
    priceCents: integer("priceCents"),
    hasCover: boolean("hasCover").notNull().default(false),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    index("authorShopBooks_userId_updatedAt_idx").on(table.userId, table.updatedAt),
    index("authorShopBooks_updatedAt_idx").on(table.updatedAt),
  ],
);

export const authorShopCovers = pgTable("authorShopCovers", {
  bookId: text("bookId")
    .primaryKey()
    .references(() => authorShopBooks.id, { onDelete: "cascade" }),
  bytes: bytea("bytes").notNull(),
  mime: varchar("mime", { length: 32 }).notNull(),
  updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
});

export const authorShopChannels = pgTable(
  "authorShopChannels",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    bookId: text("bookId")
      .notNull()
      .references(() => authorShopBooks.id, { onDelete: "cascade" }),
    kind: varchar("kind", { length: 32, enum: shopChannelKinds }).notNull(),
    url: text("url"),
    whatsapp: varchar("whatsapp", { length: 16 }),
    priceCents: integer("priceCents"),
    position: integer("position").notNull().default(0),
  },
  (table) => [
    uniqueIndex("authorShopChannels_bookId_kind_idx").on(table.bookId, table.kind),
  ],
);

export const communityMemberRoles = ["owner", "moderator", "member"] as const;
export type CommunityMemberRole = (typeof communityMemberRoles)[number];

export const communities = pgTable(
  "communities",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    name: varchar("name", { length: 80 }).notNull(),
    slug: varchar("slug", { length: 80 }).notNull(),
    description: text("description").notNull().default(""),
    coverImage: text("coverImage"),
    avatarImage: text("avatarImage"),
    creatorId: text("creatorId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("communities_slug_idx").on(table.slug),
    index("communities_createdAt_idx").on(table.createdAt),
  ],
);

export const communityCovers = pgTable("communityCovers", {
  communityId: text("communityId")
    .primaryKey()
    .references(() => communities.id, { onDelete: "cascade" }),
  bytes: bytea("bytes").notNull(),
  mime: varchar("mime", { length: 32 }).notNull(),
  updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
});

export const communityAvatars = pgTable("communityAvatars", {
  communityId: text("communityId")
    .primaryKey()
    .references(() => communities.id, { onDelete: "cascade" }),
  bytes: bytea("bytes").notNull(),
  mime: varchar("mime", { length: 32 }).notNull(),
  updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
});

export const communityMembers = pgTable(
  "communityMembers",
  {
    communityId: text("communityId")
      .notNull()
      .references(() => communities.id, { onDelete: "cascade" }),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: varchar("role", {
      length: 16,
      enum: communityMemberRoles,
    })
      .notNull()
      .default("member"),
    joinedAt: timestamp("joinedAt", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.communityId, table.userId] }),
    index("communityMembers_userId_idx").on(table.userId),
  ],
);

export const communityTopics = pgTable(
  "communityTopics",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    communityId: text("communityId")
      .notNull()
      .references(() => communities.id, { onDelete: "cascade" }),
    authorId: text("authorId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 160 }).notNull(),
    content: text("content").notNull(),
    isPinned: boolean("isPinned").notNull().default(false),
    isLocked: boolean("isLocked").notNull().default(false),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    index("communityTopics_communityId_idx").on(table.communityId),
    index("communityTopics_communityId_pinned_updated_idx").on(
      table.communityId,
      table.isPinned,
      table.updatedAt,
    ),
  ],
);

export const communityReplies = pgTable(
  "communityReplies",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    topicId: text("topicId")
      .notNull()
      .references(() => communityTopics.id, { onDelete: "cascade" }),
    authorId: text("authorId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    parentId: text("parentId").references((): AnyPgColumn => communityReplies.id, {
      onDelete: "cascade",
    }),
    content: text("content").notNull(),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    index("communityReplies_topicId_idx").on(table.topicId),
    index("communityReplies_topicId_createdAt_idx").on(
      table.topicId,
      table.createdAt,
    ),
    index("communityReplies_parentId_idx").on(table.parentId),
  ],
);

export const communityReplyGifs = pgTable("communityReplyGifs", {
  replyId: text("replyId")
    .primaryKey()
    .references(() => communityReplies.id, { onDelete: "cascade" }),
  bytes: bytea("bytes").notNull(),
  mime: varchar("mime", { length: 32 }).notNull(),
  updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
});

export const communityReplyLikes = pgTable(
  "communityReplyLikes",
  {
    replyId: text("replyId")
      .notNull()
      .references(() => communityReplies.id, { onDelete: "cascade" }),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.replyId, table.userId] }),
    index("communityReplyLikes_userId_idx").on(table.userId),
  ],
);

export const communityTopicReads = pgTable(
  "communityTopicReads",
  {
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    topicId: text("topicId")
      .notNull()
      .references(() => communityTopics.id, { onDelete: "cascade" }),
    seenAt: timestamp("seenAt", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.topicId] }),
    index("communityTopicReads_topicId_idx").on(table.topicId),
  ],
);

export const communityCategories = pgTable(
  "communityCategories",
  {
    id: text("id").primaryKey(),
    label: varchar("label", { length: 60 }).notNull(),
    labelKey: varchar("labelKey", { length: 80 }).notNull(),
    group: varchar("group", { length: 40 }).notNull(),
    sort: integer("sort").notNull().default(1000),
    createdBy: text("createdBy").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("communityCategories_labelKey_idx").on(table.labelKey)],
);

export const communityCategoryLinks = pgTable(
  "communityCategoryLinks",
  {
    communityId: text("communityId")
      .notNull()
      .references(() => communities.id, { onDelete: "cascade" }),
    categoryId: text("categoryId")
      .notNull()
      .references(() => communityCategories.id, { onDelete: "cascade" }),
    position: integer("position").notNull().default(0),
  },
  (table) => [
    primaryKey({ columns: [table.communityId, table.categoryId] }),
    index("communityCategoryLinks_categoryId_idx").on(table.categoryId),
  ],
);

export const reviewClubFollowRoles = ["owner", "follower"] as const;
export type ReviewClubFollowRole = (typeof reviewClubFollowRoles)[number];

export const reviewClubs = pgTable(
  "reviewClubs",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    name: varchar("name", { length: 80 }).notNull(),
    slug: varchar("slug", { length: 80 }).notNull(),
    description: text("description").notNull().default(""),
    coverImage: text("coverImage"),
    avatarImage: text("avatarImage"),
    creatorId: text("creatorId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("reviewClubs_slug_idx").on(table.slug),
    index("reviewClubs_creatorId_idx").on(table.creatorId),
    index("reviewClubs_createdAt_idx").on(table.createdAt),
  ],
);

export const reviewClubCovers = pgTable("reviewClubCovers", {
  clubId: text("clubId")
    .primaryKey()
    .references(() => reviewClubs.id, { onDelete: "cascade" }),
  bytes: bytea("bytes").notNull(),
  mime: varchar("mime", { length: 32 }).notNull(),
  updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
});

export const reviewClubAvatars = pgTable("reviewClubAvatars", {
  clubId: text("clubId")
    .primaryKey()
    .references(() => reviewClubs.id, { onDelete: "cascade" }),
  bytes: bytea("bytes").notNull(),
  mime: varchar("mime", { length: 32 }).notNull(),
  updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
});

export const reviewClubFollows = pgTable(
  "reviewClubFollows",
  {
    clubId: text("clubId")
      .notNull()
      .references(() => reviewClubs.id, { onDelete: "cascade" }),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: varchar("role", {
      length: 16,
      enum: reviewClubFollowRoles,
    })
      .notNull()
      .default("follower"),
    followedAt: timestamp("followedAt", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.clubId, table.userId] }),
    index("reviewClubFollows_userId_idx").on(table.userId),
  ],
);

export const reviewClubReviews = pgTable(
  "reviewClubReviews",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    clubId: text("clubId")
      .notNull()
      .references(() => reviewClubs.id, { onDelete: "cascade" }),
    authorId: text("authorId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 160 }).notNull(),
    content: text("content").notNull(),
    coverImage: text("coverImage"),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    index("reviewClubReviews_clubId_createdAt_idx").on(table.clubId, table.createdAt),
    index("reviewClubReviews_authorId_idx").on(table.authorId),
  ],
);

export const reviewClubReviewCovers = pgTable("reviewClubReviewCovers", {
  reviewId: text("reviewId")
    .primaryKey()
    .references(() => reviewClubReviews.id, { onDelete: "cascade" }),
  bytes: bytea("bytes").notNull(),
  mime: varchar("mime", { length: 32 }).notNull(),
  updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
});

export const reviewClubReviewLoves = pgTable(
  "reviewClubReviewLoves",
  {
    reviewId: text("reviewId")
      .notNull()
      .references(() => reviewClubReviews.id, { onDelete: "cascade" }),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.reviewId, table.userId] }),
    index("reviewClubReviewLoves_userId_idx").on(table.userId),
  ],
);

export const reviewClubComments = pgTable(
  "reviewClubComments",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    reviewId: text("reviewId")
      .notNull()
      .references(() => reviewClubReviews.id, { onDelete: "cascade" }),
    authorId: text("authorId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    parentId: text("parentId").references((): AnyPgColumn => reviewClubComments.id, {
      onDelete: "cascade",
    }),
    content: text("content").notNull(),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updatedAt", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    index("reviewClubComments_reviewId_createdAt_idx").on(table.reviewId, table.createdAt),
    index("reviewClubComments_parentId_idx").on(table.parentId),
    index("reviewClubComments_authorId_idx").on(table.authorId),
  ],
);

export const reviewClubCommentLoves = pgTable(
  "reviewClubCommentLoves",
  {
    commentId: text("commentId")
      .notNull()
      .references(() => reviewClubComments.id, { onDelete: "cascade" }),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("createdAt", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.commentId, table.userId] }),
    index("reviewClubCommentLoves_userId_idx").on(table.userId),
  ],
);
