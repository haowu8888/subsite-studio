import { THEME_PALETTES } from "./palettes";
import { safeHref, safeImageUrl } from "./parse";
import type { SiteContentConfig, TemplateKey, ThemeConfig } from "./types";

function esc(value: string | undefined | null): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * 将可视化模板站导出为可独立运行的单文件响应式 HTML5 页面。
 * 保留主题色、深浅色、圆角、全部模块与 data-subsite-lead 表单桥接属性。
 */
export function exportSiteToStandaloneHtml(params: {
  name: string;
  description?: string;
  favicon?: string;
  templateKey: TemplateKey;
  theme: ThemeConfig;
  content: SiteContentConfig;
}): string {
  const { name, description, favicon, templateKey, theme, content } = params;
  const palette = THEME_PALETTES[theme.palette] || THEME_PALETTES.indigo;
  const accent = palette.previewHex;
  const bg = theme.darkMode ? "#09090b" : "#f8fafc";
  const surface = theme.darkMode ? "#18181b" : "#ffffff";
  const text = theme.darkMode ? "#f4f4f5" : "#0f172a";
  const muted = theme.darkMode ? "#a1a1aa" : "#475569";
  const border = theme.darkMode ? "#27272a" : "#e2e8f0";
  const radiusCard =
    theme.roundedStyle === "sharp"
      ? "10px"
      : theme.roundedStyle === "pill"
      ? "28px"
      : "18px";
  const radiusBtn =
    theme.roundedStyle === "sharp"
      ? "8px"
      : theme.roundedStyle === "pill"
      ? "999px"
      : "12px";

  const primaryHref = esc(safeHref(content.primaryCtaUrl, "#contact"));
  const secondaryHref = esc(safeHref(content.secondaryCtaUrl, "#features"));
  const heroImg = safeImageUrl(content.heroImageUrl);
  const avatarImg = safeImageUrl(content.avatarImageUrl);

  const navHtml = content.navLinks
    .map(
      (n) =>
        `<a href="${esc(safeHref(n.href, "#features"))}" class="nav-link">${esc(n.label)}</a>`
    )
    .join("");

  const statsHtml =
    content.stats.length > 0
      ? `<section class="container"><div class="stats-grid">${content.stats
          .map(
            (st) =>
              `<div class="stat-item"><div class="stat-val">${esc(st.value)}</div><div class="stat-lbl">${esc(st.label)}</div></div>`
          )
          .join("")}</div></section>`
      : "";

  const itemsHtml = content.items
    .map((item) => {
      const itemImg = safeImageUrl(item.imageUrl);
      const itemLink = item.link ? safeHref(item.link, "") : "";
      return `<article class="card${item.featured ? " card-featured" : ""}">
        ${itemImg ? `<img src="${esc(itemImg)}" alt="${esc(item.title)}" class="card-img" />` : ""}
        <div class="card-top">
          <span class="card-icon">${esc(item.icon || "✨")}</span>
          <div class="card-badges">
            ${item.category ? `<span class="badge-soft">${esc(item.category)}</span>` : ""}
            ${item.tag ? `<span class="badge-soft">${esc(item.tag)}</span>` : ""}
            ${item.price ? `<span class="badge-price">${esc(item.price)}</span>` : ""}
          </div>
        </div>
        <h3>${esc(item.title)}</h3>
        <p class="muted">${esc(item.description)}</p>
        ${
          itemLink
            ? `<div class="card-foot"><a href="${esc(itemLink)}"${
                itemLink.startsWith("http") ? ' target="_blank" rel="noreferrer"' : ""
              } class="card-link">查看详情 →</a></div>`
            : ""
        }
      </article>`;
    })
    .join("");

  const highlightsHtml =
    content.highlights.length > 0
      ? `<section id="highlights" class="section container"><div class="highlights-grid">${content.highlights
          .map(
            (h) => `<div class="card">
              ${h.author ? `<div class="accent-label">${esc(h.author)}</div>` : ""}
              <h3>${esc(h.title)}</h3>
              <p class="muted">${esc(h.content)}</p>
            </div>`
          )
          .join("")}</div></section>`
      : "";

  const leadFormHtml = theme.enableLeadForm
    ? `<form data-subsite-lead class="lead-form">
        <div class="form-row">
          <input name="name" required maxlength="60" placeholder="您的称呼 *" />
          <input name="contact" required maxlength="100" placeholder="微信 / 手机 / 邮箱 *" />
        </div>
        <textarea name="message" rows="3" maxlength="1000" placeholder="咨询或预约留言..."></textarea>
        <button type="submit" class="btn-primary">发送信息</button>
      </form>`
    : `<p class="muted">请通过左侧联系方式直接与我们沟通。</p>`;

  const isNarrow = templateKey === "creator-bio";

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(name)}</title>
  ${description ? `<meta name="description" content="${esc(description)}" />` : ""}
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", sans-serif;
      background: ${bg};
      color: ${text};
      line-height: 1.65;
    }
    a { color: inherit; text-decoration: none; }
    .container { max-width: ${isNarrow ? "640px" : "1080px"}; margin: 0 auto; padding: 0 20px; }
    .announcement { background: ${accent}; color: #fff; text-align: center; font-size: 13px; padding: 10px 16px; font-weight: 500; }
    header.nav { position: sticky; top: 0; z-index: 20; backdrop-filter: blur(12px); background: ${theme.darkMode ? "rgba(9,9,11,0.85)" : "rgba(255,255,255,0.85)"}; border-bottom: 1px solid ${border}; }
    .nav-inner { display: flex; align-items: center; justify-content: space-between; height: 64px; gap: 16px; }
    .brand { display: flex; align-items: center; gap: 8px; font-weight: 800; font-size: 18px; }
    .nav-links { display: flex; gap: 24px; font-size: 14px; color: ${muted}; }
    .nav-link:hover { color: ${text}; }
    .hero { text-align: center; padding: 64px 20px 44px; }
    .avatar { width: 84px; height: 84px; border-radius: 999px; margin: 0 auto 16px; background: ${accent}; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 32px; font-weight: 700; overflow: hidden; }
    .avatar img { width: 100%; height: 100%; object-fit: cover; }
    .badge { display: inline-block; padding: 6px 14px; border-radius: ${radiusBtn}; border: 1px solid ${border}; background: ${surface}; font-size: 12px; font-weight: 600; color: ${accent}; margin-bottom: 18px; }
    h1 { font-size: clamp(28px, 5vw, 52px); font-weight: 800; letter-spacing: -0.02em; line-height: 1.15; max-width: 820px; margin: 0 auto; }
    .subtitle { max-width: 660px; margin: 18px auto 0; color: ${muted}; font-size: 17px; }
    .hero-img { max-width: 880px; width: 100%; max-height: 420px; object-fit: cover; border-radius: ${radiusCard}; margin: 32px auto 0; display: block; border: 1px solid ${border}; }
    .cta-row { margin-top: 28px; display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; }
    .btn-primary { display: inline-block; padding: 12px 24px; border-radius: ${radiusBtn}; background: ${accent}; color: #fff; font-weight: 600; font-size: 14px; border: none; cursor: pointer; }
    .btn-secondary { display: inline-block; padding: 12px 24px; border-radius: ${radiusBtn}; background: ${surface}; border: 1px solid ${border}; font-weight: 600; font-size: 14px; }
    .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 16px; padding: 24px; background: ${surface}; border: 1px solid ${border}; border-radius: ${radiusCard}; text-align: center; }
    .stat-val { font-size: 28px; font-weight: 800; color: ${accent}; }
    .stat-lbl { font-size: 13px; color: ${muted}; margin-top: 4px; }
    .section { padding: 56px 20px; }
    .section-head { text-align: center; max-width: 640px; margin: 0 auto 36px; }
    .section-head h2 { font-size: clamp(22px, 3vw, 34px); font-weight: 800; }
    .cards-grid { display: grid; grid-template-columns: ${isNarrow ? "1fr" : "repeat(auto-fit, minmax(280px, 1fr))"}; gap: 20px; }
    .highlights-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 20px; }
    .card { background: ${surface}; border: 1px solid ${border}; border-radius: ${radiusCard}; padding: 24px; display: flex; flex-direction: column; gap: 10px; }
    .card-featured { border: 2px solid ${accent}; }
    .card-img { width: 100%; height: 170px; object-fit: cover; border-radius: 12px; margin-bottom: 6px; }
    .card-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .card-icon { font-size: 26px; }
    .card-badges { display: flex; gap: 6px; flex-wrap: wrap; }
    .badge-soft { font-size: 11px; padding: 3px 10px; border-radius: 999px; background: ${theme.darkMode ? "#27272a" : "#f1f5f9"}; color: ${muted}; font-weight: 600; }
    .badge-price { font-size: 12px; padding: 3px 10px; border-radius: 999px; background: ${accent}; color: #fff; font-weight: 700; }
    .card h3 { font-size: 18px; font-weight: 700; }
    .card-foot { margin-top: auto; padding-top: 8px; }
    .card-link { color: ${accent}; font-size: 13px; font-weight: 600; }
    .accent-label { font-size: 11px; font-weight: 700; color: ${accent}; text-transform: uppercase; letter-spacing: 0.06em; }
    .muted { color: ${muted}; font-size: 14px; }
    .contact-box { background: ${surface}; border: 1px solid ${border}; border-radius: ${radiusCard}; padding: 32px; display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 28px; }
    .contact-meta { display: flex; flex-direction: column; gap: 8px; margin-top: 14px; font-size: 14px; color: ${muted}; }
    .lead-form { display: flex; flex-direction: column; gap: 12px; }
    .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .lead-form input, .lead-form textarea { width: 100%; padding: 11px 14px; border-radius: ${radiusBtn}; border: 1px solid ${border}; background: ${bg}; color: ${text}; font-size: 14px; outline: none; font-family: inherit; }
    footer { border-top: 1px solid ${border}; padding: 28px 20px; text-align: center; font-size: 13px; color: ${muted}; margin-top: 32px; }
    @media (max-width: 640px) { .nav-links { display: none; } .form-row { grid-template-columns: 1fr; } }
  </style>
</head>
<body>
  ${content.announcement ? `<div class="announcement">${esc(content.announcement)}</div>` : ""}
  ${
    !isNarrow
      ? `<header class="nav"><div class="container nav-inner"><a href="#" class="brand"><span>${esc(favicon || "🚀")}</span><span>${esc(name)}</span></a><nav class="nav-links">${navHtml}</nav><a href="${primaryHref}" class="btn-primary">${esc(content.primaryCtaText)}</a></div></header>`
      : ""
  }
  <section class="hero container">
    ${
      isNarrow || avatarImg
        ? `<div class="avatar">${
            avatarImg
              ? `<img src="${esc(avatarImg)}" alt="${esc(name)}" />`
              : esc(content.avatarText || favicon || name.slice(0, 1))
          }</div>`
        : ""
    }
    ${content.badgeText ? `<span class="badge">${esc(content.badgeText)}</span>` : ""}
    <h1>${esc(content.heroTitle || name)}</h1>
    <p class="subtitle">${esc(content.heroSubtitle)}</p>
    <div class="cta-row">
      <a href="${primaryHref}" class="btn-primary">${esc(content.primaryCtaText)}</a>
      ${content.secondaryCtaText ? `<a href="${secondaryHref}" class="btn-secondary">${esc(content.secondaryCtaText)}</a>` : ""}
    </div>
    ${heroImg ? `<img src="${esc(heroImg)}" alt="${esc(name)}" class="hero-img" />` : ""}
  </section>
  ${statsHtml}
  <section id="features" class="section container">
    <div class="section-head">
      <h2>${esc(content.sectionTitle)}</h2>
      <p class="muted" style="margin-top:8px;">${esc(content.sectionSubtitle)}</p>
    </div>
    <div class="cards-grid">${itemsHtml}</div>
  </section>
  ${highlightsHtml}
  <section id="contact" class="section container">
    <div class="contact-box">
      <div>
        <div class="accent-label">CONTACT</div>
        <h2 style="font-size:24px;margin:6px 0 8px;">联系 ${esc(name)}</h2>
        <p class="muted">有任何合作意向、预约需求或问题，欢迎直接留言或通过以下方式联系我们。</p>
        <div class="contact-meta">
          ${content.contactEmail ? `<div>📧 ${esc(content.contactEmail)}</div>` : ""}
          ${content.contactWechat ? `<div>💬 微信：${esc(content.contactWechat)}</div>` : ""}
          ${content.contactLocation ? `<div>📍 ${esc(content.contactLocation)}</div>` : ""}
        </div>
      </div>
      <div>${leadFormHtml}</div>
    </div>
  </section>
  <footer>${esc(content.footerText)}</footer>
</body>
</html>`;
}
