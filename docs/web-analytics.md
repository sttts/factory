# Consent and optional website statistics

## Free plan and loading

Keep [Zaraz Paid](https://developers.cloudflare.com/zaraz/pricing-info/) disabled. The free allocation is one million Zaraz events across the account per month. Cloudflare emails at 50%, 80% and 90% and disables Zaraz until the next billing cycle if usage exceeds the allocation. Treat this as loss of the CMP as well. A fresh load without a functioning CMP continues with fictional ads and no JS analytics. The initial wait is capped at 3.5 seconds before any decision is visible. A visible decision has no time limit.

In [Zaraz settings](https://developers.cloudflare.com/zaraz/reference/settings/), turn off automatic injection, iframe injection, automatic pageview tracking, SPA tracking, data layer compatibility and advanced monitoring. Enable IP trimming and strip query strings and external referrers. Keep the default manual init path. The game makes no Zaraz track calls. [Monitoring](https://developers.cloudflare.com/zaraz/monitoring/) distinguishes Loads from Events. Measure the effect of opening and saving the native dialog in preview before estimating capacity. Cloudflare does not promise that each CMP visit costs zero events.

Only the top-level public game at https://playftd.com requests the service when starting or resuming a company. The game loads the native CMP in a same-origin frame inside its privacy dialog. Opening consent.html directly runs nothing. Keep [Web Analytics](https://developers.cloudflare.com/web-analytics/get-started/) on **Enable with JS Snippet installation**, with no automatic beacon injection. Separate aggregate [HTTP reports](../tools/traffic-reports/README.md) remain independent.

## Configure a preview first

[tools/zaraz-consent.json](../tools/zaraz-consent.json) is a partial [Zaraz configuration](https://developers.cloudflare.com/api/zaraz/config/methods/update/) for the consent section. Merge its fields into a **draft** of the existing zone configuration. Never PUT the fragment as a complete zone. Preserve unrelated tools, settings and secrets. Set the publisher contact and policy URL from https://playftd.com/privacy.html. Use the new consent cookie name to obtain a fresh choice. Enable the [IAB TCF modal](https://developers.cloudflare.com/zaraz/consent-management/iab-tcf-compliance/) and set the language fallback to English.

[Assign each purpose](https://developers.cloudflare.com/zaraz/consent-management/enable-consent-management/) to a distinct tool. Unassigned purposes can disappear from the modal. Keep these registrations inert, with no tracking or delivery action. The game loads the approved services itself. If using Custom HTML to register a purpose, supply the vendor name and policy, leave its content empty and use a trigger that never fires. Verify the following in the native UI.

| Purpose ID | Vendor and purpose | Required behavior |
| --- | --- | --- |
| ftdWeb1 | [Cloudflare](https://www.cloudflare.com/privacypolicy/) website measurement | Permit the pinned beacon only with an explicit web grant. |
| ftdGame1 | [Factory Tycoon Deluxe](https://playftd.com/privacy.html) sample of chapters, completed learning goals and active play time | Record the choice in the CMP only. No Worker, event queue, sampling or transfer in this build. |
| ftdAds1 | [InMobi](https://advertising.inmobi.com/privacy-policy) newspaper banners | Also require a valid TCF decision for IAB vendor 333 and explicit publisher and vendor grants for purposes 1, 2 and 7. |

Both measurement purposes are optional and separate from ads. Never map them to the same switch or infer them from an advertising purpose. The UI offers withdrawal under **Game menu → Legal notice & privacy → Privacy settings**. The CMP stores choices. Saves never contain a consent string. A changed choice in another tab stops active integrations in this tab when BroadcastChannel is available. After withdrawal the web beacon can start again on a fresh page load.

Before enabling game statistics in a future release, confirm the concrete data, processing arrangements, retention, withdrawal and sampling policy. Update the notice and obtain a fresh choice if the scope changes. Never interpret ftdGame1 as permission to collect identities, saves, individual histories or ad profiles.

## Release checks

1. Build with `node tools/pack.mjs`. Run `python tests/icons.py`, `python tests/privacy.py --all`, `python tests/web_analytics.py --all` and `python tests/paper_support.py --all`. These browser tests use intercepted provider responses.
2. In an authorized Cloudflare preview check all seven languages, including one where the game and browser language differ. Verify that Hilde’s three illustrated requests match the three native controls, and check the vendor list and disclosures. The game leaves an unrecognised layout in the provider’s native form. The local browser double cannot establish which markup Cloudflare serves. Verify that three distinct purposes are visible and separately reversible. Check all eight combinations after reopening and reloading. Verify that a gameplay-only grant results in no tracking or banner request. On decline, quota failure and blocked scripts, the company must remain playable.
3. Confirm that the real framed script exposes the [Consent API](https://developers.cloudflare.com/zaraz/consent-management/api/) and TCF API. Inspect the provider's [TCData](https://github.com/InteractiveAdvertisingBureau/GDPR-Transparency-and-Consent-Framework/blob/master/TCFv2/IAB%20Tech%20Lab%20-%20CMP%20API%20v2.md) for CMP ID 433, vendor.disclosedVendors[333], vendor, publisher and purpose grants and a current TC string. A custom vendor label alone does not establish an IAB vendor grant. If the TCF modal cannot expose these choices and signals together, keep this build off production. Never fabricate missing TCF signals.
4. Verify all requests with bids intercepted. No external ad resources should load until half of the manually opened current placement is visible. Automatic editions, archives, portable builds, preview artwork and the standalone privacy page must remain free of third-party advertising and measurement.
5. The public beacon is pinned by SHA-384 in game/web-analytics.js. On a vendor update, verify that it still checks window.__cfBeacon before sending load and visibility reports. Retest withdrawal locally with the new bytes before updating the hash. A mismatched script must leave the game playable.
