"""Audit the built site. Pass '-' for JSON on stdout (used by check:site)."""
import html
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path


def text_of(main):
    for tag in ('script', 'style', 'nav', 'header', 'footer', 'noscript', 'svg', 'template'):
        main = re.sub(r'<%s\b.*?</%s>' % (tag, tag), ' ', main, flags=re.S | re.I)
    body = html.unescape(re.sub(r'<[^>]+>', ' ', main))
    return re.findall(r"[a-z0-9À-ɏ]+(?:[-'][a-z0-9]+)*", body.lower())


def family(url):
    # Compare language counterparts in the same family. Top-level pages are peers.
    parts = url.strip('/').split('/')
    if parts[0] == 'en':
        parts = parts[1:]
    return parts[0] if len(parts) > 1 else 'hubs'


def read_page(file, url):
    source = re.sub(r'<!--.*?-->', '', file.read_text(encoding='utf-8'), flags=re.S)
    match = re.search(r'<main\b.*?</main>', source, re.S | re.I)
    main = match.group(0) if match else ''
    words = text_of(main)
    links = set(re.findall(r'href="(https?://[^"]+)"', main))
    return dict(
        url=url, slug=url.strip('/').split('/')[-1] or '/',
        words=len(words), grams={tuple(words[i:i+5]) for i in range(len(words)-4)},
        ext=sum('insurans.co' not in link for link in links),
        ads='googlesyndication.com/pagead/js/adsbygoogle.js' in source,
        ins=len(re.findall(r'<ins\b[^>]*adsbygoogle', source, re.I)),
        noindex=bool(re.search(r'<meta\b(?=[^>]*robots)[^>]*noindex', source, re.I)),
        redirect=bool(re.search(r'<meta\b[^>]*http-equiv=["\']?refresh', source, re.I)),
    )


def compare(pages):
    counts = Counter(gram for page in pages for gram in page['grams'])
    threshold = max(2, len(pages) // 2)
    for page in pages:
        grams = page['grams']
        scores = []
        for sibling in pages:
            if sibling is page:
                continue
            other = sibling['grams']
            common = len(grams & other)
            scores.append((common / max(1, len(grams) + len(other) - common), sibling))
        maximum, nearest = max(scores, key=lambda pair: pair[0], default=(0, None))
        page.update(
            boiler=round(sum(counts[g] >= threshold for g in grams) / max(1, len(grams)), 2),
            jmax=round(maximum, 6),
            jmean=round(sum(score for score, _ in scores) / max(1, len(scores)), 3),
            nearest=nearest['slug'] if nearest else '',
            nearestUrl=nearest['url'] if nearest else '',
            # Never round the Jaccard score before deciding eligibility.
            gatefail=(page['words'] < 700 or maximum >= 0.35 or page['noindex']
                      or page['redirect'] or page['url'] == '/404.html'),
        )
    for page in pages:
        del page['grams']


def audit(dist):
    groups = defaultdict(list)
    for file in sorted(dist.rglob('*.html')):
        relative = file.relative_to(dist).as_posix()
        url = '/' + (relative[:-len('index.html')] if relative.endswith('index.html') else relative)
        groups[family(url)].append(read_page(file, url))
    if not groups:
        raise SystemExit('No built HTML to audit')
    for pages in groups.values():
        compare(pages)
    return groups


if __name__ == '__main__':
    report = audit(Path(sys.argv[1]))
    if sys.argv[2] == '-':
        json.dump(report, sys.stdout)
    else:
        Path(sys.argv[2]).write_text(json.dumps(report, indent=1) + '\n', encoding='utf-8')
        for name, rows in report.items():
            failures = sum(row['ads'] and row['gatefail'] for row in rows)
            print(f"## {name} n={len(rows)} ads={sum(r['ads'] for r in rows)} adsOnGateFail={failures}")
            for row in sorted(rows, key=lambda r: -r['jmax']):
                print(f"  {row['url']} w={row['words']} jmax={row['jmax']:.4f} "
                      f"ads={int(row['ads'])} near={row['nearestUrl']}")
