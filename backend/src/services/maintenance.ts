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
  let payments:Promise<void>|undefined;
  let paymentTimer:NodeJS.Timeout;
  function reconcileDue(){
    payments=(async()=>{
      let backlog=false;
      try {backlog=!!await reconcile(()=>stopped);}
      catch {health.maintenance.failures++;}
      if(!stopped) paymentTimer=setTimeout(reconcileDue,backlog?200:15000).unref();
    })();
  }
  reconcileDue();
  async function tick() {
    try {
      const now = new Date();
      await prisma.authSession.deleteMany({ where: { expiresAt: { lte: now } } });
      await prisma.otpChallenge.deleteMany({ where: { expiresAt: { lte: now } } });
      await prisma.requestWindow.deleteMany({ where: { expiresAt: { lte: now } } });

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
  return () => { stopped = true; clearTimeout(timer); clearTimeout(paymentTimer); return Promise.all([running,payments]); };
}
