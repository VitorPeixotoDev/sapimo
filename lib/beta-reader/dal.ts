import { and, desc, eq, inArray } from "drizzle-orm";
import { auth } from "@/auth";
import { avatarSrc } from "@/lib/avatar/constants";
import { db } from "@/src/db";
import {
  betaReaderInvites,
  userAvatars,
  userPreferences,
  users,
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
};

export type AuthorBetaDesk = {
  sent: AuthorBetaPerson[];
  betas: AuthorBetaPerson[];
  received: (AuthorBetaPerson & { status: "pending" | "accepted" })[];
};

export type BetaReaderCardState = {
  canInvite: boolean;
  outgoing: { id: string; status: BetaReaderInviteStatus } | null;
  incoming: BetaReaderInviteView[];
};

export async function getBetaReaderCard(input: {
  viewerId: string;
  profileId: string;
  viewerIsAuthor: boolean;
}): Promise<BetaReaderCardState> {
  const { viewerId, profileId, viewerIsAuthor } = input;
  const ownProfile = viewerId === profileId;

  const [outgoing, incoming] = await Promise.all([
    ownProfile ? Promise.resolve(null) : loadOutgoing(viewerId, profileId),
    loadIncoming(viewerId, profileId, ownProfile),
  ]);

  return {
    canInvite: viewerIsAuthor && !ownProfile,
    outgoing,
    incoming,
  };
}

const OPEN_BETA_STATUSES = ["pending", "accepted"] as const;

export async function getAuthorBetaDesk(authorId: string): Promise<AuthorBetaDesk> {
  const [outgoing, incoming] = await Promise.all([
    listBetaPeople(authorId, "invited"),
    listBetaPeople(authorId, "inviting"),
  ]);

  return {
    sent: outgoing.filter((person) => person.status === "pending"),
    betas: outgoing.filter((person) => person.status === "accepted"),
    received: incoming.flatMap((person) =>
      person.status === "pending" || person.status === "accepted"
        ? [{ ...person, status: person.status }]
        : [],
    ),
  };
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

  const [existing] = await db
    .select({
      id: betaReaderInvites.id,
      status: betaReaderInvites.status,
    })
    .from(betaReaderInvites)
    .where(
      and(eq(betaReaderInvites.authorId, userId), eq(betaReaderInvites.readerId, readerId)),
    )
    .limit(1);

  if (existing?.status === "accepted" || existing?.status === "pending") {
    return {
      ok: true as const,
      id: existing.id,
      status: existing.status,
      authorId: userId,
      readerId,
    };
  }

  if (existing) {
    const [updated] = await db
      .update(betaReaderInvites)
      .set({ status: "pending", updatedAt: new Date(), respondedAt: null })
      .where(eq(betaReaderInvites.id, existing.id))
      .returning({ id: betaReaderInvites.id });
    if (!updated) return fail("Não foi possível enviar o convite.");
    return {
      ok: true as const,
      id: updated.id,
      status: "pending" as const,
      authorId: userId,
      readerId,
    };
  }

  const [created] = await db
    .insert(betaReaderInvites)
    .values({ authorId: userId, readerId, status: "pending" })
    .returning({ id: betaReaderInvites.id });

  if (!created) return fail("Não foi possível enviar o convite.");
  return {
    ok: true as const,
    id: created.id,
    status: "pending" as const,
    authorId: userId,
    readerId,
  };
}

export async function respondOwnedBetaReaderInvite(
  inviteId: string,
  accept: boolean,
) {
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
        eq(betaReaderInvites.status, "pending"),
      ),
    )
    .returning({
      id: betaReaderInvites.id,
      status: betaReaderInvites.status,
      authorId: betaReaderInvites.authorId,
      readerId: betaReaderInvites.readerId,
    });

  if (!updated) return fail("Esse convite não está mais pendente.");
  return { ok: true as const, ...updated };
}

export async function withdrawOwnedBetaReaderInvite(inviteId: string) {
  return closeOwnedBetaReaderInvite(inviteId, "author", "cancelled", ["pending", "accepted"]);
}

export async function leaveOwnedBetaReaderInvite(inviteId: string) {
  return closeOwnedBetaReaderInvite(inviteId, "reader", "declined", ["accepted"]);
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
    });

  if (!updated) return fail("Não foi possível atualizar esse convite.");
  return { ok: true as const, ...updated };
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

  return rows.map((row) => ({
    inviteId: row.inviteId,
    status: row.status,
    userId: row.userId,
    name: row.name?.trim() || (row.primaryRole === "author" ? "Autor" : "Leitor"),
    image: row.avatarUpdatedAt ? avatarSrc(row.userId, row.avatarUpdatedAt) : row.oauthImage,
    author: row.primaryRole === "author",
    createdAt: row.createdAt.toISOString(),
  }));
}

async function loadOutgoing(authorId: string, readerId: string) {
  const [row] = await db
    .select({
      id: betaReaderInvites.id,
      status: betaReaderInvites.status,
    })
    .from(betaReaderInvites)
    .where(
      and(eq(betaReaderInvites.authorId, authorId), eq(betaReaderInvites.readerId, readerId)),
    )
    .limit(1);

  return row ?? null;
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
      ownProfile
        ? eq(betaReaderInvites.readerId, viewerId)
        : and(
            eq(betaReaderInvites.authorId, profileId),
            eq(betaReaderInvites.readerId, viewerId),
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
