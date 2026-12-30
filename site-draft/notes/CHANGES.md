# SGT site overhaul: what changed

## Design pass, Dec 28, 2026, about 18:20 (Ronald: "less clutter, more pop", publisher-pitch polish)
- **No floating rings.** The ring-fragment crops (`game-ring`, `ring-flare`) and the spinning `gold-ring` and `hero-meteor` loops are gone from every page. Every gold ring left on the site wraps around something: the SGT planet logo, the new Orbit Suck key art (a gold Saturn ringed around the planet), the dizzy emote's halo, and the hoodie print.
- **Two new key-art banners** in `build/brand/keyart-*` (sources in `merch-designs/keyart/`). *Orbit Suck* is a gold ringed Saturn with match-planets on its orbit. *Immortal Portal* is a lone gold-lit doorway in an endless dark corridor. Both leave lots of empty space for the headlines. They're used on Home, the arcade and the game page.
- **Heroes.** The muddy blurred-planet photo background is replaced with a clean deep-space gradient and a faint gold glow, so the one hero object pops.
- **Saturn Gold Tycoon page trimmed.** Removed the four stream-scene stills, the two stream-room portraits, the handwritten flyer and the two Thor emote tiles. What's left: the hero (wordmark + mascot), the Follow/QR card, the channel grid, six emotes, the theme-song player and one merch photo. The scenes still live on the Media page (the gallery page).
- **Merch** is down to the 12-product launch list from `merch-plan.md`. The character "cast wall" is gone, and merch teasers elsewhere show one product photo instead of a stack of emotes.

## Rebuild of Dec 28, 2026, about 18:10 (Ronald's clarified structure)
- **One site, six doors.** The nav is now Home · Tech-Hub · Saturn Gold Tycoon · Acting · Free Games · Merch on every page. Old URLs (ecosystem, news, about, media, game/, 404) all still work.
- **Home = SGT Ecosystems, Ltd.** Short intro, four enterprise doors (Tech-Hub, Saturn Gold Tycoon, Acting, Merch), plus a row for Free Games, AI Helpdesk 2.0 and Projects. Footer: "© 2026 SGT Ecosystems, Ltd." with no state or registration claims.
- **Tech-Hub** says in-home tech support and "an enterprise of SGT Ecosystems, Ltd." Prices, no lessons, in-person only and (216) 971-THOR are unchanged.
- **Saturn Gold Tycoon (twitch.html)** is the convergence hub, with cards for Twitch, YouTube, TikTok, Instagram, X and Discord, and Facebook once `facebook` is filled in. "New show coming soon", the QR code, scenes, emotes, the music player, and the Media, Free Games and Merch links are kept.
- **Acting (new acting.html).** Ronald Young, actor and voice. Known facts only: trained professional actor, a soldier in PBS's *Tecumseh* episode 1, Northeast Ohio. Coming-soon slots for headshots and reels, and a mailto link to `acting_email`. No persona art.
- **Merch (merch.html)** is now a storefront with 16 products grouped as Hats / Tees & Hoodies / Stickers / More, plus a cast lineup. Prices come from `merch-plan.md` (Fourthwall). Shop buttons are wired to `store_url` and read "Store opening soon" while it's blank. No Tech-Hub phone or repair content.
- **Free Games (new games.html)** is driven by the `GAMES` list: Orbit Suck ("Launching soon" until `game_url` is set) and Immortal Portal ("In development" until `immortal_portal_url` is set). Add a game by adding one entry.
- **AI Helpdesk 2.0 parody bubble on every page.** It's labeled as a parody, with a queue number, 16 canned lines plus 3 chip replies, and a hold-music note. It makes no network calls and stores nothing. It traps focus, closes on Esc and respects reduced motion. Only Tech-Hub pages end with the "Tired of robots? A real human fixes computers: (216) 971-THOR" handoff. On phones it sits above the Tech-Hub Call bar.
- **Merch design files** are in `merch-designs/`: 300-dpi transparent print PNGs (`print/`), die-cut sticker PNGs (`stickers/`), web previews (`web/`) and 4 photo mockups (`mockups/`).
- **Checks.** `build/check_separation.py` now also covers the merch, acting and games pages and the helpdesk widget. The new `build/check_links.py` checks links. Results: 0 violations, 0 broken links, no "784", CNAME byte-identical, no sideways scroll at 390px or 1440px.


