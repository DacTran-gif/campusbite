/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Published at https://dactran-gif.github.io/campusbite/
export default defineConfig({
  base: "/campusbite/",
  plugins: [react()],
  test: {
    include: ["src/**/*.test.ts"],
  },
});
