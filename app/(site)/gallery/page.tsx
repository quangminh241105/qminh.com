import GalleryFeed from "@/components/GalleryFeed";
import { ImageIcon } from "@/components/icons";
import { getPortfolioContent } from "@/lib/portfolio-db";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Gallery | Quang Minh",
  description: "Photos, snapshots, and visual memories from Quang Minh.",
  path: "/gallery",
});

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default async function GalleryPage() {
  const portfolio = await getPortfolioContent();
  const posts = portfolio.galleryGroups.filter((group) => group.images.length > 0);
  const totalPhotos = posts.reduce((sum, post) => sum + post.images.length, 0);
  const initials = getInitials(portfolio.name);

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <section
        aria-label="Gallery profile"
        className="flex flex-col items-center gap-6 border-b-2 border-black pb-8 text-center sm:flex-row sm:items-center sm:gap-10 sm:text-left dark:border-zinc-700"
      >
        <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-black bg-[#ffe600] font-mono text-2xl font-black uppercase text-black shadow-[4px_4px_0px_#000000] sm:h-28 sm:w-28 dark:border-zinc-200 dark:shadow-[4px_4px_0px_#ffe600]">
          {portfolio.avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={portfolio.avatar} alt={portfolio.name} className="h-full w-full object-cover" />
          ) : (
            <span>{initials}</span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-col items-center gap-2 sm:flex-row sm:items-baseline sm:gap-3">
            <h1 className="font-mono text-2xl font-black uppercase tracking-tight text-black sm:text-3xl dark:text-white">
              {portfolio.name}
            </h1>
            <span className="border border-black bg-[#ffe600] px-2 py-0.5 font-mono text-[11px] font-black uppercase tracking-wider text-black">
              Gallery
            </span>
          </div>

          <p className="mt-2 max-w-xl text-sm leading-6 text-zinc-700 sm:text-base dark:text-zinc-300">
            {portfolio.tagline}
          </p>

          <dl className="mt-4 flex flex-wrap justify-center gap-4 sm:justify-start sm:gap-6">
            <div className="flex items-baseline gap-1.5 border-2 border-black bg-white px-3 py-1 shadow-[2px_2px_0px_#000000] dark:border-zinc-700 dark:bg-zinc-900 dark:shadow-[2px_2px_0px_#ffffff]">
              <dt className="order-2 font-mono text-xs font-bold uppercase text-zinc-600 dark:text-zinc-400">
                {posts.length === 1 ? "post" : "posts"}
              </dt>
              <dd className="order-1 font-mono text-sm font-black text-black dark:text-[#ffe600]">
                {posts.length}
              </dd>
            </div>
            <div className="flex items-baseline gap-1.5 border-2 border-black bg-white px-3 py-1 shadow-[2px_2px_0px_#000000] dark:border-zinc-700 dark:bg-zinc-900 dark:shadow-[2px_2px_0px_#ffffff]">
              <dt className="order-2 font-mono text-xs font-bold uppercase text-zinc-600 dark:text-zinc-400">
                {totalPhotos === 1 ? "photo" : "photos"}
              </dt>
              <dd className="order-1 font-mono text-sm font-black text-black dark:text-[#ffe600]">
                {totalPhotos}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section aria-label="Gallery posts" className="mt-6 sm:mt-8">
        {posts.length > 0 ? (
          <GalleryFeed posts={posts} authorName={portfolio.name} authorAvatar={portfolio.avatar} />
        ) : (
          <div className="border-2 border-dashed border-black p-12 text-center dark:border-zinc-700">
            <ImageIcon className="mx-auto h-10 w-10 text-zinc-500 dark:text-zinc-400" />
            <p className="mt-4 font-mono text-sm font-black uppercase text-black dark:text-white">
              No posts yet.
            </p>
            <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
              Photos and memories will appear here soon.
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
