export const prerender = true;

const baseUrl = "https://nealhorner.com";
const paths = ["/posts", "/posts/Country_Identification", "/posts/Geography_Quiz"];

export function GET() {
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${baseUrl}</loc>
    <lastmod>${new Date().toISOString()}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>1</priority>
  </url>
${paths
  .map(
    (path) => `  <url>
    <loc>${baseUrl}${path}</loc>
    <changefreq>yearly</changefreq>
    <priority>0.5</priority>
  </url>`
  )
  .join("\n")}
</urlset>`;

  return new Response(body, { headers: { "Content-Type": "application/xml" } });
}
