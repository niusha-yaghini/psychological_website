import { checkContinuity } from "./continuity.js";
import {health,finishJob} from "./operationsHealth.js";
import { prisma } from "../config/prisma.js";
import { reconcile } from "./checkout.service.js";
import { checkWaiting } from "./visit.service.js";

export function startMaintenance() {
  let stopped = false;
  let running: Promise<void> | undefined;
  function schedule() { health.maintenance.startedAt=new Date(); running = tick(); }
  let timer: NodeJS.Timeout;
  async function tick() {
    try {
      const now = new Date();
      await prisma.authSession.deleteMany({ where: { expiresAt: { lte: now } } });
      await prisma.otpChallenge.deleteMany({ where: { expiresAt: { lte: now } } });
      await prisma.requestWindow.deleteMany({ where: { expiresAt: { lte: now } } });
      await reconcile();
      await checkWaiting();
      await checkContinuity();
      finishJob(health.maintenance);
    } catch {
      finishJob(health.maintenance,1);
      console.error("Identity cleanup or payment reconciliation failed. Retrying.");
    }
    if (!stopped) timer = setTimeout(schedule, 30_000).unref();
  }
  schedule();
  return () => { stopped = true; clearTimeout(timer); return running; };
}
