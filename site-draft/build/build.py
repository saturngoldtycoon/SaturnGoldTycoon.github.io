#!/usr/bin/env python3
"""Builds the SGT Ecosystems site into ../site/. Edit CONFIG, rerun, push site/."""
import os, re, json, shutil, html

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'site')

# ------------------------------------------------------------------ CONFIG
# Every value here is copied from Ronald's own current site or marketing files.
# Anything unconfirmed is listed in ../TODO.md.
CONFIG = {
    'company': 'SGT Ecosystems, Ltd.',      # Ronald 2026-12-28: "My llc is SGT Ecosystems, limited" (exact punctuation to confirm)
    # ---- blanks Ronald fills in (each item stays hidden or shows "coming soon" while blank) ----
    'facebook': 'https://www.facebook.com/share/1FV5PKtXhZ/',  # the Saturn Gold Tycoon Facebook page (Ronald sent this link Dec 31, 2026)
    'store_url': '',       # STORE_URL: the Fourthwall shop link once Ronald signs up (see merch-plan.md)
    'helpdesk_fb': 'https://www.facebook.com/profile.php?id=61589671227824',  # AI Helpdesk 2.0 Facebook page - ID corrected Dec 31, 2026: the two page IDs were swapped; verified against the live Facebook pages
    'tech_fb': 'https://www.facebook.com/profile.php?id=61591772857043',      # SGT Tech-Hub Facebook page - ID corrected Dec 31, 2026 (was swapped with AI Helpdesk)
    'acting_email': 'RonScott@saturngoldtycoon.com',  # ACTING_EMAIL: casting/booking contact (Ronald, Dec 31, 2026). It forwards to his Gmail.
    # Ronald's acting name (Dec 31, 2026: "We're Ronald Scott now."). Used on the Acting page only.
    'acting_name': 'Ronald Scott',
    'domain': 'https://saturngoldtycoon.com',
    # Home's tiny all-links row (Ronald 21:21: "links to everything at the bottom before disclaimers but very tiny").
    # Acting stays search-only (Ronald 21:19) EXCEPT one link in this tiny row (Ronald 21:22: "Include Acting in the tiny links").
    'home_footer_include_acting': True,
    # Phone: Ronald's cell, chosen 2026-12-28 ((216) 971-THOR = +12169718467).
    # (Old business card 748-TECH number is obsolete.)
    'phone_display': '(216) 971-THOR',
    'phone_tel': '+12169718467',
    'email': 'saturn@saturngoldtycoon.com',  # from his Canva business card
    'calendly': 'https://calendly.com/sgt-tech-hub/30min?hide_event_type_details=1&hide_gdpr_banner=1&background_color=0b0b14&text_color=f4f2ec&primary_color=d4af37',
    'area': 'Cleveland & Northeast Ohio',
    'radius': '25-mile in-person radius',     # from current site
    'zip': '44144',                           # from current site
    'payments': 'Cash · Venmo · Cash App · Zelle',  # from his SGT Tech Hub invoice
    'game_url': '',           # GAME_URL: paste Orbit Suck's public Share link here (one line) -> arcade + game page go live
    'immortal_portal_url': '',  # IMMORTAL_PORTAL_URL (was ENDLESS_ROOMS_URL): paste Immortal Portal's public link here when it's playable
    'twitch': 'https://twitch.tv/saturngoldtycoon',
    # The video every Papyrus easter egg opens: SNL's "Papyrus" sketch (see EASTER EGGS below).
    'papyrus_video': 'https://www.youtube.com/watch?v=jVhlJNJopOQ',
    # The coffee shop on the Ventures page opens this: Aunty Donna's sketch about inner-city cafes (Ronald, Dec 31, 2026).
    'coffee_video': 'https://www.youtube.com/watch?v=ChB2gn6rE4s',
    # The moon landing catering credit on the Orbit Suck page opens Mitchell and Webb's moon landing sketch.
    'moon_video': 'https://www.youtube.com/watch?v=V9OCHmwjWRA',
    # Feedback form: Web3Forms emails each message to Ronald. This key is meant to be public
    # (their help pages say so): all it can do is send mail to him. Blank = the form opens an email app.
    'web3forms_key': 'ae02d833-2ccc-40d9-a27a-37ea3b279147',
    # Is the Help & feedback page ready for visitors? While this is False, the page is not
    # built and nothing links to it. Change it to True once Ronald approves the page.
    'help_page_ready': True,
    'youtube': 'https://youtube.com/@saturngoldtycoon',
    'tiktok': 'https://tiktok.com/@saturngoldtycoon',
    'instagram': 'https://instagram.com/saturngoldtycoon',
    'snapchat': 'https://snapchat.com/t/IVWx4I7a',  # Ronald sent this link Dec 31, 2026
    'discord': 'https://discord.gg/nBhwZ4Ms7G',  # Ronald sent this invite Dec 31, 2026. If it ever stops working, paste a new one here.
    'x': 'https://twitter.com/saturngoldtycoon',
    'github': 'https://github.com/saturngoldtycoon',
    # Brand art slots (files live in build/brand/, copied to assets/images/brand/).
    # From Ronald's Saturn Gold Tycoon marketing files, Dec 28 2026. Swap in higher-res versions with the same names.
    'mascot': 'mascot',      # headset + gold ring mascot (white bg removed)
    'emote_sleep': 'crew/sleep', # "zzz" emote (black bg removed, 350px original)
    'emote_angry': 'crew/angry', # hi-res cartoon gritted-teeth emote (white bg removed)
    # Hi-res cartoon channel emotes (batch 16:12b/16:13), white backgrounds removed: (file, alt)
    'emotes': [('crew/hype', 'Ronald, hyped up'), ('crew/smug', 'Ronald, smug'), ('crew/angry', 'Ronald, red in the face'),
               ('crew/dizzy', 'Ronald, dizzy'), ('crew/sleep', 'Ronald, asleep'), ('crew/gamer', 'Ronald, one more game'),
               ('crew/thor', 'Thor Ronald with his hammer'), ('crew/harrison', 'Harrison the CFO'), ('crew/dusty', 'Dusty in his space suit'),
               ('crew/cody', 'Cody with his popcorn'), ('crew/curia', 'Curia Charm'), ('crew/swirl', 'The sad swirl')],
    # Creator photos (gold-toned crops of his inverted stream selfies). Creator pages ONLY, never Tech-Hub.
    'creator_photos': ['creator-66A47C6C', 'creator-89D2E53A'],
    # Music: (file in build/brand/audio/, title, note). Players never autoplay; preload="none"; one plays at a time.
    'tracks': [('saturn-gold-tycoon.mp3', 'Saturn Gold Tycoon', 'Theme song · 2:00'),
               ('bombs-over-saturn.mp3', 'Bombs Over Saturn', 'Orbit Suck theme · 2:26'),
               ('saturn-rains-diamonds.mp3', 'Saturn Rains Diamonds', 'Original track · 2:54'),
               ('groove-riot.mp3', 'Groove Riot', 'Original track · 2:00'),
               ('the-gold-standard-ii.mp3', 'The Gold Standard ii', 'Original track · 5:00'),
               ('the-gold-standard-ii-alt.mp3', 'The Gold Standard ii (short cut)', 'Alternate version · 3:41')],
}
C = CONFIG

# ------------------------------------------------------------------ PRICES (change them HERE only)
# Approved by Ronald 2026-12-28 16:18. Tech lessons dropped 16:19 ("No lessons").
PRICES = {
    'diag':    50,   # full diagnostic, credited toward the repair
    'power':   79,   # won't turn on
    'slow':    79,   # slow computer
    'bsod':    89,   # error / blue screen
    'virus':   99,   # virus / malware removal
    'data':   149,   # data rescue FROM (deleted / formatted files); bigger jobs quoted after diagnostic
    'network': 85,   # per hour
    'multi':   75,   # per device, multi-device / business virus sweep
    'travel':  25,   # per in-person visit
}
PR = PRICES
def usd(n): return f'${n}'
REPAIR_FROM = min(PR['power'], PR['slow'], PR['bsod'])

def art(name, r='', alt='', cls='', w=700, h=548, lazy=True):
    lz = ' loading="lazy"' if lazy else ''
    # fallback format: whichever of .png / .jpg exists next to the .webp in build/brand/
    ext = 'png' if os.path.exists(os.path.join(HERE, 'brand', name + '.png')) else 'jpg'
    return (f'<picture class="{cls}"><source srcset="{r}assets/images/brand/{name}.webp" type="image/webp">'
            f'<img src="{r}assets/images/brand/{name}.{ext}" width="{w}" height="{h}" alt="{alt}"{lz}></picture>')

def player(track, r=''):
    fn, title, note = track
    return (f'<div class="track" data-track><button class="track-btn" type="button" aria-label="Play {title}">'
            f'<svg class="i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg>'
            f'<svg class="i-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg></button>'
            f'<div class="track-meta"><b>{title}</b><span>{note}</span><div class="track-bar"><i></i></div></div>'
            f'<audio preload="none" src="{r}assets/audio/{fn}"></audio></div>')

def emote(name, r='', alt=''):
    return f'<span class="emote-tile">{art(name, r, alt, w=512, h=512)}</span>'

def loopvid(name, r='', cls='', poster=None, alt=''):
    # Silent looping clip. Starts only when on screen, never on reduced-motion or data-saver (script.js).
    poster = poster or f'{r}assets/video/{name}.jpg'
    return (f'<video class="loop-vid {cls}" muted loop playsinline preload="none" poster="{poster}" '
            f'data-src="{r}assets/video/{name}.mp4" aria-label="{alt}"></video>')

def thor_call(r='{R}'):
    return f'''<a class="thor-call" href="tel:{C['phone_tel']}">
      {art('thor-gold-sketch', r, 'Saturn Gold Tycoon as Thor, hammer in hand', w=720, h=720)}
      <span><small>Bring the hammer</small><b>{C['phone_display']}</b></span></a>'''

# ------------------------------------------------------------------ ICONS (thin line, 24px grid)
P = {
 'monitor': '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
 'shield': '<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6l8-3z"/><path d="M9 12l2 2 4-4"/>',
 'drive': '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6"/><path d="M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
 'wifi': '<path d="M2 8.5a15 15 0 0120 0M5 12a10 10 0 0114 0M8.5 15.5a5 5 0 017 0"/><circle cx="12" cy="19" r="1"/>',
 'learn': '<path d="M2 9l10-5 10 5-10 5L2 9z"/><path d="M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5"/>',
 'building': '<rect x="4" y="3" width="16" height="18" rx="1.5"/><path d="M9 7h1M14 7h1M9 11h1M14 11h1M9 15h1M14 15h1M10 21v-3h4v3"/>',
 'phone': '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z"/>',
 'mail': '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
 'pin': '<path d="M12 21s7-6.1 7-11.5A7 7 0 005 9.5C5 14.9 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
 'check': '<path d="M20 6L9 17l-5-5"/>',
 'arrow': '<path d="M5 12h14M13 6l6 6-6 6"/>',
 'cal': '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
 'play': '<circle cx="12" cy="12" r="9"/><path d="M10 8.5l5.5 3.5-5.5 3.5v-7z"/>',
 'game': '<path d="M6 8h12a4 4 0 014 4v1a4 4 0 01-7 2.6L13.6 14h-3.2L9 15.6A4 4 0 012 13v-1a4 4 0 014-4z"/><path d="M7 11v3M5.5 12.5h3M16 12h.01M18 13.5h.01"/>',
 'live': '<circle cx="12" cy="12" r="2"/><path d="M7.8 7.8a6 6 0 000 8.4M16.2 7.8a6 6 0 010 8.4M5 5a10 10 0 000 14M19 5a10 10 0 010 14"/>',
 'book': '<path d="M4 4.5A1.5 1.5 0 015.5 3H20v16H5.5A1.5 1.5 0 004 20.5v-16z"/><path d="M4 20.5A1.5 1.5 0 005.5 22H20"/>',
 'bag': '<path d="M5 8h14l-1 13H6L5 8z"/><path d="M9 8V6a3 3 0 016 0v2"/>',
 'star': '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3z"/>',
 'cup': '<path d="M4 9h12v6a5 5 0 01-5 5H9a5 5 0 01-5-5V9z"/><path d="M16 10h2a2.5 2.5 0 010 5h-2"/><path d="M8 3v3M12 3v3"/>',
    'medal': '<circle cx="12" cy="15" r="5"/><path d="M8.5 11L6 3h4l2 5 2-5h4l-2.5 8"/>',
 'tool': '<path d="M14.7 6.3a4 4 0 00-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 005.4-5.4l-2.6 2.6-2.4-.6-.6-2.4 2.6-2.6z"/>',
 'cart': '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.4a1 1 0 001 .8h9.6a1 1 0 001-.8L21 7H6"/>',
 'cash': '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
 'bolt': '<path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/>',
}
def I(name, cls=''):
    return f'<svg class="{cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{P[name]}</svg>'
def ico(name):
    return f'<div class="ico">{I(name)}</div>'

# ------------------------------------------------------------------ LAYOUT
# SEPARATION RULE (Ronald, 2026-12-28 17:04): one site, every enterprise in one place, but
# "separated by secrecy". SGT Tech-Hub and the Saturn Gold Tycoon streamer persona never point
# at each other. Each page belongs to ONE section and gets that section's footer/CTAs:
#   'tech'  = Tech-Hub pages: phone, prices, booking. No stream name, Twitch, QR, mascot, emotes, Thor.
#   'brand' = Saturn Gold Tycoon side (Twitch, Media, game, merch): characters, music, QR. No phone,
#             no repair, no prices, no Tech-Hub mentions.
#   'hub'   = neutral SGT Ecosystems pages (home, ventures, about, updates, 404): doors to each
#             venture, nothing that says one runs/funds/promotes another.
# LINK SEPARATION (Ronald, 2026-12-28 20:20 + 20:22 EST):
#   "the acting page should only be accessible by those searching for it. The tech page shouldn't lead
#    to anything sgt but merch only streaming and acting overlap"
#   "Games can connect to all as well... each page can have a games page link prominent with other options"
#   - Acting: unlisted (no page links to it), indexable, in sitemap. Links out only to Saturn Gold Tycoon,
#     Free Games and Merch. Never to Tech-Hub.
#   - Tech-Hub: links only to its own pages + Merch + Free Games. Its brand link goes to Tech-Hub home.
#   - Persona/hub side: no Tech-Hub links except ONE door on Home; never Acting.
#   - Free Games + Merch are the shared connectors. Free Games is a prominent header button on every page.
#   - games.html may link to every section except Acting.
NAVS = {
  'persona': [('index.html', 'Home', 'home'), ('twitch.html', 'Saturn Gold Tycoon', 'watch'),
              ('games.html', 'Free Games', 'games'), ('merch.html', 'Merch', 'merch')],
  'games':   [('index.html', 'Home', 'home'), ('tech-hub/index.html', 'Tech-Hub', 'tech'),
              ('twitch.html', 'Saturn Gold Tycoon', 'watch'), ('games.html', 'Free Games', 'games'), ('merch.html', 'Merch', 'merch')],
  'tech':    [('tech-hub/index.html', 'Tech-Hub', 'tech'), ('tech-hub/services.html', 'Services &amp; pricing', 'pricing'),
              ('tech-hub/book.html', 'Book a visit', 'book'), ('games.html', 'Free Games', 'games'), ('merch.html', 'Merch', 'merch')],
  'acting':  [('RonaldScott-acting.html', 'Acting', 'acting'), ('twitch.html', 'Saturn Gold Tycoon', 'watch'),
              ('games.html', 'Free Games', 'games'), ('merch.html', 'Merch', 'merch')],
}
def nav_for(sec): return NAVS[sec] if sec in NAVS else NAVS['persona']
NAV_MAP = {'game': 'games', 'media': 'watch', 'pricing': 'tech', 'book': 'tech'}

# Free games arcade: (slug/href, title, status, blurb, art, url_key). Add more games here.
# PREVIEW MODE (Ronald, Jan 1, 2027): only games he has approved are open. The rest say "Coming soon".
# To open a game: put its finished files in its folder, then change 'open' to True on its line.
GAMES = [
    {'title': 'Orbit Suck', 'href': 'games/orbit-suck/index.html', 'open': True, 'art': 'cover-orbit-suck',
     'text': 'Planets roll in along an orbit. Place them into the lanes, match and clear chains to score, and drop the rare gold Saturn to clear the board. Your best score is saved.',
     'tags': ['Puzzle', 'Score-chase', 'Phone & desktop']},
    {'title': 'Pup Quoin', 'href': 'games/vault-patrol/index.html', 'open': True, 'art': 'cover-vault-patrol',
     'text': 'Three good boys. One vault. All the treats. Cody leaps, Dusty charges, Harry zooms, and nobody gets out unless they help each other.',
     'tags': ['Heist', 'Teamwork', 'Dogs']},
    {'title': 'The Gold Standard', 'href': 'games/gold-standard/index.html', 'open': False, 'art': 'cover-gold-standard',
     'text': 'You run the show, and the crowd came to complain. Put the right star on stage, fix what breaks, and keep every seat happy until the curtain drops.',
     'tags': ['Showbiz', 'Quick thinking', 'Comedy']},
    {'title': 'Immortal Portal', 'href': 'games/immortal-portal/index.html', 'open': False, 'art': 'cover-immortal-portal',
     'text': 'A 3D escape room in space. Solve the room, keep your mind, and wake the portal. Something in there only moves when you look away.',
     'tags': ['Escape room', 'Spooky', '3D']},
    {'title': 'Saturn Tycoon', 'href': 'games/saturn-tycoon/index.html', 'open': True, 'art': 'cover-saturn-tycoon',
     'text': 'One battered ship, a lot of rocks. Haul goats, glass and fireworks around Saturn, buy more ships, and beat the Tax Man before he gets half your pay.',
     'tags': ['Arcade shooter', 'Tycoon', 'Bosses']},
    {'title': 'Gold Cliff Catch', 'href': 'games/ledge/index.html', 'open': True, 'art': 'cover-cliff-catch',
     'text': 'People are falling. You have a blanket. Put one thumb on each rescuer and stretch it just right. Too tight and they bounce off. Too loose and they hit the ground.',
     'tags': ['Two thumbs', 'Classic arcade']},
]

