# 创客智造 · 个人站点

创客装置 / AI 出片 / 教学沉淀。线上地址：<https://makermake.top/>（GitHub Pages + 自定义域名 CNAME）

技术栈：**Astro 6 静态生成 + GSAP + IntersectionObserver**，无服务端。

---

## 日常改内容

| 要改什么 | 改哪里 |
|---|---|
| 站点名、简介、社交链接 | `src/data/site.json` |
| 作品（19 件） | `src/data/works.json` |
| 笔记正文（18 篇） | `src/content/posts/*.md` |
| 认知边界栏目（每日文章、交互与测验） | `src/data/learning.json`（最新一篇放数组首位） |
| 图片视频 | `assets/works/`、`assets/posts/`、`assets/refs/` |
| 样式 | `src/styles/site.css` |
| 页面结构 | `src/pages/*.astro`、`src/layouts/Base.astro` |

首页双画幅在 `src/components/Diptych.astro` 配对。笔记可用 `cover` 设置封面、用 `featured: true` 标记精选。智能马桶教程的插图和脱敏模板位于 `assets/posts/toilet/`，请勿将实际密钥或家庭配置复制进此目录。

### 构建与发布

```bash
npm install        # 首次
npm run build      # 构建 + 把产物铺到仓库根目录
npm run preview    # 本机预览构建结果，不会发布
```

确认预览后再单独提交并发布。GitHub Pages 源是 **master 分支根目录**，push 后约 1 分钟自动更新。
不需要在网页上改任何设置，也不需要 GitHub Actions。

本地预览：

```bash
npm run dev        # http://localhost:4321/
```

---

## 加一件作品

在 `src/data/works.json` 数组里追加一项（数组已按日期倒序，插到对应位置）：

```json
{
  "id": "m11",
  "title": "作品名",
  "type": "image",
  "kind": "maker",
  "date": "2026-12-10",
  "model": "主控或模型名",
  "tags": ["标签"],
  "file": "/assets/works/m11.jpg",
  "ratio": "1000 / 750",
  "prompt": "设计思路。第一段会显示在弹层首屏，其余收进折叠区。",
  "params": { "主控": "ESP32", "传感器": "TOF" },
  "note": "工程手记",
  "refs": ["/assets/refs/m11-a.jpg"],
  "post": "m-newpost"
}
```

字段说明：

- `kind`：`"maker"` 是硬件装置（冷蓝徽标），`"ai"` 是 AI 出图出片
- `type`：`"image"` 或 `"video"`；视频再加 `"video": "/assets/works/xxx.mp4"`，`file` 指封面
- `ratio`：真实宽高比，卡片按它排版，不裁切（极端竖图有 460px 高度上限）
- `post`：对应笔记的 id，弹层会出现「读完整手记 →」
- `featured`：1–6 的数字，决定首页精选位与顺序；不写就不上首页
- 空字段直接不写，渲染层会自动隐藏对应区块

图片建议：宽度 ≤ 1100px，JPEG 质量 82 左右，单张 ≤ 200KB。

---

## 写一篇笔记

在 `src/content/posts/` 新建 `<id>.md`：

    ---
    title: "标题"
    date: 2026-12-10
    category: "硬件"
    excerpt: "列表页显示的一段摘要"
    works: ["m11"]
    ---

    正文用标准 Markdown。

    ## 小标题会自动进目录

    ![图注](/assets/posts/xxx.jpg)

    ::video{src="/assets/works/demo.mp4" caption="演示视频"}

- `works` 字段建立「笔记 → 作品」关联，正文末尾会出现相关作品卡片
- 代码块标语言（cpp / python / bash）才有高亮；流程示意用 text
- 视频用 `::video{...}` 指令，不要写成 `![](xxx.mp4)`
- 资源路径写 `/assets/...`，构建时自动补子目录前缀

每篇笔记生成独立静态页 `/blog/<id>`，搜索引擎能抓到全文。
旧地址 `post.html?id=<id>` 会自动跳转，外部分享过的链接不会断。

---

## 目录结构

```
src/
  data/site.json        站点信息
  data/works.json       作品数据
  content/posts/*.md    笔记正文
  layouts/Base.astro    全站布局（head / 导航 / 页脚 / 弹层容器）
  components/           WorkCard 等
  pages/                路由：index / works / about / blog/index / blog/[id]
  lib/                  url 工具、通用交互、弹层、滚动入场
  styles/site.css       全部样式（design token 驱动）
  plugins/              rehype 插件：视频指令、资源路径补前缀
assets/                 图片视频（git 里唯一一份）
public/fonts/           自托管 Inter latin 子集
scripts/
  prebuild.mjs          构建前把 assets 硬链接进 public
  postbuild.mjs         补 .nojekyll / robots / 旧链接跳转，产物铺到根
  migrate.mjs           一次性迁移脚本（旧 data.js → 新结构），留档
```

根目录的 `*.html`、`_astro/`、`blog/`、`fonts/` 都是**构建产物**，
由 `npm run build` 生成，不要手改——改了下次构建会被覆盖。

---

## 设计约定

- **暗色摄影画廊**：中性炭黑底，彩色留给作品本身。
  暖铜 `--accent` 只用在主 CTA、导航选中、筛选选中、标题渐变、统计数字、类型徽标；
  装饰性小色块一律中性灰。
- **三层渐进披露**：
  1. 卡片只有图 + 标题，悬停（触屏常显）浮现年份与主控
  2. 弹层首屏：大图 + 一句话思路 + 「读完整手记 →」
  3. 折叠区：器件与工艺 / 过程图 / 完整提示词 / 工程手记
- **动效克制**：只用 GSAP ScrollTrigger 做滚动入场，不做视差、钉住、逐字。
  尊重 `prefers-reduced-motion`，且 JS 失败时内容保持可见。
- **栅格按行填充**：视觉顺序与时间顺序一致（不用 CSS columns，那会先竖排再换列）。

---

## 部署要点

- `.nojekyll` 必须保留，否则 Pages 会用 Jekyll 处理，`_astro/` 目录被忽略
- `CNAME` 文件（内容 `makermake.top`）由 postbuild 生成，绑定自定义域名，站点部署在根路径（`base: "/"`）
- Markdown 里的 `/assets/...` 由 `rehype-base` 插件处理，组件里用 `url()` 工具
- 媒体在 git 里只存一份（根 `assets/`），`public/assets/` 是构建期硬链接，已 gitignore

---

## 变更记录

- **2026-12** 迁到 Astro 静态生成；笔记改真实独立 URL；三层渐进披露；
  暗色提纯（装饰色退中性）；自托管 Inter；GSAP 滚动入场；
  作品按日期排序、栅格按行填充；作品与笔记双向互链；
  移除已废弃的设备状态页；腾讯云服务器停用，站点统一走 GitHub Pages。
- 旧版「上传台」工具已不在本机，改为直接编辑数据文件 + `npm run build`。
