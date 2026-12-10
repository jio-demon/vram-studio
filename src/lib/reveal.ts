/**
 * 滚动入场 —— GSAP ScrollTrigger
 *
 * 只做一件事：元素进入视口时轻微上浮淡入。
 * 不做视差、不做钉住、不做逐字，避免抢作品图的注意力。
 *
 * 三条保险（缺一不可）：
 *   1. prefers-reduced-motion: reduce 时直接跳过
 *   2. 用 fromTo + immediateRender:false —— 元素初始保持可见，
 *      只有真正进入动画时才短暂置 0，避免 ScrollTrigger 未触发就永久隐藏
 *   3. 兜底定时器：无论如何 2.5 秒后强制恢复可见
 */
export async function mountReveal(): Promise<void> {
  const targets = Array.from(
    document.querySelectorAll<HTMLElement>("[data-reveal]")
  );
  if (!targets.length) return;

  const restore = () => {
    for (const el of targets) {
      el.style.opacity = "";
      el.style.transform = "";
    }
  };

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // 兜底：动效库加载失败或触发异常时，内容必须可见
  const failsafe = window.setTimeout(restore, 2500);

  try {
    const [{ gsap }, { ScrollTrigger }] = await Promise.all([
      import("gsap"),
      import("gsap/ScrollTrigger"),
    ]);
    gsap.registerPlugin(ScrollTrigger);

    // 按容器分组，同组内 stagger，跨组各自独立触发
    const groups = new Map<Element, HTMLElement[]>();
    for (const el of targets) {
      const host = el.parentElement ?? document.body;
      const list = groups.get(host) ?? [];
      list.push(el);
      groups.set(host, list);
    }

    for (const [host, items] of groups) {
      const isGrid = host.classList.contains("grid");
      gsap.fromTo(
        items,
        { opacity: 0, y: 18 },
        {
          opacity: 1,
          y: 0,
          duration: 0.62,
          ease: "power2.out",
          stagger: isGrid ? 0.055 : 0.08,
          // 关键：不立即渲染起始态，元素在触发前保持原样
          immediateRender: false,
          scrollTrigger: {
            trigger: host,
            start: "top 92%",
            once: true,
          },
          onComplete: () => {
            for (const el of items) {
              el.style.opacity = "";
              el.style.transform = "";
            }
          },
        }
      );
    }

    // 图片加载完成后布局会变，重算触发点
    window.addEventListener("load", () => ScrollTrigger.refresh(), { once: true });
    window.clearTimeout(failsafe);
    // 换成更长的兜底：动画本身最长也就 1 秒多
    window.setTimeout(restore, 4000);
  } catch {
    window.clearTimeout(failsafe);
    restore();
  }
}