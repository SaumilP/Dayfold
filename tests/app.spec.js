import { test, expect } from "@playwright/test";
const click = (p, name) => p.getByRole("button", { name, exact: true }).click();
const password = "test passphrase for isolated fixtures";
async function login(p) {
  await p.locator(".gate input[name=pass]").fill(password);
  if (await p.locator(".gate input[name=again]").count())
    await p.locator(".gate input[name=again]").fill(password);
  await p.locator(".gate button").click();
  await expect(p.locator("nav")).toBeVisible();
}
test.beforeEach(async ({ page: p }, testInfo) => {
  // Capture the app's timers before main.js registers its intervals.
  if (testInfo.tags.includes("@clock")) await p.clock.install();
  p.on("dialog", (d) => d.accept());
  await p.goto("/");
  await login(p);
  await expect(p.locator("h1")).toBeVisible();
});
test("navigate and verify width", async ({ page: p }) => {
  for (let v of [
    "Tasks",
    "Routines",
    "Lists",
    "Calendar",
    "Money",
    "Notes",
    "Today",
  ]) {
    await click(p, v);
    if (v !== "Today") await expect(p.locator("h1")).toHaveText(v);
    expect(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
  }
});
test("create, persist, complete, find, delete", async ({ page: p }) => {
  await click(p, "Start empty");
  await click(p, "Confirm");
  await click(p, "Add Task");
  await p.getByLabel("Title", { exact: true }).fill("Morning walk");
  await click(p, "Save");
  await click(p, "Complete Morning walk");
  await p.reload();
  await login(p);
  await expect(p.getByText("1 of 1 complete")).toBeVisible();
  await click(p, "Search");
  await p.locator("[name=query]").fill("walk");
  await click(p.locator("dialog"), "Morning walk");
  await click(p, "Delete");
  await click(p, "Confirm");
  await expect(p.getByText("0 of 0 complete")).toBeVisible();
});
test("pay bill, export, clear and restore", async ({ page: p }) => {
  await click(p, "Money");
  await click(p, "Complete Home internet");
  await click(p, "Settings");
  let download = p.waitForEvent("download");
  await click(p, "Export JSON");
  let file = await (await download).path();
  await click(p, "Settings");
  await click(p.locator("dialog"), "Start empty");
  await click(p, "Confirm");
  await click(p, "Settings");
  await p.locator("input[type=file]").setInputFiles(file);
  await click(p, "Confirm");
  await expect(p.locator("dialog[open]")).toHaveCount(0);
  await click(p, "Money");
  await expect(
    p.getByRole("button", { name: "Undo Home internet" }),
  ).toBeVisible();
});
test("add every type and reopen", async ({ page: p }) => {
  await click(p, "Start empty");
  await click(p, "Confirm");
  for (const kind of [
    "Task",
    "Event",
    "Routine",
    "Habit",
    "List item",
    "Income",
    "Expense",
    "Bill",
    "Note",
  ]) {
    await click(p, "New");
    await p.locator("[name=kind]").selectOption(kind);
    await p.locator("[name=title]").fill("Test " + kind);
    if (await p.locator("[name=time]").count())
      await p.locator("[name=time]").fill("08:00");
    if (await p.locator("[name=amount]").count())
      await p.locator("[name=amount]").fill("10.50");
    await click(p, "Save");
    await expect(p.locator("dialog[open]")).toHaveCount(0);
  }
  await p.reload();
  await login(p);
  await click(p, "Search");
  await expect(p.locator("#results button")).toHaveCount(9);
});
test("reject malformed backup without changing planner", async ({
  page: p,
}) => {
  await click(p, "Settings");
  await p.locator("input[type=file]").setInputFiles({
    name: "broken.json",
    mimeType: "application/json",
    buffer: Buffer.from("{}"),
  });
  await expect(p.getByText(/Could not restore/)).toBeVisible();
  await click(p, "OK");
  await click(p, "Close");
  await expect(p.getByText("Pick up fresh flowers")).toBeVisible();
});
test("a crowded date keeps its full agenda and readable overflow", async ({
  page: p,
}) => {
  await click(p, "Calendar");
  const cell = p.locator(".month .selected");
  const agenda = p.locator(".agenda .entry");
  const title = "Architecture planning meeting " + "0123456789".repeat(8);
  await click(p, "Add Event");
  await p.locator("[name=title]").fill(title);
  await p.locator("[name=time]").fill("07:30");
  await click(p, "Save");
  await expect(agenda).toHaveCount(9);
  await expect(agenda.first()).toContainText(title);
  if (p.viewportSize().width > 1020) {
    await expect(cell.locator(".more")).toHaveText("+7 more");
    expect(
      await cell.evaluate(
        (el) =>
          el.scrollHeight <= el.clientHeight &&
          [...el.children].every((c) => c.scrollHeight <= c.clientHeight),
      ),
    ).toBe(true);
  } else {
    await expect(cell.locator(".count")).toHaveText("9");
    await expect(cell.locator(".count")).toBeVisible();
  }
  expect(
    await agenda.evaluateAll((entries) =>
      entries.every(
        (e) =>
          e.scrollWidth <= e.clientWidth && e.scrollHeight <= e.clientHeight,
      ),
    ),
  ).toBe(true);
  const selector = await cell.getAttribute("data-action");
  await p.locator(".month button:not(.selected):not(.muted)").first().click();
  await p.locator('[data-action="' + selector + '"]').click();
  await expect(agenda).toHaveCount(9);
  await agenda.last().click();
  await expect(p.locator("dialog[open]")).toBeVisible();
});
test("water, undo, goal, priority and review persist", async ({ page: p }) => {
  await click(p, "Add 250 ml");
  await click(p, "Add 500 ml");
  await click(p, "Undo last drink");
  await click(p, "Custom amount");
  await p.locator("[name=goal]").fill("1800");
  await p.locator("[name=drink]").fill("120");
  await click(p, "Save water");
  await click(p, "Pin Pick up fresh flowers");
  await p.reload();
  await login(p);
  await expect(p.locator(".drinks .digits")).toContainText("370 / 1800 ml");
  await expect(p.locator(".starred")).toHaveCount(1);
  await click(p, "Open weekly review");
  await expect(p.getByText("370 ml", { exact: true })).toBeVisible();
  await click(p, "Close");
  await click(p, "Next week");
  await expect(p.locator(".drinks .digits")).toContainText("0 / 1800 ml");
});
test(
  "timer pauses, survives reload and logs one session",
  { tag: "@clock" },
  async ({ page: p }) => {
    await click(p, "Timer settings");
    await p.locator("[name=n0]").fill("1");
    await click(p, "Save timer");
    await click(p, "Start focus");
    await p.clock.fastForward(15000);
    await click(p, "Tasks");
    await click(p, "Pause");
    const time = await p.locator("[data-clock]").innerText();
    await p.clock.fastForward(120000);
    await expect(p.locator("[data-clock]")).toHaveText(time);
    await click(p, "Resume");
    await p.reload();
    await login(p);
    await p.clock.fastForward(65000);
    await expect(p.getByText(/1 completed · 1 min/)).toBeVisible();
    await click(p, "Skip break");
    await expect(p.locator("[data-clock]")).toHaveText("01:00");
  },
);
test("upgrade a v1.1 planner and round-trip new data", async ({ page: p }) => {
  const legacy = {
    version: 1,
    currency: "GBP",
    items: [
      {
        id: "old-1",
        title: "Kept note",
        kind: "Note",
        day: "2026-01-01",
        time: "",
        body: "Old planner",
        group: "",
        checked: false,
        amount: 0,
        days: [1],
        log: [],
      },
    ],
  };
  await p.evaluate(
    (data) => localStorage.setItem("dayfold.v1", JSON.stringify(data)),
    legacy,
  );
  await p.reload();
  await login(p);
  await click(p, "Add 250 ml");
  await click(p, "Settings");
  const wait = p.waitForEvent("download");
  await click(p, "Export JSON");
  const path = await (await wait).path();
  await click(p, "Add 500 ml");
  await click(p, "Settings");
  await p.locator("input[type=file]").setInputFiles(path);
  await click(p, "Confirm");
  await expect(p.locator(".drinks .digits")).toContainText("250 / 2000 ml");
  await click(p, "Notes");
  await expect(p.getByText("Kept note")).toBeVisible();
});
test("encrypted login, wrong password and password rotation", async ({
  page: p,
}) => {
  const saved = () => p.evaluate(() => localStorage.getItem("dayfold.v1"));
  const envelope = JSON.parse(await saved());
  expect(envelope.vault).toBe(1);
  expect(await saved()).not.toContain("Coffee with Maya");
  await click(p, "Lock planner");
  await p.locator(".gate input").fill("wrong password");
  await click(p, "Unlock");
  await expect(p.getByRole("alert")).toContainText("Unable to unlock");
  await expect(p.locator("nav")).toHaveCount(0);
  expect(JSON.parse(await saved())).toEqual(envelope);
  await login(p);
  await click(p, "Settings");
  await click(p, "Change password");
  await p.locator("[name=current]").fill(password);
  for (let k of ["pass", "again"])
    await p.locator("[name=" + k + "]").fill(password + " new");
  await p.locator("dialog .primary").click();
  await expect(p.locator("dialog[open]")).toHaveCount(0);
  expect(JSON.parse(await saved()).salt).not.toBe(envelope.salt);
  await click(p, "Lock planner");
  await p.locator(".gate input").fill(password + " new");
  await click(p, "Unlock");
  await expect(p.getByText("Coffee with Maya")).toBeVisible();
});
test("motion on all tabs and reduced motion", async ({ page: p }) => {
  await p.emulateMedia({ reducedMotion: "no-preference" });
  for (const v of [
    "Tasks",
    "Routines",
    "Calendar",
    "Lists",
    "Money",
    "Notes",
    "Today",
  ]) {
    await click(p, v);
    await expect(p.locator(".land.live svg")).toHaveCount(1);
    expect(
      await p
        .locator(".land")
        .evaluate((el) => el.getAnimations({ subtree: true }).length),
    ).toBeGreaterThan(0);
  }
  await click(p, "Settings");
  await p.locator("[name=motion]").selectOption("Reduced");
  await click(p, "Save settings");
  await click(p, "Notes");
  await expect(p.locator(".land.live")).toHaveCount(0);
});
test("idle lock hides open forms", { tag: "@clock" }, async ({ page: p }) => {
  await click(p, "New");
  const form = p.locator("dialog[open]");
  await expect(form).toBeVisible();
  await p.clock.fastForward(14 * 60000);
  await expect(form).toBeVisible();
  // Cross the 15-minute deadline and allow for the 5-second polling interval.
  await p.clock.fastForward(70_000);
  await expect(p.getByRole("button", { name: "Unlock" })).toBeVisible();
  await expect(form).toHaveCount(0);
  await expect(p.locator("nav")).toHaveCount(0);
});
test("restore an encrypted export into a different vault", async ({
  page: p,
  browser,
}) => {
  await click(p, "Settings");
  const saved = p.waitForEvent("download");
  await click(p, "Export JSON");
  const file = await (await saved).path();
  const other = await browser.newPage();
  try {
    await other.goto(p.url());
    for (const k of ["pass", "again"])
      await other
        .locator(".gate [name=" + k + "]")
        .fill(password + " different");
    await click(other, "Create password");
    await click(other, "Start empty");
    await click(other, "Confirm");
    await click(other, "Settings");
    await other.locator("input[type=file]").setInputFiles(file);
    await other.locator("dialog [name=pass]").fill(password);
    await click(other, "Read backup");
    await click(other, "Confirm");
    await expect(other.getByText("Coffee with Maya")).toBeVisible();
    await other.reload();
    await other.locator(".gate [name=pass]").fill(password + " different");
    await click(other, "Unlock");
    await expect(other.getByText("Coffee with Maya")).toBeVisible();
  } finally {
    await other.close();
  }
});
