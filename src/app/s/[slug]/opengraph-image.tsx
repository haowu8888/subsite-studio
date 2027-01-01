import { ImageResponse } from "next/og";
import { prisma } from "@/lib/prisma";
import { normalizeSlug } from "@/lib/domain";
import { parseThemeConfig, THEME_PALETTES } from "@/lib/templates";

export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const PALETTE_GRADIENTS: Record<string, [string, string]> = {
  indigo: ["#4f46e5", "#7c3aed"],
  ocean: ["#0284c7", "#0891b2"],
  emerald: ["#059669", "#0d9488"],
  sunset: ["#ea580c", "#d97706"],
  rose: ["#e11d48", "#db2777"],
  midnight: ["#0f172a", "#334155"],
};

export default async function SubSiteOgImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug: rawSlug } = await params;
  const slug = normalizeSlug(rawSlug);
  const site = await prisma.site.findUnique({
    where: { slug },
    select: {
      name: true,
      description: true,
      favicon: true,
      templateKey: true,
      themeConfig: true,
      published: true,
      suspended: true,
      accessPasswordHash: true,
    },
  });

  const hidden =
    !site || !site.published || site.suspended || Boolean(site.accessPasswordHash);
  const theme = site
    ? parseThemeConfig(site.themeConfig, site.templateKey)
    : null;
  const paletteKey = theme?.palette || "indigo";
  const [fromHex, toHex] = PALETTE_GRADIENTS[paletteKey] || PALETTE_GRADIENTS.indigo;
  const accentHex =
    (THEME_PALETTES[paletteKey] || THEME_PALETTES.indigo).previewHex;

  const title = hidden ? "灵站工坊 · SubSite Studio" : site.name;
  const desc = hidden
    ? "30 秒动态生成你的专属独立子网站"
    : site.description || `${site.name} 官方网站`;
  const badge = hidden ? "SUBSITE CLOUD" : `/s/${slug}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: `linear-gradient(135deg, ${fromHex} 0%, #0f172a 60%, ${toHex} 100%)`,
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "16px",
              padding: "10px 22px",
              borderRadius: "999px",
              background: "rgba(255,255,255,0.14)",
              border: "1px solid rgba(255,255,255,0.25)",
              fontSize: "24px",
              fontWeight: 700,
            }}
          >
            <span>{badge}</span>
          </div>
          <div
            style={{
              width: "22px",
              height: "22px",
              borderRadius: "999px",
              background: accentHex,
              boxShadow: "0 0 36px rgba(255,255,255,0.5)",
            }}
          />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "980px" }}>
          <div
            style={{
              fontSize: "68px",
              fontWeight: 800,
              lineHeight: 1.15,
              letterSpacing: "-0.02em",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {title.slice(0, 36)}
          </div>
          <div
            style={{
              fontSize: "30px",
              color: "rgba(241,245,249,0.86)",
              lineHeight: 1.45,
            }}
          >
            {desc.slice(0, 96)}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(255,255,255,0.18)",
            paddingTop: "24px",
            fontSize: "22px",
            color: "rgba(226,232,240,0.85)",
          }}
        >
          <span>SubSite Studio · 灵站工坊</span>
          <span>独立子站云托管</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
