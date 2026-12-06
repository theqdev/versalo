import { defineConfig, fontProviders } from "astro/config";
import { loadEnv } from "vite";

// The public address the page is served from. Canonical and Open Graph URLs are built from it.
// Astro doesn't load .env files into process.env while it reads this config, so load them here:
// a real environment variable (the host's build settings) wins, then .env, then the fallback.
const env = loadEnv(process.env.NODE_ENV || "development", process.cwd(), "");
const site = process.env.SITE_URL || env.SITE_URL || "https://versalo.pages.dev";

export default defineConfig({
  site,
  output: "static",
  build: {
    // Keep CSS in its own hashed file under /_astro/, linked from <head>, instead of inlined into the HTML.
    inlineStylesheets: "never",
  },
  fonts: [
    {
      provider: fontProviders.google(),
      name: "Inter Tight",
      cssVariable: "--font-sans",
      weights: ["400 600"],
      styles: ["normal"],
      subsets: ["latin"],
      formats: ["woff2"],
      display: "swap",
      fallbacks: ["system-ui"],
    },
  ],
  vite: {
    // Let quick tunnels reach the dev and preview servers; the leading dot allows every subdomain.
    server: {
      allowedHosts: [".trycloudflare.com"],
    },
    preview: {
      allowedHosts: [".trycloudflare.com"],
    },
  },
});
