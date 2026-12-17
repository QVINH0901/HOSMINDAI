import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { normalizeNpmEnv } from "./cloud-build.mjs";

test("normalize the legacy cache-dir key without modifying the source", () => {
  const source = {
    npm_config_cache_dir: "/tmp/hosmind-npm-cache",
    PATH: "/bin",
  };
  assert.deepEqual(normalizeNpmEnv(source), {
    npm_config_cache: "/tmp/hosmind-npm-cache",
    PATH: "/bin",
  });
  assert.equal(source.npm_config_cache_dir, "/tmp/hosmind-npm-cache");
});

test("an explicit npm cache takes priority over legacy upper/lower-case keys", () => {
  assert.deepEqual(
    normalizeNpmEnv({
      NPM_CONFIG_CACHE: "/tmp/explicit-cache",
      NPM_CONFIG_CACHE_DIR: "/tmp/legacy-cache",
      npm_config_cache_dir: "/tmp/another-legacy-cache",
      NPM_CONFIG_LOGLEVEL: "warn",
    }),
    { NPM_CONFIG_CACHE: "/tmp/explicit-cache", NPM_CONFIG_LOGLEVEL: "warn" },
  );
});

test("leave valid build settings and warning output unchanged", () => {
  const source = {
    npm_config_cache: "/tmp/cache",
    npm_config_loglevel: "warn",
    CI: "1",
  };
  assert.deepEqual(normalizeNpmEnv(source), source);
});

test("the approved esbuild version matches the dependency lockfile", () => {
  const pkg = JSON.parse(
    readFileSync(new URL("../package.json", import.meta.url), "utf8"),
  );
  const lock = JSON.parse(
    readFileSync(new URL("../package-lock.json", import.meta.url), "utf8"),
  );
  const version = lock.packages["node_modules/esbuild"].version;
  assert.equal(pkg.allowScripts[`esbuild@${version}`], true);
});
