# Contributing to horizon-drag-and-drop

Thanks for helping. horizon-drag-and-drop is a drag and drop library for any framework, published
under the Apache License 2.0. It is a fork of Atlassian's Pragmatic drag and drop, which
[NOTICE](./NOTICE) credits. Bug reports, fixes and docs are all welcome.

## Before you start

- **Bugs**: open an issue here, not on Atlassian's repository, with the smallest page that shows
  the problem, and the browser and system you used: drag and drop differs between them.
- **Features**: open an issue first so we can agree on the API before you write code. The library
  has a single, tiny runtime dependency; changes that add one are unlikely to be accepted.

## What you can change

| Welcome as a pull request                 | Open an issue first                  | Kept by the maintainers                                                 |
| ----------------------------------------- | ------------------------------------ | ----------------------------------------------------------------------- |
| Bug fixes, tests, documentation, the demo | The public API (entry points, types) | Runtime dependencies, workflows, releases and versions, licence, notice |

What the maintainers keep still welcomes issues: report the problem, and one of us fixes it.
When a pull request changes these files, GitHub asks us for a review
([`CODEOWNERS`](./.github/CODEOWNERS)).

## Setup

Requirements: Node.js 26 and pnpm 12, the versions CI uses. `devEngines` in `package.json`
requires Node 26 or later, and pnpm refuses to install with an older one (apps that install the
package aren't affected). `.node-version` names the Node version CI runs, and the
`packageManager` field of `package.json` pins the exact pnpm version.

```sh
git clone https://github.com/play-horizon/horizon-drag-and-drop.git
cd horizon-drag-and-drop
pnpm install --frozen-lockfile
pnpm demo          # the demo, on http://localhost:5173
```

The demo (`demo`) is a page with no framework, which runs the library from `src`.

## Checks

Run these before opening a pull request; CI runs the same commands on every push and pull
request.

```sh
pnpm lint          # oxlint + oxfmt --check
pnpm check         # type checking, of the library, the demo and the tests
pnpm test          # Vitest unit tests
pnpm build         # builds the package into dist
pnpm demo:build    # builds the demo into build
pnpm test:browser  # Playwright browser tests, of the built package and of the demo
```

`pnpm format` fixes formatting. Files must use LF line endings.

The browser tests do real drags between two windows, with the system's own pointer, and try each
example of the demo, with the browser's. They run in Chromium and Firefox on Linux, macOS and
Windows, and in WebKit on Linux and macOS. `pnpm exec playwright install --with-deps` installs the
browsers.

- **On Linux**, they run on hidden screens of their own, and need Xvfb.
- **On macOS and Windows**, they take the pointer of your desktop for a few minutes: leave the mouse
  and the keyboard alone meanwhile. On macOS, first allow your terminal in Privacy & Security,
  Accessibility, and accept when the system asks to let it control System Events, which places
  WebKit's windows.

When a test of the drags between windows fails, it prints the drag events the browser sent to each
window, until that window closes, reloads or shows another page.

They don't cover:

- **The released browsers** (Safari, Chrome, Edge, Firefox): the tests run the builds of WebKit,
  Chromium and Firefox that Playwright ships. WebKit isn't run on Windows, where Safari doesn't exist.
- **Drags from outside the browser** (files, text of another application): the unit tests do.
- **Escape in WebKit on Linux**: the hidden screen has no window manager to give it the key. It is
  tested on macOS.
- **The browsers' limits** the README gives under _Several windows_: the tests keep away from the
  window that WebKit leaves on Linux, and accept that Firefox loses the drop.

## Pull requests

- Branch from `main` and keep one logical change per pull request. Fill in the pull request
  template: what changed, the breaking changes relative to the last release, and how it was tested.
- Commit subjects are `TYPE: summary`, under 50 characters, with one of the types `FEAT`,
  `FIX`, `DOCS`, `STYLE`, `REFACTOR`, `PERF`, `TEST`, `BUILD`, `CI` or `CHORE`:
  `FIX: end the drag when its window closes`, `DOCS: document the drag's picture`. Add a short body
  only when the why isn't obvious.
- Add or update tests with every change: unit tests in `tests/unit`, which run in jsdom with the
  drag events of `tests/unit/polyfills`, browser tests in `tests/browser` for what depends on a real
  drag, and the tests of the repository's scripts in `scripts/**/*.test.ts`.
- A file taken from Pragmatic drag and drop keeps the line of its header that says so.
- Every pull request is reviewed by at least one maintainer before it is
  merged. An automated AI review may also comment; maintainers decide which of
  its suggestions apply.

## Releases

Leave `version` in `package.json` as it is in your pull request. A maintainer releases what
`main` holds with a pull request of its own, whose only commit,
`CHORE: bump version to <version>`, sets it. The version follows
[semantic versioning](https://semver.org) relative to the last release, over everything merged
since: a patch for fixes, documentation and CI, a minor version for new features, a major version
for breaking changes.

Only maintainers merge into `main`, and merging a release's pull request publishes it. CI checks
the merged commit, with the browser tests; when no `v<version>` tag exists yet, it packs the
library, publishes it to npm with provenance (trusted publishing, no stored token), then tags the
commit and creates the GitHub release. A version that already has a tag publishes nothing. Once CI
passes on `main`, the demo is deployed to
[GitHub Pages](https://play-horizon.github.io/horizon-drag-and-drop).

Merge nothing else until the release's tag exists: GitHub lets no workflow tag a commit whose
workflows differ from `main`'s. When one of these jobs fails, run the failed jobs of that run again.
The built package is kept for a day: if the publication to npm failed longer ago than that, run all
the jobs again. If npm holds the version and the tag still can't be made, create the release by hand:
`gh release create v<version> --target <commit> --generate-notes`.

## Upstream changes

Every Monday (and on demand from the Actions tab), **Upstream changes**
(`.github/workflows/upstream.yml`) looks at what changed in Pragmatic drag and drop since the commit
that [NOTICE](./NOTICE) names, in the source, the unit tests and the licence of the packages in
`scripts/upstream/places.json`. It leaves out dependencies, versions, builds, documentation and the
other packages. When something concerns us, it opens a pull request, or adds a commit and a comment
to the one that is still open. When nothing does, it changes nothing, and the next run looks from
the same commit.

`scripts/upstream` does the work, and runs none of upstream's code:

- `places.json` says where each upstream file is here. A change goes to our file by a
  three-way merge, once both upstream versions have our format, our imports and Vitest's names.
  A change of format or of their linter's comments alone is nothing.
- **A conflict** stays in the file, between git's markers.
- **Any other change** (a new file, a removed one, one we have no version of, a licence) is saved as
  a patch in `scripts/upstream/to-apply`. Apply by hand what we want of it, then delete the patch.

The checks fail while a marker or a patch is left. They wait for a maintainer, who reads the change
and starts them with "Approve workflows to run": this is code from outside that nobody has read yet.

When you finish such a pull request:

- Give each new file that comes from upstream the header of the others ("Modified from
  Atlassian's Pragmatic drag and drop (NOTICE)."), and its place in `places.json`. A file you move
  here changes its place there too.
- Keep NOTICE as the pull request leaves it: it is where the next run starts. To refuse a change,
  undo it in the pull request and merge the rest: closed, it would come back the next Monday.
- A change of upstream's licence or copyright notices goes in NOTICE and LICENSE.

To follow one more upstream package, take its files as they are at the commit NOTICE names,
add its files to `places.json` and its line to NOTICE.

## Daily checks

Two scheduled workflows run every day on `main` (and on demand from the Actions tab). Both read
the lockfile alone, without installing anything, and list their findings in the job summary:

- **Vulnerability audit** (`.github/workflows/audit.yml`) runs `pnpm audit` over every package,
  production and development, and fails on any known vulnerability rated moderate or above.
  Below moderate, advisories are rated as having little or no impact; the summary still counts
  them. Run it locally with `pnpm audit --audit-level moderate`.
- **Outdated dependencies** (`.github/workflows/outdated.yml`) runs
  `node scripts/dependencies/outdated.ts`: it fails while a direct dependency has a newer version
  than the one the lockfile resolves, or pnpm a newer version than `packageManager` pins, unless
  the dependency is held back on purpose. `node` and `@types/node` follow the Node.js line CI runs
  (`.node-version`) rather than the newest release: `node` is left out (`pnpm outdated` compares the
  minimum of `devEngines` with the newest Node), and `@types/node` is outdated only when its major
  isn't that line's, or when a newer release of that line exists. Run it locally with
  `node scripts/dependencies/outdated.ts`.

  `scripts/dependencies/held-back.json` lists the dependencies held back, each with why and the day
  to look at it again:

  ```json
  { "typescript": { "reason": "…", "recheck": "2027-01-21" } }
  ```

  A hold keeps a dependency off its next breaking release only: while no release newer than its
  version is compatible with it (`^current`: the same major, or the same minor below 1.0), it
  passes and is listed in the report with its reason; a newer compatible release still fails the
  check. An entry fails the check the day after its recheck day (UTC; look at the reason again,
  then update the dependency or move the day), and when it is stale (its package has no newer
  version any more: remove the entry). The check also fails on an entry without a reason or a real
  `YYYY-MM-DD` day or with another field, on a held-back package whose versions aren't releases (a
  git or `link:` dependency has no compatible releases), and when the newest compatible release of
  a held-back package can't be looked up. A dependency is held back only for a real blocker (a dependency of
  ours that doesn't support its new version yet), never to put off moving to it.

A failure is fixed by a pull request that updates the dependency (or, for a vulnerability with no
fixed version yet, removes or replaces the affected package), released like any other change.

A third one, **Keepalive** (`.github/workflows/keepalive.yml`), runs twice a month and enables the
scheduled workflows again, since GitHub disables those of a public repository after 60 days without
a commit.

## License

By contributing you agree that your contributions are licensed under the
[Apache License 2.0](./LICENSE).
