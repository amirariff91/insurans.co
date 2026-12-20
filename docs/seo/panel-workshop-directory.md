# Panel workshop proposal for a later release

Research only, 20 December 2026. Ahrefs Malaysian monthly estimates for the insurer plus “panel workshop” are Zurich 250, Takaful Malaysia 150 and Etiqa 90. They indicate locator intent. No listings have been copied and no route has been published.

## Evidence and permissions

| Starting point | Useful distinction | Reuse decision |
|---|---|---|
| [Zurich](https://www.zurich.com.my/customer-hub/my-claims/panel-workshops) | Motor and motorcycle panels are separate. | Direct visitors to the relevant official list. [Terms](https://www.zurich.com.my/services/legal) restrict reproduction. Obtain written permission first. |
| [Etiqa](https://www.etiqa.com.my/panels/panel-workshops) | Workshop list and emergency support serve different needs. | Link to the official locator. No reuse grant verified. |
| Takaful Malaysia, Service Panel Providers | Panel Workshops and Panel Windscreen are separate choices. | [Terms](https://www.takaful-malaysia.com.my/en/terms-conditions/) require express prior written consent even for linking. Until cleared, give original navigation instructions only. Internal evidence URL is `https://www.takaful-malaysia.com.my/en/service-panel-providers/`. |

Confirm terms again before publishing. Until permission is documented, use original BM guidance to identify the insurer on the policy, choose the correct service type and call the insurer before towing or authorising repairs. A listing cannot establish coverage or guarantee claim approval.

## Integration

The separate read-only `feat/direktori-v7` checkout at `0333085` already separates company identity, contacts and directory policy. Reuse its insurer IDs, `insurer.panel_workshop_url` and `brand.contacts?.panelWorkshop` where linking is permitted. Resolve permissions before rendering any existing URL.

- Propose a single `/direktori/bengkel-panel/` under `src/lib/direktori/policy.ts`. Follow its no-ads policy, family indexing and sitemap gates. Keep drafts out of the sitemap. Link from `/direktori/syarikat/[slug]/` and `/direktori/talian/[brand]/#panel` once live. Company profiles keep official contacts, product pages retain terms and pricing, and this utility handles finding a repairer.
- After data clearance, store a workshop once with ID, verified name, address, state, city and directions. A separate membership record joins workshop and insurer IDs with vehicle type, panel classification, official URL, permission evidence, last verification and status. Retire stale memberships individually.
- Render accessible HTML with the existing Penapis pattern for insurer, state, city, class and name. Do not index combinations. Verify monthly and on corrections through `/hubungi/`. Request source evidence without policy details. Hide disputed memberships pending official confirmation and log the resolution.
