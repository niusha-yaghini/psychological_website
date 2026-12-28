// Legacy local selector and compatibility exports for the original integration suites.
import { prisma } from "../config/prisma.js";
export { DemoRequestError, type Actor, parseSchedule } from "./workspace/contract.js";
export { getBookingSlots, getWorkspace } from "./workspace/read.js";
export { updateWorkspace } from "./workspace/commands.js";

export async function resolveDemoActor(phone: string) {
  const result = await prisma.demoIdentity.findUnique({
    where: { phone },
    include: { user: { include: { doctor: true, patient: true } } },
  });
  if (!result) return null;
  const { user } = result;
  const role = user.role;
  const profileId = role === "DOCTOR" ? user.doctor?.id : user.patient?.id;
  if ((role !== "DOCTOR" && role !== "PATIENT") || !profileId) return null;
  return { userId: user.id, role, profileId };
}
