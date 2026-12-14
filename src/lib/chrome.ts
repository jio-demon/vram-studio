/**
 * 全站通用交互：移动端抽屉导航、阅读进度条、回到顶部。
 * 导航项由 Astro 服务端渲染，这里只挂行为。
 */
export function mountChrome(): void {
  const nav = document.getElementById("nav-links");
  const toggle = document.getElementById("nav-toggle");

  if (nav && toggle) {
    const close = () => {
      nav.classList.remove("open");
      toggle.setAttribute("aria-label","打开菜单");
      toggle.setAttribute("aria-expanded", "false");
    };
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      toggle.setAttribute("aria-label",open?"关闭菜单":"打开菜单");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.addEventListener("click", (e) => {
      if ((e.target as HTMLElement).tagName === "A") close();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") close();
    });
    document.addEventListener("click", (e) => {
      const t = e.target as Node;
      if (!nav.contains(t) && !toggle.contains(t)) close();
    });
    window.addEventListener("resize", () => {
      if (window.innerWidth > 760) close();
    });
  }

  const progress = document.getElementById("progress");
  const totop = document.getElementById("totop");
  if (!progress && !totop) return;

  let ticking = false;
  const update = () => {
    const h = document.documentElement;
    const total = h.scrollHeight - h.clientHeight;
    if (progress) {
      progress.style.width =
        (total > 0 ? (h.scrollTop / total) * 100 : 0) + "%";
    }
    if (totop) totop.classList.toggle("show", h.scrollTop > 600);
    ticking = false;
  };
  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true }
  );
  update();
  totop?.addEventListener("click", () =>
    window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth" })
  );
}