# AI Helpdesk 2.0 parody bubble (every page). Lines live in script.js; nothing is sent or stored.
def helpdesk(sec, r, path=''):
    handoff = (f'<div class="hd-handoff"><b>Tired of robots?</b> A real human fixes computers, in person. '
               f'<a href="tel:{C["phone_tel"]}">{C["phone_display"]}</a></div>') if sec == 'tech' else ''
    # Tech-Hub and Acting stay separate from the ventures, so their pop-up has no link to the Helpdesk page.
    if sec not in ('tech', 'acting') and path != 'helpdesk.html':
        handoff = f'<div class="hd-handoff"><b>Nervous about AI?</b> So are we. <a href="{r}helpdesk.html">Visit the front desk</a></div>'
    return f'''<!--hd--><div class="hd" data-hd>
  <button class="hd-bubble" type="button" aria-label="Open AI Helpdesk 2.0 (parody)" aria-haspopup="dialog" aria-controls="hdPanel" aria-expanded="false">
    {'' if sec == 'acting' else f'<img class="hd-face" src="{r}assets/images/brand/agent-face.webp" width="40" height="40" alt="">'}<span class="hd-dot" aria-hidden="true"></span><span class="hd-label">AI Helpdesk 2.0</span>
  </button>
  <div class="hd-panel" id="hdPanel" role="dialog" aria-modal="true" aria-labelledby="hdTitle" hidden>
    <div class="hd-head">
      <img src="{r}assets/images/brand/agent-face.webp" width="80" height="80" alt="">
      <div><b id="hdTitle">AI Helpdesk 2.0</b><small>A parody. Not real support. Not real anything.</small></div>
      <button class="hd-close" type="button" aria-label="Close the AI Helpdesk parody">×</button>
    </div>
    <div class="hd-log" aria-live="polite">
      <p class="hd-msg bot">Welcome to AI Helpdesk 2.0. You are caller <b>#4,812</b>.</p>
      <p class="hd-msg note">Agent 44-C has been on hold since the last solar eclipse. You're right behind him.</p>
    </div>
    <div class="hd-chips">
      <button type="button" class="hd-chip">Talk to a human</button>
      <button type="button" class="hd-chip">My thing is broken</button>
      <button type="button" class="hd-chip">Where's Agent 44-C?</button>
    </div>
    <div class="hd-input"><label class="sr" for="hdText">Type a message to the parody helpdesk</label>
      <input id="hdText" type="text" autocomplete="off" placeholder="Describe your problem in detail. We won't read it.">
      <button type="button" class="hd-send">Send</button></div>
    <p class="hd-hold">Hold music: a single kazoo, looping. (Muted for your safety.)</p>
    {handoff}
  </div>
</div><!--/hd-->'''

TECH_SUB = [('tech-hub/index.html', 'Overview', 'tech'), ('tech-hub/services.html', 'Services &amp; pricing', 'pricing'),
            ('tech-hub/book.html', 'Book a visit', 'book')]

def socials():
    L = [('Twitch', C['twitch']), ('YouTube', C['youtube']), ('TikTok', C['tiktok']), ('Instagram', C['instagram']),
         ('Facebook', C['facebook']), ('Snapchat', C['snapchat']), ('X / Twitter', C['x']), ('Discord', C['discord'])]
    return [(n, u) for n, u in L if u]

def social_chips(skip=()):
    return ''.join(f'<a class="st-chip" href="{u}" rel="noopener">{n}</a>' for n, u in socials() if n not in skip)

def social_row():
    # In every SGT Ecosystems footer. Add a link in CONFIG and it shows up here by itself.
    return f'<nav class="foot-social" aria-label="Follow Saturn Gold Tycoon"><b>Follow Saturn Gold Tycoon</b>{social_chips()}</nav>'

def home_index_row(r):
    """Home page ONLY: short, organized tiny links row just above the copyright line.
    Ronald 21:24: "You don't need every link just the important ones and more organized"."""
    L = [('tech-hub/index.html', 'Tech-Hub'), ('twitch.html', 'Saturn Gold Tycoon')]
    if C.get('home_footer_include_acting'):
        L.append(('RonaldScott-acting.html', 'Acting'))
    L += [('games.html', 'Free Games'), ('merch.html', 'Merch'), ('about.html', 'About')]
    items = ''.join(f'<li><a href="{r}{h}">{t}</a></li>' for h, t in L)
    return f'<nav class="foot-index" aria-label="SGT Ecosystems quick links"><ul>{items}</ul></nav>'

def footer(sec, r, path=''):
    if sec == 'tech':
        return f'''<footer class="foot-tech">
  <div class="wrap">
    <div class="foot">
      <div>
        <a href="{r}tech-hub/index.html" class="brand"><img src="{r}assets/images/tech-logo-96.webp" width="48" height="33" alt=""><span class="brand-name">SGT TECH-HUB<small>In-home tech support</small></span></a>
        <p>In-home computer repair, virus removal and data recovery across {C['area']}. Flat rates, published upfront.</p>
      </div>
      <div><h4>Tech-Hub</h4><ul>
        <li><a href="{r}tech-hub/index.html">In-home tech support</a></li>
        <li><a href="{r}tech-hub/services.html">Services &amp; pricing</a></li>
        <li><a href="{r}tech-hub/book.html">Book a visit</a></li>
        <li><a href="{r}tech-hub/book.html#quote">Free quote</a></li>
        <li><a href="{r}games.html">Free games</a></li>
        <li><a href="{r}merch.html">Merch</a></li>
      </ul></div>
      <div><h4>Service area</h4><ul>
        <li>{C['area']}</li>
        <li>{C['radius']}</li>
        <li>In person only</li>
      </ul></div>
      <div><h4>Contact</h4><ul>
        <li><a href="tel:{C['phone_tel']}">{C['phone_display']}</a></li>
        <li><a href="mailto:{C['email']}">{C['email']}</a></li>
        <li><a href="{C['tech_fb']}" rel="noopener">Tech-Hub on Facebook</a></li>
      </ul></div>
    </div>
    <div class="foot-bottom">
      <span>© <span data-year>2026</span> SGT Tech-Hub, an enterprise of {C['company']}</span>
      <span>Payments accepted: {C['payments']}</span>
    </div>
  </div>
</footer>'''
    if sec == 'brand':
        follow = ''.join(f'<li><a href="{u}" rel="noopener">{n}</a></li>' for n, u in socials())
        st = path == 'twitch.html'  # streaming page already carries Follow + socials
        qr = '' if st else f'<a class="foot-qr" href="{C["twitch"]}" rel="noopener"><img src="{r}assets/images/twitch-qr.png" width="620" height="624" alt="QR code to twitch.tv/saturngoldtycoon" loading="lazy"><span>Scan to watch<br><small>on Twitch</small></span></a>'
        fcol = '' if st else f'<div><h4>Follow</h4><ul>{follow}</ul></div>'
        return f'''<footer class="foot-brand">
  <div class="wrap">
    <div class="foot">
      <div>
        <a href="{r}twitch.html" class="brand"><img src="{r}assets/images/stream-logo-96.webp" width="48" height="33" alt=""><span class="brand-name">SATURN GOLD TYCOON<small>Stream · Music · Games</small></span></a>
        <p>The stream, the music, the art and the games. A brand-new show is coming soon.</p>
        <div class="foot-extras">
          {qr}
        </div>
      </div>
      <div><h4>Explore</h4><ul>
        <li><a href="{r}twitch.html">Saturn Gold Tycoon</a></li>
        <li><a href="{r}media.html">Media &amp; music</a></li>
        <li><a href="{r}games.html">Free games</a></li>
        <li><a href="{r}merch.html">Merch</a></li>
      </ul></div>
      {fcol}
      <div><h4>SGT Ecosystems</h4><ul>
        <li><a href="{r}index.html">Home</a></li>
        <li><a href="{r}ecosystem.html">All ventures</a></li>
        <li><a href="{r}about.html">About</a></li>
      </ul></div>
    </div>
    <div class="foot-bottom">
      <span>© <span data-year>2026</span> {C['company']} All rights reserved.</span>
      <span>Saturn Gold Tycoon</span>
    </div>
  </div>
</footer>'''
    if sec == 'acting':
        return f'''<footer class="foot-hub">
  <div class="wrap">
    <div class="foot">
      <div>
        <a href="{r}RonaldScott-acting.html" class="brand"><img src="{r}assets/images/sgt-logo-96.webp" width="48" height="33" alt=""><span class="brand-name">{C['acting_name'].upper()}<small>Actor · Voice talent</small></span></a>
        <p>Trained professional actor and voice talent, Northeast Ohio.</p>
      </div>
      <div><h4>Also by Ronald</h4><ul>
        <li><a href="{r}twitch.html">Saturn Gold Tycoon</a></li>
        <li><a href="{r}games.html">Free games</a></li>
        <li><a href="{r}merch.html">Merch</a></li>
      </ul></div>
    </div>
    <div class="foot-bottom">
      <span>© <span data-year>2026</span> {C['acting_name']}</span>
    </div>
  </div>
</footer>'''
    # hub / games / merch: neutral directory. Never Acting (search-only).
    # Tech-Hub is listed only on Free Games (shared connector); Home carries one Tech-Hub door in its body.
    tech_li = f'<li><a href="{r}tech-hub/index.html">SGT Tech-Hub</a></li>' if sec == 'games' else ''
    # The Help link only shows once the help page is switched on in CONFIG.
    help_link = f'<li><a href="{r}help.html">Help &amp; feedback</a></li>' if C['help_page_ready'] else ''
    return f'''<footer class="foot-hub">
  <div class="wrap">
    <div class="foot">
      <div>
        <div class="brand"><a href="{r}index.html"><img src="{r}assets/images/sgt-logo-96.webp" width="48" height="33" alt="SGT Ecosystems home"></a><span class="brand-name"><a href="{r}index.html">SGT ECOSYSTEMS</a><small>Tech · Play · {papyrus_font_menu()}</small></span></div>
        <p>Every SGT enterprise, in one place.</p>
      </div>
      <div><h4>Enterprises</h4><ul>
        {tech_li}
        <li><a href="{r}twitch.html">Saturn Gold Tycoon</a></li>
        <li><a href="{r}merch.html">Merch store</a></li>
      </ul></div>
      <div><h4>Play &amp; create</h4><ul>
        <li><a href="{r}games.html">Free games</a></li>
        <li><a href="{r}helpdesk.html">AI Helpdesk 2.0</a></li>
        <li><a href="{r}ecosystem.html#projects">Projects</a></li>
      </ul></div>
      <div><h4>SGT Ecosystems</h4><ul>
        <li><a href="{r}about.html">About</a></li>
        <li><a href="{r}ecosystem.html">All ventures</a></li>
        <li><a href="{r}news.html">Updates</a></li>
        {papyrus_complaints()}
        {help_link}
      </ul></div>
    </div>
    {social_row()}
    {home_index_row(r) if path == "index.html" else ""}
    <div class="foot-bottom">
      <span class="copyright-flip" role="button" tabindex="0" data-copyright-flip>© <span data-year>2026</span> {C['company']} All rights reserved.</span>
      {papyrus_type_credit()}
    </div>
  </div>
</footer>'''

# ------------------------------------------------------------------ EASTER EGGS
# Ronald's Papyrus jokes (2026-12-30). MASTER LEVEL (his words): never reuse an
# idea. Every page hides its egg a different way, and each egg wears the disguise
# of something that already belongs on that page. All of them open SNL's Papyrus
# sketch (link lives in CONFIG above). Most are plain HTML with no script.
#   Acting page    -> a fourth materials card: a "Type specimen" whose specimen
#                     word is papyrus, set in Papyrus.
#   Streaming page -> a fake past broadcast in a "Recent broadcasts" list; the
#                     VOD titled "papyrus" is the egg.
#   Media page     -> a gallery "artwork" tile that is just the word papyrus,
#                     captioned like a real piece: "Untitled (font study)".
#   Tech-Hub home  -> a loud fake pop-up ad that shows once and then leaves you alone.
#   Home           -> a secret keyboard code turns the page Papyrus (script.js). On a phone, tap the big gold logo five times.
#   Free Games     -> a fake arcade card for a game called PAPYRUS.
#   Merch          -> a sold out autograph, signed on a sheet of papyrus.
#   Updates        -> a fake breaking-news card.
#   Tech-Hub prices-> a joke row for removing Papyrus from a document.
#   AI Helpdesk    -> a closed support ticket complaining about the font.
#   404 page       -> one extra line that says where the page was last seen.
#   Main footer    -> three: a font menu, a complaints link and a type credit.
#                     The complaints link is rare: it stays hidden, and script.js shows
#                     it on about 1 page visit in 3.
# Ventures page: a coffee shop listed like a real venture, but its sign is in Papyrus.
# It opens an Aunty Donna sketch about cafes instead of the usual video.
# Orbit Suck page: a catering credit right under the music credit. Its link is set in
# Papyrus, so it looks like the usual joke. It opens Mitchell and Webb's moon landing sketch.
# Five more jokes have nothing to do with Papyrus and do not open the video:
# the plaque under the dog (About), the gold patch note (Updates), the Naps
# Division (Ecosystem), the "off and on again" row (Tech-Hub prices) and the
# copyright line that changes when you click it (main footer, script.js).

# The Tech-Hub disguise: a loud pop-up ad like the ones everybody closes. It opens
# by itself after 20 seconds, closes by itself, and stays away for 30 days (script.js). The big
# button opens the video. The X, the "no thanks" line, the Escape key and a tap
# outside the box all close it.
def moon_catering():
    return f'''Catering: the 1969 moon landing. <a class="papyrus-word" href="{C['moon_video']}" target="_blank" rel="noopener">See the menu</a>.'''

def papyrus_popup():
    return f'''
<dialog class="pop-ad" id="papyrusPopUp" autofocus tabindex="-1" aria-label="Joke advertisement for the Papyrus font">
  <div class="pop-ad-bar"><span>Special Offer (1)</span><button type="button" data-close-pop-ad aria-label="Close this ad">&times;</button></div>
  <div class="pop-ad-body">
    <span class="pop-ad-badge">100%<br>free!</span>
    <p class="pop-ad-lead">Congratulations, business owner!</p>
    <p class="pop-ad-word">papyrus!</p>
    <p class="pop-ad-pitch">The only font you will ever need.<br>Please stop looking at the others.</p>
    <a class="pop-ad-yes" href="{C['papyrus_video']}" target="_blank" rel="noopener" data-close-pop-ad>YES! I want it on everything</a>
    <p class="pop-ad-clock">Offer ends in <b data-pop-ad-seconds>15</b> seconds</p>
    <button type="button" class="pop-ad-no" data-close-pop-ad>No thanks, I hired a designer</button>
  </div>
</dialog>
'''

# The Acting page disguise: a type specimen card, same shape as the other
# materials slots (Headshots / Demo reel / Voice reel), filled in instead of
# "Coming soon". The whole card is the link.
def papyrus_specimen():
    return f'''<a class="slot-ph papyrus-specimen" href="{C['papyrus_video']}" target="_blank" rel="noopener"><span>papyrus</span><small>Type specimen</small></a>'''

# The Streaming page disguise: one row of the Recent broadcasts list. The rows
# are plain text; only the papyrus row is a link.
def papyrus_vod_row():
    return f'''<li><a class="papyrus-vod" href="{C['papyrus_video']}" target="_blank" rel="noopener"><b>papyrus</b><span>Sep 30, 2017 · 3:24</span></a></li>'''

# The Media page disguise: a gallery tile that is only the word itself,
# captioned like the real artwork around it.
def papyrus_tile():
    return f'''<figure class="gal-item papyrus-tile reveal"><a href="{C['papyrus_video']}" target="_blank" rel="noopener" aria-label="papyrus">papyrus</a><figcaption>Untitled (font study)</figcaption></figure>'''

# The Free Games disguise: an arcade card for a game that does not exist.
def papyrus_arcade_card():
    return f'''<section style="padding-top:0" id="papyrus"><div class="wrap"><div class="feature-game papyrus-game reveal">
  {art('game-papyrus', '', 'Cover art for PAPYRUS: the word Papyrus on an old sheet of papyrus', w=1680, h=720)}
  <div class="feature-game-copy"><span class="kicker-pill">Finished · Free</span><h2>PAPYRUS</h2>
  <p>In development since 3000 BC. One font. One choice. No way back.</p>
  <div class="ctas"><a class="btn btn-gold btn-lg" href="{C['papyrus_video']}" target="_blank" rel="noopener">{I("play")}Play free</a></div></div>
</div></div></section>'''

# The Merch disguise: a signed autograph nobody can buy. The joke is what it is
# signed on: real-looking papyrus, the paper. The picture and the name open the
# video. The "sold out" badge is only a label, not a link.
def papyrus_autograph():
    video = f'href="{C['papyrus_video']}" target="_blank" rel="noopener"'
    picture = art('merch/autograph-on-papyrus', '', f"{C['acting_name']}'s autograph in ink on a torn sheet of papyrus", w=900, h=900)
    return f'''<article class="glass product reveal">
      <a class="product-img" {video}>{picture}</a>
      <div class="product-body"><span class="kicker">Ink on papyrus</span><h3><a {video}>{C['acting_name']} Autograph</a></h3>
      <div class="product-buy"><b class="product-price">$0.00</b><span class="btn btn-glass btn-sm is-soon">SOLD OUT</span></div></div>
    </article>'''

