export function demoDatabaseEnabled({ allowPrimary = true } = {}) {
  if (process.env.NODE_ENV !== "development" || process.env.ENABLE_DEMO_API !== "true") return false;
  const url = new URL(process.env.DATABASE_URL ?? "");
  if (!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) return false;
  if (/^\/[a-z0-9_]+_demo(?:_[a-z0-9_]+)?$/i.test(url.pathname)) return true;
  return allowPrimary && process.env.ENABLE_PRIMARY_DEMO_API === "true"
    && url.hostname === "localhost" && Number(url.port || 3306) === 3306
    && url.pathname === "/psychological_clinic";
}
