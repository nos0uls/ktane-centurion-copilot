#!/usr/bin/env python3
"""Generates src/data/centurionModules.ts from verified KTANE research files."""

import json
import os
import re
import urllib.parse
from html import unescape

TIMWI_PATH = '/tmp/ktane_research/timwi_raw.json'
LOGFILE_PATH = '/tmp/ktane_research/logfile.txt'
CENTURION_HTML_PATH = '/tmp/ktane_research/Centurion.html'
OUT_PATH = '/media/n0souls/New Volume/GitHub/ktane-centurion-copilot/src/data/centurionModules.ts'

# Canonical Turn The Keys roles (verified from Centurion.html manual)
TTK_RULES = {
    'rightBefore': [
        'Morse Code',
        'Wires',
        'Two Bits',
        'The Button',
        'Colour Flash',
        'Round Keypad',
    ],
    'rightAfter': [
        'Semaphore',
        'Combination Lock',
        'Simon Says',
        'Astrology',
        'Switches',
        'Plumbing',
    ],
    'leftBefore': [
        'Password',
        "Who's on First",
        'Crazy Talk',
        'Keypad',
        'Listening',
        'Orientation Cube',
    ],
    'leftAfter': [
        'Maze',
        'Memory',
        'Complicated Wires',
        'Wire Sequence',
        'Cryptography',
    ],
}

NAME_NORMALIZE_MAP = {
    'bulb (the)': 'The Bulb',
    'button (the)': 'The Button',
    'cube (the)': 'The Cube',
    'clock (the)': 'The Clock',
    'gamepad (the)': 'The Gamepad',
    'game pad (the)': 'The Gamepad',
    'screw (the)': 'The Screw',
    'sphere (the)': 'The Sphere',
    'swan (the)': 'The Swan',
    'blind alley (the)': 'Blind Alley',
    'blind maze (the)': 'Blind Maze',
    'big circle (the)': 'Big Circle',
    'london underground (the)': 'The London Underground',
    'festive piano keys': 'Festive Piano Keys',
    'follow the leader': 'Follow the Leader',
    'morsematics': 'Morsematics',
    'double-oh': 'Double-Oh',
    'hexamaze': 'Hexamaze',
    '3d maze': '3D Maze',
    'binary leds': 'Binary LEDs',
    'bitmaps': 'Bitmaps',
    'broken buttons': 'Broken Buttons',
    'cheap checkout': 'Cheap Checkout',
    'chess': 'Chess',
    'chord qualities': 'Chord Qualities',
    'colored squares': 'Colored Squares',
    'colour flash': 'Colour Flash',
    'coordinates': 'Coordinates',
    'creation': 'Creation',
    'adventure game': 'Adventure Game',
    'ice cream': 'Ice Cream',
    'jukebox': 'The Jukebox',
    'listening': 'Listening',
    'maze': 'Maze',
    'memory': 'Memory',
    'minesweeper': 'Minesweeper',
    'monsplode, fight!': 'Monsplode, Fight!',
    'mouse in the maze': 'Mouse In The Maze',
    'murder': 'Murder',
    'neutralization': 'Neutralization',
    'orientation cube': 'Orientation Cube',
    'perspective pegs': 'Perspective Pegs',
    'probing': 'Probing',
    'rhythms': 'Rhythms',
    'sea shells': 'Sea Shells',
    'shapeshift': 'Shape Shift',
    'shape shift': 'Shape Shift',
    'silly slots': 'Silly Slots',
    'simon says': 'Simon Says',
    'simon screams': 'Simon Screams',
    'simon states': 'Simon States',
    'skewed slots': 'Skewed Slots',
    'souvenir': 'Souvenir',
    'switches': 'Switches',
    'text field': 'Text Field',
    'third base': 'Third Base',
    'tic tac toe': 'Tic Tac Toe',
    'two bits': 'Two Bits',
    "who's on first": "Who's on First",
    'wire sequence': 'Wire Sequence',
    'yahtzee': 'Yahtzee',
    'round keypad': 'Round Keypad',
    'safe': 'Safety Safe',
    'plumbing': 'Plumbing',
    'astrology': 'Astrology',
    'bitwise operations': 'Bitwise Operations',
    'blind alley': 'Blind Alley',
    'web design': 'Web Design',
    'number pad': 'Number Pad',
    'letter keys': 'Letter Keys',
    'fast math': 'Fast Math',
    'laundry': 'Laundry',
    'music rhythms': 'Music Rhythms',
    'point of order': 'Point of Order',
    'rock-paper-scissors-lizard-spock': 'Rock-Paper-Scissors-Lizard-Spock',
    'symbolic password': 'Symbolic Password',
    'complicated buttons': 'Complicated Buttons',
    'square button': 'Square Button',
    'turn the key': 'Turn The Key',
    'turn the keys': 'Turn The Keys',
}

def clean_html_text(s: str) -> str:
    s = re.sub(r'<[^>]+>', '', s)
    s = unescape(s)
    s = s.replace('\u2019', "'").replace('\u2018', "'").replace('\xa0', ' ')
    return re.sub(r'\s+', ' ', s).strip()

