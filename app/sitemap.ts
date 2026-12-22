import type { MetadataRoute } from "next";
import { getPortfolioContent } from "@/lib/portfolio-db";
import { getProjectSlug } from "@/lib/project-slug";
import { SITE_URL } from "@/lib/seo";

// Built from the database, which is only reachable at request time.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { projects, articles } = await getPortfolioContent();
  const pages = ["", "/about", "/projects", "/projects/qminh-flow", "/gallery", "/blog", "/contact"];

  return [
    ...pages.map((path) => ({ url: `${SITE_URL}${path}` })),
    ...projects.map((project) => ({ url: `${SITE_URL}/projects/${getProjectSlug(project)}` })),
    ...articles.map((article) => {
      const published = new Date(article.publishedAt);
      return {
        url: `${SITE_URL}/blog/${encodeURIComponent(article.groupSlug)}/${encodeURIComponent(article.slug)}`,
        ...(Number.isNaN(published.getTime()) ? {} : { lastModified: published }),
      };
    }),
  ];
}
