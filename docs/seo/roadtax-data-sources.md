# Vehicle sources and calculation scope

Reviewed 20 December 2026. Use the Malaysian specification table on each manufacturer page. The launch article dates the series. A registration year alone cannot select a trim.

| Malaysian series | Specification | Launch evidence | Limits |
|---|---|---|---|
| Axia E manual | [Axia](https://www.perodua.com.my/our-models/hatchback/axia) | [E, 2023](https://www.perodua.com.my/articles/perodua-axia-e-debuts-new-price) | Based on the 2017 design. Keep separate from D-CVT. |
| Axia G, X, SE, AV | [Axia](https://www.perodua.com.my/our-models/hatchback/axia) | [D-CVT, 2023](https://www.perodua.com.my/articles/perodua-axia-launched-with-nationwide-deliveries-to-first-2900-customers) | Older GXtra or Style needs manual entry. |
| Bezza G manual and auto, X, AV | [Bezza](https://www.perodua.com.my/our-models/sedan/bezza) | [Facelift, 2020](https://www.perodua.com.my/articles/2020-perodua-bezza-launched-with-5600-expected-deliveries-by-end-jan) | Check transmission and trim. |
| Myvi G with or without PSDA, X, H, AV | [Myvi](https://www.perodua.com.my/our-models/hatchback/myvi) | [D-CVT, 2021](https://www.perodua.com.my/articles/new-myvi-launched-with-4303-units-booked-within-9-days) | X here is 1.5. Older 1.3 X is outside this series. |

The five Axias and two Bezza Gs use 998 cc. Bezza X and AV and both Myvi Gs use 1,329 cc. Myvi X, H and AV use 1,496 cc. No production end year inferred. Engine power is optional and unused in the cc schedule.

## Rates and exceptions

- [JPJ schedule index](https://www.jpj.gov.my/panduan-pengiraan-kadar-lkm/) and [Appendix A](https://www.jpj.gov.my/wp-content/uploads/2026/07/Lampiran-A-Garis_Panduan_Pengiraan_LKM_Bajet_20092-2.pdf), sections 1.1.2–4, 1.2, 2.1.2–3, 2.2, 3.2–3.3. Post-Budget 2009 revision currently linked by JPJ. The document gives no precise commencement date. The last full schedule review in `roadtax-rates.json` remains 27 November 2026. Rechecked pilot bands, regions and exceptions on 20 December.
- Annual individual private registration only. Assumed saloon AB for these hatchbacks and sedan. JPJ publishes use codes without a per-trim classification list. The owner's VOC takes precedence. Manual mode also supports non-saloon AD. Company saloon rates are separately tabulated for the peninsula.
- Langkawi/Pangkor follow Peninsular petrol rates, Labuan follows Sabah. Up to 1,000 cc pay RM20, above that pay half the home rate. Eligibility needs JPJ confirmation. Rounding half a sen up is a display convention. Sabah diesel 4WD has no published amount in this schedule. Withhold it and the corresponding Labuan estimate. No six-month extrapolation.
- Keep motorcycles and EVs in their separate tools. Appendix A leaves motorcycles up to 150 cc at the existing rate without a number. [MOT bulletin](https://www.mot.gov.my/my/Buletin/Buletin%20MOT%202024%20Edisi%2001.pdf) gives 1 January 2026 for the new EV structure. [Appendix B](https://www.jpj.gov.my/wp-content/uploads/2026/07/Lampiran-B-01.04.2026-Garis-Panduan-Kadar-LKM-Bagi-Kenderaan-Motor-Elektrik-ZEVs.pdf) could not be independently retrieved during this review. Existing EV data and its separate verification date remain unchanged.

## Insurance

The published comprehensive estimates and NCD amounts in `car-models.json` retain their 11 November review and model-specific methodology. A dated editorial illustration cannot establish current vehicle value or policy eligibility. Compare the same insured value, excess, NCD and optional benefits. See [PIAM motor coverage](https://piam.org.my/insurance-101/individual/motor/), [Allianz pricing factors](https://www.allianz.com.my/personal/help-and-services/how-to-and-faqs/faqs/liberalisation-faq.html), [private car wording](https://www.allianz.com.my/content/dam/onemarketing/azmb/wwwallianzcommy/product-document/PrivateCar_PW_EN_AZ0525.pdf) and [Etiqa usage exclusions](https://www.etiqa.com.my/car/comprehensive-car-insurance). Insurer wording is product-specific. Confirm e-hailing, glass, flood and no-fault claim conditions with the actual insurer.

## Maintenance

1. Reopen the manufacturer table and launch evidence when a variant changes. Edit `src/data/vehicle-specs.ts` by existing slug and stable trim ID. Never derive cc from badges, marketing litres, old insurance variant lists or search snippets.
2. Keep published insurance ranges in sync with `verifiedRows`. A mismatch fails the build for editorial review. The directory, tool and pilot pages use `calcCarRoadtax`. The English legacy range list excludes verified models.
3. Recheck JPJ before each expansion and after budget or circular changes. If evidence becomes ambiguous, remove the affected option from the verified set, keep manual entry available, and review existing shared links. Update fixtures independently from source documents. Run [local checks](../checks.md).
