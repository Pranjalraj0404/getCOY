import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
import { createApp } from "../server/app.js";
import { createStore } from "../server/store.js";

async function fixture(fn, filename = ":memory:") {
  const store = createStore(filename);
  const server = createApp(store, { staticDir: "/nonexistent" }).listen(
    0,
    "127.0.0.1",
  );
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port;
  const request = async (path, body) => {
    const res = await fetch(
      base + path,
      body === undefined
        ? undefined
        : {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          },
    );
    return { status: res.status, headers: res.headers, body: await res.json() };
  };
  try {
    return await fn(request, store, base);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    store.close();
  }
}

test("feed has 36 complete adult profiles and exposes only public fields", () =>
  fixture(async (request) => {
    const res = await request("/feed");
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("cache-control"), "no-store");
    assert.equal(res.body.profiles.length, 36);
    assert.equal(new Set(res.body.profiles.map((p) => p.id)).size, 36);
    for (const p of res.body.profiles) {
      assert.deepEqual(Object.keys(p).sort(), [
        "age",
        "bio",
        "id",
        "interests",
        "location",
        "name",
        "photo",
      ]);
      assert.ok(
        p.age >= 18 &&
          p.bio &&
          p.name &&
          p.photo.startsWith("/portraits/") &&
          p.interests.length,
      );
    }
    assert.deepEqual((await request("/matches")).body, { matches: [] });
  }));
test("a one-sided like never exposes an incoming-like signal or creates a match", () =>
  fixture(async (request) => {
    const result = (
      await request("/swipe", { profileId: "p02", action: "like" })
    ).body;
    assert.equal(result.isMatch, false);
    assert.equal(result.matchCreated, false);
    assert.equal(result.match, null);
    assert.deepEqual((await request("/matches")).body.matches, []);
    assert.ok(
      !(await request("/feed")).body.profiles.some((p) => p.id === "p02"),
    );
  }));
test("mutual like creates exactly one match; identical retries are idempotent", () =>
  fixture(async (request) => {
    const first = (
      await request("/swipe", { profileId: "p01", action: "like" })
    ).body;
    assert.equal(first.isMatch, true);
    assert.equal(first.matchCreated, true);
    assert.equal(first.match.profile.name, "Ananya");
    const retry = (
      await request("/swipe", { profileId: "p01", action: "like" })
    ).body;
    assert.equal(retry.isMatch, true);
    assert.equal(retry.matchCreated, false);
    assert.deepEqual(retry.match, first.match);
    assert.equal((await request("/matches")).body.matches.length, 1);
    assert.equal(
      (await request("/swipe", { profileId: "p01", action: "pass" })).status,
      409,
    );
  }));
test("passing someone who liked you never reveals or creates a match", () =>
  fixture(async (request) => {
    const result = (
      await request("/swipe", { profileId: "p01", action: "pass" })
    ).body;
    assert.equal(result.isMatch, false);
    assert.equal(result.match, null);
    assert.equal(
      (await request("/swipe", { profileId: "p01", action: "like" })).status,
      409,
    );
    assert.equal((await request("/matches")).body.matches.length, 0);
  }));
test("concurrent retries cannot duplicate swipes or matches", () =>
  fixture(async (request) => {
    const results = await Promise.all(
      Array.from({ length: 12 }, () =>
        request("/api/swipe", { profileId: "p01", action: "like" }),
      ),
    );
    assert.ok(results.every((r) => r.status === 200));
    assert.equal(results.filter((r) => r.body.matchCreated).length, 1);
    assert.equal((await request("/api/matches")).body.matches.length, 1);
    assert.equal((await request("/api/feed")).body.profiles.length, 35);
  }));
test("invalid data, forged user fields, missing profiles and malformed JSON are rejected", () =>
  fixture(async (request, store, base) => {
    for (const body of [
      {},
      null,
      { profileId: "p01", action: "superlike" },
      { profileId: 1, action: "like" },
      { profileId: "p01' OR 1=1", action: "like" },
      { profileId: "p01", action: "like", userId: "someone-else" },
      { profileId: "p01", action: "like", likedYou: true },
    ]) {
      assert.equal((await request("/swipe", body)).status, 400);
    }
    assert.equal(
      (await request("/swipe", { profileId: "p99", action: "like" })).status,
      404,
    );
    const res = await fetch(base + "/swipe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{",
    });
    assert.equal(res.status, 400);
    assert.deepEqual(await res.json(), { error: "Invalid JSON body." });
    const large = await fetch(base + "/swipe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data: "x".repeat(9000) }),
    });
    assert.equal(large.status, 413);
    assert.equal((await request("/api/missing")).status, 404);
    assert.equal((await request("/feed")).body.profiles.length, 36);
  }));
test("all 36 profiles can be passed, leaving a stable empty feed", () =>
  fixture(async (request) => {
    const initial = (await request("/feed")).body.profiles;
    for (const p of initial)
      assert.equal(
        (await request("/swipe", { profileId: p.id, action: "pass" })).status,
        200,
      );
    assert.deepEqual((await request("/feed")).body.profiles, []);
    assert.deepEqual((await request("/matches")).body.matches, []);
  }));
test("swipes and matches survive closing and reopening the database", async () => {
  const dir = mkdtempSync(join(tmpdir(), "coy-test-"));
  const filename = join(dir, "persistent.sqlite");
  try {
    await fixture(async (request) => {
      await request("/swipe", { profileId: "p01", action: "like" });
      await request("/swipe", { profileId: "p02", action: "pass" });
    }, filename);
    await fixture(async (request) => {
      const feed = (await request("/feed")).body.profiles;
      assert.equal(feed.length, 34);
      assert.ok(!feed.some((p) => ["p01", "p02"].includes(p.id)));
      assert.equal(
        (await request("/matches")).body.matches[0].profile.id,
        "p01",
      );
    }, filename);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
test("server code and database files cannot be fetched", () =>
  fixture(async (request) => {
    for (const path of [
      "/server/profiles.js",
      "/server/store.js",
      "/data/coy.sqlite",
      "/incoming-likes",
    ]) {
      assert.equal((await request(path)).status, 404);
    }
  }));
