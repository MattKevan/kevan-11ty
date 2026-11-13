import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import redirects from "./src/integrations/redirects";

export default defineConfig({
  site: "https://kevan.tv",
  output: "static",
  trailingSlash: "always",
  build: {
    format: "directory",
  },
  integrations: [redirects()],
  vite: {
    plugins: [tailwindcss()],
  },
});
