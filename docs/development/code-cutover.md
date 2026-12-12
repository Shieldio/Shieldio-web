# Shieldio Code — release contract

- shieldio.cz: public product site, sales, project catalog, idea combiner, documentation, teacher preparation; future shop.
- code.shieldio.cz: independent Worker shieldio-code, Blockly Basic/Pro, Arduino C++, browser compilation, serial tools, interactive assignments, my creations/reports.
- learn.shieldio.cz: currently retired by the existing Learn Worker; do not activate or change access without a separate product decision.
- One repository, two release pipelines. Shared assets currently trigger both pipelines; code-only path filtering can be refined after successful cutover. No cross-origin program storage or CORS relaxation.
- Existing share and analytics Durable Objects are owned by shieldio-web and bound to shieldio-code with script_name. Do not delete the original worker/classes. Admin remains on shieldio.cz; public analytics ingestion validates the exact request origin and uses the same production dataset/rate counters.
- Display preference cookies carry only theme and language; private program drafts stay on the editor origin. Old local drafts and revocation keys are not migrated (old shared URLs still resolve, but keys may need preserving before cutover).

## Release order
1. Resolve secret scanning finding; run both security and editor workflows, including browser regression tests. Do not bypass these gates.
2. Merge only after reviewing integrated autosave and guided classroom changes. Manually run **Nasadit Shieldio Code** on main. Cloudflare token must permit Worker deployment, custom domain registration, and binding existing Durable Objects. Verify code.shieldio.cz DNS/TLS, actual SHA, share round trip and AVR manifest. If DNS is occupied, resolve in Cloudflare before cutover.
3. Test Basic/Pro/C++, compilation, real USB upload in supported desktop browsers, lesson starts, guided progress and reload, local creations/reports, theme/language across origins, mobile navigation, all public links. Old shared links must resolve on the new host. Synthetic share smoke test deletes its own data.
4. Only then set repository variable CODE_EDITOR_ENABLED=true and manually run **Nasadit hlavní web**. It checks code availability before enabling the temporary redirect and updates the main sitemap dynamically. Test old links with queries and code-to-web links, including old /s/ links. Keep both origins working during transition.
5. Set CODE_DEPLOY_ENABLED=true for independent automatic Code deploys. Once stable, replace temporary redirects with permanent redirects and remove editor-only paths from main deploy trigger where possible. Do not remove the shared DO owner or assets still used by website.
6. Rollback: set CODE_EDITOR_ENABLED=false and rerun main deployment; the existing main editor stays available. Independently roll back shieldio-code in Cloudflare if necessary. New local drafts remain on Code origin.

All release steps must pass before claiming production migration.
