/**
 * 作品弹层 —— 渐进式披露第二、三层
 *
 * 第二层（打开即可见）：大图 / 视频 + 标题 + 一句话设计思路 + 「读完整手记 →」
 * 第三层（默认折叠）：器件与工艺 / 过程图 / 工程手记 / 完整提示词
 *
 * 无障碍：焦点陷阱、Esc 关闭、关闭后归还焦点、方向键切换。
 */
import { url, fmtDate, postUrl } from "./url";

interface Work {
  id: string;
  title: string;
  type: string;
  kind: string;
  date: string;
  model?: string;
  modelFull?: string;
  tags?: string[];
  file: string;
  ratio?: string;
  video?: string;
  refs?: string[];
  params?: Record<string, string>;
  prompt?: string;
  note?: string;
  post?: string;
}

let WORKS: Work[] = [];
let list: Work[] = [];
let index = -1;
let lastFocused: HTMLElement | null = null;

const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) =>
  root.querySelector<T>(sel);

function esc(s: unknown): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

/** 折叠区块：第三层内容统一走这里 */
function fold(label: string, inner: string, count?: number): string {
  const badge = count ? `<span class="fold-count">${count}</span>` : "";
  return `<details class="fold">
    <summary><span class="fold-label">${esc(label)}</span>${badge}<span class="fold-icon" aria-hidden="true"></span></summary>
    <div class="fold-body">${inner}</div>
  </details>`;
}

