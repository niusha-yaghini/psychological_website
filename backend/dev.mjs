import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

// Only the explicitly registered checkout uses the Windows training launcher.
// The launcher supplies DATABASE_URL when it starts the underlying watcher.
function localLauncher() {
  const env = process.env;
  if (process.platform !== "win32" || !env.LOCALAPPDATA || env.DATABASE_URL ||
      (env.NODE_ENV && env.NODE_ENV !== "development")) return;
  const dir = join(env.LOCALAPPDATA, "RavanKook", "dev853");
  const registration = join(dir, "backend-path.txt");
  if (!existsSync(registration)) return;
  const registered = readFileSync(registration, "utf8").trim();
  if (registered && resolve(registered).toLowerCase() === process.cwd().toLowerCase()) {
    return join(dir, "Start-Ravankook.ps1");
  }
}

const launcher = localLauncher();
// Windows PowerShell must load its own DPAPI and networking modules, even from pwsh.
const launcherEnv = { ...process.env };
for (const key of Object.keys(launcherEnv)) {
  if (key.toLowerCase() === "psmodulepath") delete launcherEnv[key];
}
const child = launcher
  ? spawnSync("powershell.exe", ["-NoProfile", "-File", launcher, "-BackendOnly"], { stdio: "inherit", env: launcherEnv })
  : spawnSync(process.execPath, [fileURLToPath(import.meta.resolve("tsx/cli")), "watch",
      "src/server.ts", ...process.argv.slice(2)], { stdio: "inherit" });
if (child.error) throw child.error;
process.exitCode = child.status ?? 1;
