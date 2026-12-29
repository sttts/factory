# Consent and optional website statistics

## Free plan and loading

Keep [Zaraz Paid](https://developers.cloudflare.com/zaraz/pricing-info/) disabled. The free allocation is one million Zaraz events across the account per month. Cloudflare emails at 50%, 80% and 90% and disables Zaraz until the next billing cycle if usage exceeds the allocation. Treat this as loss of the CMP as well. A fresh load without a functioning CMP continues with fictional ads and no JS analytics. The initial wait is capped at 3.5 seconds before any decision is visible. A visible decision has no time limit.

In [Zaraz settings](https://developers.cloudflare.com/zaraz/reference/settings/), turn off automatic injection, iframe injection, automatic pageview tracking, SPA tracking, data layer compatibility and advanced monitoring. Enable IP trimming and strip query strings and external referrers. Keep the default manual init path. The game makes no Zaraz track calls. [Monitoring](https://developers.cloudflare.com/zaraz/monitoring/) distinguishes Loads from Events. Measure the effect of opening and saving the native dialog in preview before estimating capacity. Cloudflare does not promise that each CMP visit costs zero events.

Only the top-level game on the exact origin https://playftd.com requests the service when starting or resuming a company. The portable game omits the integration. On localhost, GitHub Pages previews, subdomains and self-hosted copies, the public bundle never imports the services module. Browser tests intercept every request when simulating the production origin. The game loads the native CMP in a same-origin frame inside its privacy dialog. Opening consent.html directly runs nothing. Keep [Web Analytics](https://developers.cloudflare.com/web-analytics/get-started/) on **Enable with JS Snippet installation**, with no automatic beacon injection. Separate aggregate [HTTP reports](../tools/traffic-reports/README.md) remain independent.

## Configure a preview first

[tools/zaraz-consent.json](../tools/zaraz-consent.json) is a partial [Zaraz configuration](https://developers.cloudflare.com/api/zaraz/config/methods/update/) for the consent section. Merge its fields into a **draft** of the existing zone configuration. Never PUT the fragment as a complete zone. Preserve unrelated tools, settings and secrets. Set the publisher contact and policy URL from https://playftd.com/privacy.html. Keep the consent cookie name and existing purpose IDs stable across compatible releases. Enable the [IAB TCF modal](https://developers.cloudflare.com/zaraz/consent-management/iab-tcf-compliance/) and set the language fallback to English.

[Assign each purpose](https://developers.cloudflare.com/zaraz/consent-management/enable-consent-management/) to a distinct tool. Unassigned purposes can disappear from the modal. Keep these registrations inert, with no tracking or delivery action. The game loads the approved services itself. If using Custom HTML to register a purpose, supply the vendor name and policy, leave its content empty and use a trigger that never fires. Verify the following in the native UI.

| Purpose ID | Vendor and purpose | Required behavior |
| --- | --- | --- |
| ftdWeb1 | [Cloudflare](https://www.cloudflare.com/privacypolicy/) website measurement | Permit the pinned beacon only with an explicit web grant. |
| ftdGame1 | [Factory Tycoon Deluxe](https://playftd.com/privacy.html) sample of chapters, completed learning goals and active play time | Record the choice in the CMP only. No Worker, event queue, sampling or transfer in this build. |
| VakN | [Playgama](https://playgama.com/supply-dpa) newspaper ad personalization | Read this exact choice before loading the adapter and again before every eligible request. The earlier InMobi choice uses ftdAds1. |
| oBmD | [CrossIndie](https://crossindie.com/privacy) indie game recommendations | Independent of VakN. If both are granted, give paid banners priority. |

## Newspaper advertising

Use one clearly labelled placement in morning issues, special editions and back issues. With explicit consent, request a personalized ad once per opening or page turn when at least half of the placement is visible. Keep the current ad while the same issue redraws. Where the browser can move the iframe without reloading it, keep already rendered ads from up to five earlier and five later issues within the open newspaper. Reuse an existing frame until the shorter of the bid's expiry and two minutes from first display. Clear these frames on withdrawal or when the newspaper closes. The illustrated classifieds fill the space whenever no permitted provider supplies an eligible banner. Do not change the newspaper's schedule or add advertising outside this placement.

[tools/newspaper-ads.json](../tools/newspaper-ads.json) selects one bidder or `off` at build time. The public game imports only that bidder after consent. If switching back to InMobi, restore its distinct TCF disclosure and ftdAds1 registration in Zaraz. Keep the two choices separate. The game has no vendor selector.

Playgama has no GVL ID. The Prebid bidder-specific exception covers the basic auction only and remains guarded by the current Playgama opt-in. Browser storage, identity syncing, IDs, personal first-party data and precise geolocation stay disabled. Forward the real TCF data unchanged to the adapter. When paid ads are declined or withdrawn, never load Prebid or request a paid banner. An independent CrossIndie grant can still supply a recommendation.

Both measurement purposes are optional and separate from ads. Never map them to the same switch or infer them from an advertising purpose. The UI offers withdrawal under **Game menu → Legal notice & privacy → Privacy settings**. The CMP stores choices. Saves never contain a consent string. A changed choice in another tab stops active integrations in this tab when BroadcastChannel is available. After withdrawal the web beacon can start again on a fresh page load.

Before enabling game statistics in a future release, confirm the concrete data, processing arrangements, retention, withdrawal and sampling policy. Update the notice and obtain a fresh choice if the scope changes. Never interpret ftdGame1 as permission to collect identities, saves, individual histories or ad profiles.

## Release checks

1. Build with `node tools/pack.mjs`. Run `python tests/icons.py`, `python tests/privacy.py --all`, `python tests/web_analytics.py --all` and `python tests/paper_support.py --all`. These browser tests use intercepted provider responses.
2. In an authorized Cloudflare preview check all seven languages, including one where the game and browser language differ. Verify that Hilde’s four illustrated requests match the four native controls, and check the vendor list and disclosures. The game leaves an unrecognised layout in the provider’s native form. The local browser double cannot establish which markup Cloudflare serves. Verify that four distinct purposes are visible and separately reversible. Check all sixteen combinations after reopening and reloading. Verify that a gameplay-only grant results in no tracking or banner request. On decline, quota failure and blocked scripts, the company must remain playable.
3. Check the real consent provider's [TCData](https://github.com/InteractiveAdvertisingBureau/GDPR-Transparency-and-Consent-Framework/blob/master/TCFv2/IAB%20Tech%20Lab%20-%20CMP%20API%20v2.md) and TC string for disclosed vendors and grants. Confirm that the registered provider presents the actual advertising purposes, with withdrawal available in the game menu.
4. Verify requests with bids intercepted. Exercise consent, refusal and withdrawal while the placement is visible. Check outgoing requests and browser storage for each mode and verify the contextual branch separately. Verify the placement in a morning issue, a special edition that opens automatically and a back issue. Outgoing ad requests require consent and at least half of the placement to be visible. Portable builds, preview artwork and the standalone privacy page must remain free of third-party advertising and measurement.
5. The public beacon is pinned by SHA-384 in game/web-analytics.js. On a vendor update, verify that it still checks window.__cfBeacon before sending load and visibility reports. Retest withdrawal locally with the new bytes before updating the hash. A mismatched script must leave the game playable.

## CrossIndie newspaper fallback

The [official widget](https://crossindie.com/docs/llms/web.md) uses the public app ID from `tools/newspaper-ads.json`. Lock it to playftd.com in the CrossIndie dashboard. Keep the API key out of the game. The consent registration in Zaraz has no actions. Keep its seven translations aligned with `tools/zaraz-consent.json`, which also supplies the separate disclosure on the privacy page. When rolling out the fourth purpose the previous three-purpose dialog remains usable, and a previous Playgama choice alone cannot start the widget.

With only CrossIndie allowed, the game loads its widget directly. It never loads Prebid or contacts Playgama in this case. With both permissions, it tries CrossIndie if the paid banner is unavailable, including load, bid, timeout and rendering failures. The pinned widget renders a 300×250 banner or a 320×50 strip, with video disabled. Only paid banners participate in the archive cache. The [network](https://crossindie.com/ad-policy) counts qualifying views through its own visibility timer. Closing or changing issues destroys the frame immediately. Keep the house ad when neither permitted service fills the slot. Intercept provider traffic for automated tests.

Keep the existing cookie and purpose IDs when updating the description in Zaraz. A valid decision applies on reload, including refusal. If it predates the fourth purpose, leave recommendations off until the player explicitly allows them. No newspaper action prompts for consent.
