import { randomInt } from "node:crypto";
import { once } from "node:events";
import type { Express } from "express";

// Some Windows dynamic ranges include ports blocked by Fetch. Bind directly,
// retrying only collisions, without a separate check-then-listen race.
export async function testServer(app: Express) {
  for (let attempt = 0; attempt < 8; attempt++) {
    const server = app.listen(randomInt(20000, 30000), "127.0.0.1");
    try {
      await once(server, "listening");
      return server;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EADDRINUSE") throw error;
    }
  }
  throw new Error("No available loopback test port");
}