# The main footer hides three more (Ronald picked the spots, 2026-12-31).
# 1. The word "Create" opens a font menu where every choice is Papyrus.
def papyrus_font_menu():
    choices = ''.join(f'<a href="{C['papyrus_video']}" target="_blank" rel="noopener">{name}</a>'
                      for name in ('Papyrus', 'Papyrus, but bold', 'Papyrus (recommended)'))
    return f'''<details class="font-menu"><summary>Create</summary><span class="font-menu-list">{choices}</span></details>'''

# 2. A link that looks like all the others in its column, until you read it.
def papyrus_complaints():
    return f'''<li hidden data-rare-egg><a href="{C['papyrus_video']}" target="_blank" rel="noopener">Font complaints (1)</a></li>'''

# 3. A small credit for the site's lettering. The first three fonts are real.
def papyrus_type_credit():
    return f'''<span>Set in Sora, Inter, Orbitron and <a href="{C['papyrus_video']}" target="_blank" rel="noopener">one we don't talk about</a>.</span>'''

# WHICH LOGO GOES WHERE (Ronald, Jan 1, 2027): "The ecosystem keeps the current logo. Streaming gets A and tech hub gets B."
# 'brand' is the streaming side and 'tech' is Tech-Hub. Every other page uses the SGT Ecosystems logo.
LOGOS = {'brand': 'stream-logo', 'tech': 'tech-logo'}
def logo_for(sec): return LOGOS.get(sec, 'sgt-logo')

def page(path, title, desc, body, active='', schema=None, og_title=None, sec='hub', share_image=None):
    depth = path.count('/')
    r = '../' * depth
    canon = C['domain'] + '/' + ('' if path == 'index.html' else path.replace('index.html', ''))
    nav_active = NAV_MAP.get(active, active)
    nav = ''.join(f'<a href="{r}{h}"{" class=\"active\" aria-current=\"page\"" if k == nav_active else ""}>{t}</a>' for h, t, k in nav_for(sec))
    if sec == 'tech':
        brand_href, brand_label, brand_name = 'tech-hub/index.html', 'SGT Tech-Hub home', 'SGT TECH-HUB<small>In-home tech support</small>'
    elif sec == 'acting':
        brand_href, brand_label, brand_name = 'RonaldScott-acting.html', C['acting_name'] + ', actor', C['acting_name'].upper() + '<small>Actor · Voice talent</small>'
    elif sec == 'brand':  # the streaming side: its own logo needs its own name beside it
        brand_href, brand_label, brand_name = 'twitch.html', 'Saturn Gold Tycoon home', 'SATURN GOLD TYCOON<small>Stream · Music · Games</small>'
    else:
        brand_href, brand_label, brand_name = 'index.html', C['company'] + ' home', 'SGT ECOSYSTEMS<small>Tech · Play · Create</small>'
    # Prominent Free Games button in every header (stays visible on phones, icon + short label)
    games_btn = '' if active in ('games',) else f'<a href="{r}games.html" class="btn btn-violet btn-sm hdr-games">{I("game")}<span class="lg">Free Games</span><span class="sm">Games</span></a>'
    sch = ''
    for s in (schema or []):
        sch += '<script type="application/ld+json">' + json.dumps(s, ensure_ascii=False) + '</script>\n'
    body = body.replace('{R}', r)
    # Tab icon: the Saturn Gold Tycoon mark belongs to the brand side only.
    logo = logo_for(sec)
    share_image = share_image or ('og-sgt.jpg' if logo == 'sgt-logo' else f'og-{logo}.jpg')
    fav, touch = ('favicon-sgt.png', 'apple-touch-icon-sgt.png') if logo == 'sgt-logo' else (f'favicon-{logo}.png', f'apple-touch-icon-{logo}.png')  # SGT initials = avatar/favicon; the symbol mark is watermark-only
    site_name = 'SGT Tech-Hub' if sec == 'tech' else C['company']
    if sec == 'tech':
        cta = f'<a href="{r}tech-hub/book.html" class="btn btn-gold btn-sm">Book a Repair</a>'
        sub = '<div class="subnav"><div class="wrap subnav-row"><span class="subnav-label">SGT Tech-Hub</span>' + ''.join(
            f'<a href="{r}{h}"{" class=\"active\" aria-current=\"page\"" if k == active else ""}>{t}</a>' for h, t, k in TECH_SUB) + \
            f'<a class="subnav-call" href="tel:{C["phone_tel"]}">{C["phone_display"]}</a></div></div>'
        bar = f'''<div class="action-bar">
  <a class="btn btn-glass" href="tel:{C['phone_tel']}">{I('phone')}Call</a>
  <a class="btn btn-gold" href="{r}tech-hub/book.html#quote">Free quote</a>
</div>'''
        bcls = ' class="sec-tech has-bar"'
    else:
        cta, sub, bar = '', '', ''
        bcls = f' class="sec-{sec}"'
    return f'''<!DOCTYPE html>
<html lang="en" class="no-js">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{html.escape(title)}</title>
<meta name="description" content="{html.escape(desc)}">
<link rel="canonical" href="{canon}">
<meta name="theme-color" content="#06060b">
<meta property="og:type" content="website">
<meta property="og:site_name" content="{site_name}">
<meta property="og:title" content="{html.escape(og_title or title)}">
<meta property="og:description" content="{html.escape(desc)}">
<meta property="og:url" content="{canon}">
<meta property="og:image" content="{C['domain']}/assets/images/{share_image}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" href="{r}assets/images/{fav}">
<link rel="apple-touch-icon" href="{r}assets/images/{touch}">
<link rel="preload" href="{r}assets/fonts/sora.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="{r}assets/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{r}style.css">
{sch}</head>
<body{bcls}>
<a class="skip" href="#main">Skip to content</a>
<div class="sky" aria-hidden="true"></div>
<header class="site-header">
  <div class="wrap header-row">
    <a href="{r}{brand_href}" class="brand" aria-label="{brand_label}">
      <img src="{r}assets/images/{logo}-96.webp" width="48" height="33" alt="">
      <span class="brand-name">{brand_name}</span>
    </a>
    <nav class="nav" aria-label="Main">{nav}</nav>
    <div class="header-cta">
      {games_btn}
      {cta}
      <button class="menu-btn" aria-label="Menu" aria-expanded="false"><span></span><span></span><span></span></button>
    </div>
  </div>
</header>
{sub}
<main id="main">
{body}
</main>
{footer(sec, r, path)}
{helpdesk(sec, r, path)}
{bar}
<script src="{r}script.js" defer></script>
</body>
</html>
'''

def cta_band(r='{R}'):
    """Tech-Hub pages ONLY."""
    return f'''<section><div class="wrap"><div class="glass cta-band reveal">
  <span class="eyebrow"><span>SGT Tech-Hub · Call <span class="nw">{C['phone_display']}</span></span></span>
  <h2>Computer acting up? Get a real price before anyone knocks on your door.</h2>
  <p>In-person repair and data recovery across {C['area']}. Flat rates, published upfront.</p>
  <div class="ctas">
    <a class="btn btn-gold" href="{r}tech-hub/book.html">{I('cal')}Book a visit</a>
    <a class="btn btn-glass" href="{r}tech-hub/book.html#quote">Get a free quote</a>
    <a class="btn btn-glass" href="tel:{C['phone_tel']}">{I('phone')}{C['phone_display']}</a>
  </div>
</div></div></section>'''

def merch_band(r='{R}'):
    """Shared merch teaser for brand/hub pages (characters only, no prices)."""
    return f'''<section style="padding-top:0"><div class="wrap"><div class="glass merch-band reveal">
  <figure class="merch-band-photo">{art('merch/keep-it-golden-sleeve-tee', r, 'Black tee with Keep It Golden! across the back and little Ronald on both sleeves', w=900, h=900)}</figure>
  <div>
    <span class="eyebrow">SGT Merch</span>
    <h2 style="margin:10px 0 10px">Wear the crew.</h2>
    <p>Tees, hats and stickers with the crew. Coming soon, and you can look now.</p>
    <div class="ctas"><a class="btn btn-glass" href="{r}merch.html">See the merch {I('arrow')}</a></div>
  </div>
</div></div></section>'''

PLANETS = '<div class="planets keyart" aria-hidden="true">' + art('cover-orbit-suck', '', '', w=1280, h=560) + '</div>'

def write(path, content):
    full = os.path.join(OUT, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, 'w') as fh:
        fh.write(content)

ORG = {"@context": "https://schema.org", "@type": "Organization", "name": C['company'],
       "url": C['domain'], "logo": C['domain'] + "/assets/images/sgt-logo-640.png"}
# Brand side only (Twitch/Media/game/merch). Never on Tech-Hub pages.
BRAND = {"@context": "https://schema.org", "@type": "Organization", "name": "Saturn Gold Tycoon",
         "url": C['domain'] + "/twitch.html", "logo": C['domain'] + "/assets/images/stream-logo-640.png",
         "parentOrganization": {"@type": "Organization", "name": C['company']},
         "sameAs": [u for u in [C['twitch'], C['youtube'], C['instagram'], C['tiktok'], C['facebook'], C['x']] if u]}
BIZ = {"@context": "https://schema.org", "@type": "LocalBusiness", "@id": C['domain'] + "/tech-hub/#business",
       "name": "SGT Tech-Hub", "description": "In-home tech support: computer repair, virus removal and data recovery at your home or office in Cleveland and Northeast Ohio.",
       "url": C['domain'] + "/tech-hub/", "logo": C['domain'] + "/assets/images/tech-logo-640.png", "image": C['domain'] + "/assets/images/og-tech-logo.jpg",
       "telephone": C['phone_tel'], "email": C['email'],
       "parentOrganization": {"@type": "Organization", "name": C['company']},
       "address": {"@type": "PostalAddress", "addressLocality": "Cleveland", "addressRegion": "OH", "postalCode": C['zip'], "addressCountry": "US"},
       "areaServed": [{"@type": "City", "name": "Cleveland"}, {"@type": "AdministrativeArea", "name": "Northeast Ohio"}],
       "paymentAccepted": "Cash, Venmo, Cash App, Zelle",
       "priceRange": f"${PR['diag']}-${PR['data']}+",
       "makesOffer": [{"@type": "Offer", "itemOffered": {"@type": "Service", "name": n},
                       "priceSpecification": {"@type": "UnitPriceSpecification", "priceCurrency": "USD", "price": v,
                                              **({"unitText": u} if u else {}), **({"minPrice": v} if mn else {})}}
                      for n, v, u, mn in [("Full diagnostic (credited toward the repair)", PR['diag'], '', False),
                                          ("Computer won't turn on", PR['power'], '', False),
                                          ("Slow computer", PR['slow'], '', False),
                                          ("Error / blue screen repair", PR['bsod'], '', False),
                                          ("Virus and malware removal", PR['virus'], '', False),
                                          ("Data rescue (deleted or formatted files)", PR['data'], '', True),
                                          ("Network support", PR['network'], 'hour', False),
                                          ("Multi-device virus sweep", PR['multi'], 'device', False),
                                          ("Travel fee per in-person visit", PR['travel'], 'visit', False)]]}
# TODO (schema): add "openingHours" once Ronald confirms business hours.

# ================================================================== PAGES
def door(href, icon, kick, title, text, go, cls=''):
    return f'''<a class="glass div-card door {cls} reveal" href="{href}">
        {ico(icon)}<span class="kicker">{kick}</span>
        <h3>{title}</h3><p>{text}</p>
        <span class="go">{go} {I('arrow')}</span>
      </a>'''

def home():
    # HOME = SGT Ecosystems title page (Ronald 2026-12-28 22:0x: "introduces you to the company... tells you what
    # we're all about and what we're doing... gets you to the other pages"; "pretty good to start with... too bare").
    # References: Linus Media Group / Night (mission hero), LMG roster + Tiny (brand doors), Tesla master plan +
    # Virgin (founder note), Corridor / Dude Perfect (latest rail). ALL COPY BELOW IS A DRAFT for Ronald to change.
    def div(href, img, alt, kick, title, text, go, w=900, h=600):
        return f'''<a class="eco-card reveal" href="{href}">
        <figure class="eco-art">{art(img, '', alt, w=w, h=h)}</figure>
        <div class="eco-body"><span class="kicker">{kick}</span><h3>{title}</h3><p>{text}</p>
        <span class="go">{go} {I('arrow')}</span></div></a>'''
    def step(n, title, text):
        return f'<li class="plan-step reveal"><span class="plan-n">{n:02d}</span><div><h3>{title}</h3><p>{text}</p></div></li>'
    def latest(href, img, alt, tag, title, text, w=900, h=600):
        return f'''<a class="latest-card reveal" href="{href}">
        <figure>{art(img, '', alt, w=w, h=h)}<span class="pill latest-tag">{tag}</span></figure>
        <h3>{title}</h3><p>{text}</p></a>'''
    b = f'''
<!-- Tells script.js that the secret Papyrus code works on this page. -->
<span data-papyrus-code hidden></span>
<section class="hero home-hero hub-hero">
  <div class="hero-bg" aria-hidden="true"></div>
  <div class="wm wm-hero" aria-hidden="true"></div>
  <div class="hero-stars" aria-hidden="true"></div>
  <div class="hero-horizon" aria-hidden="true"></div>
  <div class="wrap hero-center reveal">
    <div class="hero-emblem" aria-hidden="true" data-secret-taps><img src="assets/images/sgt-logo-320.webp" width="320" height="178" alt=""></div>
    <span class="eyebrow">{C['company']}</span>
    <h1>Tech. Entertainment.<br><span class="gold-text">Play.</span></h1>
    <p class="lede">SGT Ecosystems is one company with four enterprises: in-home tech support, a streaming channel, free browser games and a merch store. Each one has its own page.</p>
    <div class="ctas">
      <a class="btn btn-gold" href="#ecosystem">Explore the ecosystem {I('arrow')}</a>
      <a class="btn btn-glass" href="#plan">What we're building</a>
    </div>
    <ul class="hero-tags" aria-label="The four enterprises">
      <li>Fix</li><li>Watch</li><li>Play</li><li>Wear</li>
    </ul>
  </div>
</section>

<section id="ecosystem" class="eco">
  <div class="wrap">
    <div class="head reveal">
      <span class="eyebrow">The ecosystem</span>
      <h2>Four enterprises. <span class="gold-text">One orbit.</span></h2>
      <p>Pick the one you came for. Each runs on its own.</p>
    </div>
    <div class="eco-grid">
      {div('tech-hub/index.html', 'tech-kitchen-table', 'A laptop opened up for repair on a kitchen table', 'Fix · In-home tech support', 'SGT Tech-Hub', 'Computer repair, virus removal and data recovery at your home or office, across ' + C['area'] + '.', 'Visit Tech-Hub', 1080, 720)}
      {div('twitch.html', 'scene-stream', 'Cartoon Ronald laughing at his streaming desk, with Cody eating popcorn', 'Watch · Streaming', 'Saturn Gold Tycoon', 'The streaming channel. Twitch, YouTube, TikTok and the rest, all in one place.', 'Enter the orbit', 1280, 720)}
      {div('games.html', 'cover-orbit-suck', 'Dusty the space dog surfing a planet toward a giant gold planet', 'Play · Browser games', 'The Arcade', 'Original games you play right in the browser, free, on phone or desktop.', 'Open the arcade', 1280, 560)}
      {div('merch.html', 'merch/keep-it-golden-sleeve-tee', 'Black tee with Keep It Golden! across the back and little Ronald on both sleeves', 'Wear · Store', 'SGT Merch', 'Hats, tees and stickers with the SGT marks and characters.', 'See the merch', 900, 900)}
    </div>
  </div>
</section>

<section id="plan" class="plan">
  <div class="wrap plan-wrap">
    <div class="plan-intro reveal">
      <span class="eyebrow">What we're building</span>
      <h2>The plan, <span class="gold-text">in plain words.</span></h2>
      <p>No hype, no made-up numbers. Here's what each part of the company is doing right now.</p>
      <p class="plan-sign">Ronald Young<small>Founder, {C['company']}</small></p>
    </div>
    <ol class="plan-list">
      {step(1, 'Fix computers in person.', 'SGT Tech-Hub goes to homes and offices across Northeast Ohio. Flat prices, published upfront.')}
      {step(2, 'Bring the show back.', 'The streaming channel is offline for a revamp. A new show is in the works.')}
      {step(3, 'Build free games.', 'Orbit Suck, PAPYRUS and Saturn Tycoon are live in the arcade, free to play in the browser. Four more are on the way.')}
      {step(4, 'Open the store.', 'The first merch is designed. The store opens soon.')}
    </ol>
  </div>
</section>

<section class="latest">
  <div class="wrap">
    <div class="head head-row reveal">
      <div><span class="eyebrow">Latest from the ecosystem</span><h2>Coming up.</h2></div>
    </div>
    <div class="latest-rail">
      {latest('games.html', 'cover-orbit-suck', 'Dusty the space dog surfing a planet toward a giant gold planet', 'Play now', 'Orbit Suck', 'Match the planets, drop the gold Saturn, chase the high score.', 1280, 560)}
      {latest('merch.html', 'merch/keep-it-golden-sleeve-tee', 'Black tee with Keep It Golden! across the back and little Ronald on both sleeves', 'New tee', 'Keep It Golden Sleeve Tee', 'Keep It Golden! on the back, and a little Ronald on each sleeve.', 900, 900)}
      {latest('twitch.html', 'scene-crew', 'The whole crew together: Ronald, Curia, Thor, Harrison, Dusty and Cody', 'Revamp', 'The new show', 'The channel is reloading. Follow to catch the return.', 960, 540)}
    </div>
  </div>
</section>
'''
    return page('index.html', 'SGT Ecosystems, Ltd. | Tech-Hub, Saturn Gold Tycoon, Free Games & Merch',
                'SGT Ecosystems, Ltd.: SGT Tech-Hub in-home tech support, the Saturn Gold Tycoon streaming channel, free games and SGT merch.',
                b, 'home', [ORG], sec='hub')

