import "server-only";
import { appOrigin } from "./config";
export async function mutationBody(request: Request) {
  if (request.headers.get("origin") !== appOrigin())
    throw new Error("Forbidden origin");
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    throw new Error("JSON required");
  if (Number(request.headers.get("content-length") || 0) > 65536)
    throw new Error("Request too large");
  const reader = request.body?.getReader();
  if (!reader) throw new Error("JSON required");
  const decoder = new TextDecoder();
  let text = "",
    size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 65536) {
      await reader.cancel();
      throw new Error("Request too large");
    }
    text += decoder.decode(value, { stream: true });
  }
  text += decoder.decode();
  return JSON.parse(text) as unknown;
}
export function failure(message: string, status = 400) {
  return Response.json(
    { error: message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}
export function databaseFailure(error: { code?: string; message?: string }) {
  if (error.code === "40001")
    return failure("This item changed. Reload before saving again.", 409);
  if (error.code === "23505") return failure("This item already exists.", 409);
  if (error.code === "42501") return failure("Access denied.", 403);
  return failure(
    "The change could not be saved. Check the fields and try again.",
    400,
  );
}