function render(w: Work): string {
  const isMaker = w.kind === "maker";
  const refsLabel = isMaker ? "过程图" : "参考图";
  const paramsLabel = isMaker ? "器件与工艺" : "生成参数";
  const ideaLabel = isMaker ? "设计思路" : "提示词";
  const noteLabel = isMaker ? "工程手记" : "手记";

  const media = w.video
    ? `<video src="${esc(url(w.video))}" poster="${esc(url(w.file))}" controls playsinline preload="metadata" aria-label="${esc(w.title)}"></video>`
    : `<img src="${esc(url(w.file))}" alt="${esc(w.title)}">`;

  // 思路取首段，长文留到折叠区或笔记里
  const ideaFull = w.prompt || "";
  const ideaLead = ideaFull.split("\n\n")[0] || "";
  const ideaRest = ideaFull.slice(ideaLead.length).trim();

  const tags = (w.tags || [])
    .map((t) => `<span class="tag">${esc(t)}</span>`)
    .join("");

  // 参数表：完整模型串归到这里，卡片上只显示短名
  const paramEntries = Object.entries(w.params || {});
  if (w.modelFull) paramEntries.unshift(["完整模型", w.modelFull]);
  const params = paramEntries
    .map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`)
    .join("");

  const refs = (w.refs || [])
    .map(
      (src, i) =>
        `<a class="ref-item" href="${esc(url(src))}" target="_blank" rel="noopener" title="打开图片 ${i + 1}"><img src="${esc(url(src))}" alt="图片 ${i + 1}" loading="lazy"></a>`
    )
    .join("");

  const hasPrev = index > 0;
  const hasNext = index < list.length - 1;

  // 第三层：把细节收进折叠区
  const folds = [
    params ? fold(paramsLabel, `<dl class="kv">${params}</dl>`) : "",
    refs ? fold(refsLabel, `<div class="modal-refs">${refs}</div>`, w.refs!.length) : "",
    ideaRest
      ? fold(
          isMaker ? "完整设计说明" : "完整提示词",
          `<div class="prompt-box">${esc(ideaRest)}</div>`
        )
      : "",
    w.note ? fold(noteLabel, `<p class="modal-note">${esc(w.note)}</p>`) : "",
  ].join("");

  const copyBtn =
    !isMaker && ideaFull
      ? `<button class="btn-copy" id="copy-prompt" type="button" data-prompt="${esc(ideaFull)}">复制</button>`
      : "";

  return `
    <div class="modal-media">${media}</div>
    <div class="modal-info">
      <h3 id="modal-title">${esc(w.title)}</h3>
      <div class="card-meta modal-sub">${fmtDate(w.date)}${w.model ? " · " + esc(w.model) : ""} <button type="button" class="btn-copy" id="copy-work" aria-live="polite">复制作品链接</button></div>
      ${tags ? `<div class="modal-tags">${tags}</div>` : ""}

      ${
        ideaLead
          ? `<div class="modal-section-label"><span>${ideaLabel}</span>${copyBtn}</div>
             <p class="modal-lead">${esc(ideaLead)}</p>`
          : ""
      }

      ${
        w.post
          ? `<a class="modal-deep" href="${esc(postUrl(w.post))}">读完整手记 <span aria-hidden="true">→</span></a>`
          : ""
      }

      ${folds ? `<div class="modal-folds">${folds}</div>` : ""}

      <div class="modal-navbar">
        <button class="modal-navbtn" id="modal-prev" ${hasPrev ? "" : "disabled"}>← 上一件</button>
        <span class="modal-hint"><kbd>←</kbd><kbd>→</kbd> 切换 <kbd>Esc</kbd> 关闭</span>
        <button class="modal-navbtn" id="modal-next" ${hasNext ? "" : "disabled"}>下一件 →</button>
      </div>
    </div>`;
}

function open(id: string): void {
  const w = WORKS.find((x) => x.id === id);
  if (!w) return;

  index = list.findIndex((x) => x.id === id);
  if (index === -1) {
    list = WORKS;
    index = WORKS.findIndex((x) => x.id === id);
  }

  const box = $("#modal");
  const body = $("#modal-body");
  if (!box || !body) return;

  if (!box.classList.contains("open")) {
    lastFocused = document.activeElement as HTMLElement;
  }

  body.innerHTML = render(w);
  box.scrollTop = 0;
  body.scrollTop = 0;
  box.setAttribute('aria-hidden','false');
  box.classList.add("open");
  document.body.style.overflow = "hidden";
  $(".modal-close")?.focus({ preventScroll: true });

  const share = $<HTMLButtonElement>("#copy-work")!;
  share.onclick = async () => {
    const link = new URL(url("/works"), location.origin);
    link.searchParams.set("work", w.id);
    share.textContent = await copyText(link.href) ? "已复制链接" : "复制失败";
    setTimeout(() => { share.textContent = "复制作品链接"; }, 1800);
  };

  const copyBtn = $<HTMLButtonElement>("#copy-prompt");
  copyBtn?.addEventListener("click", async () => {
    const ok = await copyText(copyBtn.dataset.prompt || "");
    copyBtn.textContent = ok ? "已复制" : "复制失败";
    copyBtn.classList.toggle("done", ok);
    setTimeout(() => {
      copyBtn.textContent = "复制";
      copyBtn.classList.remove("done");
    }, 1800);
  });

  $<HTMLButtonElement>("#modal-prev")?.addEventListener("click", () => step(-1));
  $<HTMLButtonElement>("#modal-next")?.addEventListener("click", () => step(1));
}

function close(): void {
  const box = $("#modal");
  if (!box?.classList.contains("open")) return;
  if (new URLSearchParams(location.search).has("work")) {
    const current = new URL(location.href);
    current.searchParams.delete("work");
    history.replaceState(history.state, "", current);
  }
  box.classList.remove("open");
  box.setAttribute("aria-hidden","true");
  document.body.style.overflow = "";
  $("#modal-body")!.innerHTML = "";
  lastFocused?.focus({ preventScroll: true });
  lastFocused = null;
}

function step(delta: number): void {
  const next = index + delta;
  if (next < 0 || next >= list.length) return;
  open(list[next].id);
}

/** 焦点陷阱：Tab 在弹层内循环 */
function trap(e: KeyboardEvent): void {
  const box = $("#modal");
  if (!box?.classList.contains("open") || e.key !== "Tab") return;
  const focusables = Array.from(
    box.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), summary, video[controls], [tabindex]:not([tabindex="-1"])'
    )
  ).filter((el) => el.offsetParent !== null);
  if (!focusables.length) return;
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
}

export function mountModal(works: Work[]): void {
  WORKS = works;
  list = works;

  function select(card:HTMLElement) {
    const group=card.closest('.pair, .grid');
    const cards=group?.querySelectorAll<HTMLElement>('[data-id]:not([hidden])') || [];
    list=Array.from(cards).map(c=>WORKS.find(w=>w.id===c.dataset.id)).filter(Boolean) as Work[];
    open(card.dataset.id!);
  }
  document.addEventListener('click',e=>{
    const card=(e.target as Element).closest<HTMLElement>('.card[data-id],.panel[data-id]');
    if(card)select(card);
  });
  document.addEventListener("keydown", (e) => {
    const card=(e.target as Element).closest?.<HTMLElement>('.card[data-id]');
    if(card && (e.key==='Enter'||e.key===' ')){e.preventDefault();select(card);return;}
    const box = $("#modal");
    if (!box?.classList.contains("open")) return;
    if (e.key === "Escape") close();
    if (e.target instanceof HTMLVideoElement) return;
    if (e.key === "ArrowLeft") step(-1);
    if (e.key === "ArrowRight") step(1);
    trap(e);
  });

  const box = $("#modal");
  box?.addEventListener("click", (e) => {
    const t = e.target as HTMLElement;
    if (t === box || t.classList.contains("modal-close")) close();
  });

  let touch:Touch | undefined;
  box?.addEventListener('touchstart',(e)=>{
    touch=e.touches.length===1 && (e.target as Element).closest('.modal-media img') ? e.touches[0] : undefined;
  },{passive:true});
  box?.addEventListener('touchend',(e)=>{
    if (!touch) return;
    const dx=e.changedTouches[0].clientX-touch.clientX;
    const dy=e.changedTouches[0].clientY-touch.clientY;
    if(Math.abs(dx)>65 && Math.abs(dx)>Math.abs(dy)*2) step(dx>0?-1:1);
    touch=undefined;
  },{passive:true});
  // 支持 ?work=m1 直达（分享单件作品时用）
  const wanted = new URLSearchParams(location.search).get("work");
  if (wanted) open(wanted);
}
