import { cache } from "react";
import { and, asc, count, desc, eq, inArray, ne, notExists, or, sql } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import { auth } from "@/auth";
import { avatarSrc } from "@/lib/avatar/constants";
import { SUBSCRIBER_AUTHOR_DENIED, getSubscriberAuthors } from "@/lib/subscription/author-access";
import { db } from "@/src/db";
import {
  authorClubs,
  betaFeedbackDismissals,
  betaReaderInvites,
  tastingChapters,
  tastingComments,
  userAvatars,
  userPreferences,
  users,
  type BetaReaderInviteOrigin,
  type BetaReaderInviteStatus,
} from "@/src/db/schema";

export type BetaReaderInviteView = {
  id: string;
  status: BetaReaderInviteStatus;
  authorId: string;
  authorName: string;
  authorImage: string | null;
};

export type AuthorBetaPerson = {
  inviteId: string;
  userId: string;
  name: string;
  image: string | null;
  author: boolean;
  createdAt: string;
  origin: BetaReaderInviteOrigin;
  status: BetaReaderInviteStatus;
};

export type AuthorBetaDesk = {
  sent: AuthorBetaPerson[];
  requests: AuthorBetaPerson[];
  sentRequests: AuthorBetaPerson[];
  betas: AuthorBetaPerson[];
  received: (AuthorBetaPerson & { status: "pending" | "accepted" })[];
};

export type BetaReaderLink = {
  id: string;
  status: BetaReaderInviteStatus;
};

export type BetaInviteRelation = "none" | "invited" | "requested" | "beta";

export type BetaInviteCandidate = {
  userId: string;
  name: string;
  username: string;
  image: string | null;
  author: boolean;
  clubName: string | null;
  relation: BetaInviteRelation;
};

export type BetaReaderCardState = {
  canInvite: boolean;
  outgoing: BetaReaderLink | null;
  canRequest: boolean;
  request: BetaReaderLink | null;
  petition: BetaReaderLink | null;
  incoming: BetaReaderInviteView[];
};

export async function getBetaReaderCard(input: {
  viewerId: string;
  profileId: string;
  viewerIsAuthor: boolean;
}): Promise<BetaReaderCardState> {
  const { viewerId, profileId, viewerIsAuthor } = input;
  const ownProfile = viewerId === profileId;

  const [profile, authoredPair, readerPair, incoming] = await Promise.all([
    db
      .select({ role: userPreferences.primaryRole })
      .from(userPreferences)
      .where(eq(userPreferences.userId, profileId))
      .limit(1),
    ownProfile ? Promise.resolve(null) : loadPair(viewerId, profileId),
    ownProfile ? Promise.resolve(null) : loadPair(profileId, viewerId),
    loadIncoming(viewerId, profileId, ownProfile),
  ]);

  const outgoing = linkOf(authoredPair, "invite");
  const petition = linkOf(authoredPair, "request");
  const request = linkOf(readerPair, "request");
  const profileIsAuthor = profile[0]?.role === "author";
  const openIncoming = incoming.some(
    (invite) =>
      invite.authorId === profileId &&
      (invite.status === "pending" || invite.status === "accepted"),
  );
  const requestOpen = request?.status === "pending" || request?.status === "accepted";
  const petitionOpen = petition?.status === "pending" || petition?.status === "accepted";

  return {
    canInvite: viewerIsAuthor && !ownProfile && !petitionOpen,
    outgoing,
    canRequest: profileIsAuthor && !ownProfile && !openIncoming && !requestOpen,
    request,
    petition,
    incoming,
  };
}

const OPEN_BETA_STATUSES = ["pending", "accepted"] as const;

export async function getAuthorBetaDesk(authorId: string): Promise<AuthorBetaDesk> {
  const [asAuthor, asReader] = await Promise.all([
    listBetaPeople(authorId, "invited"),
    listBetaPeople(authorId, "inviting"),
  ]);

  return {
    sent: asAuthor.filter((person) => person.status === "pending" && person.origin === "invite"),
    requests: asAuthor.filter(
      (person) => person.status === "pending" && person.origin === "request",
    ),
    betas: asAuthor.filter((person) => person.status === "accepted"),
    sentRequests: asReader.filter(
      (person) => person.status === "pending" && person.origin === "request",
    ),
    received: asReader.flatMap((person) => {
      const invited =
        person.origin === "invite" &&
        (person.status === "pending" || person.status === "accepted");
      const acceptedRequest = person.origin === "request" && person.status === "accepted";
      if (!invited && !acceptedRequest) return [];
      return [{ ...person, status: person.status === "accepted" ? "accepted" as const : "pending" as const }];
    }),
  };
}

