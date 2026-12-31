import { createHmac, randomInt, createHash } from "node:crypto";
import { localFixedOtp } from "../config/runtime.js";
import { unavailable, providerRequest } from "../integrations/provider.js";

export const hash = (value: string) => createHash("sha256").update(value).digest("hex");
export const newCode = () => localFixedOtp(process.env) ?? randomInt(1_000_000).toString().padStart(6, "0");
export function digest(phone: string, purpose: string, code: string) {
  const secret = process.env.OTP_SECRET;
  if (!secret || secret.length < 32) throw unavailable();
  const prefix = localFixedOtp(process.env) ? "local-fixed:" : "";
  return createHmac("sha256", secret).update(prefix + [phone, purpose, code].join(":")).digest("hex");
}
export interface OtpDelivery { send(phone: string, code: string, record?:(receipt:unknown)=>Promise<void>): Promise<void> }
export const delivery: OtpDelivery = {
  async send(phone, code,record) {
    if (localFixedOtp(process.env) === code) return;
    if (process.env.NODE_ENV === "development" && process.env.OTP_PROVIDER === "terminal" && process.stdout.isTTY) {
      process.stdout.write("Local OTP: " + code + "\n");
      return;
    }
    if (process.env.OTP_PROVIDER !== "https") throw unavailable();
    const receipt = await providerRequest("SMS", { to: "+98" + phone, code }).catch(()=>null);
    await record?.(receipt);
    if (!receipt || typeof receipt !== "object" || !("accepted" in receipt) || receipt.accepted !== true) throw unavailable();
  },
};
