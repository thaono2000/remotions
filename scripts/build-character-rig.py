#!/usr/bin/env python3
"""Split existing full-body character PNGs into a head layer and a body layer.

The original artwork is only read, never modified. Uses PIL only.

  python3 scripts/build-character-rig.py france-officer

Output: asset-library/characters/rigs/<identity>/
  heads/<expression>.png   head + hat, cropped, with chin anchor in rig.json
  bodies/<pose>.png        full canvas with the original head removed, neck anchor in rig.json
  rig.json                 anchors, face size, source sha256
  qa_matrix.png            every head on every body (visual QA)
"""
import hashlib
import json
import os
import shutil
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, 'assets')

# identity -> sources. 'head': expression name if this file's head is harvested (None = body only).
RIGS = {
    'france-officer': {
        'family': 'M',
        'sources': {
            'french_idle.png': {'pose': 'idle', 'head': None},
            'french_talk.png': {'pose': 'talk', 'head': None},
            'french_react.png': {'pose': 'react', 'head': 'surprised'},
            'french_point.png': {'pose': 'point', 'head': 'stern'},
            'french_arms_crossed.png': {'pose': 'arms_crossed', 'head': None},
            'french_step_01.png': {'pose': 'step_01', 'head': None},
            'french_step_02.png': {'pose': 'step_02', 'head': None},
            # hand overlaps the head: keep the original head, no swapping
            'french_salute.png': {'pose': 'salute', 'head': None, 'fixedHead': True},
        },
    },
    'austria-hungary-officer': {
        'family': 'M',
        'sources': {
            'austria-hungary_idle.png': {'pose': 'idle', 'head': 'stern'},
            'austria-hungary_react.png': {'pose': 'react', 'head': 'wary'},
            'austria-hungary_talk.png': {'pose': 'talk', 'head': None},
            'austria-hungary_point.png': {'pose': 'point', 'head': None},
            'austria-hungary_arms_crossed.png': {'pose': 'arms_crossed', 'head': None},
            'austria-hungary_step_01.png': {'pose': 'step_01', 'head': None},
            'austria-hungary_step_02.png': {'pose': 'step_02', 'head': None},
            'austria-hungary_salute.png': {'pose': 'salute', 'head': None, 'fixedHead': True},
        },
    },
    'germany-officer': {
        'family': 'M-large',
        'topFraction': 0.6,
        'sources': {
            'germany_idle.png': {'pose': 'idle', 'head': 'stern'},
            'germany_talk.png': {'pose': 'talk', 'head': 'talking'},
            'germany_angry.png': {'pose': 'angry', 'head': 'shouting'},
            'germany_point.png': {'pose': 'point', 'head': None},
            'germany_present.png': {'pose': 'present', 'head': None},
            'germany_step_01.png': {'pose': 'step_01', 'head': None},
            'germany_step_02.png': {'pose': 'step_02', 'head': None},
            'germany_salute.png': {'pose': 'salute', 'head': None, 'fixedHead': True},
        },
    },
    'germany-officer-b': {  # files named russia_* (decision 2A)
        'family': 'M-large',
        'topFraction': 0.6,
        'sources': {
            'russia_idle.png': {'pose': 'idle', 'head': 'smug'},
            'russia_explain.png': {'pose': 'explain', 'head': None},
            'russia_react.png': {'pose': 'react', 'head': None},
            'russia_point.png': {'pose': 'point', 'head': None},
            'russia_crossed_arms.png': {'pose': 'arms_crossed', 'head': None},
            'russia_step_01.png': {'pose': 'step_01', 'head': None},
            'russia_step_02.png': {'pose': 'step_02', 'head': None},
            'russia_salute.png': {'pose': 'salute', 'head': None, 'fixedHead': True},
        },
    },
    'britain-officer': {
        'family': 'M',
        'sources': {
            'british_wwi_officer_meme_character.png': {'pose': 'idle', 'head': 'stern'},
            'skeptical_british_wwi_officer_cartoon.png': {'pose': 'skeptical', 'head': 'skeptical'},
            'startled_british_officer_in_defensive_pose.png': {'pose': 'startled', 'head': 'startled'},
            'wwi_britain_officer_explaining.png': {'pose': 'explain', 'head': 'talking'},
            'pointing_british_officer_in_uniform.png': {'pose': 'point', 'head': None},
            'marching_british_officer_cartoon.png': {'pose': 'walk', 'head': None},
            'britain_officer_marching_forward.png': {'pose': 'walk_front', 'head': None},
            'angry_wwi_officer_rallying_pose.png': {'pose': 'rally', 'head': None},
            # teacup touches the face: keep the original head
            'smug_british_officer_sipping_tea.png': {'pose': 'tea', 'head': None, 'fixedHead': True},
        },
    },
}

