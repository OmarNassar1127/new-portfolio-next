/** Terminal output, copied from real runs of claude-pin 1.0.0 and skillsync-team 3.5.0 with made-up sessions. */
type Tone = 'ok' | 'dim' | 'bold' | 'warn' | 'cyan';
export type Line = (string | [Tone, string])[];
export interface Run {
  /** Where or why, shown above the command. */
  place?: { en: string; nl: string };
  command: string;
  output: Line[];
}
export interface Tool {
  name: string;
  version: string;
  what: { en: string; nl: string };
  runs: Run[];
}

const pin = (title: string, id: string, meta: string): Line[] => [[['ok', '●'], ' ', ['bold', title], ' ', ['dim', id]], [['dim', `  ${meta}`]]];

export const tools: Tool[] = [
  {
    name: 'claude-pin',
    version: '1.0',
    what: {
      en: 'Claude Code deletes a chat after 30 days. This keeps the ones you pin and moves them to another computer.',
      nl: 'Claude Code gooit een chat na 30 dagen weg. Deze tool bewaart de chats die je pint en zet ze over naar een andere computer.',
    },
    runs: [
      {
        place: { en: 'On the old laptop', nl: 'Op de oude laptop' },
        command: 'cpin list --plain',
        output: [
          ...pin('flaky test on ci', 'c08e55aa', '~/work/cli · pinned 3d ago · last 2d ago'),
          ...pin('pricing page rewrite', '41d7e0bb', '~/work/website · pinned 12d ago · last 6d ago'),
          ...pin('stripe webhook retries', '9f3c1a52', '~/work/shop-api · pinned 1mo ago · last 1mo ago'),
          [['cyan', '  › dedupe on event id, not on amount']],
        ],
      },
      {
        command: 'cpin export --full chats.cpin',
        output: [
          [['ok', '✓'], ' exported 3 chats (1.8 MB) to chats.cpin'],
          [['warn', '! This file holds the full conversations: code, command output, and any password or key in them.']],
          [['warn', '  It is not encrypted. Send it over a private channel and delete it after the import.']],
        ],
      },
      {
        place: { en: 'On the new laptop', nl: 'Op de nieuwe laptop' },
        command: 'cpin import chats.cpin --map /Users/me/work=/Users/me/code',
        output: [
          [['ok', '✓'], ' imported 3 chats'],
          ['  + stripe webhook retries ', ['dim', '9f3c1a52 in ~/code/shop-api']],
          ['  + pricing page rewrite ', ['dim', '41d7e0bb in ~/code/website']],
          ['  + flaky test on ci ', ['dim', 'c08e55aa in ~/code/cli']],
          [['dim', '  Open them with: cpin']],
        ],
      },
    ],
  },
  {
    name: 'skillsync-team',
    version: '3.5',
    what: {
      en: 'Shares Claude Code skills in a team through git. When two people edit the same skill, both edits stay.',
      nl: 'Deelt Claude Code-skills in een team via git. Passen twee mensen dezelfde skill aan, dan blijven beide wijzigingen staan.',
    },
    runs: [
      {
        place: { en: 'You and Noor both changed deploy-check', nl: 'Jij en Noor hebben allebei deploy-check aangepast' },
        command: 'skillsync pull --all',
        output: [
          [['ok', '✔'], ' Pulled latest from remote'],
          [['ok', "  Merged deploy-check: your edits plus noor's update. Share it with skillsync push deploy-check."]],
          [['ok', '  Nothing else to pull.']],
        ],
      },
      {
        command: 'skillsync push deploy-check',
        output: [
          [['ok', '✔'], ' Pulled latest from remote'],
          [['bold', '  Pushing 1 skill']],
          ['    ', ['ok', '+'], ' ', ['cyan', 'deploy-check'], ' ', ['dim', 'v1.2.1 → v1.2.2 (auto-bumped)']],
          [['dim', '        previously pushed by noor']],
          [['ok', '✔'], ' Pushed: update: deploy-check (v1.2.2) by you'],
          [['ok', '  Pushed 1 skill to remote.']],
        ],
      },
      {
        command: 'skillsync log deploy-check',
        output: [
          [['bold', '  deploy-check history']],
          ['    ', ['warn', '14a148a'], '  2026-12-24  v1.2.2     ', ['dim', 'update: deploy-check (v1.2.2) by you']],
          ['    ', ['warn', '2506d8f'], '  2026-12-24  v1.2.1     ', ['dim', 'update: deploy-check (v1.2.1) by noor']],
          ['    ', ['warn', '1f2a899'], '  2026-12-24  v1.2.0     ', ['dim', 'push: deploy-check (v1.2.0) by you']],
          [['dim', '  Restore one locally: skillsync rollback deploy-check <version|commit>']],
        ],
      },
    ],
  },
];