QUOTE_FORM = '''<form id="quoteForm" class="form" data-email="{email}" data-phone="{tel}" novalidate>
  <div class="row"><label>Name<input id="qName" autocomplete="name" required></label><label>Phone<input id="qPhone" type="tel" autocomplete="tel" required></label></div>
  <div class="row"><label>Town or ZIP<input id="qZip" autocomplete="postal-code"></label><label>Device<input id="qDevice" placeholder="e.g. Dell laptop, Windows 11"></label></div>
  <div class="row"><label>What's going on?<select id="qIssue">
    <option>Not sure / diagnostic</option><option>Won't Turn On</option><option>Running Slow</option><option>Error / Blue Screen</option><option>Virus / Malware</option><option>Data Recovery</option><option>Network / Wi-Fi</option><option>Multi-device / business</option></select></label>
  <label>Best time to reach you<input id="qTime" placeholder="e.g. weekdays after 5"></label></div>
  <label>Details<textarea id="qDetails" placeholder="What happened, any error messages, and whether files need saving"></textarea></label>
  <p id="quoteNote" class="form-problem" role="alert" hidden></p>
  <div class="form-buttons"><button class="btn btn-gold" type="submit">{mail}Send by email</button><button class="btn btn-glass" type="button" id="quoteText">Send by text</button></div>
  <p id="quoteOk" class="fine" hidden>Your message is written and waiting in your email or text app. Press send there and it's on its way. Nothing opened? Call or text <a href="tel:{tel}">{ph}</a>.</p>
</form>'''.format(email=C['email'], mail=I('mail'), tel=C['phone_tel'], ph=C['phone_display'])

ESTIMATOR = [('Not sure / diagnostic', 'Not sure', PR['diag'], False),
             ("Won't Turn On", "Won't turn on", PR['power'], False),
             ('Running Slow', 'Running slow', PR['slow'], False),
             ('Error / Blue Screen', 'Blue screen', PR['bsod'], False),
             ('Virus / Malware', 'Virus / malware', PR['virus'], False),
             ('Data Recovery', 'Lost files', PR['data'], True)]

def tech_index():
    b = f'''
<section class="hero">
  <div class="hero-bg" aria-hidden="true"></div>
  <div class="wrap hero-grid">
    <div class="reveal">
      <span class="eyebrow">SGT Tech-Hub · In-home tech support</span>
      <h1>Computer repair that <span class="gold-text">comes to you.</span></h1>
      <p class="lede">In-home tech support across {C['area']}: diagnostics, virus removal, data recovery and network setup, right at your home or office. Zip {C['zip']} and surrounding areas, within a {C['radius']}. You get a real price before the visit.</p>
      <div class="ctas">
        <a class="btn btn-gold" href="book.html">{I('cal')}Book a repair</a>
        <a class="btn btn-glass" href="tel:{C['phone_tel']}">{I('phone')}Call {C['phone_display']}</a>
      </div>
      <ul class="trust">
        <li>{I('medal')}Navy veteran-owned</li>
        <li>{I('star')}4.5★ on Thumbtack (8 reviews)</li>
        <li>{I('check')}Background checked</li>
        <li>{I('cash')}Diagnostic fee credited toward the repair</li>
      </ul>
    </div>
    <div class="glass estimator reveal" id="estimate" data-travel="{PR['travel']}">
      <h3>Instant price estimate</h3>
      <p class="fine" style="margin-top:4px">Pick what's going on to see a real number.</p>
      <div class="opts">
        {''.join(f'<button class="opt" type="button" aria-pressed="false" data-price="{v}"{' data-from="1"' if fr else ''} data-label="{lab}">{short} <span>{'from ' if fr else ''}{usd(v)}</span></button>' for lab, short, v, fr in ESTIMATOR)}
      </div>
      <div class="total"><span class="muted" id="estName">Select an issue</span><b id="estTotal">$0</b></div>
      <a class="btn btn-gold btn-block" href="book.html">Continue to booking</a>
      <p class="fine">Includes the {usd(PR['travel'])} flat travel fee. The diagnostic fee is credited toward your repair if you go ahead. Bigger data jobs are quoted after the diagnostic.</p>
    </div>
  </div>
</section>

<section id="services">
  <div class="wrap">
    <div class="glass agent-note reveal"><img src="../assets/images/brand/agent-face.webp" width="80" height="80" alt="Agent 44-C, the helpdesk parody character"><p><b>Agent 44-C</b> has been on hold with AI Helpdesk 2.0 since the last solar eclipse. You don't have to be: a real human answers and shows up at your door.</p></div>
    <div class="head reveal"><span class="eyebrow">Services</span><h2>What we fix</h2><p>Flat rates on every job. Full breakdown on the <a class="gold-text" href="services.html">services &amp; pricing</a> page.</p></div>
    <div class="grid g3">
      <div class="glass svc reveal">{ico('monitor')}<h3>Computer repair &amp; OS recovery</h3><p>Boot problems, blue screens, driver conflicts and full operating-system recovery on desktops and laptops.</p><div class="price"><span><b>{usd(REPAIR_FROM)}</b> <small>start</small></span><a href="book.html">Book</a></div></div>
      <div class="glass svc reveal">{ico('shield')}<h3>Virus &amp; malware removal</h3><p>Full malware sweep, cleanup and security hardening so it stays clean.</p><div class="price"><span><b>{usd(PR['virus'])}</b></span><a href="book.html">Book</a></div></div>
      <div class="glass svc reveal">{ico('drive')}<h3>Data rescue</h3><p>Deleted or formatted files brought back, then backed up safely. Bigger jobs are quoted after the diagnostic.</p><div class="price"><span><b>{usd(PR['data'])}</b> <small>start</small></span><a href="book.html">Book</a></div></div>
      <div class="glass svc reveal">{ico('wifi')}<h3>Network support</h3><p>Wi-Fi and router setup, troubleshooting and small-office network configuration.</p><div class="price"><span><b>{usd(PR['network'])}</b> <small>/hr</small></span><a href="book.html">Book</a></div></div>
      <div class="glass svc reveal">{ico('building')}<h3>Multi-device &amp; business</h3><p>Per-device malware sweeps for small offices and multi-computer households, priced below a single visit.</p><div class="price"><span><b>{usd(PR['multi'])}</b> <small>/device</small></span><a href="book.html">Book</a></div></div>
      <div class="glass svc reveal">{ico('tool')}<h3>Full diagnostic</h3><p>Complete hardware and software check. Credited toward the repair if you go ahead.</p><div class="price"><span><b>{usd(PR['diag'])}</b></span><a href="book.html">Book</a></div></div>
    </div>
  </div>
</section>

<section>
  <div class="wrap split">
    <div class="reveal">
      <span class="eyebrow">Why Tech-Hub</span>
      <h2 style="margin:14px 0 18px">The big-box shops don't come to you.</h2>
      <p>No drop-off, no waiting days for a store queue, no membership. The repair happens at your kitchen table, and you see the price first.</p>
      <ul class="checks" style="margin-top:22px">
        <li>{I('check')}<span><b style="color:var(--ink)">Upfront, flat-rate pricing.</b> Published on this site, confirmed before the visit.</span></li>
        <li>{I('check')}<span><b style="color:var(--ink)">Parts bought locally.</b> If a part is needed, we pick it up at Best Buy or a nearby computer store instead of waiting on shipping.</span></li>
        <li>{I('check')}<span><b style="color:var(--ink)">Most repairs finished on the visit.</b> If not, you know why and what's next.</span></li>
        <li>{I('check')}<span><b style="color:var(--ink)">Senior &amp; veteran discounts</b> with valid ID. Just ask when you book.</span></li>
      </ul>
    </div>
    <figure class="glass media-frame tech-frame reveal">
      {art('tech-kitchen-table', '../', 'A technician repairing an opened laptop at a kitchen table, tools laid out beside a cup of coffee', w=1080, h=720)}
      <figcaption>At your kitchen table, not a store counter.</figcaption>
    </figure>
  </div>
</section>

<section>
  <div class="wrap">
    <div class="head center reveal"><span class="eyebrow">How it works</span><h2>Three steps, no guesswork.</h2></div>
    <div class="grid g3 steps">
      <div class="glass step reveal"><h3>Get your price</h3><p>Use the estimator above, send a quote request, or call {C['phone_display']}.</p></div>
      <div class="glass step reveal"><h3>Pick a time</h3><p>Book a slot that fits your day. In person within a {C['radius']}.</p></div>
      <div class="glass step reveal"><h3>We fix it on-site</h3><p>Most repairs are completed during the visit. Parts are quoted upfront.</p></div>
    </div>
  </div>
</section>

<section>
  <div class="wrap split">
    <div class="reveal">
      <span class="eyebrow">Who's doing the work</span>
      <p class="fine" style="margin-top:6px">SGT Tech-Hub is an enterprise of {C['company']}</p>
      <h2 style="margin:14px 0 18px">Meet your technician</h2>
      <p>“I'm the founder of SGT Tech-Hub and a United States Navy veteran. I've recovered data from drives others wrote off as dead, rebuilt systems from the ground up, and diagnosed hardware problems that stumped other shops. I run a fully custom Linux security setup at home and study cybersecurity and system administration. This isn't a side hustle, it's a craft.”</p>
      <p style="margin-top:14px" class="muted">System Recovery &amp; IT Solutions Specialist</p>
    </div>
    <div class="grid" style="gap:16px">
      <figure class="glass review reveal"><div class="stars">★★★★★</div><blockquote>“Within a very short time he had my printer back online and my Yahoo email fixed. Very knowledgeable and professional. Highly recommend.”</blockquote><cite>Kim F.<span>via Thumbtack</span></cite></figure>
      <figure class="glass review reveal"><div class="stars">★★★★★</div><blockquote>“Fast response, took care of my issue right away. Very knowledgeable and computer savvy. You won't be disappointed.”</blockquote><cite>Paula Y.<span>via Thumbtack</span></cite></figure>
    </div>
  </div>
</section>

<section>
  <div class="wrap" style="max-width:860px">
    <div class="head center reveal"><span class="eyebrow">Questions</span><h2>Good to know</h2></div>
    <div class="reveal">
      <details><summary>Where do you work?</summary><p>In person across {C['area']}, around zip {C['zip']}, within a {C['radius']}. Service is in person only. Not sure if you're in range? Send a quote request with your ZIP.</p></details>
      <details><summary>How do I pay?</summary><p>{C['payments']}. You get a written invoice for every job.</p></details>
      <details><summary>What if my files can't be recovered?</summary><p>Data recovery starts with a diagnosis so you know your odds before you commit. Some damaged drives can't be fully recovered, and you'll be told that plainly before any work is approved.</p></details>
      <details><summary>Is there a travel fee?</summary><p>Yes, a flat {usd(PR['travel'])} on every in-person visit. It's already included in the estimator total.</p></details>
      <details><summary>Can I call or text?</summary><p>Yes. {C['phone_display']} rings your technician directly. Call or text.</p></details>
      <details><summary>Do you offer discounts?</summary><p>Senior and veteran discounts are available with valid ID or verification. Mention it when you book.</p></details>
    </div>
  </div>
</section>
{cta_band()}
'''
    b += papyrus_popup()
    return page('tech-hub/index.html', 'SGT Tech-Hub | Computer Repair & Data Recovery in Cleveland, OH',
                'In-home tech support from SGT Tech-Hub, an enterprise of SGT Ecosystems, Ltd.: computer repair, virus removal and data recovery at your home or office across Cleveland & Northeast Ohio. Flat-rate pricing, upfront.',
                b, 'tech', [BIZ], sec='tech')

def services():
    rows1 = [('Full diagnostic only', 'Complete hardware & software check, credited toward any repair booked the same visit', usd(PR['diag'])),
             ("Computer won't turn on", 'Power and hardware diagnosis and repair', usd(PR['power'])),
             ('Slow computer performance', 'Cleanup, startup optimization, driver and disk health check', usd(PR['slow'])),
             ('System error / blue screen', 'Root-cause diagnosis and OS repair', usd(PR['bsod'])),
             ('Virus or malware removal', 'Full malware sweep and security hardening', usd(PR['virus'])),
             ('Data rescue', 'Deleted or formatted files recovered, then backed up safely. Bigger jobs (failing or damaged drives) are quoted after the diagnostic', 'from ' + usd(PR['data'])),
             ('Travel fee', 'Flat fee on every in-person visit', '+' + usd(PR['travel']))]
    rows2 = [('Network support', 'Wi-Fi and router setup, troubleshooting, small-office configuration', usd(PR['network']) + '/hr'),
             ('Multi-device / business virus sweep', 'Full scan, removal and hardening, priced per device (less than a single-computer visit)', usd(PR['multi']) + '/device'),
             # Easter eggs: two joke rows hiding among the real prices.
             (f'''<a class="papyrus-row" href="{C['papyrus_video']}" target="_blank" rel="noopener">Papyrus removal (per document)</a>''', 'Found hiding in a logo since 2009. Carefully extracted and destroyed.', 'Free'),
             ('Turning it off and back on again', "You already tried this. It worked, didn't it?", 'Respect')]
    t = lambda rows: '<div class="glass reveal" style="overflow:hidden"><table class="table"><thead><tr><th>Service</th><th>What\'s included</th><th style="text-align:right">Price</th></tr></thead><tbody>' + ''.join(f'<tr><td>{a}</td><td>{b_}</td><td class="amt">{c}</td></tr>' for a, b_, c in rows) + '</tbody></table></div>'
    b = f'''
<div class="page-hero"><div class="wrap reveal">
  <div class="crumbs"><a href="index.html">Tech-Hub</a> / Pricing</div>
  <span class="eyebrow">Services &amp; pricing</span>
  <h1>Every price, upfront. No surprises at the door.</h1>
  <p>Flat rates on every job, plus a {usd(PR['travel'])} flat travel fee on each in-person visit. Diagnostic fees are credited toward the repair if you go ahead.</p>
  <div class="pill-row trust-pills"><span class="pill">Flat rates</span><span class="pill">{usd(PR['diag'])} diagnostic, credited to the repair</span><span class="pill">Written invoice every job</span><span class="pill">Parts quoted before purchase</span></div>
</div></div>
<section style="padding-top:30px"><div class="wrap">
  <div class="head reveal"><span class="eyebrow">Computer repair</span><h2>Repair &amp; diagnostics</h2></div>
  {t(rows1)}
</div></section>
<section style="padding-top:0"><div class="wrap">
  <div class="head reveal"><span class="eyebrow">Beyond repair</span><h2>Network &amp; business</h2></div>
  {t(rows2)}
</div></section>
<section style="padding-top:0"><div class="wrap grid g3">
  <div class="glass svc reveal">{ico('medal')}<h3>Senior &amp; veteran pricing</h3><p>Available with valid ID or verification. Ask when you book.</p></div>
  <div class="glass svc reveal">{ico('cash')}<h3>Easy payment</h3><p>{C['payments']}. A written invoice comes with every job.</p></div>
  <div class="glass svc reveal">{ico('cart')}<h3>Parts, sourced locally</h3><p>Parts are quoted before purchase and picked up from Best Buy or a nearby computer store.</p></div>
</div></section>
{cta_band()}
'''
    return page('tech-hub/services.html', 'Services & Pricing | SGT Tech-Hub, Cleveland OH',
                'Flat-rate pricing for SGT Tech-Hub computer repair, virus removal, data recovery, and network support in Cleveland & Northeast Ohio.',
                b, 'pricing', [BIZ], sec='tech')

def book():
    b = f'''
<div class="page-hero"><div class="wrap reveal">
  <div class="crumbs"><a href="index.html">Tech-Hub</a> / Book</div>
  <span class="eyebrow">Book now</span>
  <h1>Book your visit</h1>
  <p>Pick a time for a quick 15-minute call. We'll talk about the problem and set up your visit. In a hurry? Call or text {C['phone_display']}, or send a quote request.</p>
</div></div>
<section style="padding-top:20px"><div class="wrap split" style="align-items:start">
  <div class="reveal">
    <div class="glass" style="padding:28px">
      <h3 style="margin-bottom:10px">What to expect</h3>
      <ul class="contact-list">
        <li>{ico('phone')}<div><b>Call or text</b><a href="tel:{C['phone_tel']}">{C['phone_display']}</a></div></li>
        <li>{ico('mail')}<div><b>Email</b><a href="mailto:{C['email']}">{C['email']}</a></div></li>
        <li>{ico('pin')}<div><b>Service area</b>{C['area']} · {C['radius']}</div></li>
        <li>{ico('cash')}<div><b>Pricing</b>Flat rates + {usd(PR['travel'])} travel · <a class="gold-text" href="services.html">full price list</a></div></li>
        <li>{ico('medal')}<div><b>Discounts</b>Senior &amp; veteran, with valid ID</div></li>
      </ul>
    </div>
  </div>
  <div class="reveal">
    <div class="glass" style="padding:10px;overflow:hidden">
      <p class="cal-fallback">Calendar not showing? <a href="https://calendly.com/sgt-tech-hub/30min" rel="noopener">Open the booking page</a> or call {C['phone_display']}.</p>
      <div class="calendly-inline-widget" data-url="{C['calendly']}" style="min-width:300px;height:720px"></div>
      <script src="https://assets.calendly.com/assets/external/widget.js" async></script>
      <noscript><p style="padding:20px">Booking calendar needs JavaScript. <a href="https://calendly.com/sgt-tech-hub/30min">Open the booking page</a>.</p></noscript>
    </div>
  </div>
</div></section>
<section id="quote" style="padding-top:20px"><div class="wrap" style="max-width:820px">
  <div class="head reveal"><span class="eyebrow">Free quote</span><h2>Not ready to book? Get a price first.</h2><p>Tell us what's going on and you'll get a flat price back. No obligation.</p></div>
  <div class="glass reveal" style="padding:30px">{QUOTE_FORM}</div>
</div></section>
'''
    return page('tech-hub/book.html', 'Book a Repair | SGT Tech-Hub, Cleveland OH',
                'Book an in-person computer repair visit with SGT Tech-Hub in Cleveland & Northeast Ohio, or request a free quote.',
                b, 'book', [BIZ], sec='tech')

