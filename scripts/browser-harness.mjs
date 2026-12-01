import { createServer } from "vite";
import { resolve } from "node:path";
const server = await createServer({
  root: resolve("tests/harness"),
  server: {
    host: "127.0.0.1",
    port: 4173,
    strictPort: true,
    fs: { allow: [process.cwd()] },
  },
  resolve: { alias: { "@": resolve("src") } },
  define: {
    "process.env.NEXT_PUBLIC_SUPABASE_URL": '""',
    "process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY": '""',
  },
  esbuild: { jsx: "automatic" },
});
await server.listen();
