# helper for the expanded guide library: append/replace guides in content/guides.json
import json, os
P = '/home/claude/ee/site/content/guides.json'
NEW = []
def add(slug, section, tag, title, desc, html, faq=()):
    NEW.append(dict(slug=slug, section=section, tag=tag, title=title, desc=desc, date='2026-12-09', html=html.strip(), faq=[list(x) for x in faq]))
def save():
    g = json.load(open(P))
    have = {x['slug']: i for i, x in enumerate(g)}
    for n in NEW:
        if n['slug'] in have: g[have[n['slug']]] = n
        else: g.append(n)
    json.dump(g, open(P, 'w'))
    print('guides now', len(g), 'added/updated', len(NEW))
NOTE = '<p style="color:#8A948E;font-size:13px">General education, not tax or financial advice. Rules change and everyone\'s situation is different, so check with a tax professional.</p>'
def nxt(slug, title): return f'<div class="next"><b>Next step:</b> <a href="/guides/{slug}">{title}</a></div>'
