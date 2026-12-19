# Factory HTTP reports

`playftd-traffic-reports` is a private scheduled Cloudflare Worker. It has no web route. The game and the offline package have no dependency on it. It reads aggregate HTTP response counts from Cloudflare Analytics SQL for playftd.com and www.playftd.com. D1 stores the last successful run and delivery guards, with no request or player history.

The Monday email covers the preceding Berlin calendar week and is due at 08:00 local time. Each half-hour the Worker checks successful or revalidated requests for `/` against the same half-hour on the previous seven days, using up to four previous hours until a previous day is available. The threshold is at least 30 requests and at least five times the baseline, with at most one alert per hour. Counts may be sampled and include automated requests. Country breakdowns remain in the Cloudflare dashboard.

## Maintenance

Run `node --test tools/traffic-reports/reports.test.mjs` with Node.js 22.18 or newer. Tests use an in-memory SQLite database and a fake mail binding.

To redeploy, copy the configuration and both non-test modules into an isolated build directory with Cloudflare CLI 1.1 and Wrangler 4.173 installed. Set `REPORT_DB` to the ID of the existing EU D1 database `playftd-traffic-state`, and `REPORT_TO` to the verified Email Routing destination. The deployment uses the account's Analytics SQL binding, so no API token belongs in the Worker.

1. For a new empty database only, apply `schema.sql` before deployment. Keep the delivery guards during upgrades.
2. Leave `FIRST_REPORT` unset for all normal deployments. Run `cf deploy --no-provision --dry-run` and inspect the bindings.
3. Run `cf deploy --no-provision`. Confirm that only `*/30 * * * *` remains in the schedule.
4. Inspect the database with `cf d1 query "$REPORT_DB" --sql "SELECT kind,status,datetime(completed/1000,'unixepoch') FROM reports"`. A sent status means the mail service accepted the message.
