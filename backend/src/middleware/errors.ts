import {health} from "../services/operationsHealth.js";
import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { DemoRequestError } from "../services/workspace/contract.js";

export class Failure extends Error {
  constructor(readonly status: number, readonly code: string, message: string) { super(message); }
}
export const errors: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) return next(err);
  const failure = err instanceof Failure ? err
    : err instanceof DemoRequestError ? new Failure(err.code ? 409 : 400, err.code ?? "INVALID_COMMAND", err.message)
    : err instanceof ZodError || err?.type === "entity.parse.failed" ? new Failure(400, "INVALID_INPUT", "درخواست نامعتبر است.")
    : err?.type === "entity.too.large" ? new Failure(413, "TOO_LARGE", "حجم درخواست بیش از حد مجاز است.")
    : err?.code === "P2002" || err?.code === "P2034" ? new Failure(409, "CONFLICT", "درخواست با اطلاعات موجود تداخل دارد.")
    : err?.code === "P2025" ? new Failure(404, "NOT_FOUND", "رکورد یافت نشد.")
    : new Failure(500, "INTERNAL", "خطای سرور رخ داد. دوباره تلاش کنید.");
  if (failure.status >= 500) health.serverErrors++;
  if (failure.status >= 500) console.error(JSON.stringify({ requestId: res.get("X-Request-ID"), code: failure.code }));
  res.status(failure.status).json({ success: false, code: failure.code, message: failure.message });
};
