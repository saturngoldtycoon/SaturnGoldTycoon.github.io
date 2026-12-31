import re, os, sys
S = os.path.expanduser('~/workspace/sgt-site-overhaul/site')
TECH = ['tech-hub/index.html', 'tech-hub/services.html', 'tech-hub/book.html']
BRAND = ['twitch.html', 'media.html', 'game/index.html']
MERCH = ['merch.html']
ACTING = ['RonaldScott-acting.html']
GAMES = ['games.html']
HUB = ['index.html', 'ecosystem.html', 'about.html', 'news.html', '404.html', 'helpdesk.html']
tech_bad = [r'Saturn Gold Tycoon', r'(?i)twitch', r'Thor\b', r'thor-', r'(?i)\bstream', r'mascot', r'emote', r'creator-', r'portrait-dnd',
            r'tech-difficulties', r'twitch-qr', r'symbol-mark', r'symbol-epic', r'gallery/', r'(?i)\bSaturn\b(?!\s*symbol)']
brand_bad = [r'971', r'12169718467', r'(?i)tech-hub', r'(?i)repair', r'\$\d', r'saturn@', r'(?i)book a', r'(?i)quote']
hub_bad = [r'971', r'12169718467', r'saturn@', r'twitch-qr', r'(?i)same (studio|person|team)', r'(?i)points? (people )?back', r'thor-', r'mascot']
merch_bad = [r'971', r'12169718467', r'(?i)repair', r'(?i)quote', r'(?i)book a', r'(?i)diagnostic', r'(?i)virus', r'(?i)data rescue',
             r'(?i)blue screen', r'(?i)travel fee', r'saturn@', r'(?i)/hr\b']
acting_bad = [r'971', r'12169718467', r'(?i)emote', r'Thor\b', r'thor-', r'(?i)twitch(?!\.html)', r'mascot', r'(?i)\bstream', r'(?i)repair']
games_bad = hub_bad + [r'(?i)repair', r'(?i)quote', r'(?i)book a']
# AI Helpdesk widget: on non-Tech-Hub pages no phone, repair, quote, booking, stream or Saturn; never persona/Thor/mascot/Twitch anywhere
hd_bad_all = [r'(?i)twitch', r'Thor\b', r'thor-', r'mascot', r'(?i)emote', r'Saturn Gold Tycoon']
hd_bad_nontech = [r'971', r'12169718467', r'(?i)repair', r'(?i)quote', r'(?i)book a', r'(?i)stream', r'(?i)saturn', r'tel:']
def widget(p):
    t = open(os.path.join(S, p)).read()
    m = re.search(r'<!--hd-->.*?<!--/hd-->', t, flags=re.S)
    return m.group(0) if m else None
def body(p):
    t = open(os.path.join(S, p)).read().replace('saturn@saturngoldtycoon.com', '[EMAIL]')
    return re.sub(r'<header class="site-header">.*?</header>', '', t, flags=re.S)
bad = 0
for group, pats in ((TECH, tech_bad), (BRAND, brand_bad), (HUB, hub_bad), (MERCH, merch_bad), (ACTING, acting_bad), (GAMES, games_bad)):
    for p in group:
        t = body(p)
        for pat in pats:
            for m in re.finditer(pat, t):
                s = t[max(0, m.start()-60):m.end()+60].replace('\n', ' ')
                print(f'{p}: /{pat}/ -> ...{s}...'); bad += 1
# Help page (Ronald, 2026-12-30: "Keep them apart"): it may talk about Tech-Hub,
# but never about acting. It is only checked when the page has been built.
HELP = ['help.html', 'thanks.html'] if os.path.exists(os.path.join(S, 'help.html')) else []
for p in HELP:
    for m in re.finditer(r'(?i)\bacting\b|\bactor\b|voice (work|talent)', body(p)):
        print(f'{p}: mentions acting -> {m.group(0)}'); bad += 1
ALL = TECH + BRAND + HUB + MERCH + ACTING + GAMES + HELP
for p in ALL:
    w = widget(p)
    if w is None:
        print(f'{p}: helpdesk widget missing'); bad += 1; continue
    pats = hd_bad_all + ([] if p in TECH else hd_bad_nontech)
    for pat in pats:
        for m in re.finditer(pat, w):
            print(f'{p} [helpdesk]: /{pat}/ -> {w[max(0,m.start()-50):m.end()+50]!r}'); bad += 1
    if p in TECH and 'tel:' not in w:
        print(f'{p} [helpdesk]: Tech-Hub punchline handoff missing'); bad += 1
print('violations:', bad)

# ---------------------------------------------------------------- LINK GRAPH (Ronald, 2026-12-28 20:20 + 20:22 EST)
# "the acting page should only be accessible by those searching for it. The tech page shouldn't lead to anything
#  sgt but merch only streaming and acting overlap" / "Games can connect to all as well... each page can have a
#  games page link prominent with other options"
import posixpath
DOMAIN = 'https://saturngoldtycoon.com'
BUILD = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'build.py')).read()
HOME_ACTING = bool(re.search(r"'home_footer_include_acting':\s*True", BUILD))
FOOT_INDEX = re.compile(r'<nav class="foot-index".*?</nav>', re.S)
def home_index_row():
    m = FOOT_INDEX.search(open(os.path.join(S, 'index.html')).read())
    return m.group(0) if m else ''
