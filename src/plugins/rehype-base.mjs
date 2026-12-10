/**
 * rehype 插件：给 Markdown 里的站内绝对路径补上 base 前缀。
 *
 * Astro 只对组件里的 import 资源做 base 处理，
 * Markdown 正文里手写的 /assets/... 不会被改写，
 * 部署到子目录时会 404，所以在这里统一补。
 */
export default function rehypeBase(options = {}) {
  const base = (options.base || "").replace(/\/$/, "");
  if (!base) return () => {};
  return (tree) => walk(tree, base);
}

const ATTRS = [
  ["img", "src"],
  ["video", "src"],
  ["video", "poster"],
  ["source", "src"],
  ["a", "href"],
];

function walk(node, base) {
  if (node.tagName) {
    for (const [tag, attr] of ATTRS) {
      if (node.tagName !== tag) continue;
      const v = node.properties?.[attr];
      if (typeof v !== "string") continue;
      // 只改站内绝对路径，外链与锚点不动
      if (!v.startsWith("/") || v.startsWith("//")) continue;
      if (v.startsWith(base + "/")) continue;
      node.properties[attr] = base + v;
    }
  }
  (node.children || []).forEach((c) => walk(c, base));
}
