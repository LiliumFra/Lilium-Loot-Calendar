# Lilium Loot Calendar
A minimal GPL-3.0 edition for Chromium (Chrome, Edge) and Firefox. Use the public Epic catalog only on request, without credentials. Shows time-limited offers indicated by the catalog and exports a local iCalendar alert. No claiming, automatic checkout, background operation, telemetry or payments. Steam and GOG are shortcuts, not live feeds.
- Test: `node --test test/*.test.mjs` (no network or dependencies).
- Package: use `manifest.json` for Chromium or overwrite it with `manifest.firefox.json` for Firefox. Include icons, popup assets, LICENSE, PRIVACY and NOTICE. No live API key or generated assets are required for rebuilding.
- Refer to NOTICE and LICENSE for the upstream lineage and GPL-3.0.
