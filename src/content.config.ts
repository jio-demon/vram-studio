import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

/**
 * 笔记集合：src/content/posts/*.md
 * works 字段建立「笔记 → 作品」反向关联，弹层那边是正向。
 */
const posts = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/posts" }),
  schema: z.object({
    title: z.string(),
    // YAML 会把裸日期解析成 Date，这里统一转回 YYYY-MM-DD 字符串
    date: z.coerce.date().transform((d) => d.toISOString().slice(0, 10)),
    category: z.string(),
    excerpt: z.string(),
    cover: z.string().optional(),
    featured: z.boolean().optional(),
    works: z.array(z.string()).optional(),
  }),
});

export const collections = { posts };
