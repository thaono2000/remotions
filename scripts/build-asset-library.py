#!/usr/bin/env python3
"""Build asset-library/ from the existing WWI artwork without modifying it.

Outputs (all under asset-library/):
  asset-registry.json                      every top-level image in assets/, hashed and classified
  canonical/<group>/<file>                 read-only byte copies of the canonical originals
  canonical/*/[board].png                  visual reference boards used by STYLE_BIBLE.md

Classification below comes from a pixel inspection on 2026-11-26 plus the
existing reports/*_asset_audit.md decisions. Usage is recomputed from the
scene sources on every run. Re-run after adding assets:

  python3 scripts/build-asset-library.py
"""
import hashlib
import json
import os
import re
import shutil
import stat
from datetime import date

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, 'assets')
LIB = os.path.join(ROOT, 'asset-library')
SCENES = os.path.join(ROOT, 'packages/example/src/episode-01/scenes')

SCENE_STATUS = {  # docs/SCENE_STATUS.md, 2026-11-26
    'SC01': 'LOCKED', 'SC02': 'IN REVIEW', 'SC03': 'NOT STARTED', 'SC04': 'LOCKED',
    'SC05': 'LOCKED', 'SC06': 'LOCKED', 'SC07': 'LOCKED', 'SC07WrongTurn': 'LOCKED',
    'SC08': 'APPROVED',  # user "đã ổn", not explicitly locked
}
# Scenes not listed (SC09+) count as in review.

# Style families (see asset-library/canonical/STYLE_BIBLE.md §2)
R = 'R-illustrated'     # ivory head with hair, ears, jaw; round eyes with pupils (scene composites)
M = 'M-meme-cutout'     # pure-white rounded head, no ears, narrowed meme eyes (pose-pack cutouts)
ML = 'M-large-head'     # M face language on an oversized round head (Germany pack, 1122x1402 batch)
H = 'H-realistic-face'  # skin-toned conventional faces  -> forbidden for characters
C = 'C-chibi-countryball'  # sphere head / flag-painted face -> forbidden
MX = 'M-oversized-head'  # M face on a head larger than M-large -> reference only (decision 3A)
F = 'F-flat-vector'     # flat props without ink outline or cel shading -> not canonical
P = 'P-painterly-environment'

def pack(prefix, identity, family, poses):
    return {f'{prefix}_{p}.png': (family, identity, p) for p in poses}

CHARACTERS = {}
CHARACTERS.update(pack('austria-hungary', 'austria-hungary-officer', M,
    ['arms_crossed', 'idle', 'point', 'react', 'salute', 'step_01', 'step_02', 'talk']))
CHARACTERS.update(pack('french', 'france-officer', M,
    ['arms_crossed', 'idle', 'point', 'react', 'salute', 'step_01', 'step_02', 'talk']))
CHARACTERS.update(pack('germany', 'germany-officer', ML,
    ['angry', 'idle', 'point', 'present', 'salute', 'step_01', 'step_02', 'talk']))
CHARACTERS.update(pack('russia', 'germany-officer-b', ML,
    ['crossed_arms', 'explain', 'idle', 'point', 'react', 'salute', 'step_01', 'step_02']))
