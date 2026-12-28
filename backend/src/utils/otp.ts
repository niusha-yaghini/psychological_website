import { createHmac, randomInt, createHash } from "node:crypto";
import { unavailable, providerRequest } from "../integrations/provider.js";

export const hash = (value: string) => createHash("sha256").update(value).digest("hex");
export const newCode = () => randomInt(1_000_000).toString().padStart(6, "0");
export function digest(phone: string, purpose: string, code: string) {
  const secret = process.env.OTP_SECRET;
  if (!secret || secret.length < 32) throw unavailable();
  return createHmac("sha256", secret).update([phone, purpose, code].join(":")).digest("hex");
}
export interface OtpDelivery { send(phone: string, code: string): Promise<void> }
export const delivery: OtpDelivery = {
  async send(phone, code) {
    if (process.env.NODE_ENV === "development" && process.env.OTP_PROVIDER === "terminal" && process.stdout.isTTY) {
      process.stdout.write("Local OTP: " + code + "\n");
      return;
    }
    if (process.env.OTP_PROVIDER !== "https") throw unavailable();
    const receipt = await providerRequest("SMS", { to: "+98" + phone, code });
    if (!receipt || typeof receipt !== "object" || !("accepted" in receipt) || receipt.accepted !== true) throw unavailable();
  },
};
