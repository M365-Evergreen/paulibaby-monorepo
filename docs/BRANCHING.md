# Branching & deployment strategy — `paulibaby-publisher`

## The constraint that shapes the whole design

This repository is hosted in **Cloudflare Artifacts**, and the Artifacts integration with
Workers Builds **only supports `main` as the production branch**. It is not configurable.
Pushes to `main` run the *deploy* command; pushes to every other branch run the *preview*
command.

That has two consequences for the model you described:

1. **`main` cannot be storage-only.** It is the production branch by definition. It can still
   be the central store, but it also deploys.
2. **Branch-per-Worker does not work well on Workers Builds at all** — not just on Artifacts.
   Preview builds fire on *every* non-production branch, and there is no per-branch include or
   exclude list (unlike Pages' branch build controls). A push to `feature/publisher` would
   trigger a preview build for *every* Worker connected to the repo. Watch paths do not help
   here: they filter on file paths, not branch names.

So the recommended shape is **trunk + directory-per-Worker**, which is what Cloudflare
documents for monorepos.

---

## Recommended model

```
main                          ← central store + production branch
├── feature/publisher         ← preview for paulibaby-publisher
├── feature/<other-worker>    ← preview for that Worker
└── release/<worker>          ← optional: staging gate before merge to main
```

| Branch | Role | What Workers Builds runs |
| --- | --- | --- |
| `main` | Central store **and** production | Build command → `npx wrangler deploy` |
| `feature/publisher` | Preview for this Worker | Build command → `npx wrangler preview` → Preview URL |
| `feature/*` | Preview for whichever Worker the change touches | Same preview command |

`main` stays the single source of truth: every Worker's code lives in it, under its own
directory. Nothing is "lost" by not having a branch per Worker — the isolation comes from
directories and watch paths instead of branches.

### Repository layout

```
/
├── workers/
│   ├── publisher/            ← this Worker
│   │   ├── src/index.js
│   │   └── wrangler.jsonc
│   └── <other-worker>/
│       ├── src/index.js
│       └── wrangler.jsonc
├── packages/                 ← shared code, if any
└── README.md
```

### Per-Worker build settings

Connect the Artifacts repo to **each** Worker separately (Workers & Pages → the Worker →
Settings → Builds → Connect), then set:

| Setting | `paulibaby-publisher` |
| --- | --- |
| Production branch | `main` (forced by Artifacts) |
| Root directory | `workers/publisher` |
| Build command | *(blank — no build step)* |
| Deploy command | `npm run deploy` |
| Preview command | `npm run preview` |
| Watch paths | `workers/publisher/**`, `packages/**` |

Watch paths are what stop a change to one Worker from rebuilding all of them. Set them on
every Worker, not just this one.

---

## Day-to-day flow

1. Branch off `main`: `git switch -c feature/publisher`.
2. Push. Workers Builds runs the preview command and creates or updates a Preview named after
   the branch. The Preview URL appears under the Worker's **Previews** section.
3. Iterate — every push to `feature/publisher` refreshes the same Preview.
4. Open a PR into `main`. Once merged, the push to `main` runs `npx wrangler deploy` and
   promotes a new version to the active deployment.

Previews are not versions or deployments — a Preview URL always serves the latest build for
that branch. Each build also gets a unique deployment URL so you can reach earlier builds.

---

## If you genuinely need branch-per-Worker production deploys

The Artifacts integration cannot do it. Three ways out, in order of least disruption:

1. **Connect via GitHub or GitLab instead of Artifacts.** The production branch is a dropdown
   there, so `paulibaby-publisher` can use `publisher` as production and `main` can stay
   storage-only. Caveat: preview builds still fire on every non-production branch, so pushes to
   other Workers' branches will produce previews here too. Accept the noise or…
2. **Use external CI.** Keep Artifacts for storage, disable Workers Builds, and run a GitHub
   Actions / GitLab CI workflow with one job per branch that calls `wrangler deploy` with the
   right `--config`. Full control over which branch deploys what.
3. **One repository per Worker.** Cleanest branch isolation, but you lose the monorepo.

---

## Alternative: Wrangler environments instead of branches

If the real goal is just "preview vs production", environments do it without extra branches:

```jsonc
{
  "name": "paulibaby-publisher",
  "main": "src/index.js",
  "compatibility_date": "2026-11-26",
  "env": {
    "staging": { "name": "paulibaby-publisher-staging" }
  }
}
```

Then `npx wrangler deploy --env staging` targets the staging Worker. This is orthogonal to the
branch strategy — it separates *deployed targets*, not *source lines* — and is worth adding
only if you want a long-lived staging Worker rather than per-branch previews.

---

## Guardrails worth adding

- **Protect `main`.** Require a PR and a passing build before merge. With `main` as production,
  a direct push is a production deploy.
- **Keep `name` in `wrangler.jsonc` exact.** A typo silently creates a new Worker rather than
  updating `paulibaby-publisher`.
- **Pin Wrangler in `package.json`.** Workers Builds uses the version from `package.json`, not
  the latest release. An unpinned Wrangler means builds can change behaviour without a commit.
  The committed range is `^4.139.0`; run `npm install -D wrangler@latest` once to lock in the
  current release, then commit the updated `package-lock.json`.
- **Commit the lockfile.** Workers Builds installs from `package-lock.json`. Without it, a
  transitive dependency can shift between builds.
- **Reference the npm scripts, not `npx`.** `npm run deploy` / `npm run preview` resolve to the
  pinned Wrangler in `node_modules`. `npx wrangler` can silently fetch a different version.
