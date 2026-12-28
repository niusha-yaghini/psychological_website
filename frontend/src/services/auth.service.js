import { apiRequest } from "./api";

export const demo = import.meta.env.DEV && import.meta.env.VITE_DEMO === "true";
const post = (path, body) => apiRequest("/auth/" + path, { method: "POST", body: JSON.stringify(body) });
export const requestCode = (phone, purpose) => post("otp", { phone, purpose });
export const verifyCode = async (input) => (await post("verify", input)).data;
export const logoutAccount = (userId) => protectedRequest(userId, "logout", { method: "POST", body: "{}" });
export const session = async () => (await apiRequest("/auth/session")).data;

export async function protectedRequest(userId, path, options = {}) {
  try {
    return await apiRequest("/auth/" + path, { ...options, headers: { "X-Account": String(userId) } });
  } catch (error) {
    if (error.code === "PROFESSIONAL") window.location.replace("/professional");
    if (error.status === 401) window.location.replace("/login");
    throw error;
  }
}
