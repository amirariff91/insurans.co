# Malaysian motor search and implementation review

20 December 2026 · main at `a3d92a4`. No new public routes, redirects or production changes. [Keyword map](keyword-url-map.md) · [Sources](roadtax-data-sources.md) · [Measurement](roadtax-measurement.md) · [Next models](vehicle-expansion-roadmap.md) · [Workshop proposal](panel-workshop-directory.md).

## Gap analysis

- The checkout already had 39 insurance pages, immediate annual totals, six NCD steps without JS, related cars, linked BM/English calculators, island arithmetic, an English model range table, and dedicated motorcycle and EV tools. The model routes are BM only. All five target canonicals were indexed at inspection. GSC reported 166 submitted URLs. The December dependency refresh followed the November English launch and site-check snapshot.
- The BM tool moved from position 48.5 to 12.3 across the reviewed periods. A nominal 1,300 cc Myvi example, inconsistent island FAQ, separate controllers and long opening worked example made selection difficult. The pilot pages lacked comparable regional trim rates. Insurance guidance included unsupported cutoffs and unconditional claims advice.
- Keep the existing calculator as the generic, regional and cross-model destination. Its two languages now share one form and an HTML directory. Use exact model pages for renewal cost, coverage and variant comparisons. Hash prefills are validated locally. Old query links still work. Navigation stays contextual through the hub, renewal, NCD and model pages. Preserve the existing title and immediate answer on the ranking model pages.
- Existing Article, WebApplication, BreadcrumbList and visible FAQ output remain on their respective pages. Match public update dates to markup. Review the narrow metadata, additional regional amounts, FAQ and ad differences under `scripts/checks/`. No baseline reset or removed price was approved.

## Originality and ads

Before changes, 37 of 39 car pages exceeded the similarity limit, including 24 of 26 with ads. All 39 now pass. Across the site, 159 pages opt in and zero fail. The same full-site audit was run on both builds, excluding HTML comments and inert templates. See [eligibility decisions and remaining exclusions](ad-eligibility.md).

| Slug | Before similarity | After similarity | Words | Nearest sibling |
|---|---:|---:|---:|---|
| perodua-axia | .374 | .284 | 1,611 | Bezza |
| perodua-bezza | .366 | .284 | 1,549 | Axia |
| perodua-myvi | .374 | .273 | 1,658 | Bezza |

## Local performance and release checks

Local Chromium at 390 × 844, same static server, requests intercepted, third parties blocked, three loads per path. Sizes in bytes approximate gzip transfer of HTML and external first-party JS. LCP is the median in ms. Maximum observed startup CLS was zero for each. The figures exclude real network and ad effects. Use field data after release for LCP, INP and CLS.

| Page | HTML before → after | JS before → after | LCP before → after |
|---|---:|---:|---:|
| BM calculator | 31,971 → 35,562 | 3,536 → 5,891 | 84 → 104 |
| EN calculator | 29,393 → 32,942 | 3,769 → 5,891 | 88 → 100 |
| Axia | 38,373 → 39,785 | 1,686 → 2,478 | 132 → 104 |
| Bezza | 38,353 → 39,564 | 1,686 → 2,478 | 104 → 112 |
| Myvi | 38,689 → 39,826 | 1,686 → 2,478 | 96 → 104 |

The manual field moved from y=857 to 576 on BM and 733 to 572 on EN. Model pages only ship their own table and small filter script. The calculator sorts 14 local rows. A local sweep through all 56 variant and region combinations per language measured p95 synchronous prefill and layout work of 2.3 ms BM and 2.5 ms EN. This excludes the next paint and device latency. Profile filtering again before substantial expansion. [Run all local checks](../checks.md) on the final build and verify live response codes, alternates and consent after deployment.

## Final local verification

Astro check completed with zero errors and warnings and 20 hints. The build, register validation, five static checks and ten full site checks passed. The full suite retained 27 grouped touch-target warnings and seven pages without answer boxes, the same counts as the starting build. Four ad gate tests passed. The separate road tax suite passed 37 unit tests, 112 browser comparisons against server-rendered rates and interactive checks at 360, 390, 768 and 1440 px. Chromium used the installed browser via `CHROME_PATH`. Clipboard and native sharing were simulated. Accessibility checks covered labels, keyboard operation and the script-free fallback. Live assistive technology and field performance remain unmeasured.

## Visual follow-up to 38d3725

The model shortcuts use three existing credited thumbnails. With scripting off they lead to the corresponding variant tables. With scripting on they select a model and focus the variant selector. On phones the directory opens on Semenanjung. Select “Banding wilayah” to show all four prices. The charts use the same JPJ results as the table. The coverage illustration follows [PIAM's policy comparison](https://piam.org.my/insurance-101/individual/motor/) checked on 20 December 2026.

Local Chromium, 390 × 844, initial state with scripts enabled and third parties blocked. Payloads estimate gzip bytes, excluding fonts and images.

| Page | Height before → after (px) | HTML before → after | External JS before → after |
|---|---:|---:|---:|
| BM calculator | 18,786 → 14,805 | 35,562 → 39,412 | 5,891 → 6,262 |
| English calculator | 14,862 → 10,740 | 32,942 → 35,970 | 5,891 → 6,262 |
| Myvi | 10,895 → 11,049 | 39,826 → 42,700 | 2,478 → 2,563 |
| Home | 9,611 → 9,093 | 41,258 → 41,949 | 2,535 → 2,535 |

The new thumbnails add about 6.8 KB to calculator startup. No startup layout shift was observed locally. The model shortcuts move the manual input lower on the first screen. Compare mobile model selection and manual completion separately after release. The Myvi guide gains 154 px with the added comparisons. Check keyboard shortcuts, chart values, short-screen result visibility and script-free disclosures with `bun run check:roadtax`. The independent ad audit still passes all 159 enabled URLs, including 39 vehicle guides. No ad settings changed.
