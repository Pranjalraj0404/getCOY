import express from "express";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

export function createApp(store, { staticDir = resolve("dist") } = {}) {
  const app = express();
  app.disable("x-powered-by");
  app.use((req, res, next) => {
    res.set("X-Content-Type-Options", "nosniff");
    res.set("Referrer-Policy", "same-origin");
    res.set(
      "Content-Security-Policy",
      "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
    );
    next();
  });
  app.use(express.json({ limit: "8kb" }));
  const noCache = (req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  };
  app.get(["/feed", "/api/feed"], noCache, (req, res) =>
    res.json({ profiles: store.feed() }),
  );
  app.get(["/matches", "/api/matches"], noCache, (req, res) =>
    res.json({ matches: store.matches() }),
  );
  app.post(["/swipe", "/api/swipe"], noCache, (req, res) => {
    const { profileId, action } = req.body ?? {};
    if (
      typeof profileId !== "string" ||
      !/^p\d{2}$/.test(profileId) ||
      !["like", "pass"].includes(action)
    ) {
      return res
        .status(400)
        .json({
          error: "Provide a valid profileId and an action of like or pass.",
        });
    }
    if (
      Object.keys(req.body).some(
        (key) => !["profileId", "action"].includes(key),
      )
    ) {
      return res
        .status(400)
        .json({ error: "Only profileId and action are accepted." });
    }
    res.json(store.swipe(profileId, action));
  });
  app.get("/api/health", (req, res) => res.json({ status: "ok" }));
  app.use("/api", (req, res) =>
    res.status(404).json({ error: "API route not found." }),
  );
  if (existsSync(staticDir)) {
    app.use(express.static(staticDir));
    app.use((req, res, next) => {
      if (
        req.method === "GET" &&
        req.accepts("html") &&
        !req.path.includes(".")
      )
        return res.sendFile(resolve(staticDir, "index.html"));
      next();
    });
  }
  app.use((req, res) => res.status(404).json({ error: "Not found." }));
  app.use((error, req, res, next) => {
    const status =
      error.type === "entity.too.large" ? 413 : error.status || 500;
    if (status === 500) console.error(error);
    res
      .status(status)
      .json({
        error:
          status === 500
            ? "Something went wrong. Please try again."
            : error.type === "entity.parse.failed"
              ? "Invalid JSON body."
              : error.message,
      });
  });
  return app;
}
