"use server";

import { revalidatePath } from "next/cache";
import { authorProfileHref } from "@/lib/authors/paths";
import { PAINEL_HREF } from "@/lib/dashboard/section";
import {
  inviteOwnedBetaReader,
  leaveOwnedBetaReaderInvite,
  respondOwnedBetaReaderInvite,
  withdrawOwnedBetaReaderInvite,
} from "@/lib/beta-reader/dal";

function refreshBeta(authorId: string, readerId: string) {
  revalidatePath(PAINEL_HREF);
  revalidatePath(authorProfileHref(authorId));
  revalidatePath(authorProfileHref(readerId));
}

export async function inviteBetaReader(readerId: string) {
  const result = await inviteOwnedBetaReader(readerId);
  if (result.ok) refreshBeta(result.authorId, result.readerId);
  return result;
}

export async function respondBetaReaderInvite(inviteId: string, accept: boolean) {
  const result = await respondOwnedBetaReaderInvite(inviteId, accept);
  if (result.ok) refreshBeta(result.authorId, result.readerId);
  return result;
}

export async function withdrawBetaReaderInvite(inviteId: string) {
  const result = await withdrawOwnedBetaReaderInvite(inviteId);
  if (result.ok) refreshBeta(result.authorId, result.readerId);
  return result;
}

export async function leaveBetaReaderInvite(inviteId: string) {
  const result = await leaveOwnedBetaReaderInvite(inviteId);
  if (result.ok) refreshBeta(result.authorId, result.readerId);
  return result;
}
