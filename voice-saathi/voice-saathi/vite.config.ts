import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // During `npm run dev`, forward API calls to the Express server if it is running.
  server: { proxy: { "/api": "http://localhost:3000" } },
});