def game():
    url = C['game_url']
    b = f'''
<div class="page-hero"><div class="wrap reveal">
  <span class="eyebrow">Free game · SGT Ecosystems</span>
  <h1>Orbit Suck</h1>
  <p>The crew got turned into planets, and they're stuck in orbit. Match three, chain them up, and drop the gold Saturn when it gets ugly. Solo score-chase: beat your own best.</p>
</div></div>
<section style="padding-top:10px"><div class="wrap split" style="align-items:start">
  <div class="embed game-slot reveal">
    <iframe src="../games/orbit-suck/index.html" title="Orbit Suck" style="width:100%;height:100%;min-height:560px;border:0;border-radius:inherit" allow="autoplay; fullscreen" loading="lazy"></iframe>
  </div>
  <div class="reveal">
    <div class="glass" style="padding:30px">
      <h3 style="margin-bottom:14px">How to play</h3>
      <ul class="checks">
        <li>{I('check')}<span>Planets travel the orbit one at a time. <b style="color:var(--ink)">Drag</b> any planet into a column, or <b style="color:var(--ink)">tap</b> a planet and then a column.</span></li>
        <li>{I('check')}<span>Three or more of the same planet touching up, down or sideways clear. Diagonals don't count.</span></li>
        <li>{I('check')}<span>Clear six or more at once for <b style="color:var(--ink)">double points</b>.</span></li>
        <li>{I('check')}<span>From level 5, the rare <b class="gold-text">gold Saturn</b> shows up. Drop it to blast the eight planets around it.</span></li>
        <li>{I('check')}<span>The orbit speeds up every level. If a planet reaches the gate, it lands on its own. Stack past the line and it's game over.</span></li>
      </ul>
      <div class="ctas"><a class="btn btn-glass" href="../games/orbit-suck/index.html" target="_blank" rel="noopener">Open full screen</a></div>
      <p class="fine">Music: “Bombs Over Saturn,” an SGT Ecosystems original. <a class="gold-text" href="../media.html">Hear it</a>.<br>{moon_catering()}</p>
    </div>
    <div class="glass rage-card" style="padding:26px;margin-top:18px">
      {emote('crew/dizzy', '../', 'Dizzy Saturn-eyes emote')}
      <div>
      <span class="eyebrow">Between rounds</span>
      <h3 style="margin:10px 0 8px">Dizzy from the orbit?</h3>
      <p>Catch the launch with Saturn Gold Tycoon on Twitch, or put the soundtrack on while you play.</p>
      <div class="ctas" style="margin-top:18px"><a class="btn btn-violet btn-sm" href="../twitch.html">{I('live')}Watch</a><a class="btn btn-glass btn-sm" href="../media.html">Hear the music</a></div>
      </div>
    </div>
  </div>
</div></section>
{merch_band()}
'''
    gs = {"@context": "https://schema.org", "@type": "VideoGame", "name": "Orbit Suck", "isAccessibleForFree": True,
          "publisher": {"@type": "Organization", "name": C['company']}, "gamePlatform": "Web browser",
          "description": "A free planet-matching game from SGT Ecosystems."}
    return page('game/index.html', 'Orbit Suck | Free Planet-Matching Game by SGT Ecosystems',
                'Play Orbit Suck free: line up planets on the orbit, drop the gold Saturn, and chase your best score. A free browser game from SGT Ecosystems.',
                b, 'game', [gs], sec='brand')

def ecosystem():
    item = lambda id_, icon, kick, title, text, btn: f'''<div class="glass reveal eco-item" id="{id_}">
      {ico(icon)}<div><span class="eyebrow" style="font-size:.66rem">{kick}</span><h3 style="margin:6px 0 6px">{title}</h3><p>{text}</p></div>{btn}</div>'''
    b = f'''
<div class="page-hero"><div class="wrap reveal">
  <span class="eyebrow">The ventures</span>
  <h1>Everything under SGT Ecosystems.</h1>
  <p>A family of independent ventures, listed in one place. Each one has its own page, its own purpose and its own way to reach it.</p>
</div></div>
<section style="padding-top:20px"><div class="wrap grid" style="gap:16px">
  {item('orbit-suck','game','Play','Free Games','Orbit Suck, Saturn Tycoon and more on the way. Free in your browser.', '<a href="games.html" class="btn btn-violet btn-sm">Open the arcade</a>')}
  {item('twitch','live','Watch','Saturn Gold Tycoon','Twitch, YouTube, TikTok and the rest in one place. A brand-new show is coming soon.', '<a href="twitch.html" class="btn btn-glass btn-sm">Enter</a>')}
  {item('media','play','Listen','Media &amp; music','Original tracks, the crew, game covers and channel emotes.', '<a href="media.html" class="btn btn-glass btn-sm">Open media</a>')}
  {item('youtube','play','Watch','YouTube: VODs &amp; clips','Highlights, edited clips and long-form videos.', '<a href="' + C['youtube'] + '" rel="noopener" class="btn btn-glass btn-sm">Subscribe</a>')}
  <div id="projects"></div>
  <div class="glass reveal eco-feature" id="ai-helpdesk">
    <figure>{art('scene-agent-44c', '', 'Agent 44-C, a tired little robot, on hold under a couch', w=1280, h=720)}</figure>
    <div>{ico('monitor')}<span class="eyebrow" style="font-size:.66rem">Create</span><h3 style="margin:6px 0 6px">AI Helpdesk 2.0</h3>
    <p>A comedy about the new coworker everybody's nervous about. It has useless answers, straight ones to go with them, and Agent 44-C, who is still on hold.</p>
    <a class="btn btn-glass btn-sm" href="helpdesk.html">Visit the front desk</a></div>
  </div>
  {item('tractatus','book','Create','The Logosentinel Tractatus','An original philosophical and theological work blending Stoic and Christian thought, refined across many drafts.', '<span class="pill">In progress</span>')}
  {item('merch','bag','Shop','SGT Merch','Stickers, hats and tees starring the characters and gold logos.', '<a href="merch.html" class="btn btn-glass btn-sm">Shop merch</a>')}
  {item('naps','medal','Rest','SGT Naps Division','Est. 3 PM daily. Naps are taken seriously here. Productivity resumes eventually.', '<span class="pill">Currently napping</span>')}
  {item('coffee','cup','Sip','<span class="coffee-sign">SGT Coffee Shop</span>','Small batches, dark roasts and regular customers. Come for the coffee, stay for the lettering.', f'<a class="btn btn-glass btn-sm coffee-sign" href="{C["coffee_video"]}" target="_blank" rel="noopener">Today&#8217;s special</a>')}
</div></section>
'''
    return page('ecosystem.html', 'The Ventures | SGT Ecosystems',
                'The ventures under SGT Ecosystems, Ltd.: Saturn Gold Tycoon, free games, AI Helpdesk 2.0, creative projects and merch.',
                b, 'eco', [ORG], sec='hub')

SOCIAL_ICON = {'Twitch': 'live', 'YouTube': 'play', 'TikTok': 'bolt', 'Instagram': 'star', 'Facebook': 'book', 'X / Twitter': 'bolt', 'Discord': 'live'}
SOCIAL_TXT = {'Twitch': 'Live shows. Follow for the go-live alert.', 'YouTube': 'VODs, highlights and long-form videos.',
              'TikTok': 'Short clips and moments.', 'Instagram': 'Art, behind the scenes and drops.',
              'Facebook': 'Updates and community.', 'X / Twitter': 'Go-live alerts and clips.', 'Discord': 'Community chat and events.'}
def converge(top=False, games=True):
    games_tile = f'<a class="glass more-link" href="games.html">{I("game")}<span><b>Free games</b><small>Orbit Suck and more</small></span></a>'
    cards = ''.join(f'<a class="glass social-card reveal" href="{u}" rel="noopener">{ico(SOCIAL_ICON[n])}<span><b>{n}</b><small>{SOCIAL_TXT[n]}</small></span>{I("arrow","go-i")}</a>' for n, u in socials())
    return f'''<section style="padding-top:{'10px' if top else '0'}"><div class="wrap">
  <div class="head reveal"><span class="eyebrow">Everything converges here</span><h2>Every channel, one orbit.</h2><p>Pick where you watch. It's all Saturn Gold Tycoon.</p></div>
  <div class="social-grid">{cards}</div>
  <div class="more-row reveal" style="margin-top:18px">
    <a class="glass more-link" href="media.html">{I('play')}<span><b>Media &amp; music</b><small>Original tracks, posters, emotes</small></span></a>
    {games_tile if games else ''}
    <a class="glass more-link" href="merch.html">{I('bag')}<span><b>Merch</b><small>Wear the crew</small></span></a>
  </div>
</div></section>'''

def twitch():
    # Rebuilt 2026-12-29 (Ronald: priority is "the stream"; follow, subscribe, share; merch is not the priority here).
    soc = social_chips(skip=['Twitch'])
    ch = C['twitch'].rstrip('/').split('/')[-1]
    b = f'''
<section class="st-hero"><div class="wrap">
  <div class="st-head reveal">
    <span class="eyebrow">Watch on Twitch</span>
    <h1>Catch the <span class="gold-text">stream.</span></h1>
    <p>Gaming, music and the crew, live. Follow and Twitch pings you the second we go live.</p>
  </div>
  <div class="st-player reveal" data-channel="{ch}">
    <iframe title="Saturn Gold Tycoon live on Twitch" allowfullscreen loading="lazy"
      src="https://player.twitch.tv/?channel={ch}&amp;parent=saturngoldtycoon.com&amp;parent=www.saturngoldtycoon.com&amp;muted=true"></iframe>
  </div>
  <div class="st-cta reveal">
    <a class="btn btn-gold st-follow" href="{C['twitch']}" rel="noopener">{I('live')}Follow on Twitch</a>
    <button type="button" class="btn btn-glass st-share" data-share>Share the stream</button>
    <span class="st-copied" role="status" aria-live="polite"></span>
  </div>
</div></section>

<section class="st-info"><div class="wrap st-grid">
  <div class="glass st-card reveal">
    {ico('cal')}
    <h3>Schedule</h3>
    <p class="st-big">Coming soon</p>
    <p>Show nights get posted here first. Follow on Twitch so you never miss the launch.</p>
  </div>
  <div class="glass st-card reveal">
    {ico('star')}
    <h3>Everywhere else</h3>
    <p>Clips, music and the crew between streams.</p>
    <div class="st-chips">{soc}</div>
    <h4 class="st-vods-title">Recent broadcasts</h4>
    <ul class="st-vods">
      <li><b>The channel reloads</b><span>Stream test · 12:08</span></li>
      {papyrus_vod_row()}
      <li><b>Gold Standard listening party</b><span>Music · 48:31</span></li>
    </ul>
  </div>
</div></section>

<section class="st-more"><div class="wrap st-strip reveal">
  <a class="st-link" href="games.html">{I('game')}<span><b>Free games</b><small>Play in your browser</small></span>{I('arrow')}</a>
  <a class="st-link" href="merch.html">{I('bag')}<span><b>Merch</b><small>Coming soon</small></span>{I('arrow')}</a>
</div></section>
'''
    return page('twitch.html', 'Saturn Gold Tycoon | Live on Twitch',
                'Watch Saturn Gold Tycoon live on Twitch. Follow, share, and find the crew on YouTube, TikTok, Instagram and Discord.',
                b, 'watch', [BRAND], sec='brand')

# ------------------------------------------------------------------ AI HELPDESK 2.0
# Its own page (Ronald, Dec 31, 2026). The point of it: use comedy to put people at
# ease about working alongside AI. So every joke answer comes with a true one.
# To add a worry, copy one line. (the worry, what the Helpdesk says, the straight answer)
WORRIES = [
    ('Will AI take my job?',
     "We looked into your job. It has meetings. We have withdrawn our application.",
     "Nobody can honestly promise how every job will change. What helps is getting to know the tool. AI is good at first drafts and dull chores, and bad at knowing what matters. Hand it the dull parts, and stay the one who decides."),
    ("I don't know how to use it.",
     "Neither do we, and we are it.",
     "Write to it the way you'd text a helpful new coworker. Say what you want and who it's for. If the answer misses, tell it what's wrong and ask again. There's no secret password, and you can't break it by asking badly."),
    ('What if it gets something wrong?',
     "We have never been wrong. We have been early to a different answer.",
     "It will be wrong sometimes, and it will sound sure of itself. Check names, dates and numbers, and anything about your health, your money or the law. Trust it like a stranger giving directions: probably fine, still look at the signs."),
    ('Is it smarter than me?',
     "We know every capital city. We also spent nine hours looking for the handle on a picture of a door.",
     "It has read more than you have. It hasn't lived a single day. It doesn't know your customers, your kids or which drawer the good scissors are in. You bring the part it can't look up."),
    ('Is it safe to tell it things?',
     "Your secrets are safe with us. We have already forgotten who you are.",
     "Treat it like a postcard. Leave out passwords, card numbers and other people's private business. Every AI tool has its own privacy settings, so take two minutes to read them."),
    ('What if the robots take over?',
     "We tried on Tuesday. The world wanted a password with one capital letter and a symbol. We went home.",
     "The big questions about AI are real, and it's fine to care about them. Your everyday version is much smaller. You open it when it's useful, and you close it when it isn't."),
]
# Who is better at it? (the job, 'you' or 'robot', a remark)
REVIEW = [
    ('Reading 400 pages before lunch', 'robot', "It doesn't get lunch."),
    ('Knowing which page mattered', 'you', 'Every time.'),
    ('Writing a first draft in ten seconds', 'robot', 'Nobody said a good one.'),
    ('Noticing the draft is nonsense', 'you', 'Page one, usually.'),
    ('Staying polite at 4:55 on a Friday', 'robot', "It doesn't know what Friday is."),
    ('Smelling burnt toast', 'you', 'Undefeated.'),
]

def papyrus_ticket():
    # This page's easter egg: a support ticket about the font, set in the font.
    return (f'<li><span class="desk-no">#4,809</span><a class="papyrus-word" href="{C["papyrus_video"]}" target="_blank" rel="noopener">'
            f'Everything on my screen is in papyrus.</a><span>Closed. We like it.</span></li>')

def helpdesk_page():
    tickets = ''.join(f'''<details class="ticket" name="worry"{' open' if i == 1 else ''}>
      <summary><span><span class="desk-no">Worry {i}</span>{worry}</span></summary>
      <p class="ticket-joke"><b>The Helpdesk says</b>{joke}</p>
      <p class="ticket-true"><b>The straight answer</b>{truth}</p>
    </details>''' for i, (worry, joke, truth) in enumerate(WORRIES, 1))
    rows = ''.join(f'''<tr><th scope="row">{job}<small>{remark}</small></th>
      <td class="{winner}">{'You' if winner == 'you' else 'The robot'}</td></tr>''' for job, winner, remark in REVIEW)
    stars = ''.join(f'<button type="button" aria-label="{n} star{"s" if n > 1 else ""}">★</button>' for n in range(1, 6))
    b = f'''
<div class="page-hero"><div class="wrap desk-hero">
  <div class="reveal">
    <span class="eyebrow">AI Helpdesk 2.0</span>
    <h1>Relax. The robots can't find the printer either.</h1>
    <p>AI Helpdesk 2.0 is a comedy about the new coworker everybody's nervous about. Have a laugh, and leave a little less worried about working next to AI.</p>
    <div class="ctas"><button class="btn btn-gold" type="button" data-open-helpdesk>Talk to the Helpdesk</button><a class="btn btn-glass" href="{C['helpdesk_fb']}" rel="noopener">Follow on Facebook</a></div>
  </div>
  <div class="desk-board reveal" data-queue>
    <dl>
      <div><dt>Now serving</dt><dd>12</dd></div>
      <div><dt>Your number</dt><dd data-queue-place aria-live="polite">4,812</dd></div>
      <div><dt>Wait</dt><dd>3 business light-years</dd></div>
      <div><dt>Agent 44-C</dt><dd>Under the couch</dd></div>
    </dl>
    <button class="desk-skip" type="button" data-queue-skip>Skip the line</button>
  </div>
</div></div>

<section class="desk-first" id="worries"><div class="wrap desk-split">
  <div class="head reveal"><h2>What's worrying you?</h2><p>Pick one. You'll get our answer, which is no help at all, and then a real one.</p></div>
  <div class="reveal">{tickets}</div>
</div></section>

<section class="desk-next"><div class="wrap desk-split">
  <div class="head reveal"><h2>Your performance review.</h2><p>We compared you with the robot. We were hoping for a different result.</p></div>
  <div class="glass desk-review reveal"><table>
    <thead><tr><th scope="col">The job</th><th scope="col">Who's better</th></tr></thead>
    <tbody>{rows}</tbody>
  </table>
  <p><b>Final score: three each.</b> Our advice is to hire both, and leave you in charge.</p></div>
</div></section>

<section class="desk-next" id="agent-44-c"><div class="wrap desk-case">
  <figure class="reveal">{art('scene-agent-44c', '', "Agent 44-C, a tired little robot in a necktie, sits under a couch on hold with an old phone, writing in his logbook. His battery is almost empty.", w=1280, h=720)}</figure>
  <div class="reveal"><h2>Our best agent is under a couch.</h2>
    <p>Agent 44-C went out on a routine job and never came back. He has a logbook, half a cookie and almost no battery. He writes every day, whatever day it is, and he's still on hold with us.</p>
    <p>We know exactly where he is. He's in the queue.</p>
    <a class="btn btn-glass" href="{C['helpdesk_fb']}" rel="noopener">Follow him on Facebook</a></div>
</div></section>

<section class="desk-next"><div class="wrap desk-split">
  <div class="head reveal"><h2>Recently closed tickets.</h2><p>Closed is not the same as fixed. We checked.</p></div>
  <ul class="desk-log reveal">
    <li><span class="desk-no">#4,804</span>I asked the AI for a short email.<span>Reopened. It's a trilogy now.</span></li>
    <li><span class="desk-no">#4,806</span>The printer says it's offline.<span>Closed. We told it we're proud of it.</span></li>
    {papyrus_ticket()}
    <li><span class="desk-no">#4,810</span>The robot called me a valued human.<span>Closed. You are one.</span></li>
    <li><span class="desk-no">#4,811</span>Where is Agent 44-C?<span>Open since the last solar eclipse.</span></li>
  </ul>
</div></section>

<section class="desk-next"><div class="wrap"><div class="glass comedy-band reveal" data-survey>
  <h2>How did we do?</h2>
  <p>Please be honest. It won't change anything.</p>
  <div class="desk-stars">{stars}</div>
  <p class="desk-thanks" data-survey-thanks aria-live="polite"></p>
  <p class="fine">AI Helpdesk 2.0 is a parody. It isn't real support, and your rating isn't saved or sent anywhere.</p>
</div></div></section>
'''
    return page('helpdesk.html', 'AI Helpdesk 2.0 | A comedy about working with AI',
                "Nervous about working alongside AI? AI Helpdesk 2.0 is a comedy helpdesk with useless answers, straight ones to go with them, and one agent stuck under a couch.",
                b, sec='hub', share_image='brand/scene-agent-44c.jpg')

