/**
 * 构建前准备：把根 assets/ 的媒体复制进 public/，供 Astro 打包。
 *
 * 媒体在 git 里只存一份（根 assets/），public/assets 是构建期产物。
 * 用硬链接优先，失败回退复制——36MB 复制一次约 1 秒。
 */
import fs from "node:fs";
import path from "node:path";

const SRC = "assets";
const DEST = path.join("public", "assets");

if (!fs.existsSync(SRC)) {
  console.error("找不到根 assets/ 目录");
  process.exit(1);
}

// 每次重建，避免删掉的图残留在产物里
fs.rmSync(DEST, { recursive: true, force: true });

let linked = 0;
let copied = 0;

function mirror(rel) {
  const from = path.join(SRC, rel);
  const to = path.join(DEST, rel);
  const st = fs.statSync(from);
  if (st.isDirectory()) {
    fs.mkdirSync(to, { recursive: true });
    for (const f of fs.readdirSync(from)) mirror(path.join(rel, f));
    return;
  }
  fs.mkdirSync(path.dirname(to), { recursive: true });
  try {
    fs.linkSync(from, to);
    linked++;
  } catch {
    fs.copyFileSync(from, to);
    copied++;
  }
}

mirror("");
console.log(`媒体就位：硬链接 ${linked} 个，复制 ${copied} 个`);