/**
 * rehype 插件：把 ::video{src="..." caption="..."} 段落还原成 <figure><video>
 *
 * 旧站用 ![图注](xxx.mp4) 写视频，标准 Markdown 会渲染成 <img>。
 * 迁移时改写成 ::video 指令，这里在 hast 层替换。
 *
 * 放在 rehype 而非 remark：Astro 的 smartypants 已把直引号转成弯引号，
 * 且 hast 阶段节点结构稳定，不受 mdast 变形影响。
 */
const DIRECTIVE =
  /^::video\{src=["\u201c]([^"\u201d]+)["\u201d](?:\s+caption=["\u201c]([^"\u201d]*)["\u201d])?\}$/;

export default function rehypeVideo() {
  return (tree) => walk(tree);
}

function walk(node) {
  if (!node.children) return;
  for (let i = 0; i < node.children.length; i++) {
    const child = node.children[i];
    if (child.tagName === "p") {
      const text = textOf(child).trim();
      const m = text.match(DIRECTIVE);
      if (m) {
        node.children[i] = figure(m[1], m[2] || "");
        continue;
      }
    }
    walk(child);
  }
}

function textOf(node) {
  if (node.type === "text") return node.value;
  return (node.children || []).map(textOf).join("");
}

function figure(src, caption) {
  const children = [
    {
      type: "element",
      tagName: "video",
      properties: { src, controls: true, playsInline: true, preload: "metadata" },
      children: [],
    },
  ];
  if (caption) {
    children.push({
      type: "element",
      tagName: "figcaption",
      properties: {},
      children: [{ type: "text", value: caption.replace(/&quot;/g, '"') }],
    });
  }
  return {
    type: "element",
    tagName: "figure",
    properties: { className: ["post-img", "post-video"] },
    children,
  };
}
