import type { MetadataRoute } from "next";
import { getPlatformBaseUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  const origin = getPlatformBaseUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/explore", "/templates", "/templates/", "/s/"],
        disallow: ["/dashboard", "/api/", "/login", "/register", "/forgot-password"],
      },
    ],
    sitemap: `${origin}/sitemap.xml`,
  };
}
