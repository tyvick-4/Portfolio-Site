/**
 * Post-build script, run by `npm run build` after the client and server builds.
 *
 * - Case studies: renders each page to real HTML with the server bundle
 *   (dist-ssr/entry-server.js), puts it inside <div id="root">, and writes the
 *   page's own title, meta tags and Article JSON-LD into <head>. Crawlers and
 *   AI agents get the full case study without executing JavaScript; in the
 *   browser, index.tsx hydrates the existing markup.
 * - Writing: the same treatment, with the current essay's Article JSON-LD.
 * - About and Contact: unique titles and descriptions only (client-rendered).
 *
 * Each route is written as `<path>.html`, not `<path>/index.html`: Netlify
 * serves a folder's index at `/path/` and redirects `/path` to it, which would
 * contradict the slash-free canonicals, sitemap and internal links.
 *
 * All case study and essay data comes from the app's own modules via the server bundle, so this
 * script never holds a second copy of titles, descriptions or dates.
 */

import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const distDir = join(__dirname, '../dist');
const ssrDir = join(__dirname, '../dist-ssr');

const {
  render,
  CASE_STUDIES,
  getCaseStudySchemas,
  caseStudyUrl,
  caseStudyPageTitle,
  ESSAYS,
  getEssaySchemas,
  WRITING_DESCRIPTION,
  WRITING_URL,
} = await import(pathToFileURL(join(ssrDir, 'entry-server.js')).href);

const baseHtml = readFileSync(join(distDir, 'index.html'), 'utf-8');

const simpleRoutes = [
  {
    path: 'about',
    title: 'About Tyler Vickers | Staff Product Manager at Discord',
    description: "Staff Product Manager for Growth at Discord, previously at Amazon Fire TV and Twitch. Learn more about Tyler's background, philosophy, and approach to product.",
    canonicalUrl: 'https://tyvick.com/about',
  },
  {
    path: 'contact',
    title: 'Contact Tyler Vickers | Staff Product Manager',
    description: 'Reach out to Tyler Vickers for product strategy conversations, career discussions, or collaboration opportunities.',
    canonicalUrl: 'https://tyvick.com/contact',
  },
];

/** Escapes text for an HTML attribute value or element body. */
function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** JSON for an inline <script>: `<` is escaped so no string can close the tag. */
function jsonLdScript(schemas) {
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': schemas }, null, 2)
    .replace(/</g, '\\u003c');
  return `<script type="application/ld+json">\n${json}\n    </script>`;
}

/** Replaces exactly one match, so a template change fails the build loudly. */
function replaceOnce(html, pattern, replacement, label) {
  const matches = html.match(new RegExp(pattern.source, pattern.flags.replace('g', '') + 'g'));
  if (!matches || matches.length !== 1) {
    throw new Error(`prerender: expected one ${label} in dist/index.html, found ${matches ? matches.length : 0}`);
  }
  return html.replace(pattern, replacement);
}

/** Escapes text for HTML and for use in a replacement string, where the `$10`
    in "$10M+" would otherwise be read as a capture-group reference. */
function metaText(str) {
  return escapeHtml(str).replace(/\$/g, '$$$$');
}

