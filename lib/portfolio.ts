export type NavItem = {
  label: string;
  href: string;
};

export type SocialLink = {
  label: string;
  href: string;
};

export type ContentLayout = "standard" | "spotlight" | "minimal";

export type ContentSectionLayout = "full" | "image-top" | "image-left" | "image-right" | "quote" | "callout";
export type ContentSectionPlacement = "before-content" | "after-content";

export type ContentSection = {
  id: string;
  heading: string;
  body: string;
  image?: string;
  imageAlt?: string;
  layout: ContentSectionLayout;
  placement: ContentSectionPlacement;
  order?: number;
};

export type ResumeFile = {
  url: string;
  name: string;
  size: number;
  format: "doc" | "docx" | "pdf";
  updatedAt: string;
};

export type GalleryImage = {
  url: string;
  alt: string;
  caption: string;
  order?: number;
};

export class Skill {
  public readonly id: string;

  constructor(
    public readonly name: string,
    public readonly category: string,
    public readonly level: number,
    public readonly order?: number,
  ) {
    this.id = name;
  }
}

export class Project {
  public readonly id: string;
  public readonly images: string[];
  public readonly thumbnail: string | undefined;
  public readonly videoUrl: string | undefined;
  public readonly customVars: Record<string, string>;
  public readonly layout: ContentLayout;
  public readonly sections: ContentSection[];

  constructor(
    public readonly title: string,
    public readonly summary: string,
    public readonly technologies: string[],
    public readonly repoUrl: string,
    public readonly demoUrl: string,
    public readonly featured: boolean,
    public readonly pictures: string[] = [],
    public readonly videos: string[] = [],
    public readonly customVariables: Record<string, string> = {},
    public readonly content: string = "",
    public readonly order?: number,
    thumbnail?: string,
    layout: ContentLayout = "standard",
    sections: ContentSection[] = [],
  ) {
    this.id = title;
    this.images = pictures;
    this.thumbnail = thumbnail || pictures[0];
    this.videoUrl = videos[0];
    this.customVars = customVariables;
    this.layout = layout;
    this.sections = sections;
  }

  get primaryTechnology(): string {
    return this.technologies[0] ?? "General";
  }

}

export class Testimonial {
  public readonly id: string;

  constructor(
    public readonly quote: string,
    public readonly author: string,
    public readonly role: string,
    public readonly order?: number,
  ) {
    this.id = author;
  }
}

export class Article {
  public readonly id: string;
  public readonly body: string;
  public readonly thumbnail: string | undefined;
  public readonly coverImage: string | undefined;
  public readonly videoUrl: string | undefined;
  public readonly featured: boolean;
  public readonly layout: ContentLayout;
  public readonly sections: ContentSection[];

  constructor(
    public readonly title: string,
    public readonly excerpt: string,
    public readonly slug: string,
    public readonly groupSlug: string = "engineering-notes",
    public readonly publishedAt: string,
    public readonly content: string = "",
    public readonly pictures: string[] = [],
    public readonly videos: string[] = [],
    public readonly order?: number,
    thumbnail?: string,
    featured = false,
    layout: ContentLayout = "standard",
    sections: ContentSection[] = [],
  ) {
    this.id = slug;
    this.body = content;
    this.thumbnail = thumbnail || pictures[0];
    this.coverImage = this.thumbnail;
    this.videoUrl = videos[0];
    this.featured = featured;
    this.layout = layout;
    this.sections = sections;
  }
}

export class ArticleGroup {
  public readonly id: string;
  public readonly coverImage: string | undefined;
  public readonly articleCount: number = 0;

  constructor(
    public readonly name: string,
    public readonly slug: string,
    public readonly description: string,
  ) {
    this.id = slug;
    this.coverImage = undefined;
  }
}

export class ResumeItem {
  public readonly id: string;

  constructor(
    public readonly period: string,
    public readonly title: string,
    public readonly details: string,
    public readonly order?: number,
  ) {
    this.id = title;
  }
}

export class GalleryGroup {
  public readonly id: string;

  constructor(
    public readonly title: string,
    public readonly slug: string,
    public readonly description: string,
    public readonly images: GalleryImage[] = [],
    public readonly order?: number,
    public readonly date?: string,
  ) {
    this.id = slug;
  }
}

export function normalizeGalleryDate(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return undefined;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return undefined;
  const utc = new Date(Date.UTC(year, month - 1, day));
  if (
    utc.getUTCFullYear() !== year ||
    utc.getUTCMonth() !== month - 1 ||
    utc.getUTCDate() !== day
  ) {
    return undefined;
  }
  return trimmed;
}