export const listBetaCommentCountsByManuscript = cache(
  async (authorId: string): Promise<Record<string, number>> => {
    const rows = await db
      .select({
        manuscriptId: tastingChapters.manuscriptId,
        total: sql<number>`count(${tastingComments.id})::int`,
      })
      .from(tastingComments)
      .innerJoin(
        tastingChapters,
        eq(tastingChapters.chapterId, tastingComments.chapterId),
      )
      .innerJoin(
        betaReaderInvites,
        and(
          eq(betaReaderInvites.authorId, tastingChapters.authorId),
          eq(betaReaderInvites.readerId, tastingComments.userId),
          eq(betaReaderInvites.status, "accepted"),
        ),
      )
      .where(
        and(
          eq(tastingChapters.authorId, authorId),
          notExists(
            db
              .select({ commentId: betaFeedbackDismissals.commentId })
              .from(betaFeedbackDismissals)
              .where(
                and(
                  eq(betaFeedbackDismissals.commentId, tastingComments.id),
                  eq(betaFeedbackDismissals.authorId, authorId),
                ),
              ),
          ),
        ),
      )
      .groupBy(tastingChapters.manuscriptId);

    const counts: Record<string, number> = {};
    for (const row of rows) counts[row.manuscriptId] = Number(row.total);
    return counts;
  },
);

export async function countPendingBetaReaderRequests(authorId: string) {
  if (!authorId) return 0;

  const [row] = await db
    .select({ value: count() })
    .from(betaReaderInvites)
    .where(
      and(
        eq(betaReaderInvites.authorId, authorId),
        eq(betaReaderInvites.origin, "request"),
        eq(betaReaderInvites.status, "pending"),
      ),
    );

  const value = Number(row?.value ?? 0);
  return Number.isFinite(value) ? value : 0;
}

export async function listOwnedAcceptedBetaReaders() {
  const userId = await currentUserId();
  if (!userId) return [];

  const people = await listBetaPeople(userId, "invited");
  return people
    .filter((person) => person.status === "accepted")
    .map((person) => ({
      userId: person.userId,
      name: person.name,
      image: person.image,
      author: person.author,
    }));
}

const BETA_SEARCH_FOLDS = "áàâãäéèêëíìîïóòôõöúùûüçñ";
const BETA_SEARCH_ASCII = "aaaaaeeeeiiiiooooouuuucn";

