import { describe, it, expect, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { mutationBody } from "../../src/lib/http";
import { appOrigin } from "../../src/lib/config";
describe("mutation boundary", () => {
  it("requires exact configured origin and JSON", async () => {
    vi.stubEnv("APP_URL", "http://localhost:3000");
    await expect(
      mutationBody(
        new Request("http://localhost:3000/api/tasks", {
          method: "POST",
          headers: {
            origin: "https://attacker.test",
            "content-type": "application/json",
          },
          body: "{}",
        }),
      ),
    ).rejects.toThrow("Forbidden origin");
    await expect(
      mutationBody(
        new Request("http://localhost:3000/api/tasks", {
          method: "POST",
          headers: {
            origin: "http://localhost:3000",
            "content-type": "text/plain",
          },
          body: "{}",
        }),
      ),
    ).rejects.toThrow("JSON required");
    const valid = new Request("http://localhost:3000/api/tasks", {
      method: "POST",
      headers: {
        origin: "http://localhost:3000",
        "content-type": "application/json",
      },
      body: '{"title":"Allowed"}',
    });
    expect(await mutationBody(valid)).toEqual({ title: "Allowed" });
    vi.unstubAllEnvs();
  });
  it("bounds body consumption even without content-length", async () => {
    vi.stubEnv("APP_URL", "http://localhost:3000");
    await expect(
      mutationBody(
        new Request("http://localhost:3000/api/tasks", {
          method: "POST",
          headers: {
            origin: "http://localhost:3000",
            "content-type": "application/json",
          },
          body: JSON.stringify({ title: "x".repeat(70000) }),
        }),
      ),
    ).rejects.toThrow("Request too large");
    vi.unstubAllEnvs();
  });
  it("rejects a non-HTTPS production origin", () => {
    vi.stubEnv("APP_URL", "http://orbit.example.test");
    vi.stubEnv("NODE_ENV", "production");
    expect(() => appOrigin()).toThrow("HTTPS");
    vi.unstubAllEnvs();
  });
});
