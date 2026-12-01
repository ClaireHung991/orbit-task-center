import { describe, it, expect } from "vitest";
import {
  taskInput,
  classifyDue,
  localDate,
  shiftDate,
  orderTasks,
  normalizedResourceUrl,
} from "../../src/domain/tasks";
describe("approved task/date rules", () => {
  it("validates leap days and date/time dependency", () => {
    expect(
      taskInput.safeParse({ title: "x", due_date: "2025-02-29" }).success,
    ).toBe(false);
    expect(taskInput.safeParse({ title: "x", due_time: "09:00" }).success).toBe(
      false,
    );
    expect(
      taskInput.safeParse({
        title: "x",
        due_date: "2024-02-29",
        due_time: "09:00",
      }).success,
    ).toBe(true);
  });
  it("uses local dates, not elapsed hours, across midnight and DST", () => {
    const instant = new Date("2026-01-01T01:00:00Z");
    expect(localDate(instant, "Asia/Taipei")).toBe("2026-01-01");
    expect(localDate(instant, "America/Chicago")).toBe("2025-12-31");
    expect(shiftDate("2026-03-08", 1)).toBe("2026-03-09");
    expect(shiftDate("2026-01-01", -1)).toBe("2025-12-31");
  });
  it("classifies due-today regardless of time and excludes completed/undated", () => {
    expect(
      classifyDue({ status: "todo", due_date: "2026-12-01" }, "2026-12-01"),
    ).toBe("today");
    expect(
      classifyDue({ status: "todo", due_date: "2026-11-30" }, "2026-12-01"),
    ).toBe("overdue");
    expect(classifyDue({ status: "todo", due_date: null }, "2026-12-01")).toBe(
      "undated",
    );
    expect(
      classifyDue(
        { status: "completed", due_date: "2026-11-30" },
        "2026-12-01",
      ),
    ).toBe("completed");
  });
  it("priority dominates manual order; does not mutate input", () => {
    const tasks = [
      { id: "low", priority: 4, created_at: "a" },
      { id: "second", priority: 1, created_at: "a" },
      { id: "first", priority: 1, created_at: "a" },
    ];
    expect(
      orderTasks(tasks, { low: 1, second: 30, first: 20 }).map((t) => t.id),
    ).toEqual(["first", "second", "low"]);
    expect(tasks[0].id).toBe("low");
  });
  it("normalizes safe URLs without stripping meaningful query or fragment", () => {
    expect(normalizedResourceUrl(" HTTPS://Example.COM:443/a?q=1#part ")).toBe(
      "https://example.com/a?q=1#part",
    );
    expect(() => normalizedResourceUrl("javascript:alert(1)")).toThrow();
    expect(() =>
      normalizedResourceUrl("https://user:secret@example.com"),
    ).toThrow();
  });
});
