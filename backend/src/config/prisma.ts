import "dotenv/config";

import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../generated/prisma/client.js";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is not defined in environment variables");
}

function databaseTarget(value: string) {
  try {
    const url = new URL(value);
    return { url, user: decodeURIComponent(url.username), password: decodeURIComponent(url.password) };
  } catch { throw new Error("Invalid DATABASE_URL"); }
}
const { url, user, password } = databaseTarget(databaseUrl);

const adapter = new PrismaMariaDb({
  host: url.hostname,
  port: Number(url.port || 3306),
  user, password,
  database: url.pathname.slice(1),
  connectionLimit: 5,
  connectTimeout: 3000,
  acquireTimeout: 5000,
  allowPublicKeyRetrieval: process.env.NODE_ENV !== "production" || ["localhost", "127.0.0.1"].includes(url.hostname),
  ssl: process.env.NODE_ENV === "production" && !["localhost", "127.0.0.1"].includes(url.hostname) ? { rejectUnauthorized: true } : false,
});

export const prisma = new PrismaClient({
  adapter,
});
