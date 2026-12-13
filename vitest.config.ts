import { defineConfig } from "vitest/config";
// .cache holds a checkout of the public repository; without this its copies of
// the lib tests were run a second time and inflated the reported total.
export default defineConfig({
  test: { exclude: ["node_modules/**", ".cache/**", ".next/**", "output/**", "studies/**"] },
});
