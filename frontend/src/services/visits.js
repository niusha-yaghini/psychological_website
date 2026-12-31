import { protectedRequest } from "./auth.service";

export const receiptPath = code => /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(code)
  ? "/payments/" + code : "";

export const receiptReturn = search => receiptPath(new URLSearchParams(search).get("receipt"));

export async function getVisits(userId, path, signal) {
  return (await protectedRequest(userId, path, { signal })).data;
}

export async function visitAction(userId, action, body) {
  return (await protectedRequest(userId, action, { method: "POST", body: JSON.stringify(body) })).data;
}
