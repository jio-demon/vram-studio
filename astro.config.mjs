// @ts-check
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { unified } from "@astrojs/markdown-remark";
import rehypeVideo from "./src/plugins/rehype-video.mjs";
import rehypeBase from "./src/plugins/rehype-base.mjs";

const BASE = "/";

// 站点绑定自定义域名 makermake.top（CNAME），部署在根路径
export default defineConfig({
  site: "https://makermake.top",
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
    processor: unified({ rehypePlugins: [rehypeVideo, [rehypeBase, { base: BASE }]] }),
    shikiConfig: {
      theme: "github-dark-default",
      wrap: false,
    },
  },
  vite: {
    build: { assetsInlineLimit: 2048 },
  },
});
