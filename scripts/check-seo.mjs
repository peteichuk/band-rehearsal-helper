// Checks the basic SEO tags of index.html and public/*.html, and that the
// sitemap lists exactly those pages. Exits with code 1 on any problem.
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = file => readFileSync(root + file, 'utf8');
const { baseUrl } = JSON.parse(read('scripts/static-i18n/config.json'));

const pages = [
  { file: 'index.html', url: baseUrl },
  ...readdirSync(root + 'public')
    // google*.html is the Search Console ownership token, not a page.
    .filter(name => name.endsWith('.html') && !name.startsWith('google'))
    .sort()
    .map(name => ({ file: `public/${name}`, url: baseUrl + name })),
];

const problems = [];
const seen = { title: new Map(), description: new Map() };

for (const { file, url } of pages) {
  const html = read(file);
  const markup = html.replace(/<!--[\s\S]*?-->|<(script|style|noscript)\b[\s\S]*?<\/\1>/g, '');
  const report = text => problems.push(`${file}: ${text}`);

  const h1 = markup.match(/<h1\b/g)?.length ?? 0;
  if (h1 !== 1) report(`${h1} <h1> tags, expected 1`);

  const found = {
    title: markup.match(/<title>([\s\S]*?)<\/title>/)?.[1],
    description: markup.match(/<meta\s+name="description"\s+content="([^"]*)"/)?.[1],
  };
  for (const [name, value] of Object.entries(found)) {
    const text = value?.replace(/\s+/g, ' ').trim();
    if (!text) report(`no ${name}`);
    else if (seen[name].has(text)) report(`same ${name} as ${seen[name].get(text)}`);
    else seen[name].set(text, file);
  }

  const canonical = markup.match(/<link\s+rel="canonical"\s+href="([^"]*)"/)?.[1];
  if (canonical !== url) report(`canonical is ${canonical ?? 'missing'}, expected ${url}`);
  if (/<meta\s+name="robots"\s+content="[^"]*noindex/.test(markup)) report('has noindex');

  for (const [, json] of html.matchAll(
    /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g
  )) {
    try {
      JSON.parse(json);
    } catch {
      report('invalid JSON-LD');
    }
  }
}

const listed = [...read('public/sitemap.xml').matchAll(/<loc>([^<]*)<\/loc>/g)].map(m => m[1]);
const urls = pages.map(page => page.url);
for (const url of urls) if (!listed.includes(url)) problems.push(`sitemap.xml: missing ${url}`);
for (const url of listed) if (!urls.includes(url)) problems.push(`sitemap.xml: no page for ${url}`);

if (problems.length) {
  console.error(`✗ ${problems.length} problem(s):\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log(`✓ ${pages.length} pages pass the SEO checks.`);