export async function searchOwnedBetaInvitees(query: string) {
  const userId = await currentUserId();
  if (!userId) return fail("Entre para buscar pessoas.");

  const [author, subscriber] = await Promise.all([
    db
      .select({ role: userPreferences.primaryRole })
      .from(userPreferences)
      .where(eq(userPreferences.userId, userId))
      .limit(1),
    getSubscriberAuthors(userId),
  ]);
  if (author[0]?.role !== "author") {
    return fail("Só um autor pode convidar um Leitor Beta.");
  }
  if (!subscriber) return fail(SUBSCRIBER_AUTHOR_DENIED);

  const raw = query.trim().slice(0, 80);
  const folded = foldBetaSearch(raw);
  const email = betaEmailQuery(raw);
  if (folded.length < 2 && !email) return { ok: true as const, people: [] };

  const pattern = `%${escapeBetaLike(folded)}%`;
  const prefix = `${escapeBetaLike(folded)}%`;
  const nameFold = foldedBetaColumn(users.name);
  const clubFold = foldedBetaColumn(authorClubs.name);
  const usernameFold = foldedBetaColumn(users.username);
  const textMatch =
    folded.length >= 2
      ? sql`(${nameFold} like ${pattern} escape '\\' or ${clubFold} like ${pattern} escape '\\' or ${usernameFold} like ${pattern} escape '\\')`
      : undefined;
  const emailMatch = email ? sql`lower(${users.email}) = ${email}` : undefined;
  const match =
    textMatch && emailMatch ? or(textMatch, emailMatch) : (textMatch ?? emailMatch);
  if (!match) return { ok: true as const, people: [] };

  const rows = await db
    .select({
      userId: users.id,
      name: users.name,
      username: users.username,
      oauthImage: users.image,
      avatarUpdatedAt: userAvatars.updatedAt,
      primaryRole: userPreferences.primaryRole,
      clubName: authorClubs.name,
    })
    .from(users)
    .leftJoin(userPreferences, eq(userPreferences.userId, users.id))
    .leftJoin(userAvatars, eq(userAvatars.userId, users.id))
    .leftJoin(authorClubs, eq(authorClubs.userId, users.id))
    .where(and(ne(users.id, userId), match))
    .orderBy(
      email
        ? sql`case
            when ${users.username} = ${folded} then 0
            when lower(${users.email}) = ${email} then 0
            when ${users.username} like ${prefix} escape '\\' then 1
            else 2
          end`
        : sql`case
            when ${users.username} = ${folded} then 0
            when ${users.username} like ${prefix} escape '\\' then 1
            else 2
          end`,
      asc(users.name),
    )
    .limit(12);

  const links =
    rows.length === 0
      ? []
      : await db
          .select({
            readerId: betaReaderInvites.readerId,
            status: betaReaderInvites.status,
            origin: betaReaderInvites.origin,
          })
          .from(betaReaderInvites)
          .where(
            and(
              eq(betaReaderInvites.authorId, userId),
              inArray(
                betaReaderInvites.readerId,
                rows.map((row) => row.userId),
              ),
            ),
          );
  const relationByReader = new Map(links.map((link) => [link.readerId, link]));

  return {
    ok: true as const,
    people: rows.map((row) => {
      const link = relationByReader.get(row.userId);
      return {
        userId: row.userId,
        name: personName(row.name, "reader", row.primaryRole),
        username: row.username,
        image: row.avatarUpdatedAt
          ? avatarSrc(row.userId, row.avatarUpdatedAt)
          : row.oauthImage,
        author: row.primaryRole === "author",
        clubName: row.clubName,
        relation: betaInviteRelation(link?.status ?? null, link?.origin ?? null),
      };
    }),
  };
}

function foldBetaSearch(value: string) {
  return value
    .trim()
    .replace(/^@+/, "")
    .slice(0, 80)
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase();
}

function betaEmailQuery(value: string) {
  const email = value.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return email;
}

