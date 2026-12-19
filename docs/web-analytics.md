# Optional Cloudflare Web Analytics

The source game and `dist/Factory.html` omit the consent and advertising scripts. The Pages build puts the provider integrations in `factory-services.js`. Only the top-level game at `https://playftd.com` imports it when starting or resuming a company. Local servers, copies on other hosts, embedded games and the newspaper preview never request it. A missing module leaves the game playable with fictional ads.

Keep [Cloudflare Web Analytics](https://developers.cloudflare.com/web-analytics/get-started/) on **Enable with JS Snippet installation** for playftd.com. Automatic insertion would bypass consent and also reach the standalone privacy notice. The hosted game loads the script itself after a choice. The separate [HTTP reports](../tools/traffic-reports/README.md) continue to use aggregate server data.

## Enable the separate choice

In [InMobi Choice](https://support.inmobi.com/choice/getting-started-cmp/using-portal-no-code/configure-and-manage-vendors/manage-vendors) configure one non-IAB vendor named exactly **Cloudflare Web Analytics**, with the [provider policy](https://www.cloudflare.com/privacypolicy/) and consent purposes **1** (device access) and **8** (content performance). Leave legitimate interests empty. Add purpose 8 to the publisher’s existing purposes 1, 2 and 7. Explain that this measures page loads, referring pages, device categories and performance. Publish the configuration and obtain a fresh choice. The game resolves the assigned vendor ID from Choice. A missing entry, a partial choice or ad consent alone keeps analytics off.

The beacon measures consenting page loads, so the reports exclude visits that never reach a company decision. Game dialogs do not create page views. The game supplies no player identifier, save or gameplay event. Revocation stops further reports. After a withdrawal, a fresh grant can start measurement on a new page load.

## Verify the public build

Run `python tests/web_analytics.py --all` after packaging. The tests intercept all provider traffic. The public beacon is pinned by SHA-384 in `game/web-analytics.js`. When Cloudflare changes the script, verify that it still checks `window.__cfBeacon` before sending both load and visibility reports. Retest withdrawal with the new bytes served locally before updating the hash. A mismatched script must leave the game playable.