def targets(p, text=None, strip_index=False):
    t = text if text is not None else open(os.path.join(S, p)).read()
    if strip_index: t = FOOT_INDEX.sub('', t)
    out = []
    for m in re.finditer(r'<a\b[^>]*\bhref="([^"]*)"', t):
        u = m.group(1)
        if u.startswith(DOMAIN): u = u[len(DOMAIN):] or '/'
        if re.match(r'(https?:|mailto:|tel:|javascript:|data:|#)', u): continue
        u = u.split('#')[0].split('?')[0]
        if not u: continue
        q = posixpath.normpath(u.lstrip('/')) if u.startswith('/') else posixpath.normpath(posixpath.join(posixpath.dirname(p), u))
        if q in ('.', ''): q = 'index.html'
        if u.endswith('/') or q in ('tech-hub', 'game'): q = (q.rstrip('/') + '/index.html').lstrip('./') if q not in ('.',) else 'index.html'
        out.append(q)
    return out
is_tech = lambda q: q.startswith('tech-hub/')
SHARED = {'games.html', 'merch.html'}
ALLOWED_ACTING_OUT = {'RonaldScott-acting.html', 'twitch.html'} | SHARED
lbad = 0
def lfail(msg):
    global lbad; print('LINK:', msg); lbad += 1
# Home's tiny all-links row (Ronald 21:21) is the one sanctioned directory: it may list Tech-Hub pages and,
# only if CONFIG home_footer_include_acting is True, exactly one Acting link. Everything else is checked without it.
row = home_index_row()
if not row: lfail('index.html: tiny all-links row (.foot-index) missing')
row_ts = targets('index.html', text=row)
n_act = row_ts.count('RonaldScott-acting.html')
if HOME_ACTING and n_act != 1: lfail(f'index.html tiny row has {n_act} Acting links (flag on: need exactly 1)')
if not HOME_ACTING and n_act: lfail('index.html tiny row links Acting but home_footer_include_acting is False')
for p in ALL:
    if p != 'index.html' and 'class="foot-index"' in open(os.path.join(S, p)).read():
        lfail(f'{p}: tiny all-links row is Home-only')
for p in ALL:
    ts = targets(p, strip_index=(p == 'index.html'))
    for q in ts:
        if q == 'RonaldScott-acting.html' and p != 'RonaldScott-acting.html':
            lfail(f'{p} links to RonaldScott-acting.html (Acting is search-only)')
        if p in TECH and not (is_tech(q) or q in SHARED):
            lfail(f'{p} (Tech-Hub) links to {q}; allowed: Tech-Hub pages, Merch, Free Games')
        if p in ACTING and q not in ALLOWED_ACTING_OUT:
            lfail(f'{p} (Acting) links to {q}; allowed: Saturn Gold Tycoon, Free Games, Merch')
        if p not in TECH and p not in GAMES and p not in HELP and p != 'index.html' and is_tech(q):
            lfail(f'{p} links to Tech-Hub ({q}); only Home (one door) and Free Games may')
    if p == 'index.html':
        n = sum(1 for q in ts if is_tech(q))
        if n > 1: lfail(f'index.html has {n} Tech-Hub links outside the tiny row (max 1 door)')
    # prominent Free Games link in the header on every page (except Free Games itself, where it is the active nav item)
    hdr = re.search(r'<header class="site-header">.*?</header>', open(os.path.join(S, p)).read(), flags=re.S).group(0)
    if p not in GAMES and 'hdr-games' not in hdr: lfail(f'{p}: header missing prominent Free Games button')
    if not re.search(r'href="[^"]*games\.html"', hdr): lfail(f'{p}: header nav missing Free Games link')
    # Tech-Hub brand link must go to Tech-Hub home
    if p in TECH:
        b = re.search(r'<a href="([^"]*)" class="brand"', hdr).group(1)
        if b.rstrip('/').split('/')[-1] != 'index.html' or b.startswith('../index'):
            lfail(f'{p}: Tech-Hub brand link goes to {b}, should be Tech-Hub home')
# Acting must stay findable: in sitemap, no noindex, robots allows it
a = open(os.path.join(S, 'RonaldScott-acting.html')).read()
if 'noindex' in a: lfail('RonaldScott-acting.html has noindex')
if '/RonaldScott-acting.html' not in open(os.path.join(S, 'sitemap.xml')).read(): lfail('RonaldScott-acting.html missing from sitemap.xml')
rb = open(os.path.join(S, 'robots.txt')).read()
if re.search(r'Disallow:\s*/acting', rb): lfail('robots.txt blocks acting')
print('link-graph violations:', lbad)
if bad or lbad: sys.exit(1)
