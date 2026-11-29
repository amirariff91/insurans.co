# English style for insurans.co

Updated 15 Nov 2026. The site is Malay-first; `docs/gaya-bahasa.md` is the house style. This note covers the few English
pages (under `/en/`), each an English twin of a Malay page. Where this note says nothing, follow `gaya-bahasa.md`.

## Voice

- Plain Malaysian English, as a careful local writer would use it: the English of a JPJ notice or a bank letter, minus
  the stiffness. Not American marketing copy, not a word-by-word translation of the Malay page.
- Write each English page for an English-speaking Malaysian reader. Rewrite the sentence; keep the facts and the
  conditions that go with them.
- Answer first, reason second. Short sentences: usually 8 to 15 words, rarely more than 20. One idea per sentence.
- The reader is "you". The site is "we". Everyday verbs: pay, check, renew, pick, work out.
- No marketing tone: no "unlock", "seamless", "hassle-free", "in just a few clicks", no exclamation marks.
- Banned ranking words, as in Malay: "best", "cheapest", "top", "number one", "guaranteed", "lowest price". We do not
  rank insurers or promise a price.

## Terms

| Use | Not | Note |
|---|---|---|
| road tax | roadtax, road-tax | Two words. "LKM (motor vehicle licence)" once, where the page names the JPJ document. |
| car insurance | motor insurance | Unless quoting a policy or a document title. |
| NCD (no-claim discount) | no claims bonus | Spell it out once per page, then "NCD". |
| engine cc (cubic capacity) | displacement | Spell out once; then "cc". Write the number with the unit: 1,496cc. |
| saloon, non-saloon | sedan class | JPJ's own words; give examples the first time (Myvi, Alza). |
| Peninsular Malaysia | West Malaysia | "Sabah and Sarawak", "Langkawi", "Pangkor", "Labuan" as named. |
| renew | renewal (as a verb) | |

## Numbers, dates, headings

- Money: `RM` with no space and a comma for thousands: RM90, RM1,280, RM200.40. Sen only when the amount has sen.
  The calculator's own result line may keep its "RM 90.00" form, the same as the Malay page.
- Dates: day, short month, year: 15 Nov 2026. No ISO dates in visible text.
- Headings: sentence case ("Road tax price by engine cc"), not Title Case. A heading that answers beats a label.
- Percentages: 50%, no space.

## Figures

- Every figure comes from the same data file and the same function as the Malay page (for road tax,
  `src/data/roadtax-rates.json` through `src/lib/roadtax.ts`). Never retype a number into an English sentence; render it
  from the data, so the two pages cannot disagree.
- Estimates are labelled "Estimate". Sources are linked with the date we checked them, as on the Malay page.

## Pairing

- Each English page is canonical to itself and names its Malay twin with `hreflang` (`ms-MY`, `en-MY`, `x-default` =
  the Malay page), set through the `alternates` prop on `Base.astro`.
- A plain link near the top goes to the other language: "Versi Bahasa Melayu" on the English page, "English version"
  on the Malay page. Links to pages that exist only in Malay say so once ("in Malay").
