# Shieldio Software 1.0 release contract

- shieldio.cz (shieldio-web): product/hero, projects, idea combiner, documentation, teacher lessons, future shop, existing admin and public APIs.
- code.shieldio.cz (shieldio-code): Blockly Basic/Pro, C++, Web Serial, local creations and reports. Interactive assignments open here from the main site.
- learn.shieldio.cz remains retired. No migration or deployment of the old application.
- Shared analytics/share Durable Objects stay owned by shieldio-web and bound by script_name. No broad CORS and no token cookies. Only validated language and theme settings are shared. Local project history stays on its original origin; USB permissions must be granted again.

Deploy Code first, verify exact SHA, assets, public routes, private path denial and a synthetic share create/read/revoke round trip. Main deploy waits for Code and repeats live smoke checks before redirecting old editor paths. Do not mark the stable release live until the checks pass. Test actual USB upload to RED separately. Rollback by setting PLATFORM_SPLIT=false on main and redeploying, with Code still available independently. Subsequent independent Code deploys may be dispatched manually; shared dependency changes deliberately trigger both workflows.

Feature freeze after 1.0: prioritize bug fixes, security updates, pilot feedback and hardware compatibility over new features.
