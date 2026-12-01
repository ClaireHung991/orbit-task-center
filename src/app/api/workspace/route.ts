import { getOwner } from "@/lib/auth";
import { failure } from "@/lib/http";
export async function GET() {
  const owner = await getOwner();
  if (!owner) return failure("Sign in required.", 401);
  const tables = [
    "tasks",
    "projects",
    "sections",
    "labels",
    "task_labels",
    "task_positions",
    "reminders",
    "resources",
    "resource_placements",
  ] as const;
  const results = await Promise.all(
    tables.map(async (table) => {
      const rows: Record<string, unknown>[] = [];
      for (let start = 0; ; start += 500) {
        let query = owner.supabase.from(table).select("*");
        query =
          table === "task_labels"
            ? query.order("task_id").order("label_id")
            : query.order("id");
        const { data, error } = await query.range(start, start + 499);
        if (error) return { data: null, error };
        rows.push(...data);
        if (data.length < 500) return { data: rows, error: null };
      }
    }),
  );
  if (results.some((r) => r.error))
    return failure("Unable to load your workspace. Try again.", 503);
  return Response.json(
    Object.fromEntries(results.map((r, i) => [tables[i], r.data])),
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
