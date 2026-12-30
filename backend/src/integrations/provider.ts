import { Failure } from "../middleware/errors.js";

export const unavailable = () => new Failure(503, "UNAVAILABLE", "سرویس در حال حاضر در دسترس نیست.");

export async function providerRequest(service: "SMS" | "PAYMENT", body: object): Promise<unknown> {
  const endpoint = process.env[service + "_URL"];
  const token = process.env[service + "_TOKEN"];
  if (!endpoint || !token || !endpoint.startsWith("https://")) throw unavailable();
  try {
    const response = await fetch(endpoint, {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(8000),
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (response.ok) return await response.json();
  } catch { throw unavailable(); }
  throw unavailable();
}

