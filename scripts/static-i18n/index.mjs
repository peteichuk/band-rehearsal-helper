// Localized copies of the static pages in public/ — see .claude/skills/static-i18n/SKILL.md.
//
//   node scripts/static-i18n/index.mjs generate [lang…]   write pages + sitemap.xml
//   node scripts/static-i18n/index.mjs check              verify, write nothing
//   node scripts/static-i18n/index.mjs add-lang <code>    empty translation file
//
// The English public/<page>.html is the source. locales/<lang>.json maps English
// fragments (text or markup, any line wrapping) to translations: "common" is
// shared by all pages, then one section per page, plus "ui" for the switcher.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CSS, CLOSE_SCRIPT, switcher } from './switcher.mjs';

const here = fileURLToPath(new URL('./', import.meta.url));
const publicDir = fileURLToPath(new URL('../../public/', import.meta.url));
const config = JSON.parse(readFileSync(here + 'config.json', 'utf8'));
const PAGES = Object.keys(config.pages);

const localeFile = lang => `${here}locales/${lang}.json`;
const readLocale = lang => JSON.parse(readFileSync(localeFile(lang), 'utf8'));
// Only languages that have a translation file get linked anywhere.
const LANGS = Object.keys(config.languages).filter(l => l === 'en' || existsSync(localeFile(l)));
const fileName = (page, lang) => (lang === 'en' ? `${page}.html` : `${page}.${lang}.html`);
const read = file => readFileSync(publicDir + file, 'utf8');

/** Removes everything the generator adds, so it can be re-run on its own output. */
const stripI18n = html =>
  html
    .replace(/ {8}<details class="lang-switch">[\s\S]*?<\/details>\n/g, '')
    .replace(/ {4}<link rel="alternate" hreflang="[^"]+" href="[^"]+" \/>\n/g, '')
    .replace(/ {4}<meta property="og:locale(?::alternate)?" content="[^"]+" \/>\n/g, '')
    // By markers, not by exact text: a copy from an older CSS version must go too.
    .replace(/\n {6}\/\* Language switcher[\s\S]*?\/\* End of language switcher \*\/\n/g, '')
    .replaceAll(CLOSE_SCRIPT, '');

function headLinks(page, lang) {
  const alternate = (hreflang, l) =>
    `    <link rel="alternate" hreflang="${hreflang}" href="${config.baseUrl}${fileName(page, l)}" />`;
  const locale = (property, l) =>
    `    <meta property="${property}" content="${config.languages[l].ogLocale}" />`;
  return (
    [
      ...LANGS.map(l => alternate(l, l)),
      alternate('x-default', 'en'),
      locale('og:locale', lang),
      ...LANGS.filter(l => l !== lang).map(l => locale('og:locale:alternate', l)),
    ].join('\n') + '\n'
  );
}

function replaceOnce(html, anchor, replacement, what) {
  if (html.split(anchor).length !== 2) throw new Error(`expected exactly one ${what}`);
  return html.replace(anchor, () => replacement);
}

function addI18n(html, page, lang, label) {
  const en = config.baseUrl + fileName(page, 'en');
  const own = config.baseUrl + fileName(page, lang);
  const canonical = url => `    <link rel="canonical" href="${url}" />\n`;
  const brand = '          Band Rehearsal Helper\n        </a>\n';
  const menu = switcher({
    label,
    short: config.languages[lang].short,
    links: LANGS.map(l => ({
      href: fileName(page, l),
      lang: l,
      name: config.languages[l].name,
      flag: config.languages[l].flag,
      current: l === lang,
    })),
  });
  html = replaceOnce(html, canonical(en), canonical(own) + headLinks(page, lang), 'canonical link');
  html = html.replace(
    `<meta property="og:url" content="${en}" />`,
    `<meta property="og:url" content="${own}" />`
  );
  html = replaceOnce(html, '    </style>\n', CSS + '    </style>\n', '</style>');
  html = replaceOnce(html, brand, brand + menu, 'header brand');
  return html.replace('  </body>\n', () => CLOSE_SCRIPT + '  </body>\n');
}

