/**
 * 一次性迁移脚本：把旧 data.js 转成 Astro 用的结构化数据
 *   SITE / WORKS  ->  src/data/site.json / works.json
 *   POSTS         ->  src/content/posts/*.md（477 块自定义格式转标准 Markdown）
 *
 * 跑法：node scripts/migrate.mjs
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const legacySrc = fs.readFileSync(
  path.join(ROOT, "scripts/legacy-data.snapshot.js"),
  "utf8"
);

// 旧文件是纯声明式脚本，用 Function 取出三个数组
const { SITE, WORKS, POSTS } = new Function(
  legacySrc + "\n; return { SITE, WORKS, POSTS };"
)();

/* ------------------------------------------------------------------ *
 * 1. SITE
 * ------------------------------------------------------------------ */
const site = {
  ...SITE,
  links: SITE.links.map((l) =>
    l.label === "Bilibili"
      ? { ...l, url: "https://space.bilibili.com/821413" }
      : l
  ),
};
fs.writeFileSync(
  path.join(ROOT, "src/data/site.json"),
  JSON.stringify(site, null, 2) + "\n"
);

/* ------------------------------------------------------------------ *
 * 2. WORKS —— 补排序、修元数据、建立与笔记的关联
 * ------------------------------------------------------------------ */

// 上传台留下的技术文件名，改成能看懂的作品名
const TITLE_FIX = {
  w10: "夏日教室的十分钟",
};
// 60 字符的模型串在卡片上只显示短名，完整串留在参数表里
const MODEL_SHORT = {
  minimax_h3_fused_refdelta_r1024_turbo8_mystic07_int8_convrot: "MiniMax H3",
};

// 作品 → 笔记映射（按内容核对得出，非日期猜测）
const WORK_POST = {
  m1: "m-blind",
  m2: "m-window",
  m3: "m-small",
  m4: "m-small",
  m5: "m-small",
  m6: "m-small",
  m7: "m-edgeai",
  m9: "m-rehab",
};

// 首页六件代表作：四装置 + 两 AI
const FEATURED = ["m1", "m9", "m6", "m10", "w1", "w5"];

const works = WORKS.map((w) => {
  const out = { ...w };
  if (TITLE_FIX[w.id]) out.title = TITLE_FIX[w.id];

  const full = w.model || "";
  out.model = MODEL_SHORT[full] || full;
  if (MODEL_SHORT[full]) out.modelFull = full;

  // kind 显式化，避免渲染层反复判断
  out.kind = w.kind === "maker" ? "maker" : "ai";
  if (WORK_POST[w.id]) out.post = WORK_POST[w.id];
  if (FEATURED.includes(w.id)) out.featured = FEATURED.indexOf(w.id) + 1;

  // 空字段一律不写，渲染层就不必兜底
  if (!out.model) delete out.model;
  if (!out.tags?.length) delete out.tags;
  if (!out.refs?.length) delete out.refs;
  if (!out.params || !Object.keys(out.params).length) delete out.params;
  if (!out.prompt) delete out.prompt;
  if (!out.note) delete out.note;

  return out;
}).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

fs.writeFileSync(
  path.join(ROOT, "src/data/works.json"),
  JSON.stringify(works, null, 2) + "\n"
);

/* ------------------------------------------------------------------ *
 * 3. POSTS -> Markdown
 * ------------------------------------------------------------------ */

// 14 个代码块原本全无语言标注。按内容判定：
// 流程示意保持 text（不高亮），真代码补语言以启用 Shiki
const CODE_LANG = [
  // 依出现顺序（与下方遍历顺序一致）
  { post: "p11", lang: "text" },
  { post: "p10", lang: "text" },
  { post: "p8", lang: "text" },
  { post: "p9", lang: "text" },
  { post: "p6", lang: "bash" },   // hass.sh
  { post: "p6", lang: "bash" },   // say.sh
  { post: "p6", lang: "text" },   // 播报链路
  { post: "p5", lang: "text" },
  { post: "m-blind", lang: "cpp" },   // 阈值常量
  { post: "m-blind", lang: "cpp" },   // loop()
  { post: "m-small", lang: "python" },// camera 配置
  { post: "m-small", lang: "cpp" },   // 舒适度公式
  { post: "m-edgeai", lang: "python" },// kpu 加载
  { post: "m-edgeai", lang: "python" },// classid 判断
];

// 正文里用 ![...](xxx.mp4) 写的视频，标准 Markdown 会渲染成 <img>。
// 转成 ::video 指令，由 remark 插件还原为 <video>
const VIDEO_RE = /^!\[([^\]]*)\]\(([^)]+\.(?:mp4|webm|ogg))\)$/;

const codeCursor = {};
let videoCount = 0;
let codeCount = 0;

function blockToMd(block, postId) {
  if (typeof block !== "string") return String(block);

  // 视频
  const v = block.match(VIDEO_RE);
  if (v) {
    videoCount++;
    return `::video{src="${v[2]}" caption="${v[1].replace(/"/g, "&quot;")}"}`;
  }

  // 代码块：补语言标注
  if (block.startsWith("```")) {
    const idx = codeCursor[postId] || 0;
    codeCursor[postId] = idx + 1;
    const globalIdx = CODE_LANG.findIndex(
      (c, i) =>
        c.post === postId &&
        CODE_LANG.slice(0, i).filter((x) => x.post === postId).length === idx
    );
    const lang = globalIdx >= 0 ? CODE_LANG[globalIdx].lang : "text";
    codeCount++;
    const body = block.replace(/^```\w*\n?/, "").replace(/```$/, "");
    return "```" + lang + "\n" + body.replace(/\n$/, "") + "\n```";
  }

  // 其余块本身就是标准 Markdown 语法（## / ### / > / ![图] / | 表 / 1. / - ）
  return block;
}

const postsDir = path.join(ROOT, "src/content/posts");
fs.mkdirSync(postsDir, { recursive: true });

// 反向关联：一篇笔记可能对应多件作品
const postWorks = {};
for (const [wid, pid] of Object.entries(WORK_POST)) {
  (postWorks[pid] ||= []).push(wid);
}

const sortedPosts = [...POSTS].sort((a, b) =>
  a.date < b.date ? 1 : a.date > b.date ? -1 : 0
);

for (const p of sortedPosts) {
  const fm = [
    "---",
    `title: ${JSON.stringify(p.title)}`,
    `date: ${p.date}`,
    `category: ${JSON.stringify(p.category)}`,
    `excerpt: ${JSON.stringify(p.excerpt)}`,
  ];
  if (postWorks[p.id]) {
    fm.push(`works: ${JSON.stringify(postWorks[p.id])}`);
  }
  fm.push("---", "");

  const body = (p.body || []).map((b) => blockToMd(b, p.id)).join("\n\n");
  fs.writeFileSync(path.join(postsDir, p.id + ".md"), fm.join("\n") + body + "\n");
}

/* ------------------------------------------------------------------ *
 * 报告
 * ------------------------------------------------------------------ */
console.log("SITE      -> src/data/site.json");
console.log("WORKS     -> src/data/works.json  (" + works.length + " 件，已按日期排序)");
console.log("POSTS     -> src/content/posts/*.md  (" + sortedPosts.length + " 篇)");
console.log("代码块补语言标注:", codeCount);
console.log("视频块转 ::video 指令:", videoCount);
console.log("首页代表作:", FEATURED.join(", "));
console.log("作品→笔记互链:", Object.keys(WORK_POST).length, "条");