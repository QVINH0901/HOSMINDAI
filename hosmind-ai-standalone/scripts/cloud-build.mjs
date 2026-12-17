import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export function normalizeNpmEnv(source) {
  const env = { ...source };
  const explicitCache = Object.keys(env).some(
    (key) => key.toLowerCase() === "npm_config_cache",
  );
  // The cloud environment can supply the old cache-dir spelling; npm uses cache.
  for (const key of Object.keys(env)) {
    if (key.toLowerCase() !== "npm_config_cache_dir") continue;
    if (!explicitCache && env[key] && !env.npm_config_cache)
      env.npm_config_cache = env[key];
    delete env[key];
  }
  return env;
}

export function run(mode) {
  const commands = {
    install: ["ci", "--no-fund"],
    build: ["run", "build"],
  };
  if (!Object.hasOwn(commands, mode)) {
    console.error("Usage: node scripts/cloud-build.mjs install|build");
    return 1;
  }
  const result = spawnSync(
    process.platform === "win32" ? "npm.cmd" : "npm",
    commands[mode],
    {
      cwd: fileURLToPath(new URL("..", import.meta.url)),
      env: normalizeNpmEnv(process.env),
      stdio: "inherit",
    },
  );
  if (result.error) console.error(result.error.message);
  return result.status ?? 1;
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
)
  process.exitCode = run(process.argv[2]);