Draft lives in `site/` and drops straight into the repo `saturngoldtycoon/SaturnGoldTycoon.github.io`. Nothing has been pushed.
It's all static HTML/CSS/JS, so it runs on GitHub Pages as-is. `CNAME` is byte-for-byte the same (`saturngoldtycoon.com`).
**Source of truth:** `build/build.py` holds the CONFIG plus every page template, and `build/style.css` and `build/script.js` sit next to it. Change something, run `python3 build/build.py`, and `site/` is rebuilt.

## Structure
SGT Ecosystems is the parent company, with these divisions:
- **SGT Tech-Hub** brings in the money: in-person repair only, with no remote service.
- **Orbit Suck** is the free game.
- **Saturn Gold Tycoon Live** covers Twitch and entertainment.
- **Projects**
- **Media & music**
- **Merch**

Every page has a "Book a repair" button in the header, a call-to-action band, and a footer with phone, email and payment methods. On phones, a bar stuck to the bottom of the screen gives **Call** and **Free quote** buttons.

## Page by page
| Page | Status | What changed |
|---|---|---|
| `index.html` | changed | New hero ("Real tech help. Real entertainment. One ecosystem.") with the **mascot** and a blurred background from the Canva gold-Saturn image. Trust row: Navy veteran-owned, based in Cleveland, flat rates, 4.5★ Thumbtack. Division cards, with Tech-Hub featured. Four service cards with the site's own prices. How it works. Two Thumbtack reviews. Orbit Suck band using a crop of the gold ring art. CTA band. The fake newsletter form is removed. |
| `tech-hub/index.html` | changed | Tech-Hub landing page: hero with Book and Call buttons, an instant price estimator (+$25 travel), service cards, "why Tech-Hub" (parts bought locally at Best Buy or a nearby store, most fixes done during the visit), how it works, Meet Saturn, reviews, FAQ, and LocalBusiness schema. **No creator photos here, kept clean on purpose.** Fixed the broken `../images/logo-planet.png` path. |
| `tech-hub/services.html` | changed | Full price tables with the same prices as the live site, plus perks: discounts, payment methods, local parts. The unverifiable "~$149.99 big-box" comparison is removed. |
| `tech-hub/book.html` | changed | Calendly embed (same link as before) with a visible fallback link. **Quote form at `#quote`** opens the customer's email app with everything filled in to saturn@saturngoldtycoon.com, so no form service is needed. |
| `game/index.html` | **new** | Orbit Suck page. A "Launching soon" slot embeds the game automatically once `CONFIG['game_url']` is set. Also has how-to-play, the music credit, and a "Computer lagging worse than the orbit?" box (with the gritted-teeth emote) that funnels players to Tech-Hub. |
| `ecosystem.html` | changed | Every division in one list, with anchors kept (`#twitch #youtube #projects #ai-helpdesk #tractatus #endless-rooms #tech-hub #orbit-suck #merch`) and **#media** added. |
| `twitch.html` | changed | Hero with the mascot and the two channel emotes. Twitch player. **New "Off camera" creator band** with two gold-toned stream-room portraits and a click-to-play "Groove Riot". The old stale schedule is removed. Ends with a "PC crash mid-match?" Tech-Hub CTA. |
| `media.html` | **new** | Brand/media page: mascot hero, both original tracks (click to play, `preload="none"`, never autoplay, only one plays at a time), emote wall, stream-room portraits, and a drop-in gallery. Linked from the footer, the ecosystem page, the Twitch band and the game credit, so the business navigation stays uncluttered. |
| `about.html` | changed | "The person behind the planet." Mascot panel, the founder story from his own site and GitHub profile (Navy, acting, Linux security), and the four divisions. |
| `merch.html` | changed | Coming-soon page with a "Notify me" email link. |
| `news.html` | changed | Now an "Updates" page about launches only. No news or politics. |
| `404.html` | **new** | "Lost in orbit." with the sleeping emote. Links are root-absolute so it works at any URL depth. |
| `robots.txt`, `sitemap.xml` | **new** | All 12 pages are in the sitemap. |
| `style.css`, `script.js` | changed | New design system with self-hosted fonts (Sora/Inter, plus Orbitron for the wordmark only). Glass cards, gold gradient buttons, subtle starfield, sticky blurred header, mobile menu and bottom action bar, estimator, mailto quote, game-embed hook, music player. |
| `README.md` | changed | One-line description. |

