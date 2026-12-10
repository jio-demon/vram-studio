// @ts-check
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import rehypeVideo from "./src/plugins/rehype-video.mjs";
import rehypeBase from "./src/plugins/rehype-base.mjs";

const BASE = "/vram-studio";

// 站点部署在 GitHub Pages 子目录 /vram-studio/ 下
export default defineConfig({
  site: "https://jio-demon.github.io",
  base: BASE,
  outDir: "./dist",
  publicDir: "./public",
  trailingSlash: "never",
  build: {
    format: "file",          // 产出 blog/m-blind.html，兼容 Pages 无重写规则
    inlineStylesheets: "auto",
  },
  integrations: [sitemap()],
  markdown: {
    rehypePlugins: [rehypeVideo, [rehypeBase, { base: BASE }]],
    shikiConfig: {
      theme: "github-dark-default",
      wrap: false,
    },
  },
  vite: {
    build: { assetsInlineLimit: 2048 },
  },
});