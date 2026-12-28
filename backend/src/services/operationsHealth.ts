function job() {
  return {startedAt:null as Date|null, finishedAt:null as Date|null, failures:0};
}
// Per-process diagnostics. Never retain exception text, payloads or identifiers.
export const health = { since:new Date(), serverErrors:0, followups:job(), maintenance:job() };
export function finishJob(task:ReturnType<typeof job>, failures=0) {
  task.finishedAt=new Date();
  task.failures+=failures;
}
