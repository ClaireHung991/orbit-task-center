// Test-only component harness. Not a Next route and never shipped in the app.
import React from "react";
import { createRoot } from "react-dom/client";
import { OrbitShell } from "../../src/components/orbit-shell";
import "../../src/app/globals.css";
createRoot(document.getElementById("root")!).render(
  <OrbitShell displayName="Claire" />,
);
