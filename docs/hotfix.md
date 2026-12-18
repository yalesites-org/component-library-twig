# Hotfix flow

A hotfix ships a fix from `main` without releasing whatever else is on `develop`. The
normal flow is unchanged: feature PRs go to `develop`, and a `develop` to `main` promotion
PR cuts the release.

This repo covers one half of the cross-repo hotfix flow. The cross-repo runbook
([YaleSites-Internal#2473](https://github.com/yalesites-org/YaleSites-Internal/issues/2473),
runbook ticket #2477) covers the release order across tokens, component-library-twig,
atomic and yalesites-project.

## Steps

1. Branch from `main`: `git switch -c <issue>-<slug> origin/main`.
2. Make the fix with a `fix:` commit. A `fix:` produces a patch release.
3. Open a PR into `main`. The required `test` check runs, and Chromatic builds the PR.
   Review any visual change in that Chromatic build: `main` auto-accepts changes on push
   (see `chromatic.yml`), so the PR build is the only place a hotfix's visual change is
   reviewed.
4. Merge with a merge commit.
5. `.github/workflows/release.yml` releases from `main`, then merges `main` into
   `develop`.

## The backmerge

After the release, the workflow merges `main` into `develop`: a fast-forward first, then a
merge commit. If `develop` moves while the release is running, the fast-forward push is
rejected and the workflow retries as a merge commit on the new `develop`.

- Pushes to `develop` use the org build token (`YALESITES_BUILD_TOKEN`). The token's owner
  must be a repo admin, and `enforce_admins` stays off on `develop`, or the push is
  refused. Nothing in the workflow pushes a commit to `main`, so the release cannot
  re-trigger itself.
- Two releases never run at once: the workflow has a concurrency group and does not cancel
  a run in progress. It checks out the latest `main`, not the commit that triggered it.
- An open `develop` to `main` promotion PR is updated by the backmerge, because its head is
  `develop`. Wait for its checks to finish again before merging it.

## Resolving a conflict PR

A conflict opens a PR named "Backmerge main to develop" from
`backmerge/main-into-develop-<sha>` into `develop`. It is created with the org token, so
the required checks run.

1. Check out the branch and merge `origin/develop` into it:
   `git switch backmerge/main-into-develop-<sha> && git merge origin/develop`.
2. Resolve each conflict by hand. Never use `-X ours` or `-X theirs`: when `develop` pins
   newer major versions, the version pins in `package.json` conflict on every backmerge,
   and picking a side silently drops the hotfix or the upgrade.
3. Push the branch, wait for checks, and merge the PR with a merge commit.
