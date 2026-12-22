import type { Metadata } from "next";

export const SITE_URL = "https://qminh.com";
export const SITE_NAME = "Quang Minh";

/** Page metadata with a matching link preview. Falls back to the site-wide image. */
export function pageMetadata({ title, description, path, image, type = "website" }: {
  title: string;
  description: string;
  path: string;
  image?: string;
  type?: "website" | "article";
}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: SITE_NAME, type, images: [image || "/opengraph-image"] },
    twitter: { card: "summary_large_image", title, description, images: [image || "/opengraph-image"] },
  };
}