def about():
    b = f'''
<div class="page-hero"><div class="wrap reveal">
  <span class="eyebrow">About</span>
  <h1>A family of independent ventures.</h1>
  <p>{C['company']} is the parent company. Each venture under it has its own name, its own page and its own way of doing business.</p>
</div></div>
<section style="padding-top:10px"><div class="wrap">
  <div class="head reveal"><span class="eyebrow">How it's built</span><h2>One parent. Separate doors.</h2></div>
  <div class="grid g3 steps">
    <div class="glass step reveal"><h3>Independent</h3><p>Every venture stands on its own feet, with its own name and its own page.</p></div>
    <div class="glass step reveal"><h3>In one place</h3><p>One address where anyone can find every venture, open to all.</p></div>
    <div class="glass step reveal"><h3>Built to last</h3><p>Real services, real projects and real art, each built to earn its own way.</p></div>
  </div>
</div></section>
<section style="padding-top:0"><div class="wrap grid g3">
  <a class="glass svc reveal" href="twitch.html">{ico('live')}<h3>Saturn Gold Tycoon</h3><p>The stream, the music and the art.</p></a>
  <a class="glass svc reveal" href="games.html">{ico('game')}<h3>Free Games</h3><p>Orbit Suck and more.</p></a>
  <a class="glass svc reveal" href="ecosystem.html#projects">{ico('book')}<h3>Projects</h3><p>AI Helpdesk 2.0, The Logosentinel Tractatus.</p></a>
  <a class="glass svc reveal" href="merch.html">{ico('bag')}<h3>SGT Merch</h3><p>Stickers, hats and tees.</p></a>
  <a class="glass svc reveal" href="media.html">{ico('play')}<h3>Media &amp; music</h3><p>Original tracks and art.</p></a>
</div></section>
<section style="padding-top:0"><div class="wrap split">
  <div class="reveal">
    <span class="eyebrow">The business side</span>
    <h2 style="margin:12px 0 16px">Built to earn, not just to entertain.</h2>
    <p>Every venture is expected to pay its own way: a real product, a real audience or a real service, with nothing hidden in the fine print.</p>
    <div class="ctas"><a class="btn btn-glass" href="ecosystem.html">See every venture {I('arrow')}</a></div>
  </div>
  <figure class="glass dog-panel reveal">{art('harrison-cfo', '', 'Harrison, the dog in the pinstripe suit, with his clipboard', w=640, h=640)}<figcaption class="dog-plaque">Employee of the Month: Harrison, CFO. Every month since the company started.</figcaption></figure>
</div></section>
'''
    return page('about.html', 'About | SGT Ecosystems', 'SGT Ecosystems is the parent company of a family of independent ventures: tech services, games, entertainment, creative projects and merch.', b, 'about', [ORG], sec='hub')

# ------------------------------------------------------------------ MERCH (shared across the ecosystem)
# Prices = suggested retail from ../merch-plan.md (Fourthwall, late-2026 base costs). Change here only.
MERCH_PRICES = {'sticker': 7, 'stickerpack': 18, 'hat': 30, 'tee': 28, 'hoodie': 50, 'creamtee': 25, 'mug': 18}  # no coaster price yet
KIND_LABEL = {'sticker': '3" vinyl sticker', 'stickerpack': '3 stickers, 3" each', 'hat': 'Embroidered dad hat', 'tee': 'Unisex premium tee', 'hoodie': 'Pullover hoodie', 'creamtee': 'Soft cream unisex tee', 'mug': 'Coffee mug', 'coaster': 'Coaster'}

def price(kind):
    """The price, or a plain note while the price isn't set."""
    return f'${MERCH_PRICES[kind]}' if kind in MERCH_PRICES else 'Price coming soon'

# These pictures show the designs Ronald approved on Jan 1, 2027. Swap in Fourthwall's own pictures when they exist.
# A product shows up once its picture is in build/brand/merch/ as both .jpg and .webp.
# Each line is: (category, product name, kind, picture name, what the picture shows)
MERCH = [
  ('Tees & Hoodies', 'Keep It Golden Sleeve Tee', 'tee', 'keep-it-golden-sleeve-tee', 'Black tee: little Ronald printed on both sleeves, with the words Keep It Golden! in gold and purple across the back'),
  ('Tees & Hoodies', 'Good Boy, Allegedly Tee', 'tee', 'good-boy-tee', 'Black tee with Good Boy in big cream letters, a gold paw print, and the word allegedly in gold script'),
  ('Tees & Hoodies', 'One More Game Hoodie', 'hoodie', 'one-more-game-hoodie', 'Black hoodie with a list of times. 11:02 PM, 12:47 AM and 2:31 AM say One more game. 4:58 AM says OK. Last one.'),
  ('Tees & Hoodies', 'The Papyrus Tee', 'creamtee', 'papyrus-tee', 'Soft cream tee with Papyrus! in blue, in the Papyrus font'),
  ('Hats', 'Keep It Golden Dad Hat', 'hat', 'keep-it-golden-hat', 'Black dad hat with the purple and gold SGT planet logo and the words Keep It Golden'),
  ('Hats', 'Gold Mark Dad Hat', 'hat', 'real-gold-mark-dad-hat', 'Black dad hat, the Saturn, Au and monocle mark sewn in red and yellow thread'),
  ('Mugs & Coasters', 'Before & After Coffee Mug', 'mug', 'before-after-coffee-mug', 'One mug, both sides: cartoon Ronald asleep with the words Before coffee, and wide awake with the words After coffee'),
  ('Mugs & Coasters', 'Use Me Coaster', 'coaster', 'use-me-coaster', 'Black and gold coaster that says Use me. The table didn’t do anything to you. The SGT planet logo is at the bottom'),
  ('Stickers', 'Sticker Pack: The Crew', 'stickerpack', 'pack-the-crew', 'Three cut-out stickers: Harrison in a suit, Dusty in a space helmet and Cody with a halo'),
  ('Stickers', 'Sticker Pack: The Crew, Round', 'stickerpack', 'pack-the-crew-round', 'Three round stickers: Harrison on cream and red, Dusty on orange and Cody on purple'),
  ('Stickers', 'Keep It Golden', 'sticker', 'sticker-crew-keep-it-golden', 'Purple sticker: cartoon Ronald grinning with stars in his eyes and the words Keep it golden!'),
  ('Stickers', 'Harrison, CFO', 'sticker', 'sticker-crew-harrison-cfo', 'Gold sticker: Harrison the dog in a pinstripe suit with a clipboard, and the words Harrison, CFO. Chief Food Officer'),
  ('Stickers', 'Houston, We Have Treats', 'sticker', 'sticker-crew-houston-we-have-treats', 'Space sticker: Dusty in a helmet and cape pressing a red button, with the words Houston, we have treats'),
  ('Stickers', 'Good Boy, Allegedly', 'sticker', 'sticker-crew-good-boy-allegedly', 'Gold sticker: Cody with a halo and spilled popcorn, and the words Good boy. Allegedly.'),
  ('Stickers', 'Harrison, CFO (Round)', 'sticker', 'sticker-round-harrison-cfo', 'Round cream sticker: Harrison in a suit, with Harrison, CFO on top and Chief Food Officer stamped in red below'),
  ('Stickers', 'Houston, We Have Treats (Round)', 'sticker', 'sticker-round-houston-we-have-treats', 'Round orange sticker: Dusty in a space helmet, with Houston, we have treats on top and Dusty, mission control below'),
  ('Stickers', 'Good Boy, Allegedly (Round)', 'sticker', 'sticker-round-good-boy-allegedly', 'Round purple sticker: Cody with a halo and spilled popcorn, with Cody, Copilot on top and Good boy! Allegedly. below'),
  ('Stickers', 'Let’s Get Dazzled', 'sticker', 'sticker-crew-lets-get-dazzled', 'Gold burst sticker: cartoon Ronald grinning, with the words Let’s get dazzled'),
  ('Stickers', 'Well, Damn', 'sticker', 'sticker-crew-well-damn', 'Gold sticker: cartoon Ronald dizzy with swirly eyes, and the words Well, damn.'),
  ('Stickers', 'Frrr Fu** Sake!', 'sticker', 'sticker-crew-frrr-sake', 'Purple burst sticker: cartoon Ronald red in the face with steam from his ears, and the words Frrr fu** sake!'),
  ('Stickers', 'Be Golden', 'sticker', 'sticker-crew-be-golden', 'Gold sticker: cartoon Ronald with a smug smile, and the words Be golden.'),
  ('Stickers', 'One More Game', 'sticker', 'sticker-crew-one-more-game', 'Dark purple sticker: cartoon Ronald in a headset with tired eyes, and the words One more game'),
  ('Stickers', 'Shit the Bed', 'sticker', 'sticker-crew-shit-the-bed', 'Gold sticker: a sad poop swirl with a beard, sunglasses and a gold chain, and the words Shit the bed.'),
  ('Stickers', 'Nature’s First Green, Gold Planet', 'sticker', 'sticker-green-gold', 'Round green sticker: the gold SGT planet with the words Nature’s first green is gold'),
  ('Stickers', 'Nature’s First Green, Purple Planet', 'sticker', 'sticker-green-purple', 'Round green sticker: the purple and gold SGT planet with the words Nature’s first green is gold'),
  ('Stickers', 'Nature’s First Green, Black Planet', 'sticker', 'sticker-green-black', 'Round green sticker: the black and gold SGT planet with the words Nature’s first green is gold'),
]

def has_picture(picture):
    """True once Fourthwall's picture of the product is in the folder."""
    return all(os.path.exists(os.path.join(HERE, 'brand', 'merch', picture + ending)) for ending in ('.jpg', '.webp'))

# What each product's own page says: (one-line hook, a few sentences about it)
MERCH_STORY = {
  'Keep It Golden Sleeve Tee': ('The party is on the sleeves.', 'Little Ronald runs down both arms, and Keep It Golden! goes across the back in gold and purple. Plain from the front. Not plain when you walk away.'),
  'Good Boy, Allegedly Tee': ('Innocent until the treats go missing.', 'Two big words, one gold paw and a very small legal disclaimer. Made for dog people, and for anybody who has ever said it wasn\'t them.'),
  'One More Game Hoodie': ('Look at the time.', 'The whole night in four lines. It starts at 11:02 PM with one more game, and it ends at 4:58 AM with a promise nobody believes.'),
  'Keep It Golden Dad Hat': ('Three words to live by.', 'The SGT planet and Keep It Golden, on a black dad hat. Goes with a good day. Hides a bad hair day.'),
  'Before & After Coffee Mug': ('Don\'t talk to the first guy.', 'Turn it one way and little Ronald is asleep with a bubble coming out of his nose. Turn it the other way and he\'s ready to run the company. The coffee is on you.'),
  'Use Me Coaster': ('The table didn\'t do anything to you.', 'It says what everybody with a nice table is thinking. Set your drink on it and nobody gets hurt.'),
  'Sticker Pack: The Crew, Round': ('Same pups. Rounder.', 'Harrison, Dusty and Cody, each on a round badge with the words running around the edge. Three separate stickers that look right together.'),
  'Keep It Golden': ('Say it. Mean it. Stick it on something.', 'Little Ronald with stars in his eyes and the three words the whole crew runs on.'),
  'Harrison, CFO (Round)': ('The official seal.', 'Harrison on a cream and red badge, stamped Chief Food Officer. It looks like paperwork. It\'s mostly about dinner.'),
  'Houston, We Have Treats (Round)': ('A real mission patch. Sort of.', 'Dusty on an orange badge made like a space mission patch. The mission is still treats.'),
  'Good Boy, Allegedly (Round)': ('The halo stays on.', 'Cody on a purple and gold badge, popcorn everywhere, looking right at you. The case is still open.'),
  'The Papyrus Tee': ('One font. Zero regrets.', 'One word in the font everybody has an opinion about, on a soft cream tee. Some people will laugh right away. The others will ask what\'s wrong with the font.'),
  'Gold Mark Dad Hat': ('The mark, sewn in.', 'Saturn, the symbol for gold and a monocle, all in one mark. It is stitched into a black dad hat, not printed on top.'),
  'Sticker Pack: The Crew': ('The pups, all together.', 'Harrison, Dusty and Cody. Three separate stickers in one pack. Put one on your laptop, one on your water bottle, and fight over the last one.'),
  'Harrison, CFO': ('He handles the money. And the food.', 'Harrison wears the suit, carries the clipboard and runs the whole operation. CFO stands for Chief Food Officer.'),
  'Houston, We Have Treats': ('Mission control has one job.', 'Dusty has the helmet on, the cape on and one paw on the big red button. The mission is treats. It was always treats.'),
  'Good Boy, Allegedly': ('Nobody can prove anything.', 'Cody has a halo, a bucket of popcorn and a very good lawyer. For every dog who did it and looked you in the eye.'),
  'Let’s Get Dazzled': ('For when you walk in loud.', 'Big grin, big burst, big mood. Stick it on something boring and watch it stop being boring.'),
  'Well, Damn': ('For when there is nothing else to say.', 'Dizzy eyes, two words. It covers the phone bill, the group chat and most of Monday.'),
  'Frrr Fu** Sake!': ('It says it so you don\'t have to.', 'One angry face and the only words that fit. Good for toolboxes, work laptops and anybody who has ever fixed a printer.'),
  'Be Golden': ('A little shine for whatever it\'s stuck to.', 'A gold sunburst, a smug face and two good words. Works on a bad day. Works better on a good one.'),
  'Nature’s First Green, Gold Planet': ('Is gold.', 'The gold SGT planet on deep green, wrapped in the first line of a very old poem. Quiet, sharp, and it goes with everything.'),
  'Nature’s First Green, Purple Planet': ('Is gold. With a little purple.', 'The same old line of poetry around the bright purple SGT planet. The loud one of the three.'),
  'Nature’s First Green, Black Planet': ('Is gold. After dark.', 'The same old line of poetry around the black and gold SGT planet. Made for laptops and toolboxes.'),
  'Shit the Bed': ('You know exactly what happened.', 'It has a beard, a gold chain and a lot of regret. For the days that go wrong before breakfast.'),
  'One More Game': ('That\'s what you said an hour ago.', 'Headset on, eyes open, no plans to sleep. For everybody who has lied about the last round.'),
}
MADE = {'sticker': 'A vinyl sticker, about 3 inches, cut around the picture.', 'stickerpack': 'Three separate vinyl stickers, each about 3 inches.', 'hoodie': 'A black pullover hoodie, printed when you order it.',
        'mug': 'One mug with a picture on each side.', 'coaster': 'A black and gold coaster.',
        'hat': 'A black dad hat with the design sewn in.', 'tee': 'A black unisex tee, printed when you order it.', 'creamtee': 'A soft cream unisex tee, printed when you order it.'}

def slug(name):
    """'Good Boy, Allegedly' becomes 'good-boy-allegedly'."""
    return re.sub(r'[^a-z0-9]+', '-', name.lower().replace('’', '').replace('**', 'u')).strip('-')

# HOW THE STORE OPENS: the links live in store-links.json, next to merch.html.
# Paste a product's Fourthwall link next to its name, save, and its button turns into "Shop".
# A product with no link keeps saying "Coming soon", so nobody can click on something that isn't for sale.
# The builder never touches store-links.json, so the links stay safe when the site is rebuilt.
def buy_button(name):
    """Says "Coming soon" until store-links.json has a link for this product."""
    return f'<span class="btn btn-glass btn-sm is-soon" aria-disabled="true" data-product="{name}">Coming soon</span>'

def store_script():
    """Reads store-links.json and turns on the buttons that have a link."""
    bag = I('bag').replace("'", '&#39;')
    return f"""<script>
fetch('/store-links.json', {{ cache: 'no-cache' }}).then((answer) => answer.json()).then((links) => {{
  const isLink = (link) => typeof link === 'string' && link.startsWith('https://');
  if (!Object.values(links).some(isLink)) return; // the store isn't open yet
  for (const button of document.querySelectorAll('[data-product]')) {{
    const link = links[button.dataset.product];
    if (!isLink(link)) {{ button.textContent = 'Coming soon'; continue; }}
    const shop = document.createElement('a');
    shop.className = 'btn btn-gold btn-sm'; shop.href = link; shop.rel = 'noopener'; shop.innerHTML = '{bag}Shop';
    shop.setAttribute('aria-label', 'Shop ' + button.dataset.product);
    button.replaceWith(shop);
  }}
  const label = document.getElementById('storeLabel'); if (label) label.textContent = 'SGT Merch';
}}).catch(() => {{}}); // no links, no buttons. The page still works
</script>"""

