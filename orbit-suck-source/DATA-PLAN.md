# Data Plan

No external data sources: the artifact is populated by user input and its own actions.

User-supplied asset: "Bombs Over Saturn" MP3 (2 min 26 s), a song Ronald made
with Mureka and sent on 2026-12-28 (~/workspace/user/files/82CA9027-B223-4233-8B63-985512C25953-Bombs_Over_Saturn.mp3).
Copied into client/src/assets/bombs-over-saturn.mp3 and used as the looping
background music, controlled by the Music toggle in settings.

Marketing flair (2026-12-28): Ronald's own brand files from
~/workspace/sgt-site-overhaul/source-marketing/, copied/derived into
client/src/assets/brand/ (backgrounds keyed to transparent for the mark and
emotes, images resized, gold-ring video transcoded HEVC→H.264, theme song
re-encoded at 128 kbps; originals untouched):

- batch-1615/sgt-symbol-logo-black-glow.jpg → sgt-mark.png + favicon.png
  (the Saturn symbol + Au + monocle mark; header, splash, settings, credits)
- batch-1613/saturn-gold-tycoon-wordmark.jpg → wordmark.png (title screen, black keyed to transparent)
- batch-1605/sgt-logo-nebula.jpg → nebula-logo.jpg (title screen backdrop)
- batch-1613/sgt-symbol-logo-chain-epic.jpg → chain-epic.jpg (help banner)
- batch-1612b/emote-hype-hires.jpg, emote-smug-hires.jpg,
  emote-angry-hires.jpg, emote-gamer-headset-hires.jpg and
  batch-1613/emote-dizzy-saturn-eyes-hires.jpg → emote-*.png
  (reactions on clears/chains/gate, title screen, game over)
- videos/gold-ring.mp4 → gold-ring.mp4 + gold-ring-poster.jpg (title screen)
- batch-1612/music/saturn-gold-tycoon.mp3 → saturn-gold-tycoon-theme.mp3
  (second music track in settings; Bombs Over Saturn stays the default)

