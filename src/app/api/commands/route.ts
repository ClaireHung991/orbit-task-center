import { z } from "zod";
import { getOwner } from "@/lib/auth";
import { mutationBody, failure, databaseFailure } from "@/lib/http";
import { normalizedResourceUrl } from "@/domain/tasks";
const uuid = z.uuid(),
  name = z.string().trim().min(1).max(160);
const input = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("report_timezone"),
    zone: z.string().min(1).max(80),
    observed_at: z.iso.datetime({ offset: true }),
  }),
  z.object({ action: z.literal("create_project"), name }),
  z.object({
    action: z.literal("change_project"),
    id: uuid,
    name: name.nullable().default(null),
    archived: z.boolean().nullable().default(null),
    remove: z.boolean().default(false),
  }),
  z.object({
    action: z.literal("save_section"),
    project_id: uuid,
    name,
    id: uuid.nullable().default(null),
  }),
  z.object({ action: z.literal("delete_section"), id: uuid }),
  z.object({
    action: z.literal("reorder_sections"),
    project_id: uuid,
    ids: z.array(uuid).min(1).max(1000),
  }),
  z.object({
    action: z.literal("save_label"),
    name: z.string().trim().min(1).max(80),
    id: uuid.nullable().default(null),
  }),
  z.object({ action: z.literal("delete_label"), id: uuid }),
  z.object({
    action: z.literal("update_profile"),
    name: z.string().trim().min(1).max(80),
    timezone: z.string().min(1).max(80),
  }),
  z.object({
    action: z.literal("save_resource"),
    name: z.string().trim().min(1).max(200),
    url: z.string().max(4096).transform(normalizedResourceUrl),
    icon: z.string().max(32).default("🔗"),
    id: uuid.nullable().default(null),
    place_at: z
      .union([z.literal("home"), uuid])
      .nullable()
      .default(null),
  }),
  z.object({
    action: z.literal("change_resource"),
    id: uuid,
    archived: z.boolean().nullable().default(null),
    remove: z.boolean().default(false),
  }),
  z.object({
    action: z.literal("place_resource"),
    id: uuid,
    project_id: uuid.nullable().default(null),
    remove: z.boolean().default(false),
  }),
  z.object({
    action: z.literal("move_task"),
    id: uuid,
    target_type: z.enum(["daily", "project_section", "inbox", "overdue"]),
    target_key: z.string().max(80),
    before_id: uuid.nullable().default(null),
    updated_at: z.iso.datetime({ offset: true }),
  }),
]);
export async function POST(request: Request) {
  const owner = await getOwner();
  if (!owner) return failure("Sign in required.", 401);
  try {
    const body = input.parse(await mutationBody(request));
    let args: Record<string, unknown>;
    switch (body.action) {
      case "report_timezone":
        args = { zone: body.zone, observed_at: body.observed_at };
        break;
      case "create_project":
        args = { project_name: body.name };
        break;
      case "change_project":
        args = {
          project_id: body.id,
          project_name: body.name,
          archived: body.archived,
          remove: body.remove,
        };
        break;
      case "save_section":
        args = {
          project_id: body.project_id,
          section_name: body.name,
          section_id: body.id,
        };
        break;
      case "delete_section":
        args = { section_id: body.id };
        break;
      case "reorder_sections":
        args = { project_id: body.project_id, section_ids: body.ids };
        break;
      case "save_label":
        args = { label_name: body.name, label_id: body.id };
        break;
      case "delete_label":
        args = { label_id: body.id };
        break;
      case "update_profile":
        args = { profile_name: body.name, profile_timezone: body.timezone };
        break;
      case "save_resource":
        args = {
          resource_name: body.name,
          resource_url: body.url,
          resource_icon: body.icon,
          resource_id: body.id,
          place_at: body.place_at,
        };
        break;
      case "change_resource":
        args = {
          resource_id: body.id,
          archived: body.archived,
          remove: body.remove,
        };
        break;
      case "place_resource":
        args = {
          resource_id: body.id,
          project_id: body.project_id,
          remove: body.remove,
        };
        break;
      case "move_task":
        args = {
          task_id: body.id,
          target_type: body.target_type,
          target_key: body.target_key,
          before_task_id: body.before_id,
          expected_updated_at: body.updated_at,
        };
        break;
    }
    const { data, error } = await owner.supabase.rpc(body.action, args);
    return error ? databaseFailure(error) : Response.json({ result: data });
  } catch {
    return failure("Invalid request.");
  }
}