CHARACTERS.update({
    'british_wwi_officer_meme_character.png': (M, 'britain-officer', 'idle'),
    'skeptical_british_wwi_officer_cartoon.png': (M, 'britain-officer', 'skeptical'),
    'marching_british_officer_cartoon.png': (M, 'britain-officer', 'walk'),
    'britain_officer_marching_forward.png': (M, 'britain-officer', 'walk-front'),
    'pointing_british_officer_in_uniform.png': (M, 'britain-officer', 'point'),
    'startled_british_officer_in_defensive_pose.png': (M, 'britain-officer', 'startled'),
    'smug_british_officer_sipping_tea.png': (M, 'britain-officer', 'tea'),
    'wwi_britain_officer_explaining.png': (M, 'britain-officer', 'explain'),
    'angry_wwi_officer_rallying_pose.png': (M, 'britain-officer', 'rally-fist'),
    'stern_french_wwi_officer_cartoon.png': (M, 'france-officer', 'stern'),
    'austro_hungarian_meme_officer.png': (M, 'austria-hungary-officer-alt', 'idle'),
    'austro_hungarian_officer_portrait.png': (M, 'austria-hungary-officer-alt2', 'idle'),
    'stoic_imperial_russian_officer_sprite.png': (M, 'russia-officer', 'idle'),
    'stern_wwi_meme_officer_in_uniform.png': (M, 'germany-field-officer', 'idle'),
    'serbian_wwi_officer_countryball.png': (M, 'serbia-officer', 'idle'),
    'stern_uncle_sam_cartoon_character.png': (M, 'usa-uncle-sam', 'idle'),
    'marching_wwi_tommy_soldier.png': (M, 'british-tommy', 'walk'),
    'running_wwi_cartoon_soldier.png': (M, 'british-tommy', 'run'),
    'crouching_wwi_soldier_with_rifle.png': (M, 'british-tommy', 'crouch-rifle'),
    'wwi_soldier_firing_rifle.png': (M, 'british-tommy', 'fire-rifle'),
    'weary_wounded_wwi_soldier.png': (M, 'british-tommy', 'wounded'),
    'skeptical_wwi_soldier_sprite.png': (M, 'british-tommy', 'skeptical'),
    'wwi_field_medic_cartoon_cutout.png': (M, 'field-medic', 'idle'),
    'wwi_gas_mask_soldier_with_bayonet.png': (M, 'gas-mask-soldier', 'bayonet'),
    'stern_wwi_era_factory_mechanic.png': (M, 'civilian-mechanic', 'idle'),
    'grieving_wwi_woman_with_letter.png': (R, 'civilian-woman-grieving', 'letter'),
    'worried_wwi_refugee_woman.png': (R, 'civilian-woman-refugee', 'idle'),
    'archduke_in_formal_uniform.png': (R, 'franz-ferdinand-standalone', 'seated'),
    'brooding_1910s_balkan_young_man.png': (R, 'gavrilo-princip', 'idle'),
    'sc07_princip_aim_v2.png': (R, 'gavrilo-princip', 'aim'),
    'sc07_princip_firing_pose_v1.png': (R, 'gavrilo-princip', 'fire'),
    'sc07_princip_recoil_v2.png': (R, 'gavrilo-princip', 'recoil'),
    'pointing_german_wwi_officer_cartoon.png': (MX, 'germany-officer-alt', 'point'),
    'smug_prussian_officer_cartoon.png': (MX, 'germany-officer-alt', 'arms-crossed'),
    'furious_french_wwi_officer_pointing.png': (MX, 'france-officer-alt', 'point-shout'),
    'defiant_serbian_officer_with_flag_and_rifle.png': (MX, 'serbia-officer-alt', 'flag-rifle'),
    'austro_hungarian_officer_proclaims_war.png': (MX, 'austria-hungary-officer-alt3', 'proclaim'),
    'stern_imperial_officer_mobilize_poster.png': (MX, 'russia-officer-alt', 'mobilize'),
    'uncle_sam_wants_you_for_war.png': (MX, 'usa-uncle-sam-alt', 'poster-point'),
    'angry_british_officer_pointing_with_cane.png': (C, 'britain-countryball', 'point-cane'),
    'chibi_french_wwi_officer_pointing.png': (C, 'france-chibi', 'point'),
    'smug_british_gentleman_with_tea.png': (C, 'britain-chibi-gentleman', 'seated-tea'),
    'kaiser_wilhelm_ii_strides_away_with_suitcase.png': (H, 'kaiser-wilhelm-ii', 'exit-suitcase'),
    'ottoman_military_officer_character_illustration.png': (H, 'ottoman-officer', 'idle'),
    'prussian_imperial_officer_portrait.png': (H, 'prussian-officer', 'idle'),
    'cartoon_marksman_in_period_attire.png': (H, 'civilian-gunman', 'aim'),
    'brooding_revolutionary_with_bread.png': (H, 'civilian-revolutionary', 'bread'),
    'secretive_revolutionary_with_folded_letter.png': (H, 'civilian-revolutionary-2', 'letter'),
    'wwi_era_youth_aiming_pistol.png': (H, 'civilian-youth', 'aim-pistol'),
    'wwi_italian_bersaglieri_officer.png': (H, 'italy-officer', 'idle'),
    'edwardian_duchess_in_a_carriage_seat.png': (H, 'sophie-standalone', 'seated'),
})