Declutter pass (2026-12-28, Ronald: "too much of the images... rings are
meant to be around something... less clutter, more pop"): the title screen
is now one hero lockup — sgt-mark.png on a drawn dark planet with a drawn
ring system around it. wordmark.png, nebula-logo.jpg, chain-epic.jpg,
gold-ring.mp4/poster and emote-gamer.png are no longer rendered anywhere
(files kept in client/src/assets/brand/, originals untouched); reaction
emotes now pop in only on big moments.

Brand usage pass (2026-12-28, Ronald's rules): the full name "Saturn Gold
Tycoon" appears only on the splash screen ("Saturn Gold Tycoon presents";
the settings/help mentions are his song title of that name). The Orbit
Suck title now sits centered in the ring on the splash hero planet. The
SGT initials image (nebula-logo.jpg, cropped to brand/sgt-avatar.jpg) is
the avatar: header, credits, page icon, media artwork. The gold symbol
(Saturn glyph + Au + monocle, brand/sgt-mark.png) is strictly a faint
background watermark behind the splash and the game board — no longer
the hero, header, credit or favicon image.

Edgier ring pass (2026-12-28, Ronald: "the ring isn't the one that I
had circling the Orbit Suck. It needs to be like edgier"): the soft
blurred dusty ring bands are gone. The title ring is now drawn after
his own ring — the solid polished-gold band in
source-marketing/canva-gold-saturn-DAHFPwC2Nr0.png, videos/gold-ring.mp4
and the embroidered hats in real-merch/sgt-planet-hats-real.jpg — one
machined metal band, hard beveled edges, dark grooves with lit lips,
faceted diagonal reflections, sharp pointed tips, tilted -13 degrees,
no blur. Title still centered in the ring on the dark planet.

Ring video + logo lettering pass (2026-12-28, Ronald: "I want the gold
ring video I uploaded to circle the word" and "Like Saved by the Bell
in Saturn Gold Tycoon colors style"): the splash hero is now his own
uploaded gold ring video (source-marketing/videos/gold-ring.mp4,
already transcoded to client/src/assets/brand/gold-ring.mp4 +
gold-ring-poster.jpg) playing and looping around the title — one copy
behind the words, a second synced copy clipped to its lower half in
front so the ring's front arc crosses the letters, both screen-blended
so the video's black drops out. No drawn ring. The ORBIT SUCK lettering
is a Saved by the Bell–style logo in SGT colors: chunky Bungee block
letters (SIL Open Font License, latin woff2 bundled from Google Fonts
into client/src/assets/fonts/bungee.woff2), tilted and staggered
letter by letter, thick black outlines, hard offset shadows — ORBIT
gold with a deep-space-purple echo, SUCK bigger in purple with a gold
echo. The same display type carries the in-game header and splash
button.

Solo pass (2026-12-29, Ronald: "the playing vs the computer isn't working...
it's not that kind of game"): the computer opponent was removed entirely —
no archangel board, AI turns, versus score, or win-loss series. Orbit Suck
is now a solo score-chase (score + level, best score saved); difficulty
stays as Easy/Normal/Hard orbit speed only. Planet colors, gold Saturn,
drag/tap/number-key placement, music + toggle, the gold-ring title screen,
and the corner avatar were left untouched.

Black & Gold pass (2026-12-29, Ronald picked look 2 for Orbit Suck,
looks 1+3 for Immortal Portal, "all three to bring both games styles
all together"): reference ~/workspace/sgt-site-overhaul/game-looks/
look-2.png. Orbit Suck reskinned dark/luxe/minimal — black marble
backdrop and panels, brushed-gold primary buttons and hairline gold
edges, glossy reflections; planets are now polished jewel orbs
(amber/citrine/emerald/ruby/onyx/champagne/amethyst/sapphire, same
planet set and colors) with gold bezel rims on a thin gold orbit line,
like a luxury watch face. Shared family touches from the other looks:
painterly warm gold light (look 1) and art-deco gold linework — corner
ticks, double rules, splash sunburst (look 3). Gameplay, solo
score-chase, difficulty-as-speed, gold-ring title video, Saved by the
Bell lettering, music, emotes and brand rules unchanged.

Black & Gold redo (2026-12-29, Ronald: "It looks exactly the same and
janky af... Redo it, give the title the black and gold look too" +
"But keep the saved by the bell and the saturn rings"): the first
pass had only swapped colors, so this one reworks the surfaces. The
title keeps its Saved by the Bell wild lettering and Ronald's gold
ring video, recolored black & gold (ORBIT polished gold/black
outline, SUCK black/gold outline; purple gone from all chrome,
Uranus the planet stays purple). Ring keying softened (alpha ramp +
slight blur) to kill the jagged black fringe. Splash: sunburst
removed, double gold hairline frame, poster layout filling the
screen. Board: gold deco frame, jewel-socket empty cells, planets
render ~50% bigger via a tighter SVG viewBox with larger glyphs.
Orbit: ticked watch-dial gold lines, second faint orbit line, gold
ring gate with no "gate" label, bigger planets. The stray "Gate!"
popup is gone (points only). Scoreboard/header/controls/settings/
overlays all black & gold with larger text; board widened on
desktop (max-w-3xl). Gameplay, music, controls, scores unchanged.

Stable-board pass (2026-12-29, Ronald: "the sizing is all off and
changes the entire board when a planet is selected moved and placed.
It's janky!"): the board resized because the orbit status text wrapped
between one and two lines as a planet was picked/dragged/placed and the
flex grid absorbed the difference; the ready screen also stacked
difficulty + hint below the board, squashing it until Play grew it by a
third, and the score caption wrapped when the best level loaded. Every
section around the grid is now fixed-height (header, scoreboard with a
one-line caption, two-line orbit status, controls), difficulty floats
over the empty ready board, the root uses svh so browser chrome
collapsing mid-drag can't resize it, picked/dragged planets no longer
scale up, the placed planet settles 22px instead of flying 140px, the
orbit roll transitions between its 50ms ticks, and the gold Saturn
crops tighter in grid cells so its sphere matches the other planets.
Gameplay, music, controls, scores and look unchanged.

Vault Orrery redesign + smooth-motion pass (2026-12-29, Ronald: "The
planets stutter or skip as they move" + "Redesign everything except the
title page"): the splash/title page is byte-for-byte the previous design
(black & gold Saved by the Bell lettering in his gold ring video, marble
poster). Everything else was rebuilt as a minted-coin orrery instrument
after look-2: coin gauges for level/score/best, engraved serif numerals,
a black-glass vault slab with socket-ring marble shafts (roman numerals),
glass-marble planets with individual surfaces (craters, continents,
Pluto's heart, Jupiter's spot, brushed gold Saturn) and struck glyph
tags, hairline orbit ellipses with a concentric portal gate, chamfered
vault-plate overlays (difficulty medallions, settings, help, game over)
and gold-ingot buttons. Stutter root cause: a 50ms setInterval
re-rendered the whole board 20x/second while planets animated via a CSS
`left` transition. Motion now runs on requestAnimationFrame, writes
transform-only positions directly to planet elements (no per-frame React
state, no transitions or filters on moving planets, dt clamped so a
dropped frame slows rather than teleports), and dragging moves the ghost
by direct transform. Gameplay, controls, music, planet colours and saved
scores unchanged; board size fixed across ready/play/place (verified in
probe: column bbox identical in all three).

Real-planet colours pass (2026-12-29, Ronald: "the red and orange are
too close choose colors and designs that more closely resemble the
planets they represent while maintaining size... and Gold Saturns"):
planet pieces only — Mercury grey and cratered, Venus pale-cream
cloud swirls, Earth blue oceans with green continents and white
clouds/caps, Mars rusty red with dark plains and polar cap (the only
red; orange removed entirely), Pluto icy tan-brown with dark mottling
and its cream heart, Jupiter strong cream/brown bands with the red
spot, Uranus pale cyan with its upright ring, Neptune deep blue with
dark spot and white streaks. Every pair differs in hue and/or
lightness. The gold Saturn keeps its size and now reads clearly as a
gold planet with wide grooved ring bands, front arc crossing its
face, ring tips tucked inside the board cell so they are not cropped.
Sizes, title page, vault redesign, motion, gameplay, controls, music
and saved scores untouched.
Column cleanup (2026-12-29, Ronald: "the columns are weird now...
with weird lines"): removed the socket rings in every empty cell,
the centre hairline down each shaft and the hairline dividers.
Columns are now plain lanes — one clear gold edge each, plain dark
interior, nothing inside but planets (drop/hint/danger highlights
kept). Column count, sizes and the fixed board layout unchanged.
Deep-space pass (2026-12-29, Ronald: "It should be space themed and
don't force the crossover look... don't force a column in the game
where there are none so it can look like the other game... people
know red dead and gta are rockstar but you're not going to fly a 747
in red dead"): the forced family styling borrowed from Immortal
Portal is gone from every screen after the title — no black marble,
vault plates, coin gauges, art-deco linework, roman shaft numerals
or architectural columns. The game now lives in deep space: dense
starfield, violet/teal/blue nebula, a distant ringed planet, lanes
as soft gravity beams of light with no hard edges or interior lines,
planets floating in open space, a dotted orbital path to a swirling
wormhole gate, starlight-glass HUD readouts and panels, difficulty
as small ringed planets. The link to the other game is subtle brand
DNA only: gold accent colour, the small SGT avatar, Bungee display
type. Title page exactly as before; real-planet looks, gold Saturn,
planet sizes, smooth motion, fixed-size board, gameplay, controls,
music and saved scores untouched.

Etched-symbols pass (2026-12-29, Ronald: "The planet symbols are off
and they look really bad and thrown in they should blend but be
visible"): the tiny black tag with a font glyph at each planet's base
is gone. Each planet's correct astronomical symbol (Mercury ☿, Venus
♀, Earth ⊕, Mars ♂, Pluto ♇, Jupiter ♃, Uranus ♅, Neptune ♆, gold
Saturn ♄) is now drawn as vector strokes at one shared size, centred
on the face and etched into the surface — soft ink in the planet's
own colour family (pale on dark planets, deep ink on the pale ones) over a
rim tone offset toward the shadow side, a touch translucent so the
surface shows through. Saturn's sits in the face its ring leaves
clear, ring arc still crossing over it. Same size at phone and
desktop. Everything else untouched.

Real-planets + hidden-symbols pass (2026-12-29, Ronald: "Drop the
symbols, make the planets themselves look real", then "You can
cleverly hide the symbols amongst the planets like earth's roman
symbol in a cloud formation or mars smoldering in the earth"): the
centred etched glyphs are gone. Every surface was rebuilt richer so
the planet itself is the identity — Mercury's crater fields with
ejecta rays, Venus's layered chevron cloud swirls, Earth's irregular
green-brown continents with shelf glow, cloud wisps, a storm spiral
and both polar caps, Mars's dust regions, dark volcanic plain,
canyons and craters under its white cap, Pluto's mottled highlands
around the big heart ice plain, Jupiter's ten wavy bands with white
ovals and a collared Great Red Spot, Uranus nearly featureless with
a polar hood, Neptune's dark spot with bright companion cloud and
cirrus streaks, gold Saturn's seven gold bands. Each planet's
correct symbol is now hidden inside its own surface in surface
colours: ⊕ as a dashed cloud ring over Earth's ocean, ♂ branded
dark with an ember under-glow in Mars's plain, ☿ in Mercury's
crater shadows, ♀ traced by Venus's cloud swirls, ♃ in Jupiter's
band pigment, ♅ as a faint sheen in Uranus's ice, ♆ in Neptune's
cirrus, ♇ as frost cracks on Pluto, ♄ brushed into Saturn's bands.
Planet sizes unchanged in this pass.

Bigger-board pass (2026-12-29, Ronald: "increase the dimensions of
the game board... when the planets hit the board they shrink and
you cannot tell them apart"): the page column widened (max-w-4xl,
tighter side padding), the scoreboard compressed, and the orbit
stage slimmed, so the board takes the freed height and placed
planets land at (phone) or above (desktop) the orbit planets' size
instead of shrinking. Orbit planets slimmed slightly (60px box) to
meet the board size. Board stays fixed-size across states.

Portal + path pass (2026-12-29, Ronald: "the path they come in on
and follow into the portal and the portal itself are janky... a
great opportunity to reuse art since the other game has portals!"):
the orbit path is now one quadratic Bézier shared by the drawn
dotted line and the planets' motion — planets ride exactly on the
line, ending at the gate's centre, shrinking into it over the last
stretch instead of vanishing beside it. The gate itself is rebuilt
as Immortal Portal's portal: a polished gold ring (conic metallic
gradient, turning slowly) around a swirling golden spiral disc
(three arms of gold sparks, turning the other way, after that game's
portalTexture), a bright breathing core, and the SGT symbol faint
and swaying at its heart. Shared elements match across games, per
Ronald's overlap rule; everything else about Orbit Suck's own space
world is unchanged.

Moon-facts + symbol-lift pass (2026-12-29, Ronald: "Add the moon
landing facts into Orbit Suck" + the hidden symbols are "too hidden
and hardly noticeable"): eight verified one-line facts proving the
Apollo landings happened (retroreflector laser ranging, 842 lb of
moon rocks, LRO photos of the sites, Soviet tracking/congratulations,
Parkes/Honeysuckle Creek receiving Apollo 11's signal, Kaguya and
Chandrayaan imaging the sites, 1969 film tech limits, twelve
moonwalkers across six landings) now rotate as one quiet line on
the ready and game-over panels (fixed height, never during play,
never over the board) and are listed in full under "Moon landing
facts" in Help. The hidden planet symbols were lifted a notch —
each a touch larger, heavier-stroked and stronger in opacity in its
own surface colours — still worked into the terrain, not labels.
Title page, space look, real-planet surfaces, bigger board, planet
sizes, portal, path, smooth motion, gameplay, controls, music and
saved scores untouched.

Prominent-symbols + proof-panel pass (2026-12-29, Ronald: "The
Roman planet symbols should be prominent but hidden into the
planets artwork not from sight" + the facts proving the moon
landing and the round Earth "need to be more prominent"): (1) Every
planet's symbol now spans most of its face, big and bold at a
glance, but still formed BY the planet's own artwork in surface
materials — Mercury's ☿ as crater shadow with a lit-rim offset pass,
Venus's ♀ as cream cloud over a warm cloud shadow, Earth's ⊕ as a
dashed cloud ring and cloud-streak cross, Mars's ♂ branded dark
with a wider ember under-glow, Pluto's ♇ as frost-tan cracks across
the heart ice plain, Jupiter's ♃ in dark band pigment, Uranus's ♅
as bright ice over a deeper-cyan ridge pass, Neptune's ♆ as bright
cirrus, Saturn's ♄ as deep bronze over a bright brushed pass in the
gold bands. No tags, no labels, no pasted-on glyphs. (2) The fact
list is now sixteen verified one-liners — the original eight moon
landing proofs plus eight round-Earth proofs (hull-first ships,
round eclipse shadow, flipped southern sky, hemisphere star fields,
time zones, Earthrise/Blue Marble, great-circle routes,
Eratosthenes) — shown in a dedicated prominent panel on the ready
and game-over screens: gold-bordered panel, category chip
("Moon landing" / "Round Earth"), 1/16 counter, large readable
type, prev/next buttons, slow auto-rotate that restarts on a manual
step; Help lists all sixteen in full under "The proof" in two
labelled groups. Still never during play, never over the board.
Title page, space look, planet surfaces/colors, sizes, bigger
board, portal, path, smooth motion, gameplay, controls, music and
saved scores untouched.

Fact pop-ups pass (2026-12-29, Ronald: "The moon landing facts took
over the start screen... they should be random pop ups like the head
when planets hit the portal... linger out of the play field"): the
"The proof" panel is gone from the ready and game-over screens —
the start screen is clean again. Facts are now random pop-ups
during play, alongside the untouched Tycoon head pop-ups: a random
fact card appears above the play field (fixed over the header,
never over the board or orbit) and lingers ~6.6s before fading.
Triggers, each with its own chance so they feel random: a planet
entering the portal (35%), a clear (40%), a chain (70%), a gold
Saturn (85%), a level-up (80%); never twice the same fact in a row.
Three oblate spheroid Earth facts added to the rotation (equatorial
bulge measurements, weighing less at the equator, satellite orbits
twisting from the bulge), bringing the list to nineteen; Help lists
all nineteen in three labelled groups (Moon landing / Round Earth /
Oblate Earth). Title page, space look, planet symbols and surfaces,
sizes, board, portal, path, smooth motion, gameplay, controls,
music and saved scores untouched.

Level-cap note (2026-12-29, Ronald's standing rule for ALL his
games: "all games max out at 420 levels with 6 alternate endings"):
implementing the cap and six endings is its own design pass, so
per the follow-up's own terms this repair only notes it in the
game — Help now carries a "What's coming" note stating progression
will top out at level 420 with 6 alternate endings decided by the
run, and that until the finale lands the orbit rolls as high as
you can climb. No level cap or endings code yet; the video file
was not touched.

Ring-motion fix (2026-12-29, Ronald: "The title screen ring
animation is bad... I know it's my video and it looks perfect it
just doesn't move right"): the video file was never the problem —
the playback was. (1) Both copies ran through a live SVG key filter
(feColorMatrix + feGaussianBlur), which browsers rasterize on the
CPU per frame: the spin stuttered. The key is now baked in at build
time: gold-ring.mp4 → gold-ring-alpha.webm (VP9, yuva420p,
alpha_mode=1; alpha = clamp(2.4·R − 140) from the red plane,
gaussian-blurred 0.7 — the same ramp and soft edge as the old
filter; verified by compositing a decoded frame over blue: ring
clean, black fully transparent). Browsers with VP9-alpha support
(all but Safari, which drops VP9 alpha and is detected via
canPlayType + vendor) play the WebM with no filter at all; Safari
falls back to the MP4 + the same SVG filter as before.
gold-ring-poster.png (RGBA frame at t=2s from the WebM) replaces
the opaque JPG poster so the pre-load frame has no black box; the
JPG stays on disk unused. (2) The front/back copies were re-synced
by a 400 ms timer hard-seeking past 0.12 s of drift — visible jumps,
and the front arc slid against the back ring between corrections.
They are now phase-locked per animation frame: playbackRate nudges
(0.92/1.08) ease drift under one frame back into step, a hard seek
only past 0.25 s or on the back copy's loop-wrap "seeked" event.
Title art, lettering, ring look, layout and everything else
untouched.

Mission Control pup pass (2026-12-29, Ronald: "I need mission
control pup to be delivering these facts... I need them to trigger
less but stay longer... and I need more facts! Way more!"): the
fact pop-up is now a Mission Control transmission — the headset
emote (brand/emote-gamer.png, the crew's mission-control pup art)
in a gold-ringed roundel beside a "Mission Control" label, the
category chip and the fact. Trigger chances roughly halved on the
same moments (portal 18%, clear 20%, chain 35%, gold Saturn 45%,
level-up 40%) and each pop-up stays ~13s (timeout and fact-pop
animation both doubled from 6.6s). Fifteen more verified facts
added, all supplied word-for-word in the request: seven Moon
landing (hammer-and-feather drop, unweathered footprints, ham
radio listeners, Jodrell Bank, Apollo 12 / Surveyor 3, 400,000
Apollo workers, experiments left behind), five Round Earth
(Foucault's pendulum, circumnavigators, one round eclipse shadow
seen everywhere at once, watching the ISS on schedule, pilots and
sailors navigating by the globe) and three Oblate Earth
(Chimborazo farther from the centre than Everest, precision
scales calibrated for local gravity, Newton predicting the bulge
in 1687) — 34 facts total; Help lists all of them in the same
three groups automatically. Title page, clean start screen, head
pop-ups, planet symbols/surfaces, board, portal, path, motion,
gameplay, controls, music and saved scores untouched.

Ring-motion fix, round two (2026-12-29, Ronald: "It stutters or
jerks" on iPhone + "It also stops, restarts and jumps back..."):
round one never touched the Safari/Apple path, which still ran
the MP4 through the live SVG key filter — Safari rasterizes SVG
filters on the CPU per frame, and that was the iPhone stutter.
The filter and its #gold-ring-key SVG are gone entirely; the
fallback now plays the plain MP4 with mix-blend-mode: screen
(the clip is gold on pure black, screen drops the black exactly,
one GPU composite). Frame-checking the clip also showed its last
frame does not match its first (SSIM ~0.80 — the ring ends at a
different angle), so any plain loop visibly jumps back, and a
native loop restart freezes for a few frames first. The videos
no longer loop natively on either path: each layer (behind the
words, in front of them) is a pair of decks that crossfade for
0.8 s across the loop point — the standby deck restarts from the
top while the outgoing deck plays out, the retired deck pauses
and rewinds only while fully faded out, and nothing hard-seeks
during play (front/back sync inside a deck is playbackRate
nudges only, as before). Playback also waits until every copy
can play through / is buffered to the end before starting (the
poster covers the wait), so no copy stalls mid-spin to top up;
a deck the system pauses anyway is resumed on return/tap.
Video files themselves untouched, as ever. Title art, lettering,
ring look, layout and everything else unchanged.

Ring-motion fix, round three + SFX re-voice (2026-12-29, Ronald:
"Ring doesn't move at all. Sound effects are mid."): round two's
deck system gated the start on ALL FOUR video copies reporting a
full buffer (readyState 4 / buffered to the end) before anything
played. Desktop browsers buffer paused videos, so it passed every
test here; iOS Safari does not buffer a non-playing video to the
end, so on Ronald's iPhone the gate never opened, play() was never
called and the ring sat on the poster forever. The deck machinery
is deleted entirely. What plays now is a seamless-loop derivative
baked at build time (originals untouched): gold-ring.mp4 →
gold-ring-loop.mp4 (the clip's tail blended into its head at the
loop point, trimmed to 7 s so the first and last frames coincide —
measured SSIM 0.999 between them, vs ~0.80 for the raw clip's
ends), then gold-ring-alpha-loop.webm derived from the looped MP4
with the same alpha recipe as round one (alpha = clamp(2.4·R −
140) from the red plane, gaussian blur 0.7, VP9 yuva420p
alpha_mode=1), and gold-ring-poster.png regenerated as an RGBA
frame of the looped clip. Playback is two plain autoplaying
native-loop videos (behind the words, in front of them), started
on mount and on canplay, resumed on visibility return / tap, the
front copy glued to the back with playbackRate nudges only. No
gates, no decks, no seeking timers. Sound effects re-voiced at
the same time: the single-oscillator beeps are now layered
synth — an octave-shimmer partial on pitched voices, a reusable
filtered-noise voice (placement tap, portal whoosh, blast body),
bell arpeggios for clears/chains, chord landings for level/win,
and a master compressor in the SFX chain so stacked notes don't
clip. Music, gameplay, controls, planet art, facts and saved
scores untouched.

Mission Control strip pass (2026-12-29, Ronald: "Move the orbit
suck messages to the bottom not over the scoreboard... give them
their own space"): the Mission Control fact pop-ups no longer float
fixed over the header/scoreboard. They now render in a reserved
strip at the bottom of the game screen, below the controls — a
fixed-height band (148px phone / 140px desktop) that is always
there, so the board never resizes when a transmission arrives, and
a pop-up can never overlap the scoreboard, board or any HUD
element. Between transmissions the bay shows a faint empty panel
outline. Same pup, same card, same triggers, chances, ~13s linger,
fact rotation and self-fade (the fact-pop animation now rises from
below instead of dropping from above). The Tycoon reaction emote's
fixed offset was raised by the strip's height so it still sits at
the board's lower-right corner, clear of the strip. Title page,
ring, gameplay, board, planets, scoreboard, controls, music, SFX
and saved scores untouched.

Smoothed ring swap (2026-12-29, Ronald: "Do it!" — approving the
smoothed ring he already approved for Immortal Portal): Ronald's
original ring files have a baked-in duplicate frame every 5th frame
(24→30fps conversion, measured). The smoothed 60 fps versions —
duplicates removed, gaps filled by motion interpolation from his
own frames, seam-padded — were copied from
~/workspace/sgt-site-overhaul/smoothed-ring/ into
client/src/assets/brand/ as gold-ring-loop-smooth.mp4 (H.264, black
background, Safari/iOS screen-blend path) and
gold-ring-loop-smooth-alpha.webm (VP9 with real alpha channel,
alpha_mode=1, verified). TitlePlanet's two imports now point at
these; platform detection, masks, scale, poster, sync and every
other behavior unchanged. His original ring files
(gold-ring-loop.mp4, gold-ring-alpha-loop.webm and the rest) stay
in the project untouched, just unreferenced by the title screen.
Everything else in the game untouched.

Spacey SFX pass (2026-12-29, Ronald: "Sound effects should be
mysterious and spacey, everything else is a go"): ONLY the sound
effects changed character. The SFX bus gained a feedback echo
(0.42s, dark-filtered) and a generated-impulse reverb (2.8s decay),
and tone/noise voices now swell in slowly instead of striking.
Every effect re-voiced low, slow and distant: pick is a sonar ping
with a fainter answer below, place is a deep gravity settle under
low air, gate is a long airy whoosh rising and falling away over a
sinking tone, clear/chain are D-minor pads blooming note by note,
blast is sub rumble rolling off with no crack, level/win are slow
minor/major-9 pad swells left ringing, lose is a slow descent into
a fading drone. No bright, chirpy or arcade sounds remain. Music
("Bombs Over Saturn" and the SGT theme), title page and ring
playback, planets, facts, gameplay, controls and saved scores
untouched.

Readable-code rebuild (2026-12-29, Ronald: "All code should also be
extremely beginner/human friendly too" + "make sure it looks and
works the same"): the game's client source was rewritten for
readability ONLY — no behavior, look, tuning number, copy string,
asset or saved-score change. The single 3,289-line App.tsx is now
small, single-purpose files with plain descriptive names, a
plain-words header comment at the top of each, section banners, and
comments written for a beginner (state, refs, components and props
are explained where they first appear). App.tsx opens with a "HOW
THIS GAME IS PUT TOGETHER" map of every file. File map:
game/gameRules.ts (rules as pure logic: board, placement, groups,
scoring/chains, levels, difficulty), game/planetTypes.ts (planet
names/colors), game/proofFacts.ts (the 34 Mission Control facts),
game/orbitPath.ts (the Bézier the planets ride + portal spiral),
game/soundEffects.ts (synthesized SFX, same recipes note-for-note),
game/musicPlayer.ts (the music hook + watchdog, unchanged logic),
game/musicTracks.ts (song list), game/savedSettings.ts (localStorage
choices; the four storage keys are byte-identical to before, so
saved music/sfx/difficulty choices survive), components/
PlanetArtwork.tsx (SharedPlanetGradients, planetSymbolPaths,
PlanetPicture — SVG transcribed shape-for-shape), components/
StarBackgrounds.tsx (SplashStarfield, SpaceBackdrop,
SymbolWatermark), components/TitleScreen.tsx (the approved splash:
TitleWithRing keeps the two synced ring copies, VP9-alpha vs
Safari screen-blend detection, masks, poster, lettering, tagline,
footer — verbatim), components/ScoreBoard.tsx, components/
GameBoard.tsx, components/OrbitTrack.tsx (gate included),
components/MissionControlStrip.tsx (reserved bottom strip,
unchanged), components/DifficultyPicker.tsx (+ DifficultyBlurbLine),
components/GameOverScreen.tsx, components/SettingsScreen.tsx,
components/HelpScreen.tsx, components/icons.tsx. Identifier renames
are name-only (Car→PlanetOnBoard, TrackItem→PlanetOnOrbit,
applyPlace→placePlanetOnBoard, BOMB→GOLD_SATURN_COLOR, pace→
paceMultiplier, x→progress, seq→upcomingColors, etc.). theme.css
gained a table-of-contents header and section banners; every rule
is unchanged, and its class names were already plain words.
main.tsx, api.ts and globals.d.ts gained plain-language headers.
Server actions/schema untouched, so saved best scores are
preserved. Immortal Portal gets the same treatment later, per
Ronald's order.
