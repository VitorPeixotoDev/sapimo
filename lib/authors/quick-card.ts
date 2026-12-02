import { and, count, desc, eq } from "drizzle-orm";
import { getAuthorReaderPresence } from "@/lib/authors/presence";
import { authorProfileHref } from "@/lib/authors/paths";
import { avatarSrc } from "@/lib/avatar/constants";
import { isUserId } from "@/lib/club/limits";
import { GENRE_OPTIONS, PROSE_OPTIONS, ROLE_OPTIONS } from "@/lib/onboarding/options";
import { shopBookHref } from "@/lib/shop/paths";
import { db } from "@/src/db";
import {
  authorShopBooks,
  tastingChapters,
  userAvatars,
  userPreferences,
  users,
} from "@/src/db/schema";

export type AuthorQuickFact = {
  label: string;
  value: string;
};

export type AuthorQuickArea = {
  id: string;
  label: string;
  detail: string;
  href: string;
  blank?: boolean;
};

export type AuthorQuickCard = {
  id: string;
  name: string;
  username: string | null;
  image: string | null;
  profileHref: string;
  facts: AuthorQuickFact[];
  areas: AuthorQuickArea[];
};

export async function getAuthorQuickCard(authorId: string): Promise<AuthorQuickCard | null> {
  if (!isUserId(authorId)) return null;

  const [row] = await db
    .select({
      id: users.id,
      name: users.name,
      username: users.username,
      oauthImage: users.image,
      avatarUpdatedAt: userAvatars.updatedAt,
      primaryRole: userPreferences.primaryRole,
      favoriteGenres: userPreferences.favoriteGenres,
      favoriteAuthors: userPreferences.favoriteAuthors,
      proseStyle: userPreferences.proseStyle,
      completed: userPreferences.onboardingCompleted,
    })
    .from(users)
    .leftJoin(userAvatars, eq(userAvatars.userId, users.id))
    .leftJoin(userPreferences, eq(userPreferences.userId, users.id))
    .where(eq(users.id, authorId))
    .limit(1);

  if (!row) return null;

  const [presence, books, tastings] = await Promise.all([
    getAuthorReaderPresence(authorId),
    db
      .select({ id: authorShopBooks.id, title: authorShopBooks.title })
      .from(authorShopBooks)
      .where(eq(authorShopBooks.userId, authorId))
      .orderBy(desc(authorShopBooks.updatedAt))
      .limit(4),
    db
      .select({ value: count() })
      .from(tastingChapters)
      .where(
        and(
          eq(tastingChapters.authorId, authorId),
          eq(tastingChapters.status, "active"),
          eq(tastingChapters.audience, "public"),
        ),
      ),
  ]);

  const completed = row.completed === true;
  const role = completed
    ? ROLE_OPTIONS.find((option) => option.value === row.primaryRole)
    : undefined;
  const genres = completed
    ? (row.favoriteGenres ?? [])
        .map((value) => GENRE_OPTIONS.find((option) => option.value === value)?.label ?? value)
        .filter(Boolean)
    : [];
  const prose = completed
    ? PROSE_OPTIONS.find((option) => option.value === row.proseStyle)
    : undefined;
  const bedside = completed
    ? (row.favoriteAuthors ?? []).map((name) => name.trim()).filter(Boolean)
    : [];
  const facts: AuthorQuickFact[] = [];
  if (role) facts.push({ label: "Perfil", value: role.kicker });
  if (genres.length > 0) facts.push({ label: "Gêneros", value: genres.join(" · ") });
  if (prose) facts.push({ label: "Prosa", value: prose.title });
  if (bedside.length > 0) {
    facts.push({ label: "Autores de cabeceira", value: bedside.join(" · ") });
  }

  const areas: AuthorQuickArea[] = [];
  if (presence.site) {
    areas.push({
      id: "site",
      label: "Site",
      detail: presence.site.tagline || presence.site.title,
      href: presence.site.href,
      blank: true,
    });
  }
  for (const book of books) {
    areas.push({
      id: `loja-${book.id}`,
      label: "Loja",
      detail: book.title,
      href: shopBookHref(book.id),
    });
  }
  if (presence.club) {
    areas.push({
      id: "clube",
      label: "Clube",
      detail: presence.club.name,
      href: presence.club.href,
    });
  }
  if (presence.community) {
    areas.push({
      id: "comunidade",
      label: "Comunidade",
      detail: presence.community.name,
      href: presence.community.href,
    });
  }
  const tastingCount = Number(tastings[0]?.value ?? 0);
  if (tastingCount > 0) {
    areas.push({
      id: "degustacao",
      label: "Degustação",
      detail: tastingCount === 1 ? "1 trecho" : `${tastingCount} trechos`,
      href: authorProfileHref(authorId),
    });
  }

  return {
    id: row.id,
    name: row.name?.trim() || (row.primaryRole === "author" ? "Autor" : "Leitor"),
    username: row.username,
    image: row.avatarUpdatedAt ? avatarSrc(row.id, row.avatarUpdatedAt) : row.oauthImage,
    profileHref: authorProfileHref(authorId),
    facts,
    areas,
  };
}
