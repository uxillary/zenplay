"""Generate 100 themed print puzzles; preserve the three approved sample grids."""
from collections import Counter
from copy import deepcopy
from pathlib import Path
import hashlib
import json
import random

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'output/books/zenplay-word-search-batch-01'
OUT.mkdir(parents=True, exist_ok=True)
SOURCE = Path(__file__).with_name('word-banks-100.txt')
SAMPLE = ROOT / 'output/pdf/zenplay-word-search-concept-01/sample-puzzles.json'
SIZE = 12
DIRS = [(0, 1), (1, 0)]
ALL_DIRS = [(r, c) for r in (-1, 0, 1) for c in (-1, 0, 1) if r or c]
SCREEN = ['FUCK', 'SHIT', 'CUNT', 'DICK', 'PISS', 'COCK', 'PORN']


def occurrences(grid, word):
    found = []
    for r in range(SIZE):
        for c in range(SIZE):
            if grid[r][c] != word[0]:
                continue
            for dr, dc in ALL_DIRS:
                end_r, end_c = r + (len(word) - 1) * dr, c + (len(word) - 1) * dc
                if 0 <= end_r < SIZE and 0 <= end_c < SIZE:
                    if all(grid[r + n * dr][c + n * dc] == letter for n, letter in enumerate(word)):
                        found.append([[r + n * dr, c + n * dc] for n in range(len(word))])
    return found


def generate(number, words):
    for attempt in range(10000):
        seed = 2026121400000 + number * 10000 + attempt
        rng = random.Random(seed)
        grid = [[''] * SIZE for _ in range(SIZE)]
        placements = []
        for word in sorted(words, key=lambda value: (-len(value), value)):
            options = []
            for dr, dc in DIRS:
                for row in range(SIZE - (len(word) - 1) * dr):
                    for col in range(SIZE - (len(word) - 1) * dc):
                        cells = [[row + n * dr, col + n * dc] for n in range(len(word))]
                        if all(grid[r][c] in ('', word[n]) for n, (r, c) in enumerate(cells)):
                            options.append((dr, dc, cells))
            if not options:
                break
            dr, dc, cells = rng.choice(options)
            for letter, (r, c) in zip(word, cells):
                grid[r][c] = letter
            placements.append({'word': word, 'direction': [dr, dc], 'cells': cells})
        if len(placements) != 12 or not 2 <= sum(p['direction'] == [0, 1] for p in placements) <= 10:
            continue
        for row in range(SIZE):
            for col in range(SIZE):
                if not grid[row][col]:
                    grid[row][col] = rng.choice('ABCDEFGHIJKLMNOPQRSTUVWXYZ')
        if any(len(occurrences(grid, word)) != 1 for word in words):
            continue
        # A legitimate selected word such as PEACOCK must not be rejected for
        # an internal substring. Only exempt the exact intended word path.
        if any(not any(bad in p['word'] and all(cell in p['cells'] for cell in cells)
                       for p in placements)
               for bad in SCREEN for cells in occurrences(grid, bad)):
            continue
        return {'seed': seed, 'grid': grid, 'words': sorted(words),
                'placements': sorted(placements, key=lambda value: value['word'])}
    raise RuntimeError(f'Unable to build puzzle {number}')


sections, entries = [], []
for line in SOURCE.read_text(encoding='utf-8').splitlines():
    if line.startswith('# '):
        sections.append({'title': line[2:], 'first': len(entries) + 1})
    elif line.strip():
        title, word_string = line.split('|')
        words = word_string.split()
        assert len(words) == len(set(words)) == 12, title
        assert all(word.isascii() and word.isalpha() and word.isupper() and 4 <= len(word) <= 12 for word in words), title
        assert not any(a != b and a in b for a in words for b in words), title
        entries.append({'id': len(entries) + 1, 'title': title, 'section': sections[-1]['title'], 'words': sorted(words)})
assert len(entries) == 100 and len(sections) == 10
assert len({tuple(entry['words']) for entry in entries}) == 100
assert len({entry['title'] for entry in entries}) == 100
for a in range(100):
    for b in range(a):
        assert len(set(entries[a]['words']) & set(entries[b]['words'])) < 8, 'Overlapping word banks'

samples = {p['title']: p for p in json.loads(SAMPLE.read_text())['puzzles']}
puzzles = []
for entry in entries:
    if entry['title'] in samples:
        data = deepcopy(samples[entry['title']])
        assert data['words'] == entry['words']
        data['preserved_approved_sample'] = True
    else:
        data = generate(entry['id'], entry['words'])
        data['preserved_approved_sample'] = False
    data.update(entry)
    for p in data['placements']:
        assert occurrences(data['grid'], p['word']) == [p['cells']]
        assert p['direction'] in [list(direction) for direction in DIRS]
    puzzles.append(data)
    if entry['id'] % 20 == 0:
        print(f'Generated and scanned {entry["id"]}/100', flush=True)


def symmetry_key(grid):
    variants = []
    for _ in range(4):
        variants.extend([''.join(''.join(row) for row in grid), ''.join(''.join(reversed(row)) for row in grid)])
        grid = [list(row) for row in zip(*grid[::-1])]
    return min(variants)


assert len({symmetry_key(p['grid']) for p in puzzles}) == 100, 'Duplicate or reflected/rotated grid'
counts = Counter(word for puzzle in puzzles for word in puzzle['words'])
assert max(counts.values()) <= 8
data = {'batch': 'ZP-WS01', 'size': SIZE, 'allowed_directions': DIRS, 'sections': sections,
        'source_sha256': hashlib.sha256(SOURCE.read_bytes()).hexdigest(),
        'approved_sample_sha256': hashlib.sha256(SAMPLE.read_bytes()).hexdigest(), 'puzzles': puzzles}
(OUT / 'puzzles.json').write_text(json.dumps(data, indent=2), encoding='utf-8')
summary = {'puzzles': 100, 'targets': 1200, 'unique_vocabulary': len(counts), 'maximum_word_reuse': max(counts.values()),
           'unique_word_banks': 100, 'unique_grids_including_symmetries': 100,
           'preserved_samples': [p['id'] for p in puzzles if p['preserved_approved_sample']],
           'exhaustive_scan': 'Every target occurs exactly once across all eight directions; all intended paths are right/down',
           'filler_screen': 'Seven specified offensive strings; supplementary, not exhaustive editorial certification',
           'batch_sha256': hashlib.sha256((OUT / 'puzzles.json').read_bytes()).hexdigest()}
(OUT / 'batch-checks.json').write_text(json.dumps(summary, indent=2), encoding='utf-8')
(OUT / 'word-bank-review.txt').write_text('\n'.join(f'{p["id"]:03} | {p["title"]} | {", ".join(p["words"])}' for p in puzzles), encoding='utf-8')
print(json.dumps(summary, indent=2))
