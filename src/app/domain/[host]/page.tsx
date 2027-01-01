import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { normalizeCustomDomain } from "@/lib/domain";
import {
  buildSubSiteMetadata,
  renderSubSiteView,
} from "@/lib/render-subsite-page";

const findSiteByDomain = cache((domain: string) =>
  prisma.site.findUnique({ where: { customDomain: domain } })
);

interface PageProps {
  params: Promise<{ host: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { host } = await params;
  const domain = normalizeCustomDomain(decodeURIComponent(host));
  const site = domain ? await findSiteByDomain(domain) : null;
  return buildSubSiteMetadata(site, domain || "site");
}

export default async function CustomDomainSitePage({ params }: PageProps) {
  const { host } = await params;
  const domain = normalizeCustomDomain(decodeURIComponent(host));
  const site = domain ? await findSiteByDomain(domain) : null;

  if (!site) {
    notFound();
  }

  return renderSubSiteView(site);
}
