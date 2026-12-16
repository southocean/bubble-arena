"""What a MISS scan found (test/shots.mjs), one line per text: python test/miss.py <out.json>... Names are left out."""
import json, re, sys
NAMES = set('Nam Erik Linh Huy Thu Emma Tony Dauto Joakim Zayn DEMO Poker EN Mít Suân Khang Min Hà'.split())
seen = {}
for f in sys.argv[1:]:
    for x in json.load(open(f, encoding='utf-8')):
        if x['text'] not in NAMES: seen.setdefault(x['text'], x)
for t, x in seen.items(): print(x['shot'][:14], '|', t[:230], '|', x['in'][:70].replace('\n', ' '))
print(len(seen))
