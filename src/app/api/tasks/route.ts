import { z } from "zod";
import { getOwner } from "@/lib/auth";
import { taskInput } from "@/domain/tasks";
import { mutationBody, failure, databaseFailure } from "@/lib/http";
export async function POST(request: Request) {
  const owner = await getOwner();
  if (!owner) return failure("Sign in required.", 401);
  try {
    const input = taskInput.parse(await mutationBody(request));
    const { data, error } = await owner.supabase.rpc("save_task", {
      payload: input,
    });
    return error ? databaseFailure(error) : Response.json({ id: data });
  } catch {
    return failure("Invalid task or request. Check the fields and try again.");
  }
}
const version = z.object({
  id: z.uuid(),
  updated_at: z.iso.datetime({ offset: true }),
});
export async function PATCH(request: Request) {
  const owner = await getOwner();
  if (!owner) return failure("Sign in required.", 401);
  try {
    const body = version
      .extend({ completed: z.boolean() })
      .parse(await mutationBody(request));
    const { error } = await owner.supabase.rpc("set_task_completed", {
      task_id: body.id,
      completed: body.completed,
      expected_updated_at: body.updated_at,
    });
    return error ? databaseFailure(error) : Response.json({ ok: true });
  } catch {
    return failure("Invalid update request.");
  }
}
export async function DELETE(request: Request) {
  const owner = await getOwner();
  if (!owner) return failure("Sign in required.", 401);
  try {
    const body = version.parse(await mutationBody(request));
    const { error } = await owner.supabase.rpc("delete_task", {
      task_id: body.id,
      expected_updated_at: body.updated_at,
    });
    return error ? databaseFailure(error) : Response.json({ ok: true });
  } catch {
    return failure("Invalid delete request.");
  }
}