function escapeBetaLike(value: string) {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

function foldedBetaColumn(column: AnyPgColumn) {
  return sql`translate(lower(coalesce(${column}, '')), ${BETA_SEARCH_FOLDS}, ${BETA_SEARCH_ASCII})`;
}

function betaInviteRelation(
  status: BetaReaderInviteStatus | null,
  origin: BetaReaderInviteOrigin | null,
): BetaInviteRelation {
  if (status === "accepted") return "beta";
  if (status === "pending" && origin === "invite") return "invited";
  if (status === "pending" && origin === "request") return "requested";
  return "none";
}

export async function inviteOwnedBetaReader(readerId: string) {
  const userId = await currentUserId();
  if (!userId) return fail("Entre para enviar o convite.");
  if (!readerId || readerId === userId) {
    return fail("Escolha outra pessoa para convidar.");
  }

  const [author, reader] = await Promise.all([
    db
      .select({ role: userPreferences.primaryRole })
      .from(userPreferences)
      .where(eq(userPreferences.userId, userId))
      .limit(1),
    db.select({ id: users.id }).from(users).where(eq(users.id, readerId)).limit(1),
  ]);

  if (author[0]?.role !== "author") {
    return fail("Só um autor pode convidar um Leitor Beta.");
  }
  if (!reader[0]) return fail("Não encontramos essa pessoa.");

  return saveBetaLink({ authorId: userId, readerId, origin: "invite" });
}

export async function requestOwnedBetaReader(authorId: string) {
  const readerId = await currentUserId();
  if (!readerId) return fail("Entre para enviar o pedido.");
  if (!authorId || authorId === readerId) {
    return fail("Escolha um autor para enviar o pedido.");
  }

  const [author] = await db
    .select({ role: userPreferences.primaryRole })
    .from(userPreferences)
    .where(eq(userPreferences.userId, authorId))
    .limit(1);

  if (author?.role !== "author") {
    return fail("Só um autor pode aceitar um Leitor Beta.");
  }

  return saveBetaLink({ authorId, readerId, origin: "request" });
}

export async function respondOwnedBetaReaderInvite(inviteId: string, accept: boolean) {
  const userId = await currentUserId();
  if (!userId) return fail("Entre para responder o convite.");
  if (!inviteId) return fail("Não encontramos esse convite.");

  const status: BetaReaderInviteStatus = accept ? "accepted" : "declined";
  const [updated] = await db
    .update(betaReaderInvites)
    .set({ status, updatedAt: new Date(), respondedAt: new Date() })
    .where(
      and(
        eq(betaReaderInvites.id, inviteId),
        eq(betaReaderInvites.readerId, userId),
        eq(betaReaderInvites.origin, "invite"),
        eq(betaReaderInvites.status, "pending"),
      ),
    )
    .returning({
      id: betaReaderInvites.id,
      status: betaReaderInvites.status,
      authorId: betaReaderInvites.authorId,
      readerId: betaReaderInvites.readerId,
      origin: betaReaderInvites.origin,
    });

  if (!updated) return fail("Esse convite não está mais pendente.");
  return { ok: true as const, ...updated };
}

export async function respondOwnedBetaReaderRequest(inviteId: string, accept: boolean) {
  const userId = await currentUserId();
  if (!userId) return fail("Entre para responder o pedido.");
  if (!inviteId) return fail("Não encontramos esse pedido.");

  const status: BetaReaderInviteStatus = accept ? "accepted" : "declined";
  const [updated] = await db
    .update(betaReaderInvites)
    .set({ status, updatedAt: new Date(), respondedAt: new Date() })
    .where(
      and(
        eq(betaReaderInvites.id, inviteId),
        eq(betaReaderInvites.authorId, userId),
        eq(betaReaderInvites.origin, "request"),
        eq(betaReaderInvites.status, "pending"),
      ),
    )
    .returning({
      id: betaReaderInvites.id,
      status: betaReaderInvites.status,
      authorId: betaReaderInvites.authorId,
      readerId: betaReaderInvites.readerId,
      origin: betaReaderInvites.origin,
    });

  if (!updated) return fail("Esse pedido não está mais pendente.");
  return { ok: true as const, ...updated };
}

export async function withdrawOwnedBetaReaderInvite(inviteId: string) {
  const userId = await currentUserId();
  if (!userId) return fail("Entre para alterar o convite.");
  if (!inviteId) return fail("Não encontramos esse convite.");

  const [updated] = await db
    .update(betaReaderInvites)
    .set({ status: "cancelled", updatedAt: new Date(), respondedAt: new Date() })
    .where(
      and(
        eq(betaReaderInvites.id, inviteId),
        eq(betaReaderInvites.authorId, userId),
        or(
          and(eq(betaReaderInvites.status, "pending"), eq(betaReaderInvites.origin, "invite")),
          eq(betaReaderInvites.status, "accepted"),
        ),
      ),
    )
    .returning({
      id: betaReaderInvites.id,
      status: betaReaderInvites.status,
      authorId: betaReaderInvites.authorId,
      readerId: betaReaderInvites.readerId,
      origin: betaReaderInvites.origin,
    });

  if (!updated) return fail("Não foi possível atualizar esse convite.");
  return { ok: true as const, ...updated };
}

export async function leaveOwnedBetaReaderInvite(inviteId: string) {
  return closeOwnedBetaReaderInvite(inviteId, "reader", "declined", ["accepted"]);
}

export async function cancelOwnedBetaReaderRequest(inviteId: string) {
  const userId = await currentUserId();
  if (!userId) return fail("Entre para alterar o pedido.");
  if (!inviteId) return fail("Não encontramos esse pedido.");

  const [updated] = await db
    .update(betaReaderInvites)
    .set({ status: "cancelled", updatedAt: new Date(), respondedAt: new Date() })
    .where(
      and(
        eq(betaReaderInvites.id, inviteId),
        eq(betaReaderInvites.readerId, userId),
        eq(betaReaderInvites.origin, "request"),
        eq(betaReaderInvites.status, "pending"),
      ),
    )
    .returning({
      id: betaReaderInvites.id,
      status: betaReaderInvites.status,
      authorId: betaReaderInvites.authorId,
      readerId: betaReaderInvites.readerId,
      origin: betaReaderInvites.origin,
    });

  if (!updated) return fail("Não foi possível retirar esse pedido.");
  return { ok: true as const, ...updated };
}

async function closeOwnedBetaReaderInvite(
  inviteId: string,
  side: "author" | "reader",
  status: BetaReaderInviteStatus,
  from: BetaReaderInviteStatus[],
) {
  const userId = await currentUserId();
  if (!userId) return fail("Entre para alterar o convite.");
  if (!inviteId) return fail("Não encontramos esse convite.");

  const owner =
    side === "author" ? eq(betaReaderInvites.authorId, userId) : eq(betaReaderInvites.readerId, userId);
  const [updated] = await db
    .update(betaReaderInvites)
    .set({ status, updatedAt: new Date(), respondedAt: new Date() })
    .where(
      and(
        eq(betaReaderInvites.id, inviteId),
        owner,
        inArray(betaReaderInvites.status, from),
      ),
    )
    .returning({
      id: betaReaderInvites.id,
      status: betaReaderInvites.status,
      authorId: betaReaderInvites.authorId,
      readerId: betaReaderInvites.readerId,
      origin: betaReaderInvites.origin,
    });

  if (!updated) return fail("Não foi possível atualizar esse convite.");
  return { ok: true as const, ...updated };
}

async function saveBetaLink(input: {
  authorId: string;
  readerId: string;
  origin: BetaReaderInviteOrigin;
}) {
  const [existing] = await db
    .select({
      id: betaReaderInvites.id,
      status: betaReaderInvites.status,
      origin: betaReaderInvites.origin,
    })
    .from(betaReaderInvites)
    .where(
      and(
        eq(betaReaderInvites.authorId, input.authorId),
        eq(betaReaderInvites.readerId, input.readerId),
      ),
    )
    .limit(1);

  if (existing?.status === "accepted") {
    return {
      ok: true as const,
      id: existing.id,
      status: existing.status,
      origin: existing.origin,
      authorId: input.authorId,
      readerId: input.readerId,
    };
  }

  if (existing?.status === "pending" && existing.origin === input.origin) {
    return {
      ok: true as const,
      id: existing.id,
      status: existing.status,
      origin: existing.origin,
      authorId: input.authorId,
      readerId: input.readerId,
    };
  }

  if (existing?.status === "pending" && existing.origin === "request" && input.origin === "invite") {
    const [updated] = await db
      .update(betaReaderInvites)
      .set({ status: "accepted", updatedAt: new Date(), respondedAt: new Date() })
      .where(eq(betaReaderInvites.id, existing.id))
      .returning({ id: betaReaderInvites.id });
    if (!updated) return fail("Não foi possível aceitar o pedido.");
    return {
      ok: true as const,
      id: updated.id,
      status: "accepted" as const,
      origin: "request" as const,
      authorId: input.authorId,
      readerId: input.readerId,
    };
  }

  if (existing?.status === "pending" && existing.origin === "invite" && input.origin === "request") {
    return fail("Este autor já convidou você. Aceite o convite para ser Leitor Beta.");
  }

  if (existing) {
    const [updated] = await db
      .update(betaReaderInvites)
      .set({
        status: "pending",
        origin: input.origin,
        updatedAt: new Date(),
        respondedAt: null,
      })
      .where(eq(betaReaderInvites.id, existing.id))
      .returning({ id: betaReaderInvites.id });
    if (!updated) {
      return fail(
        input.origin === "request"
          ? "Não foi possível enviar o pedido."
          : "Não foi possível enviar o convite.",
      );
    }
    return {
      ok: true as const,
      id: updated.id,
      status: "pending" as const,
      origin: input.origin,
      authorId: input.authorId,
      readerId: input.readerId,
    };
  }

  const [created] = await db
    .insert(betaReaderInvites)
    .values({
      authorId: input.authorId,
      readerId: input.readerId,
      status: "pending",
      origin: input.origin,
    })
    .returning({ id: betaReaderInvites.id });

  if (!created) {
    return fail(
      input.origin === "request"
        ? "Não foi possível enviar o pedido."
        : "Não foi possível enviar o convite.",
    );
  }
  return {
    ok: true as const,
    id: created.id,
    status: "pending" as const,
    origin: input.origin,
    authorId: input.authorId,
    readerId: input.readerId,
  };
}

async function listBetaPeople(authorId: string, side: "invited" | "inviting") {
  const person =
    side === "invited" ? betaReaderInvites.readerId : betaReaderInvites.authorId;
  const scope =
    side === "invited"
      ? eq(betaReaderInvites.authorId, authorId)
      : eq(betaReaderInvites.readerId, authorId);

  const rows = await db
    .select({
      inviteId: betaReaderInvites.id,
      status: betaReaderInvites.status,
      origin: betaReaderInvites.origin,
      createdAt: betaReaderInvites.createdAt,
      userId: users.id,
      name: users.name,
      oauthImage: users.image,
      avatarUpdatedAt: userAvatars.updatedAt,
      primaryRole: userPreferences.primaryRole,
    })
    .from(betaReaderInvites)
    .innerJoin(users, eq(users.id, person))
    .leftJoin(userAvatars, eq(userAvatars.userId, users.id))
    .leftJoin(userPreferences, eq(userPreferences.userId, users.id))
    .where(and(scope, inArray(betaReaderInvites.status, [...OPEN_BETA_STATUSES])))
    .orderBy(desc(betaReaderInvites.createdAt));

  const seat = side === "invited" ? "reader" : "author";

  return rows.map((row) => ({
    inviteId: row.inviteId,
    status: row.status,
    origin: row.origin,
    userId: row.userId,
    name: personName(row.name, seat, row.primaryRole),
    image: row.avatarUpdatedAt ? avatarSrc(row.userId, row.avatarUpdatedAt) : row.oauthImage,
    author: row.primaryRole === "author",
    createdAt: row.createdAt.toISOString(),
  }));
}

function personName(name: string | null, seat: "reader" | "author", role: string | null) {
  const trimmed = name?.trim();
  if (trimmed) return trimmed;
  if (seat === "reader") return "Leitor";
  return role === "author" ? "Autor" : "Leitor";
}

async function loadPair(authorId: string, readerId: string) {
  const [row] = await db
    .select({
      id: betaReaderInvites.id,
      status: betaReaderInvites.status,
      origin: betaReaderInvites.origin,
    })
    .from(betaReaderInvites)
    .where(
      and(eq(betaReaderInvites.authorId, authorId), eq(betaReaderInvites.readerId, readerId)),
    )
    .limit(1);

  return row ?? null;
}

function linkOf(
  pair: { id: string; status: BetaReaderInviteStatus; origin: BetaReaderInviteOrigin } | null,
  origin: BetaReaderInviteOrigin,
) {
  if (!pair || pair.origin !== origin) return null;
  return { id: pair.id, status: pair.status };
}

async function loadIncoming(viewerId: string, profileId: string, ownProfile: boolean) {
  const rows = await db
    .select({
      id: betaReaderInvites.id,
      status: betaReaderInvites.status,
      authorId: betaReaderInvites.authorId,
      authorName: users.name,
      oauthImage: users.image,
      avatarUpdatedAt: userAvatars.updatedAt,
    })
    .from(betaReaderInvites)
    .innerJoin(users, eq(users.id, betaReaderInvites.authorId))
    .leftJoin(userAvatars, eq(userAvatars.userId, betaReaderInvites.authorId))
    .where(
      and(
        ownProfile
          ? eq(betaReaderInvites.readerId, viewerId)
          : and(
              eq(betaReaderInvites.authorId, profileId),
              eq(betaReaderInvites.readerId, viewerId),
            ),
        eq(betaReaderInvites.origin, "invite"),
      ),
    )
    .orderBy(desc(betaReaderInvites.createdAt));

  return rows
    .filter((row) => row.status === "pending" || row.status === "accepted")
    .map((row) => ({
      id: row.id,
      status: row.status,
      authorId: row.authorId,
      authorName: row.authorName?.trim() || "Autor",
      authorImage: row.avatarUpdatedAt
        ? avatarSrc(row.authorId, row.avatarUpdatedAt)
        : row.oauthImage,
    }));
}

async function currentUserId() {
  const session = await auth();
  return session?.user?.id ?? null;
}

function fail(error: string) {
  return { ok: false as const, error };
}
