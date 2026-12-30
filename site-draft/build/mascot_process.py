"""Cut out Ronald's mascot art for the site. Run inside run-sandboxed (user-supplied JPGs).
usage: python3 mascot_process.py <srcdir> <outdir>
"""
import sys, os
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

src, out = sys.argv[1], sys.argv[2]

# ---- ring-headset: white background -> true alpha, keeping the gold glow ----
im = Image.open(os.path.join(src, 'ring-headset.jpg')).convert('RGB')
im = im.resize((im.width * 2, im.height * 2), Image.LANCZOS)
a = np.asarray(im).astype(np.float32)
mn = a.min(axis=2)
white = mn > 232
lab, n = ndimage.label(white)
sizes = ndimage.sum(white, lab, range(1, n + 1))
bg = np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s > 400])
core = ndimage.binary_erosion(~bg, iterations=7)
core = ndimage.binary_fill_holes(core) & ~bg
core = ndimage.binary_opening(core, iterations=3)
# keep only the biggest core blob (the character), so ring sparkles get colour-to-alpha
lab2, n2 = ndimage.label(core)
if n2:
    s2 = ndimage.sum(core, lab2, range(1, n2 + 1))
    core = lab2 == (int(np.argmax(s2)) + 1)
core_soft = np.asarray(Image.fromarray((core * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))).astype(np.float32) / 255
# colour-to-alpha against white
cta = (255 - mn) / 255.0
cta = np.clip(cta, 0, 1)
alpha = np.maximum(core_soft, cta)
alpha[bg & (core_soft < 0.05)] = np.clip(cta[bg & (core_soft < 0.05)] * 1.0, 0, 1)
safe = np.maximum(alpha, 1e-3)[..., None]
rgb = (a - 255 * (1 - alpha[..., None])) / safe
rgb = np.clip(rgb, 0, 255)
# where core is solid keep original colours
rgb = rgb * (1 - core_soft[..., None]) + a * core_soft[..., None]
rgba = np.dstack([rgb, alpha * 255]).astype(np.uint8)
res = Image.fromarray(rgba, 'RGBA')
res = res.crop(res.getbbox())
res.save(os.path.join(out, 'mascot-ring.png'), optimize=True)
res.save(os.path.join(out, 'mascot-ring.webp'), quality=90)
# preview on site background to judge fringes
bgc = Image.new('RGBA', res.size, (10, 10, 18, 255)); bgc.alpha_composite(res)
bgc.convert('RGB').save(os.path.join(out, '_preview-mascot-ring-dark.png'))

# ---- emotes (black bg): circular badge tiles ----
for name in ['sleep', 'angry']:
    e = Image.open(os.path.join(src, name + '.jpg')).convert('RGB')
    ea = np.asarray(e).astype(np.float32)
    fg = ea.max(axis=2) > 28
    ys, xs = np.where(fg)
    cx, cy = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2
    side = int(max(xs.max() - xs.min(), ys.max() - ys.min()) * 1.06)
    box = (int(cx - side / 2), int(cy - side / 2), int(cx - side / 2) + side, int(cy - side / 2) + side)
    sq = e.crop(box).resize((512, 512), Image.LANCZOS)
    # black -> alpha (colour-to-alpha against black), so it sits on any dark tile
    s = np.asarray(sq).astype(np.float32)
    mx = s.max(axis=2)
    al = np.clip(mx / 255.0 * 1.8, 0, 1)
    solid = ndimage.binary_fill_holes(mx > 40)
    solid = ndimage.binary_erosion(solid, iterations=3)
    soft = np.asarray(Image.fromarray((solid * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2))).astype(np.float32) / 255
    al = np.maximum(al, soft)
    rgb = s / np.maximum(al, 1e-3)[..., None]
    rgb = np.clip(rgb, 0, 255) * (1 - soft[..., None]) + s * soft[..., None]
    out_im = Image.fromarray(np.dstack([rgb, al * 255]).astype(np.uint8), 'RGBA')
    out_im.save(os.path.join(out, f'emote-{name}.png'), optimize=True)
    out_im.save(os.path.join(out, f'emote-{name}.webp'), quality=90)
    pv = Image.new('RGBA', out_im.size, (24, 18, 40, 255)); pv.alpha_composite(out_im)
    pv.convert('RGB').save(os.path.join(out, f'_preview-emote-{name}.png'))
print('ok')
