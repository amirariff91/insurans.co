# Road tax measurement over 90 days

Deployment date (MYT) **____** · release **____** · analytics validation date **____**. Record any other content, consent, advertising or search changes.

## Read-only baseline refreshed 20 December 2026

Search Console Web, all countries, 20 Nov–17 Dec versus 23 Oct–19 Nov 2026. C/I means clicks and impressions. GA4 figures cover all channels for the later period. A missing row is unknown.

| Exact path | Earlier C/I | Later C/I | Later position | GA4 views / sessions |
|---|---:|---:|---:|---:|
| /tools/kalkulator-roadtax/ | 0 / 1,022 | 13 / 1,274 | 12.3 | 26 / 23 |
| /en/tools/road-tax-calculator/ | — | 9 / 2,821 | 9.1 | 23 / 18 |
| /car-insurance/perodua-axia/ | 18 / 1,927 | 67 / 3,809 | 4.5 | 95 / 87 |
| /car-insurance/perodua-bezza/ | 12 / 999 | 26 / 2,586 | 6.0 | 55 / 50 |
| /car-insurance/perodua-myvi/ | 2 / 171 | 14 / 1,657 | 6.0 | 31 / 26 |

Five-page total **129 / 12,147** at 1.06% CTR. Four BM pages **120 / 9,326**, previously **32 / 4,119**. Sitewide **773 / 68,483**, previously **381 / 37,045**. NCD BM 50 / 2,233 and EN 15 / 1,072. Motorcycle 15 / 755 and EV 4 / 426. Cloudflare reported 29,622 page views in its 28-day window across channels. Neither PostHog connection exposed a matching project.

## Scorecard

- **Primary** measure combined clicks for the five exact paths in the latest complete 28 days minus the same total for 28 complete days before launch. Freeze this new pre-launch baseline on deployment. Show each URL and language as a breakdown. Compare the BM subset separately if English coverage changes. Also sum with the hub, NCD and renewal guides to detect displaced clicks.
- **Weekly** export seven finalised days of GSC page totals and a separate query × page report. Compare previous week and rolling 28 days. Keep all-country Web as primary, with Malaysia, device and language cuts. Group queries using the [map](keyword-url-map.md) in order of model, regional, generic, NCD, renewal. Exclude site-name variants from non-brand reporting while retaining vehicle names. Track non-brand impressions, clicks / impressions and impression-weighted position. Query omissions prevent reconciliation to page totals.
- **Engagement** filter GA4 to google / organic landing sessions on either calculator. Count distinct sessions with a successful explicit submission divided by calculator landing sessions. Track model and NCD click sessions on the same denominator. Report prefilled page loads separately from submissions when possible. Check consent, tracking coverage and sampling before interpreting changes.
- **Guardrails** check inspection status, chosen canonicals, sitemap coverage and mobile Web Vitals. Use /guides/how-to-claim/ and /guides/insurance-vs-takaful/ as directional controls with unchanged content and ad status. Treat other car models and motorcycle and EV tools as exposed to the wider editorial or ad changes. Record the 65 new ad opt-ins when comparing CTR and engagement. Annotate seasonality, recrawls and algorithm shifts.
- **Days 28, 56, 84 and 90** compare complete windows excluding launch day, allowing GSC reporting lag. Review changes in absolute combined clicks and CTR against position shifts. Expand in small batches when combined gains persist over two windows, controls and indexing are stable, and the [verification conditions](vehicle-expansion-roadmap.md) pass. Investigate losses before expanding. No traffic target is inferred from volume.

## Instrumentation

GA4 recorded 145 `ncd_calculate` events in 57 sessions but no `roadtax_calculate` event during the later window. Treat road tax completion as unmeasured until validated. The site queues events through its existing data layer. Verify triggers in [GTM guidance](../gtm-tags.md) before comparing engagement. No account or consent configuration was changed.
