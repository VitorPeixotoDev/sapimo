"use server";

import { revalidatePath } from "next/cache";
import { authorProfileHref } from "@/lib/authors/paths";
import { BIBLIOTECA_HREF, ORIGINAIS_HREF, PAINEL_HREF } from "@/lib/dashboard/section";
import {
  cancelOwnedBetaReaderRequest,
  inviteOwnedBetaReader,
  leaveOwnedBetaReaderInvite,
  searchOwnedBetaInvitees,
  requestOwnedBetaReader,
  respondOwnedBetaReaderInvite,
  respondOwnedBetaReaderRequest,
  withdrawOwnedBetaReaderInvite,
} from "@/lib/beta-reader/dal";

function refreshBeta(authorId: string, readerId: string) {
  revalidatePath(BIBLIOTECA_HREF);
  revalidatePath(ORIGINAIS_HREF);
  revalidatePath(PAINEL_HREF);
  revalidatePath(authorProfileHref(authorId));
  revalidatePath(authorProfileHref(readerId));
}

export async function searchBetaInvitees(query: string) {
  return searchOwnedBetaInvitees(query);
}

export async function inviteBetaReader(readerId: string) {
  const result = await inviteOwnedBetaReader(readerId);
  if (result.ok) refreshBeta(result.authorId, result.readerId);
  return result;
}

export async function requestBetaReader(authorId: string) {
  const result = await requestOwnedBetaReader(authorId);
  if (result.ok) refreshBeta(result.authorId, result.readerId);
  return result;
}

export async function respondBetaReaderInvite(inviteId: string, accept: boolean) {
  const result = await respondOwnedBetaReaderInvite(inviteId, accept);
  if (result.ok) refreshBeta(result.authorId, result.readerId);
  return result;
}

export async function respondBetaReaderRequest(inviteId: string, accept: boolean) {
  const result = await respondOwnedBetaReaderRequest(inviteId, accept);
  if (result.ok) refreshBeta(result.authorId, result.readerId);
  return result;
}

export async function cancelBetaReaderRequest(inviteId: string) {
  const result = await cancelOwnedBetaReaderRequest(inviteId);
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
