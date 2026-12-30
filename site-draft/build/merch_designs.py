"""Print-ready merch design files from Ronald's marketing art (Dec 28 2026).
Run sandboxed:
  run-sandboxed --input source-marketing --input site/assets/images/IMG_1713.PNG --input build/brand/mascot-ring.png \
     --output merch-designs/ -- python3 build/merch_designs.py source-marketing merch-designs
Outputs (all PNG, 300 dpi tagged):
  merch-designs/print/<name>.png      transparent or full-art print files, ~3000 px long side (upscaled from the sources)
  merch-designs/stickers/<name>.png   sticker versions: die-cut with white border (cut-outs) or rounded-corner kiss-cut (scenes)
  merch-designs/web/<name>.webp       small previews for the site
"""
import sys, os
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
from scipy import ndimage

SRC, OUT = sys.argv[1], sys.argv[2]
LOGO = 'site/assets/images/IMG_1713.PNG'
MASCOT = 'build/brand/mascot-ring.png'
for d in ('print', 'stickers', 'web'):
    os.makedirs(os.path.join(OUT, d), exist_ok=True)

def S(p): return Image.open(os.path.join(SRC, p)).convert('RGB')

def cut_white(im, thr=232, feather=1.2):
    a = np.asarray(im).astype(np.float32)
    white = a.min(axis=2) > thr
    lab, _ = ndimage.label(white)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = ndimage.binary_opening(np.isin(lab, list(edge)), iterations=1)
    fg = ndimage.binary_fill_holes(~bg)
    alpha = np.asarray(Image.fromarray((fg * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(feather))).astype(np.float32)
    al = alpha / 255.0
    rgb = a.copy()
    band = (al > 0.02) & (al < 0.98)
    rgb[band] = np.clip((a[band] - 255 * (1 - al[band][:, None])) / np.maximum(al[band][:, None], 0.2), 0, 255)
    out = Image.fromarray(np.dstack([rgb, alpha]).astype(np.uint8), 'RGBA')
    return out.crop(out.getbbox())

def black_to_alpha(im, gain=1.5, floor=14):
    a = np.asarray(im).astype(np.float32)
    mx = np.clip(a.max(axis=2) - floor, 0, None) / (255 - floor)
    al = np.clip(mx * gain, 0, 1)
    rgb = np.clip(a / np.maximum(al, 1e-3)[..., None], 0, 255)
    out = Image.fromarray(np.dstack([rgb, al * 255]).astype(np.uint8), 'RGBA')
    return out.crop(out.getbbox())

def up(im, long_side=3000):
    s = long_side / max(im.size)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    return im.filter(ImageFilter.UnsharpMask(radius=2, percent=60, threshold=2))

def rounded(im, r=0.06):
    im = im.convert('RGBA')
    m = Image.new('L', im.size, 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, im.width - 1, im.height - 1), radius=int(min(im.size) * r), fill=255)
    im.putalpha(m)
    return im

def diecut(im, border=0.035):
    """White sticker border around the artwork's silhouette."""
    pad = int(max(im.size) * (border + 0.02))
    big = Image.new('RGBA', (im.width + 2 * pad, im.height + 2 * pad), (0, 0, 0, 0))
    big.paste(im, (pad, pad), im)
    a = np.asarray(big.split()[3]) > 40
    a = ndimage.binary_fill_holes(a)
    # grow the silhouette on a 1/4-size mask (cheap), then scale back up
    small = Image.fromarray((a * 255).astype(np.uint8)).resize((big.width // 4, big.height // 4), Image.BILINEAR)
    sm = np.asarray(small) > 60
    r = max(2, int(max(im.size) * border / 4))
    grown = ndimage.distance_transform_edt(~sm) <= r
    mask = Image.fromarray((grown * 255).astype(np.uint8)).resize(big.size, Image.BILINEAR).filter(ImageFilter.GaussianBlur(3))
    mask = mask.point(lambda v: 255 if v > 127 else int(v * 2))
    white = Image.new('RGBA', big.size, (255, 255, 255, 0))
    white.putalpha(mask)
    white.alpha_composite(big)
    return white.crop(white.getbbox())

def kisscut(im, border=0.035):
    im = rounded(im, 0.07)
    pad = int(max(im.size) * border)
    bg = Image.new('RGBA', (im.width + 2 * pad, im.height + 2 * pad), (0, 0, 0, 0))
    ImageDraw.Draw(bg).rounded_rectangle((0, 0, bg.width - 1, bg.height - 1), radius=int(min(bg.size) * 0.09), fill=(255, 255, 255, 255))
    bg.alpha_composite(im, (pad, pad))
    return bg

def save(im, name, sticker):
    im.save(os.path.join(OUT, 'print', name + '.png'), dpi=(300, 300), optimize=True)
    st = sticker(im)
    st.save(os.path.join(OUT, 'stickers', name + '.png'), dpi=(300, 300), optimize=True)
    w = st.copy(); w.thumbnail((640, 640), Image.LANCZOS)
    w.save(os.path.join(OUT, 'web', name + '-sticker.webp'), quality=86, method=6)
    p = im.copy(); p.thumbnail((900, 900), Image.LANCZOS)
    p.save(os.path.join(OUT, 'web', name + '.webp'), quality=86, method=6)
    print(name, im.size, st.size)

# cut-out characters (white backgrounds)
for src, name in [('batch-1612b/emote-hype-hires.jpg', 'emote-hype'), ('batch-1612b/emote-smug-hires.jpg', 'emote-smug'),
                  ('batch-1612b/emote-angry-hires.jpg', 'emote-angry'), ('batch-1612b/emote-gamer-headset-hires.jpg', 'emote-gamer'),
                  ('batch-1613/emote-dizzy-saturn-eyes-hires.jpg', 'emote-dizzy')]:
    save(up(cut_white(S(src)), 2700), name, diecut)

# headset mascot (only a 350 px original exists; already cut out) -> small items only
m = Image.open(MASCOT).convert('RGBA'); m = m.crop(m.getbbox())
save(up(m, 2100), 'mascot-ring', diecut)

# logos
lg = Image.open(LOGO).convert('RGBA'); lg = lg.crop(lg.getbbox())
save(up(lg, 3000), 'sgt-logo', diecut)
save(up(black_to_alpha(S('batch-1615/sgt-symbol-logo-black-glow.jpg'), gain=1.6, floor=18), 3000), 'symbol-mark', diecut)
wm = black_to_alpha(S('batch-1613/saturn-gold-tycoon-wordmark.jpg'), gain=1.25, floor=22)
save(up(wm, 3600), 'wordmark', lambda im: kisscut(Image.alpha_composite(Image.new('RGBA', im.size, (8, 7, 12, 255)), im)))

# full-art scenes -> rounded rectangles
save(up(rounded(S('batch-1609/thor-gold-sketch-hammer.jpg')), 3000), 'thor-gold-sketch', kisscut)
save(up(rounded(S('batch-1609/halo-pup-popcorn.jpg')), 2400), 'halo-pup', kisscut)
save(up(rounded(S('batch-1609/astro-puppy-console.jpg').crop((128, 0, 640, 512))), 2400), 'astro-pup', kisscut)
sheet = S('batch-1605/thor-emote-sheet.jpg')
save(up(rounded(sheet.crop((0, 135, 512, 740))), 2600), 'thor-chibi', kisscut)
save(up(rounded(S('batch-1615/thor-viking-full-body-lightning.jpg'), 0.04), 3600), 'thor-viking', kisscut)
