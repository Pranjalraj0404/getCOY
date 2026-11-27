import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { profiles, incomingLikes } from "./profiles.js";

export function createStore(filename) {
  if (filename !== ":memory:")
    mkdirSync(dirname(filename), { recursive: true });
  const db = new DatabaseSync(filename);
  db.exec(`PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS profiles (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, age INTEGER NOT NULL,
      photo TEXT NOT NULL, location TEXT NOT NULL, bio TEXT NOT NULL, interests TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS incoming_likes (profile_id TEXT PRIMARY KEY REFERENCES profiles(id));
    CREATE TABLE IF NOT EXISTS swipes (
      profile_id TEXT PRIMARY KEY REFERENCES profiles(id),
      action TEXT NOT NULL CHECK(action IN ('like','pass')), created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS matches (
      profile_id TEXT PRIMARY KEY REFERENCES profiles(id), created_at TEXT NOT NULL
    );`);
  const insert = db.prepare(
    "INSERT OR IGNORE INTO profiles VALUES (?, ?, ?, ?, ?, ?, ?)",
  );
  const like = db.prepare("INSERT OR IGNORE INTO incoming_likes VALUES (?)");
  db.exec("BEGIN");
  try {
    for (const p of profiles) {
      insert.run(
        p.id,
        p.name,
        p.age,
        p.photo,
        p.location,
        p.bio,
        JSON.stringify(p.interests),
      );
      if (incomingLikes.has(p.id)) like.run(p.id);
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    db.close();
    throw error;
  }

  // Explicit public-field allowlist: database metadata and incoming likes never leave the server.
  const publicProfile = (row) => ({
    id: row.id,
    name: row.name,
    age: row.age,
    photo: row.photo,
    location: row.location,
    bio: row.bio,
    interests: JSON.parse(row.interests),
  });
  const matchFor = (id) => {
    const row = db
      .prepare(
        `SELECT p.*, m.created_at AS matched_at FROM matches m
      JOIN profiles p ON p.id = m.profile_id WHERE p.id = ?`,
      )
      .get(id);
    return row
      ? { profile: publicProfile(row), matchedAt: row.matched_at }
      : null;
  };
  return {
    close: () => db.close(),
    feed: () =>
      db
        .prepare(
          `SELECT p.* FROM profiles p WHERE NOT EXISTS
      (SELECT 1 FROM swipes s WHERE s.profile_id = p.id) ORDER BY p.id`,
        )
        .all()
        .map(publicProfile),
    matches: () =>
      db
        .prepare(
          `SELECT p.*, m.created_at AS matched_at FROM matches m
      JOIN profiles p ON p.id = m.profile_id ORDER BY m.created_at DESC, p.id`,
        )
        .all()
        .map((row) => ({
          profile: publicProfile(row),
          matchedAt: row.matched_at,
        })),
    swipe(id, action) {
      db.exec("BEGIN IMMEDIATE");
      try {
        if (!db.prepare("SELECT id FROM profiles WHERE id = ?").get(id)) {
          const error = new Error("Profile not found.");
          error.status = 404;
          throw error;
        }
        const previous = db
          .prepare("SELECT action FROM swipes WHERE profile_id = ?")
          .get(id);
        if (previous && previous.action !== action) {
          const error = new Error("This profile has already been swiped.");
          error.status = 409;
          throw error;
        }
        let matchCreated = false;
        if (!previous) {
          const now = new Date().toISOString();
          db.prepare("INSERT INTO swipes VALUES (?, ?, ?)").run(
            id,
            action,
            now,
          );
          if (
            action === "like" &&
            db
              .prepare("SELECT 1 FROM incoming_likes WHERE profile_id = ?")
              .get(id)
          ) {
            db.prepare("INSERT INTO matches VALUES (?, ?)").run(id, now);
            matchCreated = true;
          }
        }
        const match = matchFor(id);
        db.exec("COMMIT");
        return { profileId: id, action, isMatch: !!match, matchCreated, match };
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
    },
  };
}
