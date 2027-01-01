import express from "express";
import { metrics } from "./services/metrics.js";
import "dotenv/config";
import { prisma } from "./config/prisma.js";
import { validateRuntime } from "./config/runtime.js";
import { checkSchema } from "./services/readiness.js";
import { startWorkers,workerConfig } from "./services/workers.js";

async function run(){
  validateRuntime(process.env);
  const {interval}=workerConfig();
  await checkSchema();
  const port=Number(process.env.WORKER_METRICS_PORT);
  if (process.env.WORKER_METRICS_PORT && (!Number.isInteger(port)||port<1||port>65535)) throw new Error("Invalid metrics port");
  const server=port ? express().get("/metrics",metrics).listen(port,"127.0.0.1") : undefined;
  const stop=startWorkers(interval);
  // Embedded timers are unreferenced so an HTTP shutdown can exit.
  const keepAlive=setInterval(()=>{},60000);
  let stopping=false;
  async function shutdown(){
    if(stopping)return;
    stopping=true;
    server?.close();
    clearInterval(keepAlive);
    const deadline=setTimeout(()=>process.exit(1),30000);
    try { await stop(); await prisma.$disconnect(); }
    finally {clearTimeout(deadline);}
  }
  process.once("SIGINT",shutdown);
  process.once("SIGTERM",shutdown);
}
run().catch(async()=>{console.error("Worker startup failed");await prisma.$disconnect();process.exitCode=1;});