## Files vs the repo
**Removed (3):**
- `tech-hub/style.css`
- `tech-hub/script.js`
- `tech-hub/test.html` (a 1-byte stub)

Every page now uses the root `style.css` and `script.js`.

**Unchanged and kept (5):**
- `CNAME`
- `assets/images/.gitkeep`
- `assets/images/IMG_1713.PNG`
- `assets/images/IMG_1731.png`
- `assets/images/logo-planet.png`

**Changed (12):**
- `README.md`
- `about.html`
- `ecosystem.html`
- `index.html`
- `merch.html`
- `news.html`
- `script.js`
- `style.css`
- `twitch.html`
- `tech-hub/index.html`
- `tech-hub/services.html`
- `tech-hub/book.html`

**New:**
- Pages: `404.html`, `media.html`, `game/index.html`
- Site files: `robots.txt`, `sitemap.xml`
- Fonts: `assets/fonts/{inter,sora,orbitron}.woff2` (SIL Open Font License)
- Audio: `assets/audio/{groove-riot,bombs-over-saturn}.mp3` (re-encoded at 128 kbps, metadata stripped)
- Images: `assets/images/{hero-gold-orbit,game-ring,ring-flare,sgt-logo-640,sgt-logo-320,sgt-logo-96,sgt-logo-space}.{webp,jpg|png}`, `og-sgt.jpg`, `favicon.png`, `apple-touch-icon.png`
- `assets/images/brand/`:
  - `mascot-ring.{webp,png}`
  - `emote-sleep.{webp,png}`
  - `emote-angry.{webp,png}`
  - `creator-66A47C6C.{webp,jpg}`
  - `creator-89D2E53A.{webp,jpg}`

**To push:** the entire contents of `site/` (about 9.4 MB, mostly the two MP3s), with the three removed files deleted.

