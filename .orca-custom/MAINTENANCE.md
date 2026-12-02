# Orca Custom maintenance

- `upstream/stable`: exact upstream stable commit, with no custom files.
- `custom/host-project-grouping`: custom product source; `.orca-custom/upstream-base` records the upstream commit.
- `main`: workflow/control branch; use the upstream/stable and custom branches as the source of truth for product versions.
- `backup/hostgroup-1.4.214`: last custom build before the v1.4.286 migration.

Daily at 03:17 UTC, **Orca Custom Stable Sync** checks the latest non-prerelease upstream release. It reapplies the custom diff using a three-way Git apply, pushes a candidate branch, and invokes the Windows build. A successful regression test, typecheck, packaging and publication are required before promoting the candidate and upstream/stable atomically. Conflicts stop the run; failed candidates do not replace the current custom branch.

The Windows installer and SHA256 checksum are published in this fork's Releases as unsigned prereleases, with immutable run-based version numbers. Manual installation is required; the custom app does not use upstream automatic update checks.

Run the sync workflow manually from Actions if needed (select `rebuild_current` to force a new installer). The workflow requests the repository GITHUB_TOKEN with the required job permissions. If GitHub rejects writes to workflow-bearing source commits, configure a narrowly scoped fine-grained PAT as the repository Actions secret `ORCA_SYNC_TOKEN` with Contents: read/write and Workflows: read/write access to this repo only. Never commit or paste the token. Fork schedule activation and repository Actions write permissions may require owner configuration.

If the custom patch conflicts with upstream, review the failed workflow and port the affected custom files against the new upstream release; keep the base marker and regression tests in sync. Do not disable runtime packaging verification or force-push over newer work.
