import { resolve } from "node:path";
import { createApp } from "./app.js";
import { createStore } from "./store.js";
const store = createStore(
  process.env.DATABASE_PATH || resolve("data/coy.sqlite"),
);
const port = Number(process.env.PORT || 3001);
const server = createApp(store).listen(port, "127.0.0.1", () => {
  console.log(`Coy is ready at http://localhost:${port}`);
});
function shutdown() {
  server.close(() => {
    store.close();
    process.exit(0);
  });
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