## Marketing files: where each one is used
| Source | Used as | Where |
|---|---|---|
| Canva **DAHFPwC2Nr0** (untitled 2560×1440 gold ringed Saturn) | Blurred hero background; `game-ring` crop; `ring-flare` crop; OG share image | Home hero; home game band and game slot; Tech-Hub feature card; link previews. The gray bar artifact in the original is hidden by the crops and the blur. |
| Canva **DAHOLrGaobI** "Ronald Young" business card | Text only: email `saturn@saturngoldtycoon.com`, the "System Recovery & IT Solutions Specialist" title, and the service list (OS recovery, repair, upgrades, optimization) | Contact info sitewide; Tech-Hub. The image is only 336×192, so it isn't shown. |
| Repo `IMG_1713.PNG` (gold SGT logo) | `sgt-logo-*`, favicon | Header, footer, merch |
| Repo `logo-planet.png` | `sgt-logo-space` | Tech-Hub "Meet Saturn" |
| Mascot (headset + gold ring) `1C7BE57F-…jpg` | `brand/mascot-ring`: white background removed to real transparency, gold glow kept | Home hero, About, Twitch hero, Media hero |
| Emote "zzz" `94D753D3-…jpg` | `brand/emote-sleep`: black background removed, shown in round gold-rimmed tiles | Twitch emote row, Media, 404 |
| Emote angry `872D89CC-…jpg` | `brand/emote-angry` | Twitch emote row, Media, game page Tech-Hub box |
| Stream-room photos **66A47C6C** (front-facing) and **89D2E53A** (low angle) | Head-and-shoulders 4:5 crops, re-toned from olive to the site's black and gold | **Twitch creator band and Media only.** Never on Tech-Hub pages. |
| `Groove_Riot…mp3` | `assets/audio/groove-riot.mp3` | Twitch creator band, Media |
| `Bombs_Over_Saturn.mp3` | `assets/audio/bombs-over-saturn.mp3` | Media (the game credit links there) |
| Not used | Repo `IMG_1731.png` (bronze logo variant, kept in the repo); the other six stream-room photos (`7DC0D9A4`, `974A8296`, `442610F8`, `A7FF422B`, `3ADE416C`, `E94DEF64`); mascot banner crop `30BC4C88-…jpg` (partial crop, so the full version is used instead); Canva "Prism: The Blue Light" (unrelated book cover) | n/a |

Originals copied for reference: `source-marketing/` (Canva exports, `mascot/`, `photos/`, both MP3s).

## Swapping or adding brand art (for the next batches)
- **Swap the mascot, emotes or portraits:** put the new file in `build/brand/` with the same name (`.webp` plus a `.png` or `.jpg` fallback) and rebuild. Alternatively, change the name in CONFIG (`mascot`, `emote_sleep`, `emote_angry`, `creator_photos`).
- **Use a different portrait:** crop and gold-tone it the same way, name it `creator-<ID>`, and put it in `CONFIG['creator_photos']`.
- **Add to the Media gallery:** drop `name.webp` and `name.jpg` (or `.png`) into `build/brand/gallery/` and rebuild. Each one shows up as a tile automatically.
- **Add a track:** put the MP3 in `build/brand/audio/` and add a `(file, title, note)` entry to `CONFIG['tracks']`.
- **Cut out white or black backgrounds:** `build/mascot_process.py` does it. Run it in the sandbox because the files come from the user.

## Checks run
- Headless Chromium at 390 px and 1440 px for all 12 pages. Screenshots are in `screens/` (Twitch's and Calendly's embeds are blocked inside the sandbox, so those frames render blank there).
- No horizontal overflow on mobile after fixing the ecosystem list.
- Internal link check: 0 broken links.
- No console errors from the site's own code.

---
## 2026-12-28 ~16:20–17:00 — Final rebuild with all marketing uploads (Ronald: "I think thats everything")

### Prices (approved 16:18) — single source of truth: `PRICES` in build/build.py
Won't turn on $79 · Slow $79 · Blue screen $89 · Virus removal $99 · Data rescue from $149 (bigger jobs quoted after diagnostic) · Network $85/hr · Diagnostic $50 (credited toward repair) · Travel $25/visit · Multi-device sweep $75/device.
Used by: home service cards, Tech-Hub estimator + services grid, Services page table, Book page, LocalBusiness schema (offers with priceSpecification, priceRange "$50-$149+"). Estimator reads travel from `data-travel` (no hardcoded 25 in script.js). Checked in a headless browser: diag $75, won't turn on $104, slow $104, BSOD $114, virus $124, data from $174.
**Tech lessons removed (16:19, "No lessons")**: card, table row, estimator, quote dropdown, schema offer and meta copy. grep for lesson/tutor/training in site/ = 0.