WHITE_MIN = 226        # face fill threshold (all RGB channels)
OUTLINE_PX = 13        # ink outline added around the face hull
KEEP_CHIN_PX = 34      # bottom band of the old head kept on the body, so a swapped head never leaves a gap
TOP_FRACTION = 0.40    # face is searched in the top part of the canvas


def sha256(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        h.update(f.read())
    return h.hexdigest()


def white_mask(im):
    r, g, b, a = im.split()
    t = lambda ch, v: ch.point(lambda p: 255 if p >= v else 0)
    m = ImageChops.multiply(ImageChops.multiply(t(r, WHITE_MIN), t(g, WHITE_MIN)), t(b, WHITE_MIN))
    return ImageChops.multiply(m, t(a, 200))


def largest_component(mask, y_limit):
    """Label white components above y_limit with floodfill; return mask of the largest."""
    w, h = mask.size
    work = mask.crop((0, 0, w, y_limit)).copy()
    px = work.load()
    label, best = 1, (0, None)
    step = 6
    for y in range(0, y_limit, step):
        for x in range(0, w, step):
            if px[x, y] == 255:
                ImageDraw.floodfill(work, (x, y), label)
                count = work.histogram()[label]
                if count > best[0]:
                    best = (count, label)
                label += 1
                if label == 255:  # relabel to free values: keep best as 254
                    keep = best[1]
                    work = work.point(lambda p, k=keep: 254 if p == k else (255 if p == 255 else 0))
                    px = work.load()
                    best, label = (best[0], 254), 1
    keep = best[1]
    comp = work.point(lambda p: 255 if p == keep else 0)
    full = Image.new('L', (w, h), 0)
    full.paste(comp, (0, 0))
    return full


def hull(points):
    pts = sorted(set(points))
    if len(pts) < 3:
        return pts
    cross = lambda o, a, b: (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    lower, upper = [], []
    for p in pts:
        while len(lower) >= 2 and cross(lower[-2], lower[-1], p) <= 0:
            lower.pop()
        lower.append(p)
    for p in reversed(pts):
        while len(upper) >= 2 and cross(upper[-2], upper[-1], p) <= 0:
            upper.pop()
        upper.append(p)
    return lower[:-1] + upper[:-1]


def split(path, top_fraction=TOP_FRACTION):
    im = Image.open(path).convert('RGBA')
    w, h = im.size
    face = largest_component(white_mask(im), int(h * top_fraction))
    x0, y0, x1, y1 = face.getbbox()
    fp = face.load()
    edge = []
    for y in range(y0, y1):
        xs = [x for x in range(x0, x1) if fp[x, y]]
        if xs:
            edge += [(xs[0], y), (xs[-1], y)]
    poly = hull(edge)
    head = Image.new('L', (w, h), 0)
    d = ImageDraw.Draw(head)
    d.polygon(poly, fill=255)
    d.line(poly + [poly[0]], fill=255, width=OUTLINE_PX * 2, joint='curve')
    fw = x1 - x0
    # Head region = the connected opaque blob (face, hat, brim, straps, hair) above the chin line,
    # found by flood fill from the face. Hands near the head stay on the body unless they touch it.
    # Beside the face the region stops at 78% of the face height (shoulders/epaulettes start there);
    # only directly under the face does it reach the chin.
    cut = y1 - 6
    side_cut = y1 - int((y1 - y0) * 0.22)
    margin = int(fw * 0.04)
    blob = im.getchannel('A').point(lambda p: 255 if p > 8 else 0)
    db = ImageDraw.Draw(blob)
    db.rectangle((0, cut, w, h), fill=0)
    db.rectangle((0, side_cut, x0 - margin, h), fill=0)
    db.rectangle((x1 + margin, side_cut, w, h), fill=0)
    db.rectangle((0, 0, max(0, x0 - int(fw * 0.5)), h), fill=0)
    db.rectangle((min(w, x1 + int(fw * 0.5)), 0, w, h), fill=0)
    ImageDraw.floodfill(blob, ((x0 + x1) // 2, (y0 + y1) // 2), 128)
    comp = blob.point(lambda p: 255 if p == 128 else 0)
    # Below the side cut, keep only what lies within the face outline (+ a little): epaulettes and
    # collar tucked under the round lower corners of the face belong to the body.
    near_face = Image.new('L', (w, h), 0)
    dn = ImageDraw.Draw(near_face)
    dn.polygon(poly, fill=255)
    dn.line(poly + [poly[0]], fill=255, width=(OUTLINE_PX + 6) * 2, joint='curve')
    lower = ImageChops.multiply(comp, near_face).crop((0, side_cut, w, h))
    comp.paste(lower, (0, side_cut))
    region = ImageChops.lighter(comp, head)
    ImageDraw.Draw(region).rectangle((0, y1 + OUTLINE_PX, w, h), fill=0)  # protect the collar
    rb = region.getbbox()
    if rb[2] - rb[0] > fw * 2.1:
        print(f'WARNING {os.path.basename(path)}: head region {rb[2] - rb[0]}px wide '
              f'(face {fw}px) - something attached to the head (hand/arm?)')
    head = region.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(0.8))  # soft edge
    head_alpha = ImageChops.multiply(im.getchannel('A'), head)
    head_img = im.copy()
    head_img.putalpha(head_alpha)
    chin = ((x0 + x1) // 2, y1 + OUTLINE_PX // 2)
    # Body: erase exactly the head region, except the centre of a band just above the chin,
    # which any new head covers (prevents a gap between chin and collar).
    # Near the neck the body continues past the head edge, so there the erase is shrunk 2px and the
    # body stays under the head's soft edge (no see-through seam). Higher up nothing of the body
    # borders the head, so erase fully: a leftover ring of the old hat would show when the head tilts.
    erase = region.copy()
    shrunk = region.filter(ImageFilter.MinFilter(5))
    neck_top = y1 - int((y1 - y0) * 0.3)
    erase.paste(shrunk.crop((0, neck_top, w, h)), (0, neck_top))
    ImageDraw.Draw(erase).rectangle((x0 + int(fw * 0.18), y1 - KEEP_CHIN_PX, x1 - int(fw * 0.18), h), fill=0)
    body_alpha = ImageChops.multiply(im.getchannel('A'), ImageChops.invert(erase))
    # Drop leftover islands (hair/outline specks) not connected to the torso.
    solid = body_alpha.point(lambda p: 255 if p > 8 else 0)
    ImageDraw.floodfill(solid, (chin[0], min(h - 1, y1 + int((y1 - y0) * 0.6))), 128)
    body_alpha = ImageChops.multiply(body_alpha, solid.point(lambda p: 255 if p == 128 else 0))
    body_img = im.copy()
    body_img.putalpha(body_alpha)
    return im, head_img, body_img, {'faceBox': [x0, y0, x1, y1], 'faceWidth': fw, 'chin': list(chin)}


def place(body, head, head_meta, body_meta):
    """Put head on body: chin anchor -> body neck anchor, scaled by face width."""
    s = body_meta['faceWidth'] / head_meta['faceWidth']
    hb = head['image']
    if abs(s - 1) > 0.01:
        hb = hb.resize((round(hb.width * s), round(hb.height * s)), Image.LANCZOS)
    cx, cy = head_meta['chinInCrop']
    out = body.copy()
    nx, ny = body_meta['chin']
    out.alpha_composite(hb, (round(nx - cx * s), round(ny - cy * s)))
    return out


def write_index():
    """Collect every rig.json into one file the Remotion code can import (src/ only allows src JSON)."""
    rigs_dir = os.path.join(ROOT, 'asset-library/characters/rigs')
    index = {}
    for ident in sorted(os.listdir(rigs_dir)):
        p = os.path.join(rigs_dir, ident, 'rig.json')
        if not os.path.exists(p):
            continue
        r = json.load(open(p))
        base = f'asset-library/characters/rigs/{ident}/'
        index[ident] = {
            'family': r['family'],
            'heads': {k: {'src': base + v['file'], 'size': v['size'], 'chin': v['chin'],
                          'faceWidth': v['faceWidth']} for k, v in r['heads'].items()},
            'bodies': {k: {'src': base + v['file'], 'size': v['size'], 'neck': v['neck'],
                           'faceWidth': v['faceWidth'], 'fixedHead': v['fixedHead']} for k, v in r['bodies'].items()},
        }
    out = os.path.join(ROOT, 'packages/example/src/production/rig-data.json')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, 'w') as f:
        json.dump(index, f, indent=1)
        f.write('\n')


def main(identity):
    cfg = RIGS[identity]
    out_dir = os.path.join(ROOT, 'asset-library/characters/rigs', identity)
    for sub in ('heads', 'bodies'):  # generated output only; originals live in assets/
        shutil.rmtree(os.path.join(out_dir, sub), ignore_errors=True)
    os.makedirs(os.path.join(out_dir, 'heads'), exist_ok=True)
    os.makedirs(os.path.join(out_dir, 'bodies'), exist_ok=True)
    rig = {'identity': identity, 'family': cfg['family'], 'generatedBy': 'scripts/build-character-rig.py',
           'heads': {}, 'bodies': {}}
    heads, bodies = {}, {}
    for fn, spec in cfg['sources'].items():
        path = os.path.join(ASSETS, fn)
        im, head_img, body_img, meta = split(path, cfg.get('topFraction', TOP_FRACTION))
        fixed = spec.get('fixedHead', False)
        if fixed:
            body_img = im.copy()  # original head stays; this pose cannot take another head
        src = {'source': f'assets/{fn}', 'sha256': sha256(path)}
        body_rel = f"bodies/{spec['pose']}.png"
        body_img.save(os.path.join(out_dir, body_rel), optimize=True)
        rig['bodies'][spec['pose']] = {**src, 'file': body_rel, 'size': list(im.size),
                                       'neck': meta['chin'], 'faceWidth': meta['faceWidth'],
                                       'fixedHead': fixed}
        bodies[spec['pose']] = (body_img, meta)
        if spec['head']:
            bx = head_img.getbbox()
            crop = head_img.crop(bx)
            head_rel = f"heads/{spec['head']}.png"
            crop.save(os.path.join(out_dir, head_rel), optimize=True)
            chin_in_crop = [meta['chin'][0] - bx[0], meta['chin'][1] - bx[1]]
            rig['heads'][spec['head']] = {**src, 'file': head_rel, 'size': list(crop.size),
                                         'chin': chin_in_crop, 'faceWidth': meta['faceWidth']}
            heads[spec['head']] = {'image': crop, 'meta': {**meta, 'chinInCrop': chin_in_crop}}
    with open(os.path.join(out_dir, 'rig.json'), 'w') as f:
        json.dump(rig, f, indent=2)
        f.write('\n')
    write_index()

    # QA matrix: rows = bodies, cols = heads (+ original column)
    font = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf', 18)
    cw, ch = 210, 330
    cols = ['ORIGINAL'] + list(heads)
    sheet = Image.new('RGB', (130 + cw * len(cols), 40 + ch * len(bodies)), (150, 150, 150))
    d = ImageDraw.Draw(sheet)
    for j, c in enumerate(cols):
        d.text((130 + j * cw + 6, 10), c, fill=0, font=font)
    for i, (pose, (body_img, bmeta)) in enumerate(bodies.items()):
        d.text((6, 40 + i * ch + ch // 2), pose, fill=0, font=font)
        orig = Image.open(os.path.join(ASSETS, [k for k, v in cfg['sources'].items() if v['pose'] == pose][0])).convert('RGBA')
        for j, c in enumerate(cols):
            if c != 'ORIGINAL' and rig['bodies'][pose]['fixedHead']:
                continue
            img = orig if c == 'ORIGINAL' else place(body_img, heads[c], heads[c]['meta'], bmeta)
            img = img.crop((0, 0, img.width, int(img.height * 0.62)))  # upper body is where joins happen
            img.thumbnail((cw - 6, ch - 6), Image.LANCZOS)
            sheet.paste(img, (130 + j * cw + 3, 40 + i * ch + 3), img)
    sheet.save(os.path.join(out_dir, 'qa_matrix.png'), optimize=True)
    print(json.dumps({k: (v['neck'], v['faceWidth']) for k, v in rig['bodies'].items()}))


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'france-officer')
