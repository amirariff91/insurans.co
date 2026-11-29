---
name: semak-bahasa
description: Review Bahasa Malaysia copy on insurans.co for grammar (tatabahasa), DBP spelling and terms, the house style in docs/gaya-bahasa.md, and machine-written phrasing. Use before merging any visible Malay text (pages, templates, titles, meta descriptions, notices), when asked to "semak bahasa", "check the Malay", "review BM copy" or "humanize" Malay text. Not for translating English into Malay and not for dataset text shown with lang="en".
---

# Semak bahasa: Malay copy review for insurans.co

No public skill reviews Malay grammar (checked 26 Nov 2026: the closest are a translation skill and English
grammar checkers), and the `humanizer` skill's word lists are English. This skill is the house method. It has
four passes. Do them in order and report each one; a clean mechanical pass does not mean the grammar is right.

The reader is an ordinary Malaysian on a phone. The voice, the loanword choices ("claim", "roadtax", "renew",
"hotline", "towing", "deductible") and the banned lists are in `docs/gaya-bahasa.md`. Read it first. Where
this skill and that file differ, that file wins.

## What to review

Only text a reader sees: headings, labels, sentences, link and button text, table headers, page titles and
meta descriptions. Leave alone: code, comments, CSS, and anything printed with `lang="en"` (product names and
dataset extracts are shown verbatim and are not ours to correct).

## Pass 1: mechanical

```sh
bun run build
node scripts/bahasa-lint.mjs                    # dist/direktori by default
node scripts/bahasa-lint.mjs dist/takaful dist/medical-cards   # any other folders or index.html files
grep -rnE "—|–" src/components src/pages | grep -vE "^\S+:[0-9]+:\s*(//|\*|/\*)"   # dashes in our own prose
```

The lint reads built pages and flags Indonesian forms, banned constructions, ranking words, a few grammar
slips a pattern can catch, and number and date formats. Fix every hit or say why it stands. Product names from
insurers can contain dashes, so dashes are checked in the templates, not in built pages. Number ranges may use
an en dash (`RM330–670`).

## Pass 2: tatabahasa (read every sentence)

Check each of these. Quote the sentence, name the rule, give the corrected sentence.

| Rule | Wrong | Right |
|---|---|---|
| `ialah` before a noun phrase; `adalah` only before an adjective or a preposition, and usually removable | Pelan ini adalah takaful keluarga | Pelan ini ialah takaful keluarga |
| `daripada` for source, comparison, material and people; `dari` for place and time only | diekstrak dari dokumen syarikat | diekstrak daripada dokumen syarikat |
| `pada` for time and abstract objects; `di` for places; `kepada` for people and recipients | di tarikh itu; beritahu pada kami | pada tarikh itu; beritahu kami |
| Prefix `di-` joined to a verb; preposition `di` separate from a place | di sahkan; dilaman rasmi | disahkan; di laman rasmi |
| `ke` separate; `keatas`, `kedalam` are wrong | kedalam direktori | ke dalam direktori |
| Hukum D-M: the thing first, its describer second | lain-lain syarikat; mini pelan | syarikat lain; pelan mini |
| No plural marker with a number or `para`, `semua`, `banyak` | 48 syarikat-syarikat; semua pelan-pelan | 48 syarikat; semua pelan |
| Penjodoh bilangan where a careful writer uses one (`sebuah syarikat`, `seorang ejen`); none is needed after a count in a table or label | | |
| Verb needs its prefix in formal sentences; keep the house style's short spoken forms only where gaya-bahasa.md allows | Kami semak setiap nombor | Kami menyemak setiap nombor (or keep, if the page voice is spoken) |
| `-kan` (do it for or to something) vs `-i` (do it at or on something) | memaparkan nombor; menghubungi syarikat | (both right; check the object fits) |
| Ayat tergantung: every sentence has a subject and a predicate | Untuk perbandingan umum sahaja. | Guna untuk perbandingan umum sahaja. |
| Passive hides the actor: use active when the reader needs to know who | Nombor telah disahkan | Kami mengesahkan nombor itu di laman rasmi syarikat |
| `yang` clauses: no English-style `di mana`, `yang mana` | halaman di mana nombor dipaparkan | halaman yang memaparkan nombor itu |
| Kata majmuk written apart unless DBP lists it joined (`kemas kini`, `sama ada`, `sekali gus`, `tanda tangan`; joined: `setiausaha`, `tanggungjawab`, `kerjasama`) | kemaskini, tandatangan | kemas kini, tanda tangan |

Long sentences: split anything over about 25 words. One idea per sentence, the answer before the reason.

## Pass 3: ejaan and istilah (DBP)

For every word you are not certain of, look it up in Pusat Rujukan Persuratan Melayu:
`https://prpm.dbp.gov.my/Cari1?keyword=<word>`. Record the word, what PRPM shows (Kamus Dewan entry, or
"tiada"), and the decision. Mark a point UNVERIFIED when you could not look it up; never assert DBP usage from
memory. Typical traps: Indonesian forms (asuransi, resiko, karena, bisa, silakan), English spellings of
loanwords (`insurance` for `insurans`, `polisy`), and terms with a fixed Malaysian form in insurers' own Malay
documents (`tuntutan`, `sijil takaful`, `peserta` for a takaful participant, `sumbangan` for a takaful
contribution, `pemegang polisi` for insurance).

Keep one term for one thing across a page family. On the directory: `pelan` for a product a person buys,
`syarikat` for an insurer in general, `entiti` only for the licensed legal entity, `jenama` for the brand,
`tunda (towing)` and `tuntutan (claim)` paired once then the everyday word.

## Pass 4: machine-written phrasing

The structural tells in the `humanizer` skill carry over to Malay; its English word lists do not. Check for:

- **Bukan X tetapi Y** used for weight ("bukan sekadar senarai, tetapi panduan"): state Y. Keep it only when
  the reader really holds the first belief, as in the notice: "Tidak dikesan bermaksud sistem tidak menemuinya,
  bukan bermaksud produk itu tidak menawarkannya."
- **Empty closers and openers:** "Pilih dengan bijak!", "Mari kita lihat…", "Perlu diingat bahawa…",
  "Dalam dunia insurans hari ini…". Cut them.
- **Three for rhythm:** keep a list of three only when there are three things.
- **Inflation:** "penting", "utama", "komprehensif", "menyeluruh", "terkini" added to a plain fact. Drop the
  adjective or give the fact that earns it.
- **The page describing itself:** "Halaman ini menyenaraikan…", "Jadual di bawah menunjukkan…". Start with the
  subject. A caveat that changes what the reader should do (how the data was made, what "Belum disahkan"
  means) stays.
- **Dashes** as a connector in a sentence, and **bold** on every label.

When rewriting, change the sentence, not the facts: every number, name, date and condition must survive.

## Second opinion (for anything public and longer than a notice)

Two readers that are not this session: a Claude Code subagent, and a non-Claude model through the `delegate`
skill's `research` role (read-only, no shell). Give both the file list and passes 2 to 4 as the brief; ask for
a table of file, line, current text, problem, corrected text. The owner adjudicates. Treat a single model's
claim about DBP usage as unverified until PRPM confirms it.

## Report

1. Mechanical pass: command, pages checked, hits.
2. Findings table: file and line, current text, rule, corrected text; most serious first.
3. Terms unified, with the chosen form.
4. Anything UNVERIFIED and anything left unchanged on purpose, with the reason.
