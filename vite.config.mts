import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig } from "vite";

export default defineConfig({
	publicDir: process.env.CF_ASSETS_DIR || "dist",
	plugins: [cloudflare()],
});
