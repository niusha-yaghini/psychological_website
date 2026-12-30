import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { Failure } from "../middleware/errors.js";
import { clinicNow } from "../utils/clinicDates.js";
import type { Actor } from "./workspace/contract.js";

const id = z.number().int().positive().max(2147483647);
const param = z.string().regex(/^[1-9]\d{0,9}$/).transform(Number).pipe(id);
const visible = { id: true, body: true, createdAt: true } as const;
const missing = () => new Failure(404, "NOT_FOUND", "محتوا پیدا نشد.");

export async function comments(rawId: unknown, before: unknown, viewer?: number) {
  const workshopId = param.parse(rawId);
  const cursor = param.optional().parse(before);
  const rows = await prisma.workshopComment.findMany({
    where: { workshopId, ...(cursor && { id: { lt: cursor } }) },
    select: { ...visible, authorId: true },
    take: 21, orderBy: { id: "desc" },
  });
  return {
    items: rows.slice(0, 20).map(({authorId, ...item}) => ({ ...item, mine: authorId === viewer })),
    more: rows.length > 20,
  };
}

const message = z.strictObject({ workshopId: id, body: z.string().trim().min(1).max(800) });
export async function postComment(actor: Actor, input: unknown) {
  if (!actor.verified) throw new Failure(403, "FORBIDDEN", "حساب تأیید نشده است.");
  const { workshopId, body } = message.parse(input);
  if (!await prisma.workshop.findUnique({where:{id: workshopId}, select:{id:true}})) throw missing();
  const item = await prisma.workshopComment.create({
    data: { workshopId, body, authorId: actor.userId }, select: visible,
  });
  return { ...item, mine: true };
}

export async function removeComment(actor: Actor, input: unknown) {
  const { commentId } = z.strictObject({ commentId: id }).parse(input);
  const result = await prisma.workshopComment.deleteMany({ where: { id: commentId, authorId: actor.userId } });
  if (!result.count) throw missing();
}

const cue = z.object({ at: z.number().finite().nonnegative(), text: z.string().trim().min(1) });
export async function transcript(rawId: unknown) {
  const item = await prisma.podcast.findFirst({
    where: { id: param.parse(rawId), publishedAt: { lte: clinicNow() } },
    select: { transcript: true, durationSeconds: true },
  });
  if (!item) throw missing();
  const parsed = z.array(cue).safeParse(item.transcript);
  if (!parsed.success) return [];
  return parsed.data.filter(c => !item.durationSeconds || c.at < item.durationSeconds).sort((a,b) => a.at - b.at);
}
