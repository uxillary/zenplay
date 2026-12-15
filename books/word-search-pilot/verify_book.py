"""Independently reconstruct every printed grid, list and outlined answer."""
from collections import Counter
from decimal import Decimal
from pathlib import Path
import hashlib
import json

import pdfplumber
from pypdf import PdfReader
from pypdf.generic import ContentStream

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'output/pdf/zenplay-word-search-book-01'
BATCH = ROOT / 'output/books/zenplay-word-search-batch-01/puzzles.json'
EVIDENCE = ROOT / 'planning/zenplay-2/evidence/book-word-search-full-20261214'
EVIDENCE.mkdir(parents=True, exist_ok=True)
manifest = json.loads((OUT / 'preflight.json').read_text())
data = json.loads(BATCH.read_text())
puzzles = data['puzzles']
assert hashlib.sha256(BATCH.read_bytes()).hexdigest() == manifest['batch_sha256']
assert hashlib.sha256((ROOT / 'books/word-search-pilot/word-banks-100.txt').read_bytes()).hexdigest() == data['source_sha256']
for kind in ('interior', 'cover'):
    assert hashlib.sha256((OUT / manifest[kind]['file']).read_bytes()).hexdigest() == manifest[kind]['sha256']


def printed_grid(page, size, left, cell):
    result = [[None] * 12 for _ in range(12)]
    chars = [ch for ch in page.chars if abs(ch['size'] - size) < .01]
    assert len(chars) == 144, (page.page_number, len(chars))
    for ch in chars:
        assert len(ch['text']) == 1 and 'A' <= ch['text'] <= 'Z'
        cx, cy = (ch['x0'] + ch['x1']) / 2, (ch['top'] + ch['bottom']) / 2
        col, row = int((cx - left) / cell), int((cy - 142) / cell)
        assert 0 <= col < 12 and 0 <= row < 12
        assert abs(cx - (left + (col + .5) * cell)) < .05
        assert abs(cy - (142 + (row + .5) * cell)) < 5
        assert result[row][col] is None
        result[row][col] = ch['text']
    assert all(all(row) for row in result)
    return result


def scan(grid, word):
    matches = []
    for row in range(12):
        for col in range(12):
            for dr in (-1, 0, 1):
                for dc in (-1, 0, 1):
                    if not dr and not dc:
                        continue
                    path = [(row + n * dr, col + n * dc) for n in range(len(word))]
                    if all(0 <= r < 12 and 0 <= c < 12 for r, c in path):
                        if ''.join(grid[r][c] for r, c in path) == word:
                            matches.append((dr, dc, path))
    return matches


def printed_words(page, answer):
    words = page.extract_words(extra_attrs=['size'])
    low, high = (520, 630) if answer else (600, 730)
    found = [word['text'] for word in words if abs(word['size'] - 18) < .01 and low < word['top'] < high]
    assert len(found) == 12 and len(set(found)) == 12, (page.page_number, found)
    return sorted(found)


def grey(value):
    return value[0] if isinstance(value, (list, tuple)) else value


reader = PdfReader(OUT / manifest['interior']['file'])
assert len(reader.pages) == 206 and not reader.is_encrypted
checked_fonts = set()
for number, page in enumerate(reader.pages, 1):
    assert float(page.mediabox.width) == 612 and float(page.mediabox.height) == 792
    assert not page.get('/Annots')
    assert not page['/Resources'].get('/XObject'), 'Interior should contain only vectors and text'
    for font in page['/Resources']['/Font'].values():
        font = font.get_object()
        name = str(font['/BaseFont'])
        if name not in checked_fonts:
            descriptor = font.get('/FontDescriptor')
            assert descriptor and descriptor.get_object().get('/FontFile2'), name
            checked_fonts.add(name)
    operations = ContentStream(page.get_contents(), reader).operations
    assert not any(op in (b'rg', b'RG', b'k', b'K') for _, op in operations), f'Colour on interior page {number}'

