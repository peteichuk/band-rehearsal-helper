// Markup, styles and script of the language switcher that the generator injects
// into every landing/FAQ page. Before it re-generates a page, the generator
// strips the CSS between its first and last comment (keep both unchanged) and
// the script by exact match.

const GLOBE =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
  'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" />' +
  '<path d="M2 12h20" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 ' +
  '15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z" /></svg>';

export const CSS = `
      /* Language switcher (identical in every localized copy) */
      .lang-switch {
        position: relative;
        margin-inline-start: auto;
        margin-inline-end: 1.25rem;
      }
      .lang-switch summary {
        list-style: none;
        display: inline-flex;
        align-items: center;
        gap: 0.35rem;
        padding: 0.35rem 0.5rem;
        border-radius: 8px;
        color: var(--text-muted);
        font-size: 0.85rem;
        font-weight: 500;
        cursor: pointer;
        user-select: none;
      }
      .lang-switch summary::-webkit-details-marker {
        display: none;
      }
      .lang-switch summary:hover,
      .lang-switch[open] summary {
        color: var(--text);
      }
      .lang-switch summary svg {
        width: 18px;
        height: 18px;
      }
      .lang-flag {
        font-size: 1.1rem;
        line-height: 1;
      }
      .lang-switch ul {
        position: absolute;
        inset-inline-end: 0;
        top: calc(100% + 0.4rem);
        z-index: 60;
        list-style: none;
        margin: 0;
        padding: 0.35rem;
        min-width: 10rem;
        background: var(--card-bg);
        border: 1px solid var(--border);
        border-radius: 10px;
        box-shadow: 0 12px 30px -12px rgba(15, 23, 42, 0.35);
      }
      .lang-switch li a {
        display: flex;
        align-items: center;
        gap: 0.55rem;
        padding: 0.45rem 0.7rem;
        border-radius: 6px;
        color: var(--text);
        text-decoration: none;
        font-size: 0.9rem;
      }
      .lang-switch li a:hover {
        background: var(--bg-alt);
      }
      .lang-switch li a[aria-current] {
        color: var(--accent);
        font-weight: 700;
      }
      @media (max-width: 860px) {
        .lang-switch {
          margin-inline-end: 0.75rem;
        }
      }
      @media (max-width: 540px) {
        .lang-switch {
          margin-inline-end: 0.25rem;
        }
        .lang-switch summary {
          padding: 0.35rem;
        }
        .lang-switch summary span {
          display: none;
        }
        /* Room for the globe next to the brand and the header button. */
        .brand {
          font-size: 1rem;
          gap: 0.5rem;
        }
        .nav-row .btn {
          padding-left: 0.85rem;
          padding-right: 0.85rem;
          white-space: nowrap;
        }
      }
      /* End of language switcher */
`;

export const CLOSE_SCRIPT = `    <script>
      // Closes the language menu on a click outside it or on Escape.
      (function () {
        var menu = document.querySelector('.lang-switch');
        if (!menu) return;
        document.addEventListener('click', function (event) {
          if (menu.open && !menu.contains(event.target)) menu.open = false;
        });
        document.addEventListener('keydown', function (event) {
          if (event.key === 'Escape') menu.open = false;
        });
      })();
    </script>
`;

const flagSpan = flag => `<span class="lang-flag" aria-hidden="true">${flag}</span>`;

export function switcher({ label, short, links }) {
  const items = links.map(
    ({ href, lang, name, flag, current }) =>
      `            <li><a href="${href}" hreflang="${lang}" lang="${lang}"${current ? ' aria-current="page"' : ''}>${flagSpan(flag)}${name}</a></li>`
  );
  return (
    '        <details class="lang-switch">\n' +
    `          <summary aria-label="${label}" title="${label}">${GLOBE}<span>${short}</span></summary>\n` +
    '          <ul>\n' +
    items.join('\n') +
    '\n          </ul>\n' +
    '        </details>\n'
  );
}