export function formatGalleryDate(date?: string): string | null {
  const normalized = normalizeGalleryDate(date);
  if (!normalized) return null;
  const [year, month, day] = normalized.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

export class PortfolioStore {
  readonly name = "Quang Minh";
  readonly profession = "IT Student";
  readonly tagline = "Building reliable web apps with clean architecture and practical UX.";
  readonly location = "Ho Chi Minh City, Vietnam";
  readonly avatar: string | undefined = undefined;
  readonly resumeFile: ResumeFile | undefined = undefined;
  readonly quickSummary = [
    "Focused on scalable frontend architecture",
    "Hands-on with Next.js, TypeScript, and APIs",
    "Interested in internships and collaborations",
  ];

  readonly navItems: NavItem[] = [
    { label: "Home", href: "/" },
    { label: "About", href: "/about" },
    { label: "Projects", href: "/projects" },
    { label: "Gallery", href: "/gallery" },
    { label: "Blog", href: "/blog" },
    { label: "Contact", href: "/contact" },
  ];

  readonly socialLinks: SocialLink[] = [
    { label: "GitHub", href: "https://github.com/quangminh241105" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/qminh2005" },
    { label: "Instagram", href: "https://www.instagram.com/qminh1142" },
    { label: "Email", href: "mailto:phamlequangminh2411@gmail.com" },
  ];

  readonly about = {
    intro:
      "I am an IT student focused on software engineering, cloud-native development, and frontend architecture.",
    background:
      "I enjoy turning coursework and side projects into production-style applications with maintainable code structures.",
    interests: ["Web Architecture", "Cloud & DevOps", "API Design", "Human-Centered UX"],
  };

  readonly skills = [
    new Skill("TypeScript", "Language", 90, 0),
    new Skill("Next.js", "Frontend", 88, 1),
    new Skill("React", "Frontend", 86, 2),
    new Skill("Tailwind CSS", "Frontend", 84, 3),
    new Skill("Node.js", "Backend", 78, 4),
    new Skill("PostgreSQL", "Database", 72, 5),
    new Skill("Docker", "DevOps", 70, 6),
    new Skill("GitHub Actions", "DevOps", 68, 7),
  ];

  // Real projects and testimonials are added from the admin panel.
  readonly projects: Project[] = [];

  readonly testimonials: Testimonial[] = [];

  readonly galleryGroups: GalleryGroup[] = [];

  readonly articleGroups = [
    new ArticleGroup(
      "Engineering Notes",
      "engineering-notes",
      "Long-form thoughts on architecture, TypeScript, and building maintainable web apps."
    ),
  ];

  readonly articles = [
    new Article(
      "How I Structure Next.js App Router Projects",
      "A practical folder strategy for reusable components, routes, and shared logic.",
      "nextjs-structure",
      "engineering-notes",
      "2026-03-15",
      `## Why Structure Matters in Next.js App Router

When developing scalable Next.js applications, adopting a consistent directory layout simplifies navigation and prevents spaghetti dependencies.

### 1. Colocate Components with Route Groups
Separate presentation components from data-fetching routes. Use \`lib/\` for shared stores and client instances.

### 2. Server Components by Default
Keep data fetching in server components to avoid client-side waterfalls and reduce JavaScript payload sent to browsers.`,
      [],
      [],
      0
    ),
    new Article(
      "Type Safety Patterns for Student Projects",
      "Simple TypeScript patterns that reduce bugs and improve readability.",
      "typescript-patterns",
      "engineering-notes",
      "2026-03-03",
      `## Type Safety Tips for Everyday TypeScript

TypeScript gives you superpowers when you define strict domain models early.

### Discriminated Unions
Always prefer discriminated unions over generic boolean flags for asynchronous state and entity variants.

### Strict Schemas
Pair your TypeScript types with runtime validation schemas for external API inputs to prevent unexpected runtime crashes.`,
      [],
      [],
      1
    ),
  ];

  readonly resume = [
    new ResumeItem(
      "2024 - Present",
      "BSc in Information Technology",
      "Focused on software engineering, databases, and distributed systems.",
      0
    ),
    new ResumeItem(
      "2025",
      "Frontend Developer Intern",
      "Built reusable UI components and improved page performance in a student startup project.",
      1
    ),
    new ResumeItem(
      "2025 - Present",
      "Freelance Student Developer",
      "Developing portfolio projects and internal tools for clubs and classmates.",
      2
    ),
  ];

  get featuredProjects(): Project[] {
    return this.projects.filter((project) => project.featured);
  }
}

export const portfolioStore = new PortfolioStore();