function injectMeta(html, { title, description, canonicalUrl, ogImage, ogType, keywords }) {
  const safeTitle = metaText(title);
  const safeDesc = metaText(description);
  const imageUrl = ogImage ?? 'https://tyvick.com/headshot.jpg';
  const tags = [
    [/<title>[^<]*<\/title>/, `<title>${safeTitle}</title>`, 'title'],
    [/(<meta name="title" content=")[^"]*(")/, `$1${safeTitle}$2`, 'meta title'],
    [/(<meta name="description" content=")[^"]*(")/, `$1${safeDesc}$2`, 'meta description'],
    [/(<meta property="og:title" content=")[^"]*(")/, `$1${safeTitle}$2`, 'og:title'],
    [/(<meta property="og:description" content=")[^"]*(")/, `$1${safeDesc}$2`, 'og:description'],
    [/(<meta property="og:url" content=")[^"]*(")/, `$1${canonicalUrl}$2`, 'og:url'],
    [/(<meta property="og:image" content=")[^"]*(")/, `$1${imageUrl}$2`, 'og:image'],
    [/(<meta name="twitter:title" content=")[^"]*(")/, `$1${safeTitle}$2`, 'twitter:title'],
    [/(<meta name="twitter:description" content=")[^"]*(")/, `$1${safeDesc}$2`, 'twitter:description'],
    [/(<meta name="twitter:url" content=")[^"]*(")/, `$1${canonicalUrl}$2`, 'twitter:url'],
    [/(<meta name="twitter:image" content=")[^"]*(")/, `$1${imageUrl}$2`, 'twitter:image'],
    [/(<link rel="canonical" href=")[^"]*(")/, `$1${canonicalUrl}$2`, 'canonical'],
  ];
  if (ogType) tags.push([/(<meta property="og:type" content=")[^"]*(")/, `$1${ogType}$2`, 'og:type']);
  if (keywords) tags.push([/(<meta name="keywords" content=")[^"]*(")/, `$1${metaText(keywords.join(', '))}$2`, 'keywords']);

  let result = html;
  for (const [pattern, replacement, label] of tags) {
    result = replaceOnce(result, pattern, replacement, label);
  }
  // The headshot preload is for the home hero only; these routes never show it.
  return result.replace(
    /\s*<!-- Home hero headshot.*?-->\s*<link rel="preload" as="image" href="\/images\/avatar\.webp"[^>]*>/,
    '',
  );
}

function writeRoute(path, html) {
  const outputFile = join(distDir, `${path}.html`);
  mkdirSync(dirname(outputFile), { recursive: true });
  writeFileSync(outputFile, html, 'utf-8');
  console.log(`✓ ${path}.html`);
}

/** Writes a route with its own meta tags, JSON-LD and React-rendered body. */
function writeRenderedRoute(path, meta, schemas) {
  let html = injectMeta(baseHtml, meta);

  // Swap the site-wide Person/WebSite JSON-LD for the page's full graph
  // (Article + BreadcrumbList + Person + WebSite): one graph per page.
  html = replaceOnce(
    html,
    /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
    () => jsonLdScript(schemas),
    'JSON-LD script',
  );

  // Entry animations render as opacity:0 until JavaScript runs them; without
  // JavaScript, show the content as it would look once they finish.
  html = replaceOnce(
    html,
    /<\/head>/,
    '  <noscript><style>#root [style*="opacity:0"]{opacity:1!important;transform:none!important}</style></noscript>\n  </head>',
    'closing head tag',
  );

  // The heading and body, rendered by React.
  const appHtml = render(`/${path}`);
  html = replaceOnce(html, /<div id="root"><\/div>/, () => `<div id="root">${appHtml}</div>`, 'root element');

  writeRoute(path, html);
}

for (const route of simpleRoutes) {
  writeRoute(route.path, injectMeta(baseHtml, route));
}

for (const study of CASE_STUDIES) {
  writeRenderedRoute(`case-study/${study.slug}`, {
    title: caseStudyPageTitle(study),
    description: study.metaDescription,
    canonicalUrl: caseStudyUrl(study),
    ogImage: `https://tyvick.com${study.heroImage}`,
    ogType: 'article',
    keywords: ['Product Management Case Study', study.company, ...study.tags],
  }, getCaseStudySchemas(study));
}

// The Writing page opens on the newest essay.
writeRenderedRoute('writing', {
  title: ESSAYS[0].meta.pageTitle,
  description: WRITING_DESCRIPTION,
  canonicalUrl: WRITING_URL,
  ogImage: 'https://tyvick.com/images/avatar.png',
  ogType: 'article',
}, getEssaySchemas(ESSAYS[0]));

// The server bundle is a build tool, not something to deploy.
rmSync(ssrDir, { recursive: true, force: true });

console.log(`\nPrerender complete: ${CASE_STUDIES.length} case studies and Writing rendered, ${simpleRoutes.length} routes with meta only.`);
