import { z } from "zod";
export const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((s) => {
    const d = new Date(s + "T12:00:00Z");
    return !isNaN(+d) && d.toISOString().slice(0, 10) === s;
  }, "Invalid calendar date");
const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export const taskInput = z
  .object({
    id: z.uuid().optional(),
    updated_at: z.iso.datetime({ offset: true }).optional(),
    title: z.string().trim().min(1).max(1000),
    description: z.string().max(20000).default(""),
    project_id: z.uuid().nullable().default(null),
    section_id: z.uuid().nullable().default(null),
    priority: z.number().int().min(1).max(4).default(4),
    due_date: dateSchema.nullable().default(null),
    due_time: timeSchema.nullable().default(null),
    reminder_date: dateSchema.nullable().default(null),
    reminder_time: timeSchema.nullable().default(null),
    label_ids: z.array(z.uuid()).max(100).default([]),
  })
  .refine((t) => !t.due_time || Boolean(t.due_date), "Time requires a date")
  .refine(
    (t) => !t.reminder_time || Boolean(t.reminder_date),
    "Reminder time requires a date",
  )
  .refine(
    (t) => !t.section_id || Boolean(t.project_id),
    "Section requires a project",
  )
  .refine(
    (t) => !t.id || Boolean(t.updated_at),
    "Existing tasks require a version",
  );
export type TaskInput = z.infer<typeof taskInput>;
export type Task = Omit<TaskInput, "id" | "updated_at"> & {
  id: string;
  updated_at: string;
  status: "todo" | "completed";
  completed_at: string | null;
  created_at: string;
};
export function localDate(now: Date, timezone: string): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (key: string) => parts.find((p) => p.type === key)!.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}
export function shiftDate(date: string, days: number) {
  const d = new Date(dateSchema.parse(date) + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
export function classifyDue(
  task: Pick<Task, "due_date" | "status">,
  today: string,
) {
  if (task.status === "completed") return "completed";
  if (!task.due_date) return "undated";
  return task.due_date < today
    ? "overdue"
    : task.due_date === today
      ? "today"
      : "upcoming";
}
export function orderTasks<
  T extends Pick<Task, "id" | "priority" | "created_at">,
>(tasks: T[], positions: Record<string, number> = {}) {
  return [...tasks].sort(
    (a, b) =>
      a.priority - b.priority ||
      (positions[a.id] ?? Number.MAX_SAFE_INTEGER) -
        (positions[b.id] ?? Number.MAX_SAFE_INTEGER) ||
      a.created_at.localeCompare(b.created_at) ||
      a.id.localeCompare(b.id),
  );
}
export function normalizedResourceUrl(input: string) {
  const url = new URL(input.trim());
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password
  )
    throw new Error("Use an HTTP(S) URL without credentials.");
  return url.href; // WHATWG canonical scheme/host/default port; preserve path/query/fragment semantics.
}
