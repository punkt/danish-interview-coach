import { defineConfig } from "vitest/config";
import os from "node:os";
import path from "node:path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, ".") } },
  test: {
    environment: "node",
    include: ["test/**/*.test.ts"],
    // Tests write reports to a temp folder, never to the project's reports/ folder.
    env: {
      REPORTS_DIR: path.join(os.tmpdir(), `klar-reports-test-${process.pid}`),
    },
  },
});
