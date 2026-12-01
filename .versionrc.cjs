// Release / CHANGELOG config for commit-and-tag-version (`npm run release*`).
//
// Unlike the stock conventionalcommits preset, every commit lands in the
// changelog: anything whose type isn't listed in `types` below — including
// headers that don't parse as Conventional Commits at all (e.g. a missing
// colon) — goes to the "Other" section instead of being silently dropped.
const originUrl = 'https://github.com/peteichuk/band-rehearsal-helper';

const types = [
  { type: 'feat', section: 'Features' },
  { type: 'feature', section: 'Features' },
  { type: 'fix', section: 'Bug Fixes' },
  { type: 'hotfix', section: 'Hot Fixes' },
  { type: 'perf', section: 'Performance Improvements' },
  { type: 'test', section: 'Tests' },
  { type: 'build', section: 'Build' },
  { type: 'ci', section: 'CI' },
  { type: 'style', section: 'Styles' },
  { type: 'styles', section: 'Styles' },
  { type: 'docs', section: 'Documentation' },
  { type: 'doc', section: 'Documentation' },
  { type: 'refactor', section: 'Refactoring' },
  { type: 'other', section: 'Other' },
];

// Release commits themselves (`chore(release): x.y.z`) and merge commits are
// noise in the log — the merged commits are listed on their own anyway.
const isNoise = commit =>
  (commit.type === 'chore' && commit.scope === 'release') ||
  /^Merge (pull request|branch|remote-tracking branch) /.test(commit.header || '');

module.exports = {
  types,
  // `npm run build` bakes the version into the app (__APP_VERSION__) and the
  // deployed site is the committed docs/ folder, so rebuild right after the
  // bump and stage docs/ — `commitAll` then puts it into the release commit
  // together with package.json and CHANGELOG.md.
  scripts: {
    postbump: 'npm run build && git add docs',
  },
  commitAll: true,
  writerOpts: {
    // conventional-changelog-writer v9: templates are plain functions now,
    // not Handlebars strings.
    template: context => {
      const compareUrl =
        context.previousTag && context.currentTag
          ? `${originUrl}/compare/${context.previousTag}...${context.currentTag}`
          : null;
      const title = compareUrl ? `[${context.version}](${compareUrl})` : context.version;
      const groups = context.commitGroups.map(
        group =>
          `### ${group.title}\n\n` +
          group.commits.map(commit => context.commitPartial(context, commit)).join('\n')
      );
      const notes = (context.noteGroups || []).map(
        group => `### ⚠ ${group.title}\n\n` + group.notes.map(note => `- ${note.text}`).join('\n')
      );
      return [`## ${title} (${context.date})`, ...notes, ...groups].join('\n\n') + '\n\n';
    },
    commitPartial: (_context, commit) =>
      `- ${commit.scope ? `**${commit.scope}:** ` : ''}${commit.subject} ` +
      `([${commit.shortHash}](${commit.commitUrl}))`,
    transform: commit => {
      if (isNoise(commit)) return undefined;

      const typeConfig = types.find(t => t.type === commit.type);
      // Unparsable headers have no subject — fall back to the whole header.
      // GitHub issue/PR refs (#12) become links.
      const subject = (commit.subject || commit.header || '').replace(
        /#(\d+)/g,
        `[#$1](${originUrl}/issues/$1)`
      );

      return {
        ...commit,
        section: typeConfig ? typeConfig.section : 'Other',
        scope: commit.scope || '',
        subject,
        shortHash: commit.hash.substring(0, 7),
        commitUrl: `${originUrl}/commit/${commit.hash}`,
      };
    },
    groupBy: 'section',
    commitGroupsSort: 'title',
    commitsSort: ['scope', 'subject'],
  },
};
