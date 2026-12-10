/**
 * 路径工具：统一处理 GitHub Pages 子目录前缀。
 * 站内所有链接与资源都过这里，避免手写 /vram-studio 散落各处。
 */
const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

/** 把站内绝对路径（/works）转成带 base 的实际地址 */
export function url(p: string): string {
  if (!p) return BASE + "/";
  if (/^(https?:|mailto:|data:|#)/.test(p)) return p;
  const clean = p.startsWith("/") ? p : "/" + p;
  return BASE + clean;
}

/** 笔记的真实路径 */
export function postUrl(id: string): string {
  return url(`/blog/${id}`);
}

/** 日期格式化：2024-01-17 -> 2024.01.17 */
export function fmtDate(d: string): string {
  return (d || "").replace(/-/g, ".");
}

/** 只取年份，卡片悬停时用 */
export function year(d: string): string {
  return (d || "").slice(0, 4);
}