### Where the new art went
| Asset | Placement |
|---|---|
| SGT symbol mark (♄ + Au + monocle) | favicon + apple-touch-icon; footer badge on every page (links to about.html#the-mark); About "The mark" section uses the molten-gold chain version |
| SATURN GOLDTYCOON wordmark | Home hero banner (screen blend on black) |
| Meteor video | Silent, muted, looping home-hero background (909 KB h264, poster image; not loaded on reduced-motion, data-saver, or phones <760px which keep the poster) |
| Gold-ring video | Game page slot art (behind "Launching soon") |
| SGT nebula logo | Social preview image (og-sgt.jpg 1200×630); gallery |
| Thor gold sketch | "Bring the hammer (216) 971-THOR" call pill in every Tech-Hub CTA band (all pages) |
| Thor ERROR! emote | Tech-Hub "Why Tech-Hub" panel |
| Technical Difficulties (no Thor) | Tech-Hub banner: "Technical difficulties? We fix those. Call (216) 971-THOR" |
| Technical Difficulties (Thor) | 404 page |
| Hi-res emotes (gamer, hype, smug, angry, dizzy) + Thor RAID!/shades | Twitch + Media emote walls; game page "between rounds" uses dizzy |
| Twitch Join flyer, QR code | Twitch follow card; QR labeled "Scan to watch" (+ small QR in footer) |
| Stream Starting Soon / Just Chatting / BRB / Stream Ending | Twitch "The scenes" grid (3 as on-view looping clips with still posters) |
| D&D portrait | About founder portrait; gallery |
| Profits dog (dark) | About "The business side" |
| Agent 44-C comic | Ecosystem page beside AI Helpdesk 2.0 |
| Posters (Tycoon Empire, credits cropped; Everyone Is Watching; WANTED Captain Rewind), Thor viking, gold-eyes grin, beanie portrait, sketches, pups, sorceress (unlabeled beyond "Sorceress") | Media gallery (20 tiles, hand-written captions/alt) |
| Music | Media page: 6 tap-to-play tracks, one at a time; Saturn Gold Tycoon marked Theme song (also on Twitch) |

### Twitch page
No schedule. "New show coming soon" + Follow button to twitch.tv/saturngoldtycoon + QR. Monday Night Cooked not mentioned. Dead by Daylight featured-game section and the Twitch iframe removed (show is offline).

### Not used (and why)
- It's Boogey Time poster — Dead by Daylight / WCF trademarks.
- SGT crop-guide screenshot — layout guide, not display art.
- Monday Night Cooked flyer — show is offline.
- thor-hammer-smile / thor-standing-saturn — collage artifact (smaller copy pasted on top) + black bars; better Thor art used.
- batch-1605 profits dog (white bg) — dark version used.
- batch-1615 sorceress-cartoon — byte-identical to the woman-sorceress file.
- Stream Ending 2–4, meteor 2–3 — variants; one of each used.
- Second Bombs Over Saturn upload — identical duplicate.
- Thor chibi crop and sgt-logo-nebula as a header logo — generated but not placed (header keeps the transparent SGT logo; nebula rectangle looks wrong at 44px).

### Checks
Link check 610 local refs, 0 broken. No "784" in any page/CSS/JS. 971-THOR and +12169718467 on all 12 pages. CNAME byte-identical. No horizontal overflow at 390px or 1440px on any page. Site total 34 MB (audio 17 MB, images 16 MB, video 1.6 MB); audio/video are preload="none", so pages don't download them until tapped/on-screen.

## Separation restructure (Dec 28, 2026, after Ronald's 17:04 rule)
Rule: one site, SGT Ecosystems as a neutral hub; Tech-Hub and the Saturn Gold Tycoon streamer never linked or cross-promoted; merch shared.
- Layout: three section types in build.py `page(sec=...)` — `hub` (home, ventures, about, updates, 404), `tech` (Tech-Hub, Services & pricing, Book), `brand` (Watch/Twitch, Media, Orbit Suck, Merch). Each has its own footer.
- Book-a-Repair button, Tech-Hub sub-nav and sticky Call/Free-quote bar only on tech pages. Global nav lists every venture.
- Tech-Hub: removed Thor ERROR art, Technical Difficulties band, "Why 971-THOR?" FAQ, "Meet Saturn" wording (now "Meet your technician"). Starfield SGT logo instead. Neutral SGT favicon. LocalBusiness schema only here, no sameAs.
- Home: neutral hero "Every venture. One address." with ringed SGT logo, six equal venture doors, Orbit Suck band. Removed services/prices, reviews, Thumbtack/Navy row, Tech-Hub CTA band and LocalBusiness schema.
- Brand pages: removed every Tech-Hub CTA (Twitch "PC crash" Thor band, Media repair band, game "computer lagging" box). Added shared merch teaser. Brand footer: mark, QR, socials, no phone/email. Separate `Saturn Gold Tycoon` Organization schema with Twitch sameAs only on brand pages; SGT Ecosystems Org schema has no sameAs.
- Merch: shared coming-soon page (stickers, hats, more), cast grid of mascot, 4 emotes, Thor, astro pup, halo pup, symbol. No prices, no email; "Follow for the drop" goes to Instagram.
- About: parent-of-independent-ventures page; venture cards, "The mark" section, profits dog with neutral copy. No founder portrait/caricature, no Tech-Hub pitch.
- Ventures + Updates: neutral copy, no "points people back", no Tech-Hub "keeps the lights on", no AI Helpdesk/tech-support tie.
- 404: SGT logo only.
- Tools: build/check_separation.py (grep rules per section, 0 violations), build/shoot.js (390/1440 screenshots, 0 horizontal overflow). Links: 535 local refs, 0 broken. No "784". CNAME byte-identical. PRICES unchanged; no lessons.

## Dec 28, 2026 (~18:45): hat fix, phone helpdesk pill, brand-usage pass
- Gold Mark Dad Hat mockup rebuilt: Ronald's real symbol art (merch-designs/print/symbol-mark.png) composited as gold embroidery on a blank black dad hat; not redrawn. New Gold Mark Tee mockup made the same way (merch-designs/mockups/tee-symbol.webp).
- merch.html hero is now the SGT Planet Hoodie.
- Phones: AI Helpdesk 2.0 bubble is a 44px icon pill in the bottom-right corner (label kept for screen readers via aria-label), still above the Tech-Hub Call bar.
- Brand rules: wordmark removed from twitch.html and the Wordmark Tee replaced by the Gold Mark Tee (wordmark = splash/loading only); Home hero rebuilt as a centered headline over a gold planet horizon, big SGT logo removed (SGT = nav/avatar/favicon); symbol mark only as a faint watermark (home hero, hub/brand footers) and on merch: footer badge, About "the mark" section, gallery tiles 17/18 and the merch "gold mark" design tile removed; favicon and JSON-LD logo now SGT everywhere. Tech-Hub's big SGT-logo photo replaced by a realistic kitchen-table repair photo. 404 logo shrunk.

## 2026-12-28 ~20:30 EST — Link separation pass (local draft only, nothing pushed)
Ronald 20:20: "the acting page should only be accessible by those searching for it. The tech page shouldn't lead to anything sgt but merch only streaming and acting overlap"
Ronald 20:22: "Games can connect to all as well... each page can have a games page link prominent with other options"
- Navs are now per section (NAVS in build.py). Free Games is a prominent violet header button on every page (shows "Games" on phones); Free Games + Merch are the shared connectors.
- Acting: unlisted. Removed from global nav, Home doors, Ventures, About, all footers. Still at /acting.html, in sitemap.xml, no noindex, title "Ronald Young — Actor & Voice Talent, Northeast Ohio". Own header/footer (RONALD YOUNG brand) linking only to Saturn Gold Tycoon, Free Games, Merch.
- Tech-Hub: header brand -> Tech-Hub home ("SGT TECH-HUB"); nav = Tech-Hub, Services & pricing, Book a visit, Free Games, Merch; footer adds Free games + Merch; "SGT Ecosystems" breadcrumbs removed. AI Helpdesk bubble has no links except the tel: handoff.
- Persona/hub side (Home, Saturn Gold Tycoon, Media, Orbit Suck page, Ventures, About, Updates, Merch, 404): no Tech-Hub links except ONE door on Home; nav = Home, Saturn Gold Tycoon, Free Games, Merch. Tech-Hub and Acting cards removed from Ventures and About. Home now "Three doors." (Tech-Hub, Saturn Gold Tycoon, Merch).
- Free Games page links to Home, Tech-Hub, Saturn Gold Tycoon, Merch (never Acting).
- check_separation.py now also enforces the link graph and exits 1 on any violation.
- Checks: content violations 0, link-graph violations 0, 553 links / 0 broken, CNAME byte-identical, no sideways scroll on all 14 pages at 390px and 1440px.
- Backups of pre-pass sources: build/.bak/

## 2026-12-28 ~21:25 EST — Home tiny all-links row (local draft only)
Ronald 21:21: "The ecosystem homepage should have links to everything at the bottom before disclaimers but very tiny..." / 21:22: "Include Acting in the tiny links"
- index.html ONLY: `.foot-index` row just above the copyright line, 11.5px muted text, gold on hover, wraps on phones. Links: SGT Tech-Hub, Services & pricing, Book a visit, Saturn Gold Tycoon, Media & music, Acting, Free Games, Orbit Suck, Immortal Portal (ecosystem.html#immortal-portal), Merch, AI Helpdesk 2.0, All ventures, About, Updates, Sitemap.
- CONFIG `home_footer_include_acting` = True (one-line switch). Acting's only inbound link anywhere is this row.
- check_separation.py: row must exist on Home only; Home's Tech-Hub links are checked excluding the row (still max 1 door); Acting must appear exactly once in the row when the flag is on, zero when off, and nowhere else on any page.
- Checks: content 0, link-graph 0, 568 links / 0 broken, CNAME byte-identical, no sideways scroll at 390/1440.

## 2026-12-28 ~21:30 EST — Home tiny row trimmed and organized (local draft only)
Ronald 21:24: "You don't need every link just the important ones and more organized"
- `.foot-index` row on Home now has 6 links in this order: Tech-Hub · Saturn Gold Tycoon · Acting · Free Games · Merch · About. Removed Services & pricing, Book a visit, Media, Orbit Suck, Immortal Portal, AI Helpdesk, All ventures, Updates and Sitemap.
- Desktop: one centered line with dot separators. Phone (≤600px): a neat 3×2 grid with no dots.
- `home_footer_include_acting` is still True. Acting is linked exactly once on the site, from this row. Checker rules are unchanged.
- Checks: content 0, link-graph 0, 559 links / 0 broken, CNAME byte-identical, no sideways scroll at 390/1440.
- Open: the bigger footer columns above the row (Enterprises / Play & Create / SGT Ecosystems) overlap with it. Ask Ronald whether to keep them.

## 2026-12-28 21:45–21:58 EST — Ronald's voice-call pass (local draft only, nothing pushed)
- Home hero: SGT planet emblem with gold glow above kicker, refined gold Orbitron "SGT ECOSYSTEMS, LTD." kicker with gold rules, tighter bolder headline, brighter gold "One address.", crisper gold planet-horizon glow, subtle star field, crisper gold symbol watermark at right, bigger glowing nav logo. Hero "Free games" button removed (header already has it).
- Duplicates removed: Home hero "Free games"; twitch hero "Free games" and second "Follow on Twitch"; merch hero "Play free while you wait" and bottom repeat "Get notified"; 404 "Free games"; Tech-Hub services hero "Book a visit"/"Get a free quote" (kept in bottom band); arcade cards' "How to play" (now once in featured banner); twitch converge row's "Free games" tile.
- Saturn Gold Tycoon page rebuilt: offline status pill, headset-mascot hero, catchphrase ticker, Meet the crew (Thor mode, Business Dog, Cute-ston, Dusty, Agent 44-C, Captain Rewind), show-package scene grid, pokeable emotes, Discord community card with QR, socials, theme song, merch band.
- Free Games: featured Orbit Suck banner with big gold Play button (shows "Launching soon" until game_url is set).
- Merch: featured "Gold Mark" collection (approved hat + tee). Hype Tee kept as-is pending Ronald's change details.
- Tech-Hub: light character accent (small Agent 44-C note above services); services hero gets trust pills (flat rates, $50 diagnostic credited, written invoice, parts quoted first).
- AI Helpdesk bubble: Agent 44-C face added to the bubble (not on Acting).
- Acting: no characters; name heading gets a clean white sheen.
- Checks: separation 0 violations, link-graph 0, 588 links 0 broken, CNAME md5 unchanged, overflowX 0 on all 14 pages at 390px and 1440px.

## 2026-12-28 ~22:20 EST — Home page v2 (local draft only)
Ronald: Home is the SGT Ecosystems title page; current one "pretty good to start with" but "too bare". Refs: media companies that dabble in tech (Linus Media Group, Night, Corridor, Dude Perfect) + Virgin/Tiny/Tesla master plan.
- Hero kept (planet emblem, gold horizon, deep space). New DRAFT copy: H1 "Tech. Entertainment. Play."; lede "SGT Ecosystems is one company with four enterprises: in-home tech support, a streaming channel, free browser games and a merch store. Each one has its own page."; CTAs "Explore the ecosystem" (#ecosystem) + "What we're building" (#plan); Fix/Watch/Play/Wear tags. "Every enterprise. One address." and "Pick a door" removed.
- "Four enterprises. One orbit." image cards: Tech-Hub (kitchen-table repair photo), Saturn Gold Tycoon (Starting Soon screen), The Arcade (Orbit Suck key art; "Open the arcade", not "Free Games"), SGT Merch (approved hoodie). Acting no card.
- "What we're building / The plan, in plain words." founder note signed Ronald Young, 4 steps, known facts only.
- "Latest from the ecosystem / Coming up." rail: Orbit Suck, Immortal Portal, The Gold Mark, The new show. Each links only to its own page.
- Removed: old three doors, more-row, Orbit Suck game band. Tiny link row, footer, helpdesk unchanged. No stats.
- Checks: separation 0, link-graph 0, 604 links/0 broken, CNAME md5 unchanged, overflowX 0 at 390/1440.
- Backups: build/.bak/build.py.20261229-031049-home, style.css.20261229-031049-home.

## 2026-12-29 — Streaming page (twitch.html) rebuilt, LOCAL DRAFT
Ronald (voice): the priority on this page is "the stream"; follow, subscribe, share; merch is not the priority.
- New layout: headline "Catch the stream." → big Twitch player embed (channel saturngoldtycoon; parent = saturngoldtycoon.com + www + current host via script.js) → ONE gold "Follow on Twitch" button + "Share the stream" (Web Share API, copy-link fallback).
- Schedule card says "Coming soon" (no invented times). "Everywhere else" card: YouTube, TikTok, Instagram, X, Discord chips (Twitch left out to avoid a duplicate; Facebook omitted because there's no URL yet).
- Small bottom strip: Free games, Merch ("Store opening soon").
- Removed: crew grid, stream-screen package, emote wall, Discord/QR card, theme-song player, merch band, ticker, mascot hero art.
- Footer on this page only: dropped the Follow column + Twitch QR (already on page). Other pages unchanged.
- Symbol mark used only as a faint background watermark. No Tech-Hub/Acting links. check_separation: 0 / 0. CNAME identical. Overflow 0 desktop + mobile; no console errors.