word_total, outline_total, glyphs, rows = 0, 0, 0, []
with pdfplumber.open(OUT / manifest['interior']['file']) as book:
    for number, page in enumerate(book.pages, 1):
        inside_left, inside_right = (72, 558) if number % 2 else (54, 540)
        for ch in page.chars:
            assert ch['size'] >= 15.99, (number, ch['text'], ch['size'])
            assert inside_left - .02 <= ch['x0'] <= ch['x1'] <= inside_right + .02, (number, ch['text'], ch['x0'], ch['x1'])
            assert 25 <= ch['top'] <= ch['bottom'] <= 780, (number, ch['text'])
        footer = ''.join(ch['text'] for ch in page.chars if ch['top'] > 740 and ch['x0'] > 500)
        assert footer == str(number), (number, footer)
    for puzzle in puzzles:
        n = puzzle['id']
        page, answer = book.pages[3 + n], book.pages[104 + n]
        assert f'PUZZLE {n:03}' in page.extract_text()
        assert f'ANSWER {n:03}' in answer.extract_text()
        assert puzzle['title'] in page.extract_text() and puzzle['title'] in answer.extract_text()
        assert f'Answer: page {105 + n}' in page.extract_text()
        assert f'Puzzle: page {4 + n}' in answer.extract_text()
        assert f'Return to puzzle {n:03} on page {4 + n}.' in answer.extract_text()
        grid = printed_grid(page, 24, 90, 36)
        answer_grid = printed_grid(answer, 22, 126, 30)
        assert grid == answer_grid == puzzle['grid'], n
        words = printed_words(page, False)
        assert words == printed_words(answer, True) == puzzle['words'], n
        expected_boxes = []
        for word in words:
            found = scan(grid, word)
            assert len(found) == 1, (n, word, found)
            dr, dc, path = found[0]
            assert (dr, dc) in [(0, 1), (1, 0)], (n, word)
            saved = next(p for p in puzzle['placements'] if p['word'] == word)
            assert [list(cell) for cell in path] == saved['cells']
            first, last = path[0], path[-1]
            x1, x2 = 126 + (first[1] + .5) * 30, 126 + (last[1] + .5) * 30
            y1, y2 = 650 - (first[0] + .5) * 30, 650 - (last[0] + .5) * 30
            expected_boxes.append(tuple(round(v, 3) for v in (min(x1, x2) - 13.2, min(y1, y2) - 13.2,
                                                            max(x1, x2) + 13.2, max(y1, y2) + 13.2)))
        highlights = [curve for curve in answer.curves if curve['fill'] and grey(curve['non_stroking_color']) == .94]
        assert len(highlights) == 12, (n, len(highlights))
        actual_boxes = [tuple(round(curve[key], 3) for key in ('x0', 'y0', 'x1', 'y1')) for curve in highlights]
        assert sorted(actual_boxes) == sorted(expected_boxes), f'Incorrect printed answer outlines: {n}'
        assert all(not curve['fill'] for curve in page.curves), f'Unexpected puzzle highlighting: {n}'
        word_total += 12
        outline_total += 12
        glyphs += 288
        rows.append({'puzzle': n, 'puzzle_page': 4 + n, 'answer_page': 105 + n, 'targets': 12, 'printed_outlines': 12, 'passed': True})
        if n % 25 == 0:
            print(f'Checked printed puzzles, answers and outlines: {n}/100', flush=True)
    contents = book.pages[3].extract_text()
    for section in data['sections']:
        assert section['title'] in contents
        assert f'{section["first"]:03}-{section["first"] + 9:03}' in contents
    assert 'Answers begin on page 106.' in contents
    assert 'playadfree.games/games/word-search/' in book.pages[-1].extract_text()

