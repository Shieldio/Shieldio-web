# Shieldio platform release

One repository, three independently deployed Workers:
- shieldio.cz (shieldio-web): product/hero, company and future store; existing analytics storage, admin and public APIs.
- learn.shieldio.cz (shieldio-learn): projects, idea combiner, documentation, teacher lessons. Old maturita/EduPage endpoints remain retired; preserve existing NoteSubmissionGuard migrations.
- code.shieldio.cz (shieldio-code): Blockly Basic/Pro, C++, Web Serial, local creations, same-origin sharing/feedback. Existing analytics/share Durable Objects remain in shieldio-web and are bound by script_name.

Stage 1: merge reviewed release after CI/security checks. Both application workers deploy independently; PLATFORM_SPLIT=false on all three configs. Existing public URLs remain functional; new apps are noindex during preview.
Stage 2: verify both domains, route/asset checks, sharing create/read/delete, Chrome/Edge Web Serial on actual RED, lesson progression, reload and language/theme changes on all three origins. Confirm token allows Workers Custom Domains and cross-script Durable Object binding. Verify there are no unexplained secrets in repository history; never bypass the scanner.
Stage 3: set PLATFORM_SPLIT=true in wrangler.jsonc, wrangler.learn.jsonc and wrangler.code.jsonc in one reviewed release. App deployments run first; main deployment gates on the two live status endpoints. Old public URLs redirect with query preserved; each host serves its own sitemap and canonical URLs. Submit the new sitemaps in Search Console. Main deployment retains rollback control; revert all three flags if necessary, with main first.
Future: manually dispatch only code or learn to independently publish that app. Automatic deploy paths are deliberately conservative because shared content and JS dependencies cross apps. No old localStorage migration; export from original origin before switching if needed. USB access must be granted again per origin. Only validated language and theme settings are shared as domain cookies; no project data, tokens or passwords.

The old app directory is excluded from static assets; the existing stage retirement workflow may deploy only the retired stage host, not production Learn. The new Workers share source modules and initially use the same public asset tree; runtime path ownership prevents serving other apps' pages. A future build-time asset partition can reduce size, but do not change shared module paths before smoke tests.
