import { test as base, expect } from "@playwright/test";
import { once } from "node:events";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
const execute = promisify(execFile);
import { createApp } from "../../server/app.js";
import { createStore } from "../../server/store.js";
const test = base.extend({
  // A separate browser server allows bounded cleanup on Windows as well as Unix.
  browser: [
    async ({ playwright }, use) => {
      const server = await playwright.chromium.launchServer({
        headless: true,
        args: ["--no-proxy-server"],
      });
      const browser = await playwright.chromium.connect(server.wsEndpoint());
      try {
        await use(browser);
      } finally {
        let timer;
        await Promise.race([
          server.close(),
          new Promise((resolve) => {
            timer = setTimeout(resolve, 5000);
          }),
        ]);
        clearTimeout(timer);
        if (server.process().exitCode === null) {
          if (process.platform === "win32") {
            // Terminate only the isolated browser process tree created above.
            await execute(
              "taskkill.exe",
              ["/PID", String(server.process().pid), "/T", "/F"],
              { windowsHide: true, timeout: 10000 },
            );
          } else {
            await server.kill();
          }
        }
      }
    },
    { scope: "worker" },
  ],
  baseURL: async ({}, use) => {
    const store = createStore(":memory:");
    const server = createApp(store).listen(0, "127.0.0.1");
    await once(server, "listening");
    try {
      await use("http://127.0.0.1:" + server.address().port);
    } finally {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
      store.close();
    }
  },
});
test("desktop: match, dialog focus, matches detail, and persisted reload", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(page.getByTestId("profile-card")).toHaveAccessibleName(
    "Ananya, 23",
  );
  await expect
    .poll(() =>
      page.locator(".profile-photo").evaluate((img) => img.naturalWidth),
    )
    .toBeGreaterThan(0);
  await page.screenshot({
    path: "docs/screenshots/desktop.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Like Ananya", exact: true }).click();
  const modal = page.getByRole("dialog");
  await expect(modal).toBeVisible();
  await expect(modal.getByRole("heading")).toHaveText("It's a match!");
  await expect(
    modal.getByRole("button", { name: "See your matches" }),
  ).toBeFocused();
  await page.screenshot({ path: "docs/screenshots/match.png", fullPage: true });
  await modal.getByRole("button", { name: "See your matches" }).click();
  await expect(page.locator(".match-tile")).toHaveCount(1);
  await page.locator(".match-tile").click();
  await expect(page.getByRole("dialog")).toContainText(
    "You both liked each other.",
  );
  await page.keyboard.press("Escape");
  await page.reload();
  await expect(page.getByTestId("profile-card")).toHaveAccessibleName(
    "Arjun, 25",
  );
  await page
    .getByRole("navigation")
    .getByRole("button", { name: /Matches/ })
    .click();
  await expect(page.locator(".match-tile")).toHaveCount(1);
  expect(errors).toEqual([]);
});
test("one-sided like stays private; pass is permanent; Home is blank", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Pass on Ananya", exact: true })
    .click();
  await expect(page.getByTestId("profile-card")).toHaveAccessibleName(
    "Arjun, 25",
  );
  await page.getByRole("button", { name: "Like Arjun", exact: true }).click();
  await expect(page.getByTestId("profile-card")).toHaveAccessibleName(
    "Meera, 22",
  );
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page
    .getByRole("navigation")
    .getByRole("button", { name: /Matches/ })
    .click();
  await expect(
    page.getByRole("heading", { name: "Good things take a little curiosity." }),
  ).toBeVisible();
  await page
    .getByRole("navigation")
    .getByRole("button", { name: "Home", exact: true })
    .click();
  await expect(page.getByRole("main")).toBeEmpty();
  await page.reload();
  await expect(page.getByTestId("profile-card")).toHaveAccessibleName(
    "Meera, 22",
  );
});
test("mobile layout and drag gestures: right like, left pass, short drag cancels", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const card = page.getByTestId("profile-card");
  await expect(card).toBeVisible();
  await page.screenshot({
    path: "docs/screenshots/mobile.png",
    fullPage: true,
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  let box = await card.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + 130);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 40, box.y + 130, { steps: 5 });
  await page.mouse.up();
  await expect(card).toHaveAccessibleName("Ananya, 23");
  await page.mouse.move(box.x + box.width / 2, box.y + 130);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 130, box.y + 130, {
    steps: 10,
  });
  await page.mouse.up();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Keep discovering" }).click();
  await expect(card).toHaveAccessibleName("Arjun, 25");
  box = await card.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + 130);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 - 130, box.y + 130, {
    steps: 10,
  });
  await page.mouse.up();
  await expect(card).toHaveAccessibleName("Meera, 22");
});
test("actual mobile touch swipes record a like", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  await page.goto(baseURL);
  await expect(page.getByTestId("profile-card")).toBeVisible();
  const box = await page.getByTestId("profile-card").boundingBox();
  const cdp = await context.newCDPSession(page);
  const x = box.x + box.width / 2,
    y = box.y + 120;
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x, y }],
  });
  for (let i = 1; i <= 10; i++)
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: x + i * 13, y }],
    });
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await expect(page.getByRole("dialog")).toBeVisible();
  await context.close();
});
test("keyboard swipes work and network failures retain the current card for retry", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByTestId("profile-card")).toBeVisible();
  await page.route("**/api/swipe", (route) =>
    route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({ error: "Temporary connection problem." }),
    }),
  );
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("alert")).toContainText(
    "Temporary connection problem.",
  );
  await expect(page.getByTestId("profile-card")).toHaveAccessibleName(
    "Ananya, 23",
  );
  await page.unroute("**/api/swipe");
  await page
    .getByRole("button", { name: "Pass on Ananya", exact: true })
    .click();
  await expect(page.getByTestId("profile-card")).toHaveAccessibleName(
    "Arjun, 25",
  );
  await page.locator("h1").click();
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByTestId("profile-card")).toHaveAccessibleName(
    "Meera, 22",
  );
});
test("exhausted feed shows an empty state that survives reload", async ({
  page,
  request,
}) => {
  const feed = await (await request.get("/feed")).json();
  for (const profile of feed.profiles)
    await request.post("/swipe", {
      data: { profileId: profile.id, action: "pass" },
    });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "You're all caught up." }),
  ).toBeVisible();
  await expect(page.getByTestId("profile-card")).toHaveCount(0);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "You're all caught up." }),
  ).toBeVisible();
  await page.screenshot({ path: "docs/screenshots/empty.png", fullPage: true });
});
test("initial feed failure offers a working retry", async ({ page }) => {
  await page.route("**/api/feed", (route) =>
    route.fulfill({
      status: 503,
      contentType: "application/json",
      body: '{"error":"Connection unavailable."}',
    }),
  );
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
  await page.unroute("**/api/feed");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByTestId("profile-card")).toHaveAccessibleName(
    "Ananya, 23",
  );
});
