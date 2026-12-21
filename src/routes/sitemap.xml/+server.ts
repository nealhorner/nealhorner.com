import { recipes } from "#lib/recipes/index.ts";
import { baseUrl, posts } from "#lib/site.ts";

export const prerender = true;

export function GET() {
  const entries = [
    { loc: `${baseUrl}/`, changefreq: "monthly", priority: 1 },
    { loc: `${baseUrl}/posts`, changefreq: "monthly", priority: 0.6 },
    ...posts.map((post) => ({
      loc: `${baseUrl}${post.href}`,
      lastmod: post.date,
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
