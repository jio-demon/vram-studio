/**
 * 构建后处理：把 Astro 产物整理成 GitHub Pages 可直接发布的形态，
 * 并铺到仓库根目录（Pages 源是 master 根目录，不改设置）。
 *
 *   1. 补 .nojekyll
 *   2. 生成旧链接跳转页 post.html?id=xxx -> /blog/xxx
 *   3. 生成 robots.txt
 *   4. 把 dist 内容同步到根目录（媒体已在根 assets，跳过不重复写）
 *   5. 打印体积报告
 */
import fs from "node:fs";
import path from "node:path";

const DIST = "dist";
const BASE = "";
const SITE = "https://makermake.top";

/* 0. CNAME（自定义域名，必须在仓库根目录） */
fs.writeFileSync(path.join(DIST, "CNAME"), "makermake.top\n");

/* 1. .nojekyll */
fs.writeFileSync(path.join(DIST, ".nojekyll"), "");

/* 2. 旧链接兼容 */
const redirect = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<title>页面已迁移</title>
<meta name="robots" content="noindex">
<script>
(function () {
  var id = new URLSearchParams(location.search).get("id");
  var base = "${BASE}";
  location.replace(id ? base + "/blog/" + id : base + "/blog");
})();
</script>
<noscript><meta http-equiv="refresh" content="0;url=${BASE}/blog"></noscript>
</head>
<body style="background:#0f0f11;color:#c4beb4;font-family:system-ui;padding:40px">
<p>笔记地址已更新，正在跳转… <a style="color:#e0a468" href="${BASE}/blog">手动前往笔记列表</a></p>
</body>
</html>
`;
fs.writeFileSync(path.join(DIST, "post.html"), redirect);

/* 3. robots.txt */
fs.writeFileSync(
  path.join(DIST, "robots.txt"),
  `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap-index.xml\n`
);

/* 4. 同步到仓库根目录 */
// 这些是源码目录，不能被产物覆盖
const KEEP = new Set(["src", "public", "scripts", "node_modules", ".git", ".astro", "dist"]);

function sync(rel) {
  const from = path.join(DIST, rel);
  const st = fs.statSync(from);
  if (st.isDirectory()) {
    if (!rel && false) return;
    for (const f of fs.readdirSync(from)) {
      if (!rel && KEEP.has(f)) continue;
      sync(path.join(rel, f));
    }
    return;
  }
  const to = rel;
  // 媒体在根 assets 已是同一份内容（硬链接），跳过
  if (rel.startsWith("assets" + path.sep)) return;
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
}

for (const f of fs.readdirSync(DIST)) {
  if (KEEP.has(f)) continue;
  sync(f);
}

/* 5. 体积报告 */
function walk(dir, out = []) {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    const st = fs.statSync(p);
    if (st.isDirectory()) walk(p, out);
    else out.push([p, st.size]);
  }
  return out;
}

const all = walk(DIST);
const byExt = {};
for (const [p, size] of all) {
  const ext = path.extname(p) || "(none)";
  byExt[ext] = (byExt[ext] || 0) + size;
}
const mb = (n) => (n / 1048576).toFixed(1) + "MB";

console.log("\n构建产物体积：");
Object.entries(byExt)
  .sort((a, b) => b[1] - a[1])
  .forEach(([ext, size]) => console.log(`  ${ext.padEnd(8)} ${mb(size)}`));
console.log(`  合计     ${mb(all.reduce((a, [, s]) => a + s, 0))}  (${all.length} 个文件)`);

const html = all.filter(([p]) => p.endsWith(".html"));
console.log(`\nHTML ${html.length} 个，最大 ${Math.max(...html.map(([, s]) => s)) / 1024 | 0}KB`);
console.log("产物已同步到仓库根目录，可直接 commit + push。");