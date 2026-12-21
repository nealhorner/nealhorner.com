import { loadStats } from "#lib/ocean/data.ts";
import { recipes } from "#lib/recipes/index.ts";
import { baseUrl, posts } from "#lib/site.ts";

export const prerender = true;

// Posts whose content changes with published data, mapped to how to find when it last did.
const dataUpdated: Record<string, (fetchFn: typeof fetch) => Promise<string | undefined>> = {
  "/posts/mapping-the-seafloor": async (fetchFn) =>
    (await loadStats(fetchFn).catch(() => undefined))?.updated,
};

export async function GET({ fetch }) {
  const updated = Object.fromEntries(
    await Promise.all(
      Object.entries(dataUpdated).map(async ([href, find]) => [href, await find(fetch)])
    )
  );
  const entries = [
    { loc: `${baseUrl}/`, changefreq: "monthly", priority: 1 },
    { loc: `${baseUrl}/posts`, changefreq: "monthly", priority: 0.6 },
    ...posts.map((post) => ({
      loc: `${baseUrl}${post.href}`,
      // The later of the post date and its data's last update.
      lastmod: [post.date, updated[post.href]].filter(Boolean).sort().at(-1),
      changefreq: "yearly",
      priority: 0.5,
    })),
    { loc: `${baseUrl}/recipes`, changefreq: "monthly", priority: 0.6 },
    ...recipes.map((recipe) => ({
      loc: `${baseUrl}/recipes/${recipe.slug}`,
      changefreq: "yearly",
      priority: 0.5,
    })),
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(
    (e) => `  <url>
    <loc>${e.loc}</loc>${"lastmod" in e ? `\n    <lastmod>${e.lastmod}</lastmod>` : ""}
    <changefreq>${e.changefreq}</changefreq>
    <priority>${e.priority}</priority>
  </url>`
  )
  .join("\n")}
</urlset>
`;

  return new Response(body, { headers: { "Content-Type": "application/xml" } });
}