# Audited/approved outside a LOCKED render (reports/SC0x_asset_audit.md)
AUDITED_A = {
    'french_idle.png': 'reports/SC03_asset_audit.md',
    'austria-hungary_idle.png': 'reports/SC03_asset_audit.md',
    'germany_present.png': 'reports/SC04_asset_audit.md',
    'germany_angry.png': 'reports/SC04_asset_audit.md',
    'russia_idle.png': 'reports/SC03_asset_audit.md',
}
REJECTED = {
    'wwi_italian_bersaglieri_officer.png': ('reports/SC03_asset_audit.md', 'conventional human face/skin'),
    'edwardian_duchess_in_a_carriage_seat.png': ('reports/SC06_asset_audit.md', 'realistic skin-tone face'),
    'secretive_revolutionary_with_folded_letter.png': ('reports/SC07_asset_audit.md', 'realistic face'),
    'cartoon_marksman_in_period_attire.png': ('reports/SC07_asset_audit.md', 'realistic face'),
    'wwi_era_youth_aiming_pistol.png': ('reports/SC07_asset_audit.md', 'realistic face'),
    'scene_p2_05_wrong_turn.png': ('reports/SC07_asset_audit.md', 'Franz/Sophie/car differ from locked SC06 identities'),
    'scene_p2_07_target_appears.png': ('reports/SC07_asset_audit.md', 'Franz/Sophie/car differ from locked SC06 identities'),
    'scene_p2_08_princip_shoots.png': ('reports/SC07_asset_audit.md', 'Franz/Sophie/car differ from locked SC06 identities'),
    'scene_p2_03_failed_bomb.png': ('reports/SC07_asset_audit.md', 'chronology/style continuity conflict'),
}
SC07_V4_REJECTED = {  # memory + renders/SC07_turn_v5_artwork_report.md
    'sc07_motorcade_wrong_turn_v3.png': 'high-viewpoint rear-3/4 view incompatible with eye-level Sarajevo plates (V4 rejected)',
    'sc07_motorcade_wrong_turn_driver_reaction_v3.png': 'belongs to rejected V3/V4 wrong-turn architecture',
    'sc07_motorcade_wrong_turn_driver_reaction_v4.png': 'belongs to rejected V4 wrong-turn architecture',
}

CANONICAL_STYLE_REFERENCE = 'scene_p3_06_schlieffen_map_action.png'  # named by the user, 2026-11-26


def category(name):
    if name.startswith('bg_euro_map') or name == 'bg_europe_1914.png':
        return 'map'
    if name.startswith(('bg_', 'sc07_bg_', 'sc07_fg_')):
        return 'background'
    if name.startswith('prop_'):
        return 'prop'
    if name.startswith('scene_p') or name in ('Tổng quan.png',):
        return 'scene-composite'
    if name.startswith(('sc05_', 'sc06_', 'sc07_motorcade')):
        return 'scene-derived'
    return 'character-cutout'