/** Matches `en` with any whitespace or line breaks between its words. */
const flex = en =>
  new RegExp(
    en
      .split(/\s+/)
      .filter(Boolean)
      .map(word => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
      .join('\\s+'),
    'g'
  );

function translate(html, pairs) {
  // Head and body only; never touch <style>.
  const a = html.indexOf('<style>');
  const b = html.indexOf('</style>');
  let head = html.slice(0, a);
  let rest = html.slice(b);
  const missing = [];
  // Longest first, so a short phrase cannot break up a longer one.
  for (const [en, translation] of [...pairs].sort((x, y) => y[0].length - x[0].length)) {
    const pattern = flex(en);
    if (head.search(pattern) === -1 && rest.search(pattern) === -1) missing.push(en);
    else if (translation) {
      head = head.replace(pattern, () => translation);
      rest = rest.replace(pattern, () => translation);
    }
  }
  return { html: head + html.slice(a, b) + rest, missing };
}

/** Internal links point to the same language, keeping #anchors. */
const relink = (html, lang) =>
  PAGES.reduce(
    (out, page) =>
      out.replace(
        new RegExp(`href="${page}\\.html(#[^"]*)?"`, 'g'),
        (_, anchor = '') => `href="${fileName(page, lang)}${anchor}"`
      ),
    html
  );

function render(page, lang) {
  let html = stripI18n(read(`${page}.html`));
  if (lang === 'en') return { html: addI18n(html, page, lang, 'Language'), missing: [] };
  const locale = readLocale(lang);
  const pairs = Object.entries({ ...locale.common, ...locale[page] });
  const dir = config.languages[lang].dir === 'rtl' ? ' dir="rtl"' : '';
  const result = translate(html.replace('<html lang="en">', `<html lang="${lang}"${dir}>`), pairs);
  const label = locale.ui.Language || 'Language';
  return {
    html: addI18n(relink(result.html, lang), page, lang, label),
    missing: result.missing,
  };
}

function sitemap() {
  const out = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
    '        xmlns:xhtml="http://www.w3.org/1999/xhtml">',
  ];
  const url = ({ path, changefreq, priority }, alternates = []) =>
    out.push(
      '  <url>',
      `    <loc>${config.baseUrl}${path}</loc>`,
      ...alternates.map(
        ([l, href]) =>
          `    <xhtml:link rel="alternate" hreflang="${l}" href="${config.baseUrl}${href}" />`
      ),
      `    <changefreq>${changefreq}</changefreq>`,
      `    <priority>${priority}</priority>`,
      '  </url>'
    );
  config.sitemap.before.forEach(entry => url(entry));
  for (const [page, meta] of Object.entries(config.pages)) {
    const alternates = [
      ...LANGS.map(l => [l, fileName(page, l)]),
      ['x-default', fileName(page, 'en')],
    ];
    LANGS.forEach(l => url({ path: fileName(page, l), ...meta }, alternates));
  }
  config.sitemap.after.forEach(entry => url(entry));
  out.push('</urlset>');
  return out.join('\n') + '\n';
}

function generate(langs) {
  const unknown = langs.filter(l => !LANGS.includes(l));
  if (unknown.length) throw new Error(`no translation file for: ${unknown.join(', ')}`);
  const files = [];
  for (const lang of langs.length ? langs : LANGS) {
    for (const page of PAGES) {
      const { html, missing } = render(page, lang);
      if (missing.length)
        throw new Error(`${lang}/${page}: not found in English:\n  ${missing.join('\n  ')}`);
      files.push([fileName(page, lang), html]);
    }
  }
  files.push(['sitemap.xml', sitemap()]);
  // Everything rendered fine — only now touch the disk.
  for (const [file, content] of files) writeFileSync(publicDir + file, content);
  console.log(`Wrote ${files.map(([file]) => file).join(', ')}`);
}

const TAG = /<(?:"[^"]*"|'[^']*'|[^'">])*>/g;

