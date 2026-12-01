import { test, expect, type Page } from "@playwright/test";
import type { Task } from "../../src/domain/tasks";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
const id = "00000000-0000-4000-8000-000000000010";
async function workspace(page: Page) {
  let tasks: Task[] = [];
  await page.route("**/api/workspace", (route) =>
    route.fulfill({
      json: {
        tasks,
        projects: [],
        sections: [],
        labels: [],
        task_labels: [],
        task_positions: [],
      },
    }),
  );
  await page.route("**/api/tasks", async (route) => {
    const data = route.request().postDataJSON();
    if (route.request().method() === "POST") {
      if (data.id)
        tasks = tasks.map((t) => (t.id === data.id ? { ...t, ...data } : t));
      else
        tasks.push({
          ...data,
          id,
          status: "todo",
          created_at: "2026-12-01T04:00:00Z",
          updated_at: "2026-12-01T04:00:00Z",
          completed_at: null,
        });
    } else if (route.request().method() === "PATCH")
      tasks = tasks.map((t) => ({
        ...t,
        status: data.completed ? "completed" : "todo",
        completed_at: data.completed ? "2026-12-01T04:00:00Z" : null,
      }));
    else tasks = [];
    await route.fulfill({ json: { ok: true, id } });
  });
  await page.clock.install({ time: new Date("2026-12-01T04:00:00Z") });
  await page.goto("http://127.0.0.1:4173");
  await expect(
    page.getByRole("heading", { name: "Focus for today" }),
  ).toBeVisible();
}
test("unconfigured production app fails closed and APIs reject unauthenticated access", async ({
  page,
  request,
}) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
  await expect(
    page.getByRole("heading", { name: "Welcome to Orbit" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Continue with Google" }),
  ).toHaveCount(0);
  for (const path of ["/api/workspace", "/api/tasks", "/api/commands"]) {
    const response =
      path === "/api/workspace"
        ? await request.get(path)
        : await request.post(path, { data: { title: "Unauthorized" } });
    expect(response.status()).toBe(401);
  }
});
test("component harness: create, edit, complete, restore and delete task with mocked transport", async ({
  page,
  isMobile,
}) => {
  await workspace(page);
  if (isMobile)
    await page
      .getByRole("button", { name: "Add task", exact: true })
      .last()
      .click();
  else await page.keyboard.press("q");
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Task title *").fill("Verify Orbit");
  await dialog.getByLabel("Date", { exact: true }).fill("2026-12-01");
  await dialog
    .getByRole("button", { name: "Create task", exact: true })
    .click();
  await expect(dialog).not.toBeVisible();
  await expect(
    page.getByRole("button", { name: "Complete Verify Orbit", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Edit Verify Orbit", exact: true })
    .click();
  await dialog.getByLabel("Task title *").fill("Verified Orbit");
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await page.getByRole("button", { name: "Complete Verified Orbit" }).click();
  if (isMobile) await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole("button", { name: "Completed", exact: true }).click();
  await page.getByRole("button", { name: "Restore Verified Orbit" }).click();
  await page.getByRole("button", { name: "Home", exact: true }).first().click();
  await page.getByRole("button", { name: "Edit Verified Orbit" }).click();
  page.once("dialog", (d) => d.accept());
  await dialog.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Complete Verified Orbit" }),
  ).toHaveCount(0);
});
test("failed save retains editor input and Escape closes without writing", async ({
  page,
  isMobile,
}) => {
  await workspace(page);
  await page.route("**/api/tasks", (r) =>
    r.fulfill({
      status: 409,
      json: { error: "This item changed. Reload before saving again." },
    }),
  );
  if (isMobile)
    await page
      .getByRole("button", { name: "Add task", exact: true })
      .last()
      .click();
  else await page.keyboard.press("q");
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Task title *").fill("Keep this draft");
  await dialog
    .getByRole("button", { name: "Create task", exact: true })
    .click();
  await expect(dialog.getByRole("alert")).toContainText("This item changed");
  await expect(dialog.getByLabel("Task title *")).toHaveValue(
    "Keep this draft",
  );
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
});
test("shell uses V11 geometry and tokens at equivalent viewports", async ({
  page,
  isMobile,
}, testInfo) => {
  await workspace(page);
  const app = await page.evaluate(() => ({
    sidebar: document.querySelector(".sidebar")!.getBoundingClientRect().width,
    font: getComputedStyle(document.documentElement).fontSize,
    background: getComputedStyle(document.body).backgroundColor,
    heading: getComputedStyle(document.querySelector("h1")!).fontSize,
  }));
  await page.screenshot({
    path: testInfo.outputPath("implementation-shell.png"),
    fullPage: true,
  });
  // Serve untouched reference in the same browser origin; no remote application data.
  await page.route("**/v11-reference", (r) =>
    r.fulfill({
      contentType: "text/html",
      body: readFileSync(resolve("design/prototype-v11.html"), "utf8"),
    }),
  );
  await page.goto("http://127.0.0.1:4173/v11-reference");
  // The reference keeps state inside an IIFE. Seed its documented local storage
  // only in this isolated browser context, then reload the untouched HTML.
  await page.evaluate(() =>
    localStorage.setItem(
      "orbit-productivity-prototype-v1",
      JSON.stringify({
        tasks: [],
        projects: [],
        resources: [],
        events: [],
        labels: [],
        calendarVisible: [],
        taskOrders: {},
        resourcePlacements: { home: [], projects: {} },
      }),
    ),
  );
  await page.reload();
  const reference = await page.evaluate(() => ({
    sidebar: document.querySelector(".sidebar")!.getBoundingClientRect().width,
    font: getComputedStyle(document.documentElement).fontSize,
    background: getComputedStyle(document.body).backgroundColor,
    heading: getComputedStyle(document.querySelector("h1")!).fontSize,
  }));
  await page.screenshot({
    path: testInfo.outputPath("v11-reference.png"),
    fullPage: true,
  });
  expect(app.font).toBe(reference.font);
  expect(app.background).toBe(reference.background);
  expect(app.heading).toBe(reference.heading);
  if (!isMobile) expect(app.sidebar).toBe(reference.sidebar);
});

test("pointer drag moves a task to another day without opening its editor (mocked transport)", async ({
  page,
  isMobile,
}) => {
  test.skip(
    isMobile,
    "Pointer workflow; real touch drag still requires device verification.",
  );
  await workspace(page);
  await page.keyboard.press("q");
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Task title *").fill("Move this task");
  await dialog.getByLabel("Date", { exact: true }).fill("2026-12-01");
  await dialog
    .getByRole("button", { name: "Create task", exact: true })
    .click();
  let command: Record<string, unknown> | undefined;
  await page.route("**/api/commands", async (r) => {
    command = r.request().postDataJSON();
    await r.fulfill({ json: { ok: true } });
  });
  await page
    .getByRole("button", { name: "Upcoming", exact: true })
    .first()
    .click();
  const source = page.getByRole("group", { name: "Move Move this task" });
  const target = page.locator(".daily-col").nth(1).locator(".task-drop-zone");
  const a = await source.boundingBox(),
    b = await target.boundingBox();
  expect(a).not.toBeNull();
  expect(b).not.toBeNull();
  await page.mouse.move(a!.x + a!.width / 2, a!.y + a!.height / 2);
  await page.mouse.down();
  await page.mouse.move(a!.x + a!.width / 2 + 12, a!.y + a!.height / 2, {
    steps: 3,
  });
  await page.mouse.move(b!.x + b!.width / 2, b!.y + 30, { steps: 15 });
  await page.mouse.up();
  await expect.poll(() => command?.target_key).toBe("2026-12-02");
  expect(command?.action).toBe("move_task");
  await expect(page.getByRole("dialog")).not.toBeVisible();
});

test("dark theme persists as a local preference; no business data is stored locally", async ({
  page,
  isMobile,
}) => {
  await workspace(page);
  if (isMobile)
    await page.getByRole("button", { name: "Settings", exact: true }).click();
  else {
    await page.getByRole("button", { name: "C Claire ⌄" }).click();
    await page.getByRole("button", { name: "Settings", exact: true }).click();
  }
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "dark", exact: true })
    .click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([
    "orbit-theme",
  ]);
});

test("resource archive and restore retain placements; editing updates shared display (mocked transport)", async ({
  page,
  isMobile,
}) => {
  await workspace(page);
  if (isMobile) await page.setViewportSize({ width: 1440, height: 1000 });
  let resource = {
    id: "00000000-0000-4000-8000-000000000020",
    name: "Reference",
    url: "https://example.test/",
    icon: "🔗",
    status: "active",
  };
  const placements = [
    {
      id: "00000000-0000-4000-8000-000000000021",
      resource_id: resource.id,
      project_id: null,
      position: 1024,
    },
  ];
  await page.route("**/api/workspace", (r) =>
    r.fulfill({
      json: {
        tasks: [],
        projects: [],
        sections: [],
        labels: [],
        task_labels: [],
        task_positions: [],
        resources: [resource],
        resource_placements: placements,
      },
    }),
  );
  await page.route("**/api/commands", async (r) => {
    const b = r.request().postDataJSON();
    if (b.action === "change_resource")
      resource = { ...resource, status: b.archived ? "archived" : "active" };
    if (b.action === "save_resource")
      resource = { ...resource, name: b.name, url: b.url, icon: b.icon };
    await r.fulfill({ json: { result: resource.id } });
  });
  await page.reload();
  await page.getByRole("button", { name: "Resources", exact: true }).click();
  await page.getByLabel("Actions for Reference").click();
  await page
    .getByRole("button", { name: "Archive resource", exact: true })
    .click();
  await expect(page.getByRole("link", { name: /Reference/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Archived", exact: true }).click();
  await page.getByLabel("Actions for Reference").click();
  await page.getByRole("button", { name: "Restore resource" }).click();
  await page.getByRole("button", { name: "Active", exact: true }).click();
  await page.getByLabel("Actions for Reference").click();
  await page
    .getByRole("button", { name: "Edit resource", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByLabel("Name", { exact: true })
    .fill("Updated reference");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Save resource" })
    .click();
  await page.getByRole("button", { name: "Home", exact: true }).first().click();
  await expect(
    page.getByRole("link", { name: /Updated reference/ }),
  ).toBeVisible();
  expect(placements).toHaveLength(1);
});