def normalize_souvenir_name(raw_name: str) -> str:
    c = clean_html_text(raw_name)
    # Handle "Foo (The)"
    m = re.match(r'^(.+?)\s*\(The\)$', c, re.I)
    if m:
        c = f"The {m.group(1).strip()}"
    low = c.lower()
    if low in NAME_NORMALIZE_MAP:
        return NAME_NORMALIZE_MAP[low]
    return c

def canonical_key(name: str) -> str:
    s = name.replace('\u2019', "'").replace('\u2018', "'").lower().strip()
    if s.startswith('the '):
        s = s[4:]
    return re.sub(r'[^a-z0-9]+', '', s)

def parse_souvenir_table(html_text: str) -> dict[str, list[str]]:
    # Grab all <div class="module"><div class="name">...</div><ul class="questions">...</ul></div>
    # across ALL Appendix Souvenir pages
    souv_map: dict[str, list[str]] = {}
    blocks = re.findall(
        r'<div class="souvenirtable">(.*?)</div>\s*(?:<!--|<div class="page-footer)',
        html_text,
        re.S,
    )
    if not blocks:
        # fallback: grab every module div following Appendix Souvenir
        idx = html_text.find('class="souvenirtable"')
        if idx != -1:
            blocks = [html_text[idx:idx + 20000]]

    for block in blocks:
        entries = re.findall(
            r'<div class="module">\s*<div class="name">(.*?)</div>\s*<ul class="questions">(.*?)</ul>\s*</div>',
            block,
            re.S,
        )
        for raw_name, raw_qs in entries:
            norm = normalize_souvenir_name(raw_name)
            qs = [clean_html_text(q) for q in re.findall(r'<li>(.*?)</li>', raw_qs, re.S)]
            qs = [q for q in qs if q]
            if norm and qs:
                souv_map[canonical_key(norm)] = qs
    return souv_map

def pick_alt_manual_urls(name: str, sheets: list[str] | None) -> dict[str, str]:
    if not sheets:
        return {}
    html_sheets = [s.split('|')[0] for s in sheets if '|html|' in s]
    out: dict[str, str] = {}

    def to_url(tag: str) -> str:
        raw_name = (name + tag).replace('/', '')
        return f"https://ktane.timwi.de/HTML/{urllib.parse.quote(raw_name, safe='-_.!~*()')}.html"

    # Condensed / optimized (non-translated, non-interactive)
    en_sheets = [t for t in html_sheets if not t.lstrip().startswith('translated')]
    for kw in ['lookup table', 'optimized', 'condensed', 'embellished']:
        cand = [t for t in en_sheets if kw in t.lower() and 'interactive' not in t.lower()]
        if cand:
            out['condensedManualUrl'] = to_url(cand[0])
            break

    # Interactive HTML helper
    inter = [t for t in en_sheets if 'interactive' in t.lower()]
    if inter:
        out['interactiveManualUrl'] = to_url(inter[0])

    # Russian translation (prefer plain Russian over английский/мод variants)
    ru = [t for t in html_sheets if 'русский' in t.lower()]
    if ru:
        ru_sorted = sorted(
            ru,
            key=lambda t: (
                1 if ('английский' in t.lower() or ' мод' in t.lower()) else 0,
                len(t),
            ),
        )
        out['ruManualUrl'] = to_url(ru_sorted[0])

    return out

def build_manual_url(name: str, sheet: str | None = None) -> str:
    # Standard Timwi manual URL pattern
    encoded = urllib.parse.quote(name.replace('/', ''), safe="-_.!~*'()")
    return f'https://ktane.timwi.de/HTML/{encoded}.html'

def get_ttk_roles(name: str) -> list[str]:
    key = canonical_key(name)
    roles = []
    for role, names in TTK_RULES.items():
        if any(canonical_key(n) == key for n in names):
            roles.append(role)
    return roles

def normalize_diff(d: str | None) -> str:
    valid = {'Trivial', 'VeryEasy', 'Easy', 'Medium', 'Hard', 'VeryHard'}
    return d if d in valid else 'Unknown'

