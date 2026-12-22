import { getPortfolioContent, type PortfolioContent } from "@/lib/portfolio-db";
import { listUploadedFiles, type UploadedFile } from "@/lib/uploads";

export type MediaLibraryFile = UploadedFile & {
  usedIn: string[];
};

export type MediaLibrary = {
  usageKnown: boolean;
  files: MediaLibraryFile[];
};

type UsageSource = {
  label: string;
  text: string;
};

/** Decodes percent-encoding, leaving anything malformed as it is. */
function decodeText(text: string): string {
  return text.replace(/(?:%[0-9a-f]{2})+/gi, (encoded) => {
    try {
      return decodeURIComponent(encoded);
    } catch {
      return encoded;
    }
  });
}

function makeUsageSource(label: string, values: Array<string | undefined | null>): UsageSource | null {
  const text = decodeText(values.filter(Boolean).join("\n"));
  return text.includes("/uploads/") ? { label, text } : null;
}

function collectUsageSources(content: PortfolioContent): UsageSource[] {
  const sources: UsageSource[] = [];
  const push = (label: string, values: Array<string | undefined | null>) => {
    const source = makeUsageSource(label, values);
    if (source) sources.push(source);
  };

  push("Profile avatar", [content.avatar]);
  if (content.resumeFile) {
    push("Public CV", [content.resumeFile.url, content.resumeFile.name]);
  }
  push("Profile & About", [
    content.name,
    content.profession,
    content.tagline,
    content.location,
    ...content.quickSummary,
    content.about.intro,
    content.about.background,
    ...content.about.interests,
  ]);
  push("Menu & Social links", [
    ...content.navItems.flatMap((item) => [item.label, item.href]),
    ...content.socialLinks.flatMap((item) => [item.label, item.href]),
  ]);

  for (const project of content.projects) {
    push(`Project: ${project.title}`, [
      project.title,
      project.summary,
      project.repoUrl,
      project.demoUrl,
      project.content,
      project.thumbnail,
      ...project.technologies,
      ...project.pictures,
      ...project.videos,
      ...Object.entries(project.customVariables).flat(),
      ...project.sections.flatMap((section) => [section.heading, section.body, section.image, section.imageAlt]),
    ]);
  }

  for (const article of content.articles) {
    push(`Article: ${article.title}`, [
      article.title,
      article.excerpt,
      article.slug,
      article.groupSlug,
      article.content,
      article.body,
      article.thumbnail,
      article.coverImage,
      article.videoUrl,
      ...article.pictures,
      ...article.videos,
      ...article.sections.flatMap((section) => [section.heading, section.body, section.image, section.imageAlt]),
    ]);
  }

  for (const group of content.articleGroups) {
    push(`Blog group: ${group.name}`, [group.name, group.slug, group.description, group.coverImage]);
  }

  for (const group of content.galleryGroups) {
    push(`Gallery: ${group.title}`, [
      group.title,
      group.slug,
      group.description,
      ...group.images.flatMap((image) => [image.url, image.alt, image.caption]),
    ]);
  }

  for (const testimonial of content.testimonials) {
    push(`Testimonial: ${testimonial.author}`, [testimonial.quote, testimonial.author, testimonial.role]);
  }

  for (const item of content.resume) {
    push(`Resume item: ${item.title}`, [item.period, item.title, item.details]);
  }

  for (const skill of content.skills) {
    push(`Skill: ${skill.name}`, [skill.name, skill.category]);
  }

  return sources;
}

/**
 * A wrong "unused" lets someone delete an image that is on the site, so any
 * mention of the path counts unless it is clearly part of a longer file name.
 */
function mentionsPath(text: string, filePath: string): boolean {
  let index = text.indexOf(filePath);
  while (index !== -1) {
    const rest = text.slice(index + filePath.length, index + filePath.length + 2);
    if (!/^(?:[a-z0-9]|[-_.][a-z0-9])/i.test(rest)) return true;
    index = text.indexOf(filePath, index + 1);
  }
  return false;
}

function findUsedIn(file: UploadedFile, sources: UsageSource[]): string[] {
  const filePath = `/uploads/${file.folder ? `${file.folder}/` : ""}${file.name}`;
  return sources.filter((source) => mentionsPath(source.text, filePath)).map((source) => source.label);
}

export async function getMediaLibrary(): Promise<MediaLibrary> {
  const [files, content] = await Promise.all([listUploadedFiles(), getPortfolioContent()]);
  const usageKnown = content.source === "db";
  const sources = usageKnown ? collectUsageSources(content) : [];

  return {
    usageKnown,
    files: files.map((file) => ({
      ...file,
      usedIn: usageKnown ? findUsedIn(file, sources) : [],
    })),
  };
}
