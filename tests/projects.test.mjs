import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { places } from "../src/world.js";

const urlFor = (repo) => `https://github.com/shentonyan/${repo}`;

test("the README lists the same projects and links as each place", async () => {
  const readme = await readFile(new URL("../README.md", import.meta.url), "utf8");
  const rows = readme.split(/\r?\n/).filter((s) => s.startsWith("|"));
  for (const { name, projects } of places) {
    const row = rows.find((s) => s.split("|")[1].trim() === name);
    assert.ok(row, `Missing README row for ${name}`);
    assert.deepEqual(
      [...row.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)].map((m) => [m[1], m[2]]),
      projects.map((p) => [p.name, urlFor(p.repo)]),
      name,
    );
  }
});

// Public visibility can change independently of the game. Keep deployment offline.
if (process.env.CHECK_PROJECT_LINKS === "1") {
  for (const { projects } of places) {
    for (const { name, repo } of projects) {
      test(`${name} is reachable without signing in`, async () => {
        const url = urlFor(repo);
        const response = await fetch(url, {
          redirect: "manual",
          signal: AbortSignal.timeout(15000),
        });
        await response.body?.cancel();
        assert.equal(response.status, 200, `${url} returned HTTP ${response.status}`);
      });
    }
  }
}
