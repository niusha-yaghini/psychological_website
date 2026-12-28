import { acceptRequest } from "../services/requestLimit.js";
import type { Request, RequestHandler } from "express";
import { authenticate, limited } from "../services/auth.service.js";
import { Failure } from "./errors.js";

const secure = process.env.NODE_ENV === "production";
export const cookie = secure ? "__Host-rk" : "rk";
export const options = { httpOnly: true, secure, sameSite: "lax" as const, path: "/" };
export function token(req: Request) {
  return req.headers.cookie?.split(/;\s*/).find(s => s.startsWith(cookie + "="))?.slice(cookie.length + 1);
}

export const requireAccount: RequestHandler = async (req, res, next) => {
  const value = token(req);
  const actor = value && await authenticate(value);
  if (!actor || (req.path !== "/session" && req.get("X-Account") !== String(actor.userId))) throw new Failure(401, "SESSION", "دوباره وارد حساب خود شوید.");
  res.locals.actor = actor;
  next();
};

export const throttle: RequestHandler = async (req, _res, next) => {
  if (!await acceptRequest(req.ip ?? "unknown", req.route.path)) throw limited();
  next();
};