def sha256(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for chunk in iter(lambda: f.read(1 << 20), b''):
            h.update(chunk)
    return h.hexdigest()


def usage():
    used = {}
    for fn in sorted(os.listdir(SCENES)):
        if not fn.endswith('.tsx'):
            continue
        scene = fn[:-4]
        src = open(os.path.join(SCENES, fn), encoding='utf-8').read()
        for m in set(re.findall(r"[A-Za-z0-9_\-]+\.png", src)):
            used.setdefault(m, []).append(scene)
    return used


def classify(name, used_in):
    cat = category(name)
    fam, identity, pose = CHARACTERS.get(name, (None, None, None))
    if fam is None:
        fam = {'background': P, 'map': P, 'prop': F, 'scene-composite': R, 'scene-derived': R}.get(cat)
    scenes = used_in.get(name, [])
    locked = [s for s in scenes if SCENE_STATUS.get(s) == 'LOCKED']
    evidence, notes = None, []
    if name in REJECTED:
        status, (evidence, why) = 'rejected', REJECTED[name]
        notes.append(why)
    elif name in SC07_V4_REJECTED:
        status = 'rejected'
        notes.append(SC07_V4_REJECTED[name])
        evidence = 'renders/SC07_turn_v5_artwork_report.md'
    elif fam in (H, C):
        status = 'forbidden-style'
    elif fam == MX:
        status = 'reference-only'
        notes.append('Decision 3A (2026-11-26): head larger than M-large; not for on-screen use. '
                     'Costume/pose reference only.')
    elif locked:
        status = 'locked'
        evidence = 'docs/SCENE_STATUS.md'
    elif any(SCENE_STATUS.get(x) == 'APPROVED' for x in scenes):
        status = 'approved'
        evidence = 'docs/SCENE_STATUS.md'
    elif scenes:
        status = 'in-review'
    elif name in AUDITED_A:
        status, evidence = 'approved-unused', AUDITED_A[name]
    elif fam == F:
        status = 'not-canonical-style'
    else:
        status = 'unreviewed'
    alias = None
    if name.startswith('russia_'):
        alias = 'germany_officer_b_' + name[len('russia_'):-4]
        notes.append('Decision 2A (2026-11-26): file name says russia, but the art is a German officer '
                     '(Pickelhaube, Prussian eagle, Iron Cross). Registered as germany-officer-b; refer to it '
                     'by alias. Original file is not renamed. NEVER use as Russia; Russia = '
                     'stoic_imperial_russian_officer_sprite.png.')
    if name == 'serbian_wwi_officer_countryball.png':
        notes.append('File name says countryball but pixels show M-family white head; name is misleading.')
    if name == CANONICAL_STYLE_REFERENCE:
        status = 'canonical-reference'
        notes.append('User-designated canonical style reference (2026-11-26).')
    if name == 'Tổng quan.png':
        notes.append('Episode storyboard overview, not production art.')
    return {
        'alias': alias, 'category': cat, 'styleFamily': fam, 'identity': identity, 'pose': pose,
        'status': status, 'usedIn': scenes, 'lockedIn': locked,
        'evidence': evidence, 'notes': notes,
    }


# ---------- boards ----------
FONT = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf', 18)
FONT_B = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf', 24)


def crop(name, box):
    im = Image.open(os.path.join(ASSETS, name)).convert('RGBA')
    w, h = im.size
    return im.crop((int(box[0] * w), int(box[1] * h), int(box[2] * w), int(box[3] * h)))


def board(path, title, rows, cell=(300, 300)):
    """rows: list of (row_label, [(image, caption)])"""
    cols = max(len(r[1]) for r in rows)
    lw, cw, ch, cap = 230, cell[0], cell[1], 28
    W, Hh = lw + cols * cw, 50 + len(rows) * (ch + cap + 10)
    out = Image.new('RGB', (W, Hh), (156, 156, 156))
    d = ImageDraw.Draw(out)
    d.text((12, 12), title, fill=(10, 10, 10), font=FONT_B)
    y = 50
    for label, items in rows:
        for i, line in enumerate(label.split('\n')):
            d.text((10, y + 8 + i * 22), line, fill=(10, 10, 10), font=FONT)
        for j, (im, caption) in enumerate(items):
            im = im.copy()
            im.thumbnail((cw - 8, ch - 8), Image.LANCZOS)
            x = lw + j * cw
            out.paste(im, (x + (cw - im.width) // 2, y + (ch - im.height) // 2), im)
            d.text((x + 4, y + ch + 4), caption, fill=(10, 10, 10), font=FONT)
        y += ch + cap + 10
    os.makedirs(os.path.dirname(path), exist_ok=True)
    out.save(path, optimize=True)


def build_boards():
    ref = CANONICAL_STYLE_REFERENCE
    cr = os.path.join(LIB, 'canonical/character-references')
    board(os.path.join(cr, 'head_construction_board.png'),
          'Head construction - canonical reference vs approved cutout families', [
        ('REFERENCE\nscene_p3_06\n(family R)', [
            (crop(ref, (0.62, 0.0, 0.80, 0.40)), 'Germany'), (crop(ref, (0.05, 0.0, 0.22, 0.32)), 'Britain'),
            (crop(ref, (0.83, 0.46, 1.0, 0.80)), 'Austria-Hungary'), (crop(ref, (0.0, 0.22, 0.18, 0.55)), 'France'),
            (crop(ref, (0.85, 0.0, 1.0, 0.28)), 'officer, top right'), (crop(ref, (0.0, 0.48, 0.17, 0.80)), 'Belgium')]),
        ('R cutouts\n(approved/in QA)', [
            (crop('archduke_in_formal_uniform.png', (0.3, 0, 0.7, 0.3)), 'archduke_formal (B)'),
            (crop('brooding_1910s_balkan_young_man.png', (0.3, 0, 0.7, 0.3)), 'Princip base (SC07)'),
            (crop('sc07_princip_aim_v2.png', (0.3, 0, 0.75, 0.3)), 'princip_aim_v2'),
            (crop('grieving_wwi_woman_with_letter.png', (0.25, 0, 0.75, 0.3)), 'grieving woman'),
            (crop('worried_wwi_refugee_woman.png', (0.25, 0, 0.75, 0.3)), 'refugee woman')]),
        ('M / M-large\ncutouts\n(LOCKED in\nSC01/SC04)', [
            (crop('british_wwi_officer_meme_character.png', (0.3, 0, 0.7, 0.3)), 'british_meme (LOCKED)'),
            (crop('skeptical_british_wwi_officer_cartoon.png', (0.3, 0, 0.7, 0.3)), 'skeptical_brit (LOCKED)'),
            (crop('germany_idle.png', (0.2, 0, 0.8, 0.42)), 'germany_idle (LOCKED)'),
            (crop('french_talk.png', (0.3, 0, 0.7, 0.25)), 'french_talk (LOCKED)'),
            (crop('austria-hungary_idle.png', (0.3, 0, 0.7, 0.25)), 'austria-hungary_idle'),
            (crop('stoic_imperial_russian_officer_sprite.png', (0.3, 0, 0.7, 0.3)), 'russia (real)')]),
    ])
    names = ['british_wwi_officer_meme_character.png', 'french_talk.png', 'germany_idle.png',
             'austria-hungary_idle.png', 'stoic_imperial_russian_officer_sprite.png',
             'brooding_1910s_balkan_young_man.png', 'archduke_in_formal_uniform.png']
    full = []
    for n in names:
        im = Image.open(os.path.join(ASSETS, n)).convert('RGBA')
        im = im.crop(im.getbbox())
        full.append((im, n.split('.')[0][:24]))
    board(os.path.join(cr, 'full_body_proportions_board.png'),
          'Full-body proportions - trimmed to alpha bounds, fitted per cell (compare ratios, not sizes)', [('approved\ncutouts', full)],
          cell=(280, 560))

    er = os.path.join(LIB, 'canonical/expression-references')
    board(os.path.join(er, 'expression_board.png'), 'Expression range - composite vs cutout', [
        ('REFERENCE\ncomposite\n(R)', [
            (crop(ref, (0.62, 0.0, 0.80, 0.40)), 'anger / shout'), (crop(ref, (0.05, 0.0, 0.22, 0.32)), 'panic, hands on hat'),
            (crop(ref, (0.0, 0.22, 0.18, 0.55)), 'worry + sweat drop'), (crop(ref, (0.83, 0.46, 1.0, 0.80)), 'scheming, chin hand'),
            (crop(ref, (0.85, 0.0, 1.0, 0.28)), 'suspicion, chin hand')]),
        ('cutout\npose packs\n(M)', [
            (crop('french_react.png', (0.2, 0, 0.8, 0.35)), 'french_react'),
            (crop('austria-hungary_react.png', (0.2, 0, 0.8, 0.35)), 'austria-hungary_react'),
            (crop('germany_angry.png', (0.1, 0, 0.9, 0.45)), 'germany_angry'),
            (crop('startled_british_officer_in_defensive_pose.png', (0.2, 0, 0.8, 0.35)), 'startled_british'),
            (crop('skeptical_british_wwi_officer_cartoon.png', (0.3, 0, 0.7, 0.3)), 'skeptical_british')]),
    ])

    comp = os.path.join(LIB, 'canonical/composition-references')
    scenes = [ref, 'scene_p1_01_this_is_fine_intro.png', 'scene_p1_05_imperialism_colonies.png',
              'scene_p2_01_franz_arrives_v3.png', 'scene_p2_02_motorcade_wide.png', 'sc05_v9_reaction_variant.png']
    items = [(Image.open(os.path.join(ASSETS, s)).convert('RGBA'), s.split('.')[0][:30]) for s in scenes]
    board(os.path.join(comp, 'composition_board.png'),
          'Composition references - canonical reference + composites in LOCKED scenes',
          [('row 1', items[:3]), ('row 2', items[3:])], cell=(560, 320))

    dr = os.path.join(LIB, 'canonical/drift-examples')
    board(os.path.join(dr, 'forbidden_drift_board.png'), 'Forbidden drift - DO NOT use or imitate', [
        ('H realistic\nskin faces', [
            (crop('kaiser_wilhelm_ii_strides_away_with_suitcase.png', (0.3, 0, 0.7, 0.25)), 'kaiser_wilhelm'),
            (crop('edwardian_duchess_in_a_carriage_seat.png', (0.3, 0, 0.7, 0.3)), 'duchess'),
            (crop('wwi_era_youth_aiming_pistol.png', (0.3, 0, 0.7, 0.3)), 'youth_pistol'),
            (crop('wwi_italian_bersaglieri_officer.png', (0.3, 0, 0.7, 0.3)), 'bersaglieri')]),
        ('C chibi /\ncountryball', [
            (crop('angry_british_officer_pointing_with_cane.png', (0, 0, 1, 1)), 'flag-painted face'),
            (crop('chibi_french_wwi_officer_pointing.png', (0, 0, 1, 1)), 'sphere head'),
            (crop('smug_british_gentleman_with_tea.png', (0, 0, 1, 1)), 'sphere head')]),
        ('F flat props /\noversized head\n(reference only)', [
            (crop('prop_royal_car.png', (0, 0, 1, 1)), 'prop_royal_car (flat)'),
            (crop('prop_pistol.png', (0, 0, 1, 1)), 'prop_pistol (flat)'),
            (crop('uncle_sam_wants_you_for_war.png', (0, 0, 1, 1)), 'oversized head'),
            (crop('furious_french_wwi_officer_pointing.png', (0, 0, 1, 1)), 'oversized head')]),
    ])


def main():
    used = usage()
    entries = []
    for name in sorted(os.listdir(ASSETS)):
        p = os.path.join(ASSETS, name)
        if not os.path.isfile(p) or not name.lower().endswith(('.png', '.svg')):
            continue
        e = {'id': os.path.splitext(name)[0], 'path': f'assets/{name}', 'sha256': sha256(p)}
        if name.endswith('.png'):
            with Image.open(p) as im:
                e.update(width=im.width, height=im.height, alpha='A' in im.getbands())
        e.update(classify(name, used))
        entries.append(e)

    canonical = []
    groups = {'character-cutout': 'character-references', 'scene-composite': 'composition-references',
              'scene-derived': 'composition-references'}
    for e in entries:
        if e['status'] in ('locked', 'canonical-reference') and e['category'] in groups:
            dst_rel = f"asset-library/canonical/{groups[e['category']]}/originals/{os.path.basename(e['path'])}"
            dst = os.path.join(ROOT, dst_rel)
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            if os.path.exists(dst):
                os.chmod(dst, stat.S_IRUSR | stat.S_IWUSR)
            shutil.copyfile(os.path.join(ROOT, e['path']), dst)
            os.chmod(dst, stat.S_IRUSR | stat.S_IRGRP | stat.S_IROTH)  # read-only lock
            assert sha256(dst) == e['sha256']
            e['canonicalCopy'] = dst_rel
            canonical.append(dst_rel)

    build_boards()

    counts = {}
    for e in entries:
        counts.setdefault(e['status'], 0)
        counts[e['status']] += 1
    registry = {
        'generatedBy': 'scripts/build-asset-library.py',
        'generatedOn': date.today().isoformat(),
        'canonicalStyleReference': f'assets/{CANONICAL_STYLE_REFERENCE}',
        'sceneStatusSource': 'docs/SCENE_STATUS.md',
        'sceneStatus': SCENE_STATUS,
        'styleFamilies': {
            R: 'Canonical illustrated family. Ivory head with hair, ears, jaw/chin; round eyes with pupils; thick ink; cel shading.',
            M: 'Approved cutout family. Pure-white rounded head, no ears, narrowed meme eyes, hat seated on head.',
            ML: 'Approved large-head variant of M (Germany pack is LOCKED in SC01). New work must not enlarge heads further.',
            MX: 'Reference only (decision 3A): M face on a head larger than M-large. Not for on-screen use.',
            H: 'FORBIDDEN for on-screen characters: conventional skin-toned faces. Costume/prop reference only.',
            C: 'FORBIDDEN: sphere heads, flag-painted faces, chibi proportions.',
            F: 'Flat vector props without ink outline or shading; not canonical. Redraw before use.',
            P: 'Painterly period environments matching the composites.',
        },
        'decisions': {  # user, 2026-11-26
            '1A': 'New identities are drawn in family R (canonical reference). New poses of an existing M identity stay in M. Never mix R and M on one identity.',
            '2A': 'russia_* pack is registered as germany-officer-b (alias germany_officer_b_<pose>); files not renamed. Russia = stoic_imperial_russian_officer_sprite.png only; more Russia poses must be drawn new.',
            '3A': 'The 7 oversized-head files (family M-oversized-head) are reference-only.',
            '4C': 'SC02 is treated as NOT locked (IN REVIEW) until the user confirms otherwise; docs/SCENE_STATUS.md left unchanged.',
        },
        'statusCounts': counts,
        'otherFolders': {
            'assets/sc02-country-masks/': 'SC02 map masks (canonical registry per SCENE_STATUS SC02 rebuild)',
            'assets/sc02-country-masks-v13/': 'SC02 v13 masks',
            'assets/sc03-country-masks/': 'SC03 masks',
            'assets/WWI_1914_VERIFIED_MASTER_V2/': 'verified map master + country_registry.json',
            'assets/references/': 'SVG map references',
            'assets/audio/': 'audio (not audited)',
        },
        'assets': entries,
    }
    with open(os.path.join(LIB, 'asset-registry.json'), 'w', encoding='utf-8') as f:
        json.dump(registry, f, ensure_ascii=False, indent=2)
        f.write('\n')
    print(json.dumps(counts, indent=1))
    print(f'{len(entries)} assets registered, {len(canonical)} canonical copies')


if __name__ == '__main__':
    main()