def main():
    with open(TIMWI_PATH, 'r', encoding='utf-8') as f:
        timwi = json.load(f)
    with open(LOGFILE_PATH, 'r', encoding='utf-8', errors='replace') as f:
        log = f.read()
    with open(CENTURION_HTML_PATH, 'r', encoding='utf-8', errors='replace') as f:
        cent_html = f.read()

    souv_map = parse_souvenir_table(cent_html)
    # Verified from Timwi/KtaneSouvenir Lib/Handlers/{FizzBuzz,ForgetMeNot}.cs
    souv_map.setdefault(canonical_key('FizzBuzz'), ['What were the displayed numbers?'])
    souv_map.setdefault(canonical_key('Forget Me Not'), ['What were the displayed digits in each stage?'])
    print(f'Parsed {len(souv_map)} Souvenir entries from Centurion.html (+ Timwi/KtaneSouvenir)')

    # Print sample keys for diagnostics
    mods_by_id = {m.get('ModuleID'): m for m in timwi['KtaneModules'] if m.get('ModuleID')}
    pools_sec = re.search(r'100 Pools:\n(.*?)\n\n', log, re.S)
    assert pools_sec, 'Could not find 100 Pools section in logfile'
    modded_ids = []
    for line in pools_sec.group(1).strip().splitlines():
        m = re.match(r'\[([^\]]+)\]', line)
        if m and not m.group(1).startswith('ALL_'):
            modded_ids.append(m.group(1))
    assert len(modded_ids) == 98, f'Expected 98 modded modules, got {len(modded_ids)}'

    # Fallback questions from Timwi raw JSON if Centurion.html appendix missed any
    modules_out = []
    missing_souvenir = []

    def add_mod(m: dict, origin: str):
        name = m['Name']
        souv_info = m.get('Souvenir') or {}
        souv_supported = souv_info.get('Status') == 'Supported'
        ckey = canonical_key(name)
        questions = souv_map.get(ckey, [])
        if souv_supported and not questions:
            # Try manual alias lookup
            expl = (souv_info.get('Explanation') or '').strip()
            if expl:
                questions = [expl]
            else:
                missing_souvenir.append(name)
        quirks_raw = m.get('Quirks') or ''
        quirks = [q.strip() for q in quirks_raw.split(',') if q.strip()]
        alt_urls = pick_alt_manual_urls(name, m.get('Sheets'))
        entry = {
            'id': m['ModuleID'],
            'name': name,
            'origin': origin,
            'defuserDifficulty': normalize_diff(m.get('DefuserDifficulty')),
            'expertDifficulty': normalize_diff(m.get('ExpertDifficulty')),
            'bossStatus': m.get('BossStatus') or None,
            'quirks': quirks,
            'souvenirSupported': souv_supported,
            'souvenirQuestions': questions,
            'ttkRoles': get_ttk_roles(name),
            'manualUrl': build_manual_url(name),
        }
        entry.update(alt_urls)
        modules_out.append(entry)

    for mid in modded_ids:
        assert mid in mods_by_id, f'ModuleID not found in Timwi raw JSON: {mid}'
        add_mod(mods_by_id[mid], 'modded')

    vanilla_regular = sorted(
        [m for m in timwi['KtaneModules'] if m.get('Origin') == 'Vanilla' and m.get('Type') == 'Regular'],
        key=lambda x: x['Name'],
    )
    assert len(vanilla_regular) == 11, f'Expected 11 vanilla regular modules, got {len(vanilla_regular)}'
    for vm in vanilla_regular:
        add_mod(vm, 'vanilla')

    # Sort alphabetically within modded & vanilla (keep modded first or alphabetical overall)
    modules_out.sort(key=lambda x: (0 if x['origin'] == 'modded' else 1, x['name'].lower()))

    if missing_souvenir:
        print('WARNING - Souvenir-supported modules without parsed Centurion.html questions:', missing_souvenir)
    else:
        print('ALL Souvenir-supported modules matched with questions!')

    # Show all Souvenir modules and question counts
    souv_mods = [m for m in modules_out if m['souvenirSupported']]
    print(f'Total Souvenir-supported modules in dataset: {len(souv_mods)}')
    for sm in souv_mods:
        print(f"  [{sm['origin'][0]}] {sm['name']}: {len(sm['souvenirQuestions'])} q -> {sm['souvenirQuestions']}")

    # Common needy options
    needy_options = [
        {'id': 'VentGas', 'name': 'Venting Gas', 'manualUrl': build_manual_url('Venting Gas')},
        {'id': 'CapacitorDischarge', 'name': 'Capacitor Discharge', 'manualUrl': build_manual_url('Capacitor Discharge')},
        {'id': 'Knob', 'name': 'Knob', 'manualUrl': build_manual_url('Knob')},
        {'id': 'NeedyBeer', 'name': 'Needy Beer', 'manualUrl': build_manual_url('Needy Beer')},
    ]

    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    with open(OUT_PATH, 'w', encoding='utf-8') as f:
        f.write("import type { ModuleDefinition, NeedyOption } from '../types/copilot';\n\n")
        f.write('// Auto-generated by scripts/generate-data.py from verified Timwi & Centurion data.\n')
        f.write('// Contains 98 fixed Centurion modded modules + 11 toggleable vanilla regular modules.\n')
        f.write('export const CENTURION_MODULES: ModuleDefinition[] = ')
        f.write(json.dumps(modules_out, ensure_ascii=False, indent=2))
        f.write(';\n\n')
        f.write('export const COMMON_NEEDY_OPTIONS: NeedyOption[] = ')
        f.write(json.dumps(needy_options, ensure_ascii=False, indent=2))
        f.write(';\n')

    print(f'Wrote {len(modules_out)} modules to {OUT_PATH}')

if __name__ == '__main__':
    main()
