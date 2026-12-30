"""Turn Ronald's Dec 28 2026 marketing uploads into web-ready site art.
Run inside run-sandboxed (user-supplied files):
  run-sandboxed --input source-marketing --output build/brand/ -- python3 build/assets_process.py source-marketing build/brand
Writes .webp + .jpg/.png fallbacks into build/brand/ (and build/brand/gallery/, build/brand/site/).
"""
import sys, os
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

SRC, OUT = sys.argv[1], sys.argv[2]
for d in ('', 'gallery', 'site'):
    os.makedirs(os.path.join(OUT, d), exist_ok=True)

def S(p):
    return Image.open(os.path.join(SRC, p)).convert('RGB')

def save(im, name, max_side=None, q=80, alpha=False):
    im = im.copy()
    if max_side:
        im.thumbnail((max_side, max_side), Image.LANCZOS)
    base = os.path.join(OUT, name)
    if alpha:
        im.save(base + '.webp', quality=q + 6, method=6)
        im.save(base + '.png', optimize=True)
    else:
        im = im.convert('RGB')
        im.save(base + '.webp', quality=q, method=6)
        im.save(base + '.jpg', quality=q + 4, optimize=True, progressive=True)
    print(name, im.size)

def cut_white(im, thr=232, feather=1.5, pad=0.04):
    """Flood-fill near-white from the borders -> transparent. Inner whites (eyes, teeth) are kept."""
    a = np.asarray(im).astype(np.float32)
    mn = a.min(axis=2)
    white = mn > thr
    lab, _ = ndimage.label(white)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(edge))
    bg = ndimage.binary_opening(bg, iterations=1)
    fg = ~bg
    fg = ndimage.binary_fill_holes(fg)
    alpha = np.asarray(Image.fromarray((fg * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(feather))).astype(np.float32)
    # de-fringe: pull light halo pixels toward their own colour against white
    al = alpha / 255.0
    rgb = a.copy()
    edgeband = (al > 0.02) & (al < 0.98)
    rgb[edgeband] = np.clip((a[edgeband] - 255 * (1 - al[edgeband][:, None])) / np.maximum(al[edgeband][:, None], 0.2), 0, 255)
    out = Image.fromarray(np.dstack([rgb, alpha]).astype(np.uint8), 'RGBA')
    out = out.crop(out.getbbox())
    side = int(max(out.size) * (1 + pad))
    sq = Image.new('RGBA', (side, side), (0, 0, 0, 0))
    sq.paste(out, ((side - out.width) // 2, (side - out.height) // 2), out)
    return sq

def black_to_alpha(im, gain=1.6):
    a = np.asarray(im).astype(np.float32)
    mx = a.max(axis=2)
    al = np.clip(mx / 255.0 * gain, 0, 1)
    rgb = np.clip(a / np.maximum(al, 1e-3)[..., None], 0, 255)
    out = Image.fromarray(np.dstack([rgb, al * 255]).astype(np.uint8), 'RGBA')
    return out.crop(out.getbbox())

# ---------------------------------------------------------------- emotes (hi-res cartoons, white bg)
for src, name in [('batch-1612b/emote-angry-hires.jpg', 'emote-angry'),
                  ('batch-1612b/emote-smug-hires.jpg', 'emote-smug'),
                  ('batch-1612b/emote-hype-hires.jpg', 'emote-hype'),
                  ('batch-1612b/emote-gamer-headset-hires.jpg', 'emote-gamer'),
                  ('batch-1613/emote-dizzy-saturn-eyes-hires.jpg', 'emote-dizzy')]:
    e = cut_white(S(src)).resize((640, 640), Image.LANCZOS)
    save(e, name, alpha=True, q=82)
    pv = Image.new('RGBA', e.size, (14, 12, 24, 255)); pv.alpha_composite(e)
    pv.convert('RGB').save(os.path.join(OUT, '..', 'mascot-out', f'_preview-{name}.jpg'))

# Thor emote sheet panels (black-framed sheet, 1024x1536)
sheet = S('batch-1605/thor-emote-sheet.jpg')
save(sheet.crop((518, 1050, 1024, 1470)), 'thor-error', q=80)
save(sheet.crop((760, 790, 1020, 1048)), 'thor-raid', q=82)
save(sheet.crop((518, 800, 768, 1048)), 'thor-shades', q=82)
save(sheet.crop((0, 135, 512, 740)), 'thor-chibi', q=80)

# ---------------------------------------------------------------- Thor art next to the phone
save(S('batch-1615/thor-viking-full-body-lightning.jpg'), 'thor-viking', max_side=1100, q=76)
tg = S('batch-1609/thor-gold-sketch-hammer.jpg')
save(tg, 'thor-gold-sketch', max_side=720, q=78)

# ---------------------------------------------------------------- SGT symbol mark (Saturn symbol + Au + monocle)
wb = cut_white(S('batch-1609/sgt-symbol-logo-white-bg.jpg'), thr=236, pad=0.02)
save(wb, 'symbol-mark', max_side=900, alpha=True, q=82)
fav = wb.copy(); fav.thumbnail((512, 512), Image.LANCZOS)
save(fav, 'site/symbol-mark-512', alpha=True)
for size, fn in [(64, 'favicon.png'), (180, 'apple-touch-icon.png')]:
    t = wb.copy(); t.thumbnail((size, size), Image.LANCZOS)
    if fn.startswith('apple'):
        bgc = Image.new('RGBA', (size, size), (6, 6, 11, 255))
        t.thumbnail((int(size * .86), int(size * .86)), Image.LANCZOS)
        bgc.alpha_composite(t, ((size - t.width) // 2, (size - t.height) // 2)); t = bgc
    else:
        c = Image.new('RGBA', (size, size), (0, 0, 0, 0)); c.alpha_composite(t, ((size - t.width) // 2, (size - t.height) // 2)); t = c
    t.save(os.path.join(OUT, 'site', fn), optimize=True)
save(S('batch-1613/sgt-symbol-logo-chain-epic.jpg'), 'symbol-epic', max_side=1206, q=76)

# ---------------------------------------------------------------- home hero wordmark (black bg -> screen blend in CSS)
wm = S('batch-1613/saturn-gold-tycoon-wordmark.jpg').crop((120, 150, 1110, 600))
save(wm, 'wordmark', max_side=990, q=80)

# ---------------------------------------------------------------- social preview (1200x630) from high-res SGT logo
lg = S('batch-1605/sgt-logo-nebula.jpg')  # 1206x769
og = lg.crop((3, 69, 1203, 699))
og.save(os.path.join(OUT, 'site', 'og-sgt.jpg'), quality=84, optimize=True, progressive=True)
save(lg, 'sgt-logo-nebula', max_side=1206, q=78)

# ---------------------------------------------------------------- Tech-Hub / 404 banners
save(S('batch-1615/technical-difficulties.jpg'), 'tech-difficulties', max_side=1206, q=76)
save(S('batch-1615/technical-difficulties-thor.jpg'), 'tech-difficulties-thor', max_side=1206, q=76)

# ---------------------------------------------------------------- About / Projects
save(S('batch-1609/profits-dog-dark-bg.jpg'), 'profits-dog', q=82)
save(S('batch-1609/ronald-dnd-gamer-portrait.jpg'), 'portrait-dnd', max_side=1000, q=78)
save(S('batch-1605/agent-44c-comic.jpg'), 'agent-44c', max_side=807, q=80)

# ---------------------------------------------------------------- Twitch
save(S('batch-1612/twitch-join-flyer-dnd.jpg'), 'twitch-join', max_side=1000, q=78)
save(S('batch-1605/stream-starting-soon.jpg'), 'scene-starting', max_side=960, q=78)
save(S('batch-1605/be-right-back.jpg'), 'scene-brb', max_side=960, q=78)
save(S('batch-1612b/just-chatting-still.jpg').crop((0, 63, 1206, 741)), 'scene-chatting', max_side=960, q=78)
save(S('batch-1612b/stream-ending-still.jpg').crop((0, 63, 1206, 741)), 'scene-ending', max_side=960, q=78)

# QR (gold on white). Re-threshold so modules are crisp, keep his gold colour.
qr = S('batch-1605/qr-code.jpg')
g = np.asarray(qr.convert('L')).astype(np.float32)
dark = g < 200
big = Image.fromarray((~dark * 255).astype(np.uint8)).resize((qr.width * 4, qr.height * 4), Image.NEAREST)
b = np.asarray(big) < 128
rgb = np.where(b[..., None], np.array([150, 112, 22], np.float32), np.array([255, 253, 246], np.float32))
q2 = Image.fromarray(rgb.astype(np.uint8))
q2 = q2.filter(ImageFilter.MedianFilter(5))
q2.save(os.path.join(OUT, 'site', 'twitch-qr.png'), optimize=True)
print('twitch-qr', q2.size)

# ---------------------------------------------------------------- Media gallery (name: source, crop)
G = [
 ('01-tycoon-empire', 'batch-1605/tycoon-empire-poster.jpg', (0, 0, 1024, 1400)),   # credits gibberish cropped off
 ('02-everyone-is-watching', 'batch-1605/everyone-is-watching-poster.jpg', None),
 ('03-wanted-captain-rewind', 'batch-1615/wanted-poster-captain-rewind.jpg', (0, 0, 880, 1130)),  # AI sparkle mark cropped off
 ('04-thor-viking', 'batch-1615/thor-viking-full-body-lightning.jpg', None),
 ('05-gold-eyes', 'batch-1612/ronald-gold-eyes-grin.jpg', None),
 ('06-dnd-portrait', 'batch-1609/ronald-dnd-gamer-portrait.jpg', None),
 ('07-dnd-beanie', 'batch-1612b/ronald-dnd-portrait-beanie.jpg', None),
 ('08-gold-sketch', 'batch-1609/ronald-gold-sketch-shirtless.jpg', None),
 ('09-thor-gold-sketch', 'batch-1609/thor-gold-sketch-hammer.jpg', None),
 ('10-astro-pup', 'batch-1609/astro-puppy-console.jpg', None),
 ('11-halo-pup', 'batch-1609/halo-pup-popcorn.jpg', None),
 ('12-sorceress', 'batch-1609/woman-sorceress-glasses.jpg', None),
 ('13-profits-dog', 'batch-1609/profits-dog-dark-bg.jpg', None),
 ('14-scream-sketch', 'batch-1605/scream-sketch-1.jpg', None),
 ('15-grin-sketch', 'batch-1605/grin-sketch-2.jpg', None),
 ('16-agent-44c', 'batch-1605/agent-44c-comic.jpg', None),
 ('17-symbol-mark', 'batch-1605/sgt-symbol-logo-graffiti.jpg', None),
 ('18-sgt-nebula', 'batch-1612/sgt-logo-nebula-purple.jpg', None),
 ('19-thor-sheet', 'batch-1605/thor-emote-sheet.jpg', (0, 130, 1024, 1475)),
 ('20-tech-difficulties', 'batch-1615/technical-difficulties-thor.jpg', None),
]
for name, src, crop in G:
    im = S(src)
    if crop:
        im = im.crop(crop)
    save(im, 'gallery/' + name, max_side=900, q=76)
print('done')
