import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { normalizeSlug } from "@/lib/domain";
import {
  buildSubSiteMetadata,
  renderSubSiteView,
} from "@/lib/render-subsite-page";

const findSite = cache((slug: string) =>
  prisma.site.findUnique({ where: { slug } })
);

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug: rawSlug } = await params;
  const slug = normalizeSlug(rawSlug);
  const site = await findSite(slug);
  return buildSubSiteMetadata(site, slug);
}

export default async function SubSitePage({ params }: PageProps) {
  const { slug: rawSlug } = await params;
  const slug = normalizeSlug(rawSlug);
  const site = await findSite(slug);

  if (!site) {
    notFound();
  }

  return renderSubSiteView(site);
}