/** Visible text and reader-facing attributes of a page. */
function segments(html) {
  const clean = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(style|script|svg|code)\b[\s\S]*?<\/\1>/g, '<x>')
    .replace(/<details class="lang-switch">[\s\S]*?<\/details>/g, '');
  const attributes = [...clean.matchAll(/\b(?:content|aria-label|title|alt)="([^"]*)"/g)]
    // Technical <meta content> values (URLs, colors, "summary_large_image"…) have no spaces.
    .map(m => m[1])
    .filter(value => value.includes(' ') && !value.startsWith('width='));
  return [...clean.split(TAG), ...attributes]
    .map(text => text.replace(/\s+/g, ' ').trim())
    .filter(text => /\p{L}{2}/u.test(text.replace(/&\w+;/g, '')));
}

const count = (html, pattern) => (html.match(pattern) ?? []).length;
const STRUCTURE = {
  '<section>': /<section\b/g,
  '<h2>': /<h2\b/g,
  '<h3>': /<h3\b/g,
  questions: /<details class="faq-item"/g,
  links: /<a\b/g,
};

function check() {
  const problems = [];
  const reference = readLocale(config.referenceLocale);
  const allowed = new Set(config.untranslated);
  for (const lang of LANGS.filter(l => l !== 'en')) {
    const locale = readLocale(lang);
    for (const section of ['ui', 'common', ...PAGES]) {
      const expected = Object.keys(reference[section]);
      const actual = Object.keys(locale[section] ?? {});
      if (JSON.stringify(expected) !== JSON.stringify(actual))
        problems.push(
          `${lang}.json "${section}": keys or their order differ from ${config.referenceLocale}.json`
        );
      const empty = actual.filter(key => !locale[section][key]).length;
      if (empty) problems.push(`${lang}.json "${section}": ${empty} empty translation(s)`);
    }
  }
  for (const page of PAGES) {
    const english = render(page, 'en').html;
    const englishSegments = new Set(segments(english));
    for (const lang of LANGS) {
      const file = fileName(page, lang);
      const { html, missing } = render(page, lang);
      missing.forEach(en => problems.push(`${file}: phrase not found in English: ${en}`));
      if (!existsSync(publicDir + file) || read(file) !== html)
        problems.push(`${file}: out of date, run generate`);
      for (const [name, pattern] of Object.entries(STRUCTURE)) {
        // The switcher adds one link per language to every page alike.
        const [a, b] = [count(english, pattern), count(html, pattern)];
        if (a !== b) problems.push(`${file}: ${b} ${name}, English has ${a}`);
      }
      for (const [, json] of html.matchAll(
        /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g
      )) {
        try {
          JSON.parse(json);
        } catch {
          problems.push(`${file}: invalid JSON-LD`);
        }
      }
      if (lang === 'en') continue;
      for (const text of new Set(segments(html)))
        if (englishSegments.has(text) && !allowed.has(text))
          problems.push(`${file}: untranslated: ${text}`);
    }
  }
  if (!existsSync(publicDir + 'sitemap.xml') || read('sitemap.xml') !== sitemap())
    problems.push('sitemap.xml: out of date, run generate');

  if (problems.length) {
    console.error(`✗ ${problems.length} problem(s):\n  ${problems.join('\n  ')}`);
    process.exit(1);
  }
  console.log(`✓ ${PAGES.length} pages × ${LANGS.length} languages are complete and up to date.`);
}

function addLang(lang) {
  if (!config.languages[lang])
    throw new Error(`add "${lang}" (name, flag, short, ogLocale) to config.json → languages first`);
  if (existsSync(localeFile(lang))) throw new Error(`locales/${lang}.json already exists`);
  const skeleton = Object.fromEntries(
    Object.entries(readLocale(config.referenceLocale)).map(([section, pairs]) => [
      section,
      Object.fromEntries(Object.keys(pairs).map(key => [key, ''])),
    ])
  );
  writeFileSync(localeFile(lang), JSON.stringify(skeleton, null, 2) + '\n');
  console.log(`Created locales/${lang}.json — fill it in, then generate and check.`);
}

const [command, ...args] = process.argv.slice(2);
try {
  if (command === 'generate') generate(args);
  else if (command === 'check') check();
  else if (command === 'add-lang') addLang(args[0]);
  else throw new Error('usage: index.mjs generate [lang…] | check | add-lang <code>');
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