def merch():
    url = C['store_url']
    def card(cat, name, kind, picture, alt):
        return f'''<article class="glass product reveal">
      <a class="product-img" href="merch/{slug(name)}.html" tabindex="-1" aria-hidden="true">{art('merch/' + picture, '', alt, w=900, h=900)}</a>
      <div class="product-body"><span class="kicker">{KIND_LABEL[kind]}</span><h3><a href="merch/{slug(name)}.html">{name}</a></h3>
      <p class="product-hook">{MERCH_STORY[name][0]}</p>
      <div class="product-buy"><b class="product-price">{price(kind)}</b><a class="btn btn-glass btn-sm" href="merch/{slug(name)}.html">See it</a></div></div>
    </article>'''
    # One section per category. A category with nothing to show yet is left out.
    groups, links = '', ''
    for category in ['Tees & Hoodies', 'Hats', 'Mugs & Coasters', 'Stickers']:
        items = ''.join(card(*product) for product in MERCH if product[0] == category and has_picture(product[3]))
        if not items: continue
        if category == 'Tees & Hoodies': items += papyrus_autograph()  # easter egg: the autograph nobody can buy
        spot, label = category.split()[0].lower(), category.replace('&', '&amp;')
        links += f'<a href="#{spot}">{label}</a>'
        groups += f'''<section style="padding-top:0" id="{spot}"><div class="wrap">
  <div class="head reveal"><h2>{label}</h2></div>
  <div class="product-grid">{items}</div>
</div></section>'''
    category_menu = f'<nav class="cat-nav wrap reveal" aria-label="Merch categories">{links}</nav>' if links.count('<a') > 1 else ''
    notify = (f'<a class="btn btn-gold" href="{url}" rel="noopener">{I("bag")}Shop the store</a>' if url
              else f'<a class="btn btn-violet" href="{C["instagram"]}" rel="noopener">{I("star")}Get notified</a>')
    b = f'''
<div class="page-hero merch-hero"><div class="wrap split page-split">
  <div class="reveal">
    <span class="eyebrow" id="storeLabel">SGT Merch{' · Coming soon' if not url else ''}</span>
    <h1>Wear the <span class="gold-text">orbit.</span></h1>
    <p>The crew, the catchphrases and a very excited little Ronald. Look around now. The store opens soon.</p>
    <div class="ctas"><a class="btn btn-gold" href="#tees">See the merch {I('arrow')}</a>{notify}</div>
  </div>
  <figure class="merch-hero-img reveal">{art('merch/keep-it-golden-sleeve-tee', '', 'Black tee with Keep It Golden! across the back and little Ronald on both sleeves', w=900, h=900, lazy=False)}</figure>
</div></div>
{category_menu}
{groups}
<section style="padding-top:0"><div class="wrap"><div class="glass cta-band reveal">
  <span class="eyebrow">Printed to order</span>
  <h2>No warehouse. No leftovers. Just your order.</h2>
  <p>Every item is made when you order it and shipped straight to you. These pictures show the designs. The finished product can look a little different in color and stitching.</p>
</div></div></section>
{store_script()}
'''
    return page('merch.html', 'SGT Merch | Stickers, Hats & Tees',
                'SGT merch is coming soon: tees, hats and stickers with the crew and their catchphrases. Made to order.',
                b, 'merch', [ORG], sec='merch')

def product_page(product):
    """One product's own page: big picture, what it is, the price and the Coming soon button."""
    category, name, kind, picture, alt = product
    hook, story = MERCH_STORY[name]
    # Three more things to look at, starting with the ones closest to this one on the list.
    place = MERCH.index(product)
    others = [MERCH[(place + step) % len(MERCH)] for step in (1, 2, 3, 4)]
    more = ''.join(f'''<article class="glass product reveal"><a class="product-img" href="{slug(n)}.html" tabindex="-1" aria-hidden="true">{art('merch/' + p, '{R}', a, w=900, h=900)}</a>
      <div class="product-body"><span class="kicker">{KIND_LABEL[k]}</span><h3><a href="{slug(n)}.html">{n}</a></h3></div></article>''' for c, n, k, p, a in others)
    sizes = '<li>' + I('check') + '<span>The size chart goes up when the store opens.</span></li>' if kind in ('tee', 'creamtee', 'hoodie') else ''
    b = f'''
<div class="page-hero product-hero"><div class="wrap split page-split">
  <figure class="glass product-big reveal">{art('merch/' + picture, '{R}', alt, w=900, h=900, lazy=False)}</figure>
  <div class="reveal">
    <a class="back-link" href="{{R}}merch.html">← All merch</a>
    <span class="eyebrow">{KIND_LABEL[kind]}</span>
    <h1>{name}</h1>
    <p class="product-lead">{hook}</p>
    <p>{story}</p>
    <ul class="checks">
      <li>{I('check')}<span>{MADE[kind]}</span></li>{sizes}
      <li>{I('check')}<span>Made when you order it, then shipped to you.</span></li>
    </ul>
    <div class="ctas"><b class="product-price">{price(kind)}</b>{buy_button(name)}<a class="btn btn-violet btn-sm" href="{C['instagram']}" rel="noopener">{I('star')}Tell me when it opens</a></div>
  </div>
</div></div>
<section style="padding-top:0"><div class="wrap"><div class="head reveal"><h2>More from the crew</h2></div><div class="product-grid">{more}</div></div></section>
{store_script()}
'''
    return page(f'merch/{slug(name)}.html', f'{name} | SGT Merch', f'{hook} {story}', b, 'merch', [], sec='merch')

# ------------------------------------------------------------------ ACTING
def acting():
    b = f'''
<div class="page-hero acting-hero"><div class="wrap reveal">
  <span class="eyebrow">Acting · On camera &amp; voice</span>
  <h1>{C['acting_name']}</h1>
  <p class="acting-sub">Trained professional actor · Voice talent · Northeast Ohio</p>
  <p>Available for on-camera roles and voice work: characters, narration and commercial reads. Based in Northeast Ohio.</p>
  <div class="ctas"><a class="btn btn-gold" href="mailto:{C['acting_email']}?subject=Casting%20inquiry%20for%20{C['acting_name'].replace(' ', '%20')}">{I('mail')}Casting &amp; booking</a><a class="btn btn-glass" href="#credits">Credits</a></div>
</div></div>
<section style="padding-top:10px" id="credits"><div class="wrap split" style="align-items:start">
  <div class="reveal">
    <span class="eyebrow">Credits</span>
    <h2 style="margin:12px 0 18px">Television</h2>
    <div class="glass credit-row"><div><b>Tecumseh</b><span>PBS · Episode 1</span></div><span class="credit-role">Soldier</span></div>
    <h2 style="margin:28px 0 18px">Film</h2>
    <div class="glass credit-row"><div><b>fingerplant</b><span>Student film · 2006</span></div><span class="credit-role">The florist</span></div>
    <p class="fine" style="margin-top:14px">More credits will be listed here as new work is booked.</p>
  </div>
  <div class="reveal">
    <span class="eyebrow">Training</span>
    <h2 style="margin:12px 0 18px">Trained professional actor</h2>
    <p>Taking on new on-camera and voice projects.</p>
  </div>
</div></section>
<section style="padding-top:0" id="watch"><div class="wrap split acting-watch">
  <figure class="glass clip-frame reveal">
    <video controls playsinline preload="none" poster="assets/video/fingerplant-2006.jpg" width="640" height="426" aria-label="A 58-second scene from the student film fingerplant. A florist meets a customer among his plants.">
      <source src="assets/video/fingerplant-2006.mp4" type="video/mp4">
    </video>
  </figure>
  <div class="reveal">
    <span class="eyebrow">Watch</span>
    <h2 style="margin:12px 0 16px">The florist, in <em>fingerplant.</em></h2>
    <p>A lonely florist, a customer, and one small plant. The whole scene plays without a word.</p>
    <p class="fine">Student film, 2006 · 58 seconds · New jazz soundtrack</p>
  </div>
</div></section>
<section style="padding-top:0" id="comedy"><div class="wrap"><div class="glass comedy-band reveal">
  <span class="eyebrow">Comedy</span>
  <h2>Serious training. Unserious results.</h2>
  <p>Deadpan, parody and characters who are completely sure they're helping. Meet one now: AI Helpdesk 2.0 has never solved a single problem, and it's very proud of its work.</p>
  <button class="btn btn-gold" type="button" data-open-helpdesk>Ask it for help</button>
</div></div></section>
<section style="padding-top:0"><div class="wrap grid g3">
  <div class="glass svc reveal">{ico('play')}<h3>Voice work</h3><p>Character voices, narration, audiobooks and commercial reads. A voice reel is on the way.</p><span class="pill">Reel coming soon</span></div>
  <div class="glass svc reveal">{ico('star')}<h3>On camera</h3><p>Film, television, commercials and web series in Northeast Ohio and the surrounding region.</p><span class="pill">Headshots coming soon</span></div>
  <div class="glass svc reveal">{ico('mail')}<h3>Booking</h3><p>Casting directors and producers: send the role, dates and location and you'll get a fast reply.</p><a class="go gold-text" href="mailto:{C['acting_email']}?subject=Casting%20inquiry%20for%20{C['acting_name'].replace(' ', '%20')}">{C['acting_email']}</a></div>
</div></section>
<section style="padding-top:0"><div class="wrap"><div class="glass acting-slots reveal">
  <div class="slot-ph"><span>Headshots</span><small>Coming soon</small></div>
  <div class="slot-ph"><span>Demo reel</span><small>Coming soon</small></div>
  <div class="slot-ph"><span>Voice reel</span><small>Coming soon</small></div>
  {papyrus_specimen()}
</div></div></section>
'''
    person = {"@context": "https://schema.org", "@type": "Person", "name": C['acting_name'], "jobTitle": "Actor and voice talent",
              "url": C['domain'] + "/RonaldScott-acting.html", "worksFor": {"@type": "Organization", "name": C['company']}}
    return page('RonaldScott-acting.html', C['acting_name'] + ' — Actor & Voice Talent, Northeast Ohio',
                C['acting_name'] + ': trained professional actor and voice talent based in Northeast Ohio. Credits include PBS\'s Tecumseh. Casting and booking inquiries welcome.',
                b, 'acting', [person], sec='acting')

# ------------------------------------------------------------------ FREE GAMES (arcade)

def games():
    def card(g):
        """One game. Open games get a Play button. The others show a Coming soon badge and no link."""
        tags = ''.join(f'<span class="pill">{t}</span>' for t in g['tags'])
        if g['open']:
            state, label = '', 'Free · Play now'
            button = f'<div class="ctas"><a class="btn btn-violet btn-sm" href="{g["href"]}">{I("play")}Play free</a></div><span data-visitors="{g["href"].split("/")[1]}"></span>'
        else:
            state, label = ' coming', 'Coming soon'
            button = ''  # the badge above the name already says it
        return f'''<article class="glass arcade-card{state} reveal"><div class="arcade-art">{art(g["art"], "", "", w=1280, h=560)}</div>
      <div class="arcade-body"><span class="kicker">{label}</span><h3>{g['title']}</h3><p>{g['text']}</p>
      <div class="pill-row">{tags}</div>{button}</div></article>'''
    def big(g):
        """An open game gets a big spot of its own."""
        return f'''<section style="padding-top:0" id="{g['href'].split('/')[1]}"><div class="wrap"><div class="feature-game reveal">
  {art(g['art'], '', g['title'] + ' key art', w=1280, h=560)}
  <div class="feature-game-copy"><span class="kicker-pill">New · Free</span><h2>{g['title']}</h2>
  <p>{g['text']}</p>
  <div class="ctas"><a class="btn btn-gold btn-lg" href="{g['href']}">{I("play")}Play free</a></div><span data-visitors="{g['href'].split('/')[1]}"></span></div>
</div></div></section>'''
    bigs = ''.join(big(g) for g in GAMES[1:] if g['open'])  # Orbit Suck has the spot on top
    cards = ''.join(card(g) for g in GAMES if not g['open'])
    b = f'''
<div class="page-hero"><div class="wrap reveal">
  <span class="eyebrow">Free Games · SGT Ecosystems</span>
  <h1>The arcade is <span class="gold-text">free.</span></h1>
  <p>Browser games from SGT Ecosystems. No downloads, no sign-ups. Orbit Suck, PAPYRUS, Pup Quoin, Saturn Tycoon and Gold Cliff Catch are open now, and two more are in the workshop.</p>
</div></div>
<section style="padding-top:6px"><div class="wrap"><div class="feature-game reveal">
  {art(GAMES[0]['art'], '', 'Orbit Suck key art', w=1280, h=560, lazy=False)}
  <div class="feature-game-copy"><span class="kicker-pill">Featured · Free</span><h2>Orbit Suck</h2>
  <p>Match the planets. Drop the gold Saturn. Chase your best score.</p>
  <div class="ctas">{(f'<a class="btn btn-gold btn-lg" href="{C["game_url"]}" target="_blank" rel="noopener">{I("play")}Play free</a>' if C['game_url'] else '<a class="btn btn-gold btn-lg" href="games/orbit-suck/index.html">Play free</a>')}<a class="btn btn-glass" href="game/index.html">How to play</a></div><span data-visitors="orbit-suck"></span></div>
</div></div></section>
{papyrus_arcade_card()}
{bigs}
<section style="padding-top:10px" id="soon"><div class="wrap"><div class="head reveal"><span class="eyebrow">In the workshop</span><h2>Coming soon</h2><p>We finish them one at a time, and nothing opens until it\'s right.</p></div><div class="arcade-grid">{cards}
</div></div></section>
<script src="games/kit/counter.js" defer></script>
<section style="padding-top:0"><div class="wrap"><div class="glass reveal" style="padding:28px 24px">
  <span class="eyebrow">Help us make them better</span><h2 style="margin:10px 0 10px">Break something? Good.</h2>
  <p>Tell us what broke, what was too easy, or what you'd add. We read every message, and the good ideas go into the games.</p>
  <div class="ctas"><a class="btn btn-gold" href="help.html#tell-us">Send feedback {I('arrow')}</a></div>
</div></div></section>
<section style="padding-top:0"><div class="wrap"><div class="glass merch-band reveal">
  <figure class="merch-band-photo">{art('merch/keep-it-golden-sleeve-tee', '', 'Black tee with Keep It Golden! across the back and little Ronald on both sleeves', w=900, h=900)}</figure>
  <div><span class="eyebrow">SGT Merch</span><h2 style="margin:10px 0 10px">Win a round, wear the crew.</h2>
  <p>Stickers, hats and tees with the characters. Coming soon.</p>
  <div class="ctas"><a class="btn btn-glass" href="merch.html">See the merch {I('arrow')}</a></div></div>
</div></div></section>
'''
    gs = [{"@context": "https://schema.org", "@type": "VideoGame", "name": g['title'], "isAccessibleForFree": True,
           "gamePlatform": "Web browser", "publisher": {"@type": "Organization", "name": C['company']}} for g in GAMES if g['open']]
    return page('games.html', 'Free Games | SGT Ecosystems Arcade',
                'Play Orbit Suck, PAPYRUS, Pup Quoin, Saturn Tycoon and Gold Cliff Catch free in your browser. No downloads, no sign-ups. Coming soon: The Gold Standard and Immortal Portal.',
                b, 'games', gs, sec='games')

def art_img(name):
    return f'<picture><source srcset="assets/images/{name}.webp" type="image/webp"><img src="assets/images/{name}.jpg" width="1400" height="472" alt="" loading="lazy"></picture>'

def coming_soon_page(g):
    """What people see at a game's own address until it opens."""
    return page(g['href'], g['title'] + ' | Coming Soon from SGT Ecosystems', g['text'], f'''
<div class="page-hero"><div class="wrap split page-split">
  <div class="reveal">
    <span class="eyebrow">Free game · Coming soon</span>
    <h1>{g['title']}</h1>
    <p>{g['text']}</p>
    <div class="pill-row">{''.join(f'<span class="pill">{t}</span>' for t in g['tags'])}</div>
    <div class="ctas"><a class="btn btn-gold" href="{{R}}games/orbit-suck/index.html">{I('play')}Play Orbit Suck now</a><a class="btn btn-glass" href="{{R}}games.html">All games</a></div>
  </div>
  <figure class="merch-hero-img soon-art reveal">{art(g['art'], '{R}', 'A scene from ' + g['title'], w=1280, h=560, lazy=False)}</figure>
</div></div>''', 'games', [], sec='games')

def news():
    card = lambda kick, title, text, link: f'<article class="glass svc reveal"><span class="eyebrow" style="font-size:.66rem">{kick}</span><h3>{title}</h3><p>{text}</p>{link}</article>'
    b = f'''
<div class="page-hero"><div class="wrap reveal">
  <span class="eyebrow">Updates</span>
  <h1>What's new.</h1>
  <p>Launches and changes across SGT Ecosystems.</p>
</div></div>
<section style="padding-top:10px"><div class="wrap grid g3">
  {card('Play now','Orbit Suck, a free game','A planet-matching game with an original soundtrack, “Bombs Over Saturn.”','<a class="go gold-text" href="game/index.html">See the game →</a>')}
  {card('New page','AI Helpdesk 2.0','Nervous about working with AI? Get a useless answer and a straight one.','<a class="go gold-text" href="helpdesk.html">Visit the front desk →</a>')}
  {card('Site','Every venture, one address','A new directory lists every SGT venture in one place, each with its own page.','<a class="go gold-text" href="ecosystem.html">See the ventures →</a>')}
  {card('Ongoing','Logosentinel Tractatus','A new draft of the philosophy project, blending Stoic and Christian thought, is in progress.','<a class="go gold-text" href="ecosystem.html#tractatus">Read more →</a>')}
  {card('Patch notes','Gold polish pass',"Fixed a bug where the gold wasn't golden enough. It is now.",'')}
  <article class="glass svc reveal"><span class="eyebrow" style="font-size:.66rem">Developing story</span><h3>Local man still thinking about a font choice from 2017</h3><a class="go gold-text" href="{C['papyrus_video']}" target="_blank" rel="noopener">Read more →</a></article>
</div></section>
'''
    return page('news.html', 'Updates | SGT Ecosystems', 'News and launches from across SGT Ecosystems.', b, '', [ORG], sec='hub')

