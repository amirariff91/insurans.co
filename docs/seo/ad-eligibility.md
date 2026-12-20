# Ad eligibility review

20 December 2026 · original checkout `a3d92a4` · local build only

## Release decision

- The original build served the loader on 94 pages. Of those, 24 failed the content gate. The revised build includes 159 opt-ins across 166 indexable pages, with zero failures. All 39 car pages pass. The original, narrower audit also returned zero failures on enabled pages.
- The minimum is 700 main words. Similarity with every sibling must be strictly below 0.35. The shortest enabled page was Great Eastern (704). The closest pair was Tucson and Sportage (0.320426). Review these first when shortening copy. Editorial quality still needs human review.
- Keep five short pages off. They are `/about/`, `/hubungi/`, `/penulis/amir-ariff/`, `/terms/` and `/terkini/`. Keep `/privacy/` and `/kredit-foto/` free of ads by editorial choice. Disclosure and attribution take priority there even though both clear the numerical thresholds.
- The other 29 HTML files are 16 state pages, five motorcycle product pages, four short updates, three redirects and the error page. All remain ad-free. No indexation, sitemap or advertising-account settings changed.

## What changed

Car guides now refer to the central insurer directory and one NCD control. Five pickup and MPV guides cover equipment, declared use, passenger questions and renewal costs. Company profiles use their own claims channels. Platform guides explain concrete buying and verification decisions. Tools and financial guides cover input errors, overlapping benefits, renewal dates, documents and comparisons.

The [MyPTV FAQ](https://www.myptv.my/faq) places the RM30 round in 2025. The guide now distinguishes that expired offer from current policies. The following product pages were previously excluded because documents were unavailable. Rechecked the insurer publications below, including the PDFs embedded by Generali.

| Product | Evidence reviewed | Decision |
|---|---|---|
| Allianz Travel Easy | [Disclosure](https://www.allianz.com.my/content/dam/onemarketing/azmb/wwwallianzcommy/product-document/ATE-PDS_ENG.pdf), [wording](https://www.allianz.com.my/content/dam/onemarketing/azmb/wwwallianzcommy/product-document/ATE-PW_ENG.pdf) and [brochure](https://www.allianz.com.my/content/dam/onemarketing/azmb/wwwallianzcommy/product-document/ATE-brochure-ENG.pdf) | Keep overseas and domestic limits distinct. |
| Allianz Smart Home Cover | [Disclosure](https://www.allianz.com.my/content/dam/onemarketing/azmb/wwwallianzcommy/personal/home-motor-and-travel/home/smart-home-cover/PDS_SHC_AZ0624_ENG.pdf), [annual wording](https://www.allianz.com.my/content/dam/onemarketing/azmb/wwwallianzcommy/personal/home-motor-and-travel/home/smart-home-cover/SmartHomeCover_PolicyAnnual_EN_AZ2406.pdf) and [brochure](https://www.allianz.com.my/content/dam/onemarketing/azmb/wwwallianzcommy/personal/home-motor-and-travel/home/smart-home-cover/SHC_Brochure_ENG_2406.pdf) | Keep optional benefits and the multi-year illustration separate. |
| Allianz Personal Accident | [Disclosure](https://www.allianz.com.my/content/dam/onemarketing/azmb/wwwallianzcommy/personal/life-health-and-savings/personal-accident/personal-accident/PDS_PersonalAccident_ENG_AZ0624.pdf), [brochure](https://www.allianz.com.my/content/dam/onemarketing/azmb/wwwallianzcommy/personal/life-health-and-savings/personal-accident/personal-accident/PA-incPWD_Brochure_2406.pdf) and [wording](https://www.allianz.com.my/content/dam/onemarketing/azmb/wwwallianzcommy/personal/life-health-and-savings/personal-accident/personal-accident/PersonalAccidentPolicyWording.pdf) | Preserve the warning about the conflicting entry ages. Confirm eligibility with the insurer. |
| Generali SmartTraveller Enhanced | [Single trip](https://www.generali.com.my/wf-assets/smarttraveller-enhanced-single-trip-product-disclosure-sheet), [annual](https://www.generali.com.my/wf-assets/smarttraveller-enhanced-annual-trip-product-disclosure-sheet) and [benefit summary](https://www.generali.com.my/commerce/travel-insurance/summary-of-benefits) | Corrected the annual example to Plan 1 Standard. The disclosure sheet ties its 14-day purchase note to cancellation or postponement. Check curtailment separately. |

## Continuing review

1. Build, run the [checks](../checks.md) and review every new opt-in. The checks compare exact URL changes with the release baseline and calculate eligibility independently from the generated HTML.
2. Keep ads off by default. Check content, source currency and [Google inventory policy](https://support.google.com/publisherpolicies/answer/11112688?hl=en) before adding a URL. An entry in `scripts/checks/ads-changes.json` cannot waive a failing gate.
3. After an authorised deployment, confirm consent behaviour and actual Auto ad placement on mobile, especially near form controls, claim hotlines and the result. Monitor layout shifts, interaction latency, calculator completion and [search totals](roadtax-measurement.md). Real ads were blocked in local tests.
4. Check the AdSense Sites screen separately. The repository records an earlier “needs attention” status. Follow the [AdSense site review guidance](https://support.google.com/adsense/answer/7299563?hl=en-EN) and the timing in PRODUCT.md. A local pass cannot establish account approval, ad delivery or revenue.