# Compare the approved three grids, even though two now have new book numbers.
sample_path = ROOT / 'output/pdf/zenplay-word-search-concept-01/sample-puzzles.json'
assert hashlib.sha256(sample_path.read_bytes()).hexdigest() == data['approved_sample_sha256']
samples = json.loads(sample_path.read_text())['puzzles']
for sample in samples:
    full = next(p for p in puzzles if p['title'] == sample['title'])
    assert full['grid'] == sample['grid'] and full['placements'] == sample['placements']

# Check duplication separately from the batch's generator.
grid_keys, bank_keys = set(), set()
for puzzle in puzzles:
    current, variants = puzzle['grid'], []
    for _ in range(4):
        variants.extend([''.join(map(''.join, current)), ''.join(''.join(row[::-1]) for row in current)])
        current = [[current[11 - c][r] for c in range(12)] for r in range(12)]
    key = min(variants)
    assert key not in grid_keys
    grid_keys.add(key)
    bank = tuple(puzzle['words'])
    assert bank not in bank_keys
    bank_keys.add(bank)

spine = Decimal('206') * Decimal('0.002252')
assert manifest['cover']['spine_inches'] == str(spine)
cover_reader = PdfReader(OUT / manifest['cover']['file'])
assert len(cover_reader.pages) == 1
assert abs(float(cover_reader.pages[0].mediabox.width) - float(Decimal('17.25') + spine) * 72) < .001
assert float(cover_reader.pages[0].mediabox.height) == 810
front_x, front_y = manifest['cover']['front_origin_points']
with pdfplumber.open(OUT / manifest['cover']['file']) as cover, pdfplumber.open(ROOT / 'output/pdf/zenplay-word-search-concept-01/zenplay-word-search-cover-and-three-spreads-REVIEW.pdf') as approved:
    back = manifest['cover']['barcode_reserved_points']
    for ch in cover.pages[0].chars:
        if ch['x0'] < back['x'] + back['width'] and ch['x1'] > back['x']:
            y0, y1 = 810 - ch['bottom'], 810 - ch['top']
            assert y1 <= back['y'] or y0 >= back['y'] + back['height'], 'Barcode overlap'
    front_chars = [ch for ch in cover.pages[0].chars if ch['x0'] >= front_x]
    assert ''.join(ch['text'] for ch in front_chars) == ''.join(ch['text'] for ch in approved.pages[0].chars)
    for actual, expected in zip(front_chars, approved.pages[0].chars):
        assert abs(actual['x0'] - front_x - expected['x0']) < .01
        assert abs((actual['y0'] - front_y) - expected['y0']) < .01

counts = Counter(word for p in puzzles for word in p['words'])
report = {'interior_pages': 206, 'printed_puzzles_checked': 100, 'printed_answers_checked': 100,
    'printed_target_entries_checked': word_total, 'printed_grid_letters_checked': glyphs,
    'printed_answer_outlines_checked': outline_total, 'unique_vocabulary': len(counts),
    'maximum_word_reuse': max(counts.values()), 'unique_grids_including_symmetries': len(grid_keys),
    'unique_word_banks': len(bank_keys), 'sequential_folios': 206,
    'puzzle_and_answer_references_checked': 200, 'approved_samples_preserved': 3,
    'fonts_embedded': True, 'interior_device_gray': True, 'interior_minimum_font_points': 16,
    'approved_front_text_and_positions_preserved': True, 'barcode_reserve_clear': True,
    'qr_destination': manifest['qr_destination'], 'live_qr_verified': False, 'physical_qr_scan_verified': False,
    'amazon_previewer_complete': False, 'physical_proof_complete': False,
    'interior_sha256': manifest['interior']['sha256'], 'cover_sha256': manifest['cover']['sha256'], 'puzzles': rows}
for path in [OUT / 'printed-content-validation.json', EVIDENCE / 'printed-content.json']:
    path.write_text(json.dumps(report, indent=2), encoding='utf-8')
print(json.dumps({key: value for key, value in report.items() if key != 'puzzles'}, indent=2))