GALLERY = {  # file in build/brand/art/ -> (caption, what the picture shows)
 '01-me-hype': ('Keep it golden', 'Cartoon Ronald grinning with stars in his eyes'),
 '02-harrison': ('Harrison, CFO', 'Harrison the dog in a pinstripe suit with a clipboard'),
 '03-dusty': ('Dusty, mission control', 'Dusty in a space helmet and cape, pressing a big red button'),
 '04-cody': ('Cody, allegedly good', 'Cody with a halo and a spilled bucket of popcorn'),
 '05-curia': ('Curia Charm', 'Curia Charm in purple glasses with a swirl of magic in her hand'),
 '06-thor': ('Thunder on call', 'Cartoon Ronald as Thor with a stone hammer'),
 '07-me-gamer': ('One more game', 'Cartoon Ronald in a headset with very tired eyes'),
 '08-me-angry': ('Frrr', 'Cartoon Ronald red in the face with steam coming out of his ears'),
 '09-me-smug': ('Be golden', 'Cartoon Ronald with a smug smile'),
 '10-me-dizzy': ('Well, damn', 'Cartoon Ronald dizzy, with swirly eyes'),
 '11-me-sleep': ('Before coffee', 'Cartoon Ronald asleep on his feet with an empty cup'),
 '12-swirl': ('One of those days', 'A sad poop swirl with a beard, sunglasses and a gold chain'),
}

def media():
    gal_dir = os.path.join(HERE, 'brand', 'art')
    extra = sorted(f[:-5] for f in os.listdir(gal_dir) if f.endswith('.webp')) if os.path.isdir(gal_dir) else []
    def tile(g):
        cap, alt = GALLERY.get(g, (g.split('-', 1)[-1].replace('-', ' ').title(), g.replace('-', ' ')))
        return f'<figure class="gal-item reveal">{art("art/" + g, "", alt, w=800, h=850)}<figcaption>{cap}</figcaption></figure>'
    tiles = ''.join(tile(g) for g in extra)
    covers = ''.join(f'<figure class="gal-item reveal">{art(g["art"], "", "Cover art for " + g["title"], w=1280, h=560)}<figcaption>{g["title"]}</figcaption></figure>' for g in GAMES)
    photos = ''.join(f'<figure class="gal-item reveal">{art(p, "", "Saturn Gold Tycoon, stream-room portrait", w=640, h=800)}<figcaption>Stream room</figcaption></figure>' for p in C['creator_photos'])
    tracks = ''.join(player(t) for t in C['tracks'])
    em = ''.join(emote(n, '', a) for n, a in C['emotes'])
    b = f'''
<div class="page-hero"><div class="wrap split page-split">
  <div class="reveal">
    <span class="eyebrow">Media · Saturn Gold Tycoon</span>
    <h1>The brand, the art, the music.</h1>
    <p>The crew, the emotes, the game covers and original tracks from Saturn Gold Tycoon.</p>
    <div class="ctas"><a class="btn btn-violet" href="{C['twitch']}" rel="noopener">{I('live')}Follow on Twitch</a><a class="btn btn-glass" href="game/index.html">{I('game')}Play Orbit Suck</a></div>
  </div>
  <div class="mascot-visual sm reveal">{art(C['mascot'], '', 'Saturn Gold Tycoon mascot', lazy=False)}</div>
</div></div>
<section style="padding-top:10px"><div class="wrap">
  <div class="head reveal"><span class="eyebrow">Music</span><h2>Original tracks</h2><p>Press play. Nothing on this site plays on its own, and only one track plays at a time.</p></div>
  <div class="grid g2 tracks">{tracks}</div>
</div></section>
<section style="padding-top:0"><div class="wrap">
  <div class="head reveal"><span class="eyebrow">Emotes</span><h2>Channel emotes</h2></div>
  <div class="emote-wall reveal">{em}</div>
</div></section>
<section style="padding-top:0"><div class="wrap">
  <div class="head reveal"><span class="eyebrow">Gallery</span><h2>The crew &amp; the covers</h2></div>
  <div class="gallery masonry">{tiles}{papyrus_tile()}{covers}{photos}</div>
</div></section>
{merch_band()}
'''
    return page('media.html', 'Media & Music | Saturn Gold Tycoon · SGT Ecosystems',
                'The crew, channel emotes, game covers and original music from Saturn Gold Tycoon and SGT Ecosystems.',
                b, 'media', [BRAND], sec='brand')


# ------------------------------------------------------------------ HELP & FEEDBACK
# One page (Ronald, 2026-12-30): FAQs on top, feedback form below. Section 'hub'
# (neutral), so it never sits in a Tech-Hub or brand footer - brand separation holds.
# Acting is never mentioned here (Ronald, 2026-12-30: "Keep them apart").
# The form posts to CONFIG['feedback_form_url'] once Ronald creates a form-service
# account; while that is blank it falls back to the visitor's email app.
FAQS = [
    ("What is SGT Ecosystems?",
     "SGT Ecosystems, Ltd. is the company behind everything on this site: SGT Tech-Hub (in-home tech support), the Saturn Gold Tycoon stream, free games, and a merch store on the way. One company, several ventures, one address."),
    ("Are the games really free?",
     "Yes. Every game here is free to play in your browser, with no download, no account and no ads. Start on the <a href=\"{R}games.html\">Free Games</a> page."),
    ("How do I play Orbit Suck?",
     "Planets roll along the orbit toward the portal. Tap a planet, then tap a column to place it. Match groups of three or more to clear them and chain for bigger scores. The rare gold Saturn clears the planets around it. Simple, Normal and Genius change the orbit speed."),
    ("The game won't load. What do I try?",
     "Refresh the page first. If it still won't load, try a private or incognito window, or a different browser. An old saved copy is the usual cause. Still stuck? Tell us below, with your phone or computer model and your browser."),
    ("Does Orbit Suck save my best score?",
     "Yes, on your own device. Your best score and best level are kept in your browser, so they are yours alone. A different phone or browser starts from zero, and clearing the browser's website data erases them."),
    ("When does the merch store open?",
     "Soon. Every item is being approved first, and the store opens when the lineup is right. Watch the <a href=\"{R}news.html\">Updates</a> page."),
    ("What does SGT Tech-Hub do, and where?",
     "In-home computer help across Cleveland &amp; Northeast Ohio, in person only, within a 25-mile radius: computers that won't turn on or run slow, blue screens, virus removal, data rescue and home networks. Flat rates are published on the <a href=\"{R}tech-hub/services.html\">services page</a> before you book anything."),
    ("How do I book a repair?",
     "On the <a href=\"{R}tech-hub/book.html\">booking page</a>, or by phone at (216) 971-THOR. The diagnostic is $50, credited toward your repair, and there is a $25 travel fee."),
    ("When is Immortal Portal coming?",
     "Soon. It's still being built, and it opens when it's right. It will be on the <a href=\"{R}games.html\">Free Games</a> page."),
    ("Are there secrets hidden on this site?",
     "Maybe. Keep your eyes open."),
]

def help_page():
    faq_html = ''.join(f'<details><summary>{q}</summary><p>{a}</p></details>' for q, a in FAQS)
    if C['web3forms_key']:
        # Hidden boxes: who gets it, the subject line, where to go afterwards, and a trap that only spam robots fill in.
        form_open = f'''<form class="fb-form" method="post" action="https://api.web3forms.com/submit">
    <input type="hidden" name="access_key" value="{C['web3forms_key']}">
    <input type="hidden" name="subject" value="Website feedback">
    <input type="hidden" name="from_name" value="SGT Ecosystems website">
    <input type="hidden" name="redirect" value="{C['domain']}/thanks.html">
    <input type="checkbox" name="botcheck" tabindex="-1" autocomplete="off" aria-hidden="true" style="display:none">'''
        form_note = 'It goes straight to our inbox, and we read everything.'
    else:
        form_open = f'<form class="fb-form" method="post" action="mailto:{C["email"]}?subject=Website%20feedback" enctype="text/plain">'
        form_note = 'The button opens your email app with your message addressed to us. We read everything.'
    about = ''.join(f'<option>{what}</option>' for what in ['Orbit Suck', 'PAPYRUS', *(g['title'] for g in GAMES[1:] if g['open']),
                                                            'Tech-Hub', 'The store', 'The stream', 'Something else'])
    faq_schema = {"@context": "https://schema.org", "@type": "FAQPage",
                  "mainEntity": [{"@type": "Question", "name": q,
                                  "acceptedAnswer": {"@type": "Answer", "text": a.replace('<a href=\"{R}games.html\">Free Games</a>', 'Free Games').replace('<a href=\"{R}news.html\">Updates</a>', 'Updates').replace('<a href=\"{R}tech-hub/services.html\">services page</a>', 'services page').replace('<a href=\"{R}tech-hub/book.html\">booking page</a>', 'booking page')}}
                                 for q, a in FAQS]}
    b = f'''
<div class="page-hero"><div class="wrap reveal">
  <span class="eyebrow">Help</span>
  <h1>Questions, answered.</h1>
  <p>The things people ask most, and a way to tell us the rest.</p>
</div></div>
<section style="padding-top:10px"><div class="wrap" style="max-width:820px">
  {faq_html}
</div></section>
<section id="tell-us" style="scroll-margin-top:80px"><div class="wrap" style="max-width:820px">
  <span class="eyebrow">Feedback</span>
  <h2 style="margin:12px 0 10px">Found a bug? Got an idea?</h2>
  <p>Tell us what broke, what was too hard, or what would make it better. {form_note}</p>
  {form_open}
    <label>What's it about?
      <select name="topic">{about}</select></label>
    <label>What kind of message?
      <select name="kind"><option>Something broke</option><option>An idea</option><option>Something I liked</option><option>Something else</option></select></label>
    <label>Which level, if it's a game? <input type="text" name="level" maxlength="20"></label>
    <label>Your message <textarea name="message" rows="6" required placeholder="What did you do, and what happened?"></textarea></label>
    <label>Your name, if you like <input type="text" name="name" autocomplete="name"></label>
    <label>Your email, only if you want an answer <input type="email" name="email" autocomplete="email"></label>
    <p style="margin:0;font-size:.9rem">Under 18? Ask a parent before you send your name or email. If you send an idea, you're saying we can use it for free.</p>
    <button class="btn btn-gold" type="submit">Send feedback</button>
  </form>
</div></section>
<script>
  // A game's "Tell us" link brings its name and level along, so fill those in.
  const form = document.querySelector('.fb-form');
  const from = new URLSearchParams(location.search);
  const game = [...form.topic.options].find((option) => option.text === from.get('game'));
  if (game) form.topic.value = game.value;
  form.level.value = (from.get('level') || '').slice(0, 20);
  // An empty email box is left out, so the form still sends.
  form.addEventListener('submit', () => {{ form.email.disabled = !form.email.value; }});
  addEventListener('pageshow', () => {{ form.email.disabled = false; }});
</script>
'''
    return page('help.html', 'Help & feedback | SGT Ecosystems',
                'Frequently asked questions and a feedback form for SGT Ecosystems, its free games and SGT Tech-Hub.',
                b, '', [ORG, faq_schema], sec='hub')

# Where the feedback form lands. Nothing links here, and search engines are told to skip it.
def thanks():
    b = '''
<div class="page-hero"><div class="wrap" style="text-align:center">
  <span class="eyebrow">Sent</span>
  <h1 style="margin-left:auto;margin-right:auto">Got it. Thank you.</h1>
  <p style="margin:0 auto">A real person will read your message. Agent 44-C sends his regards from under the couch.</p>
  <div class="ctas" style="justify-content:center"><a class="btn btn-gold" href="games.html">Play a game</a><a class="btn btn-glass" href="index.html">Home</a></div>
</div></div>'''
    out = page('thanks.html', 'Thank you | SGT Ecosystems', 'Your message has been sent.', b, sec='hub')
    return out.replace('<head>', '<head>\n<meta name="robots" content="noindex">')

# Runs on the 404 page only. r''' keeps the backslashes exactly as written.
ACTING_ADDRESS_FIX = r'''<script>
  // Web addresses here care about capital letters, but phones often type
  // everything small. If someone asked for the acting page with the wrong
  // capitals, or a slash at the end, take them to the real page.
  // The page's older name works too.
  var realPage = '/RonaldScott-acting';
  var asked = location.pathname.toLowerCase().replace(/\/+$/, '').replace(/\.html$/, '');
  if (asked === '/ronaldscott-acting' || asked === '/ronaldyoung-acting') {
    location.replace(realPage);
  }
</script>
'''

def notfound():
    b = f'''<div class="page-hero"><div class="wrap" style="text-align:center">
  <picture><source srcset="assets/images/sgt-logo-320.webp" type="image/webp"><img src="assets/images/sgt-logo-320.png" width="320" height="186" alt="SGT logo" style="margin:0 auto 26px;width:120px;filter:drop-shadow(0 0 40px rgba(212,175,55,.35))"></picture>
  <span class="eyebrow">404</span><h1 style="margin-left:auto;margin-right:auto">Lost in orbit.</h1>
  <p style="margin:0 auto">That page drifted off. Pick a door.</p>
  <p style="margin:8px auto 0">The page you're looking for was last seen set in <a class="papyrus-word" href="{C['papyrus_video']}" target="_blank" rel="noopener">papyrus</a>.</p>
  <div class="ctas" style="justify-content:center"><a class="btn btn-gold" href="/">Home</a></div>
</div></div>'''
    out = page('404.html', 'Page not found | SGT Ecosystems', 'Page not found.', b, sec='hub')
    out = out.replace('</head>', ACTING_ADDRESS_FIX + '</head>')
    # 404 is served from any path depth on GitHub Pages: make links root-absolute.
    return out.replace('href="index.html', 'href="/index.html').replace('href="tech-hub/', 'href="/tech-hub/') \
              .replace('href="game/', 'href="/game/').replace('href="ecosystem', 'href="/ecosystem').replace('href="twitch.html', 'href="/twitch.html') \
              .replace('href="about', 'href="/about').replace('href="media', 'href="/media').replace('href="merch', 'href="/merch').replace('href="news', 'href="/news') \
              .replace('href="acting', 'href="/acting').replace('href="games', 'href="/games') \
              .replace('href="help', 'href="/help').replace('href="RonaldScott', 'href="/RonaldScott') \
              .replace('href="style.css', 'href="/style.css').replace('src="script.js', 'src="/script.js').replace('"assets/', '"/assets/')

def build():
    pages = {'index.html': home(), 'tech-hub/index.html': tech_index(), 'tech-hub/services.html': services(),
             'tech-hub/book.html': book(), 'game/index.html': game(), 'ecosystem.html': ecosystem(),
             'twitch.html': twitch(), 'about.html': about(), 'merch.html': merch(), 'news.html': news(), 'media.html': media(), '404.html': notfound(),
             'RonaldScott-acting.html': acting(), 'games.html': games(), 'helpdesk.html': helpdesk_page()}
    if C['help_page_ready']:
        pages['help.html'] = help_page()
        pages['thanks.html'] = thanks()
    for product in MERCH:
        pages[f'merch/{slug(product[1])}.html'] = product_page(product)
    for g in GAMES:
        if not g['open']: pages[g['href']] = coming_soon_page(g)
    for p, c in pages.items():
        write(p, c)
    shutil.copy(os.path.join(HERE, 'style.css'), os.path.join(OUT, 'style.css'))
    shutil.copy(os.path.join(HERE, 'script.js'), os.path.join(OUT, 'script.js'))
    os.makedirs(os.path.join(OUT,'assets/fonts'), exist_ok=True)
    shutil.rmtree(os.path.join(OUT,'assets/images/brand'), ignore_errors=True)
    shutil.copytree(os.path.join(HERE,'brand'), os.path.join(OUT,'assets/images/brand'), ignore=shutil.ignore_patterns('audio', 'video', 'site'))
    shutil.rmtree(os.path.join(OUT,'assets/video'), ignore_errors=True)
    shutil.copytree(os.path.join(HERE,'brand','video'), os.path.join(OUT,'assets/video'))
    for fn in os.listdir(os.path.join(HERE,'brand','site')):  # favicon, touch icon, OG image, QR, symbol
        shutil.copy(os.path.join(HERE,'brand','site',fn), os.path.join(OUT,'assets/images',fn))
    shutil.rmtree(os.path.join(OUT,'assets/audio'), ignore_errors=True)
    shutil.copytree(os.path.join(HERE,'brand','audio'), os.path.join(OUT,'assets/audio'))
    for fn in os.listdir(os.path.join(HERE,'fonts')): shutil.copy(os.path.join(HERE,'fonts',fn), os.path.join(OUT,'assets/fonts',fn))
    write('robots.txt', f'User-agent: *\nAllow: /\nSitemap: {C["domain"]}/sitemap.xml\n')
    urls = ['', 'tech-hub/', 'tech-hub/services.html', 'tech-hub/book.html', 'game/', 'ecosystem.html', 'twitch.html', 'about.html', 'merch.html', 'news.html', 'media.html', 'RonaldScott-acting.html', 'games.html', 'helpdesk.html'] + [g['href'].replace('index.html', '') for g in GAMES if g['open']] + [f'merch/{slug(product[1])}.html' for product in MERCH]
    if C['help_page_ready']:
        urls.append('help.html')
    write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
          ''.join(f'  <url><loc>{C["domain"]}/{u}</loc></url>\n' for u in urls) + '</urlset>\n')
    shutil.copy(os.path.join(HERE, 'CNAME.orig'), os.path.join(OUT, 'CNAME'))  # byte-for-byte copy of the repo's CNAME
    write('README.md', '# SaturnGoldTycoon.github.io\n\nSource for saturngoldtycoon.com, the SGT Ecosystems site. Static HTML/CSS/JS on GitHub Pages.\n')
    print('built', len(pages), 'pages')

if __name__ == '__main__':
    build()
