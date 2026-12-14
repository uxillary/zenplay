"""Read the exported PDF, reconstruct printed grids and check all references."""
from pathlib import Path
from decimal import Decimal
import hashlib
import json
import sys
import pdfplumber
from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[2]
AUTHOR_EDITION = '--confirmed-author' in sys.argv
OUT = ROOT / ('output/pdf/zenplay-sudoku-book-02' if AUTHOR_EDITION else 'output/pdf/zenplay-sudoku-book-01')
EVIDENCE = ROOT / ('planning/zenplay-2/evidence/book-author-20261214' if AUTHOR_EDITION else 'planning/zenplay-2/evidence/book-interior-20261212')
EVIDENCE.mkdir(parents=True, exist_ok=True)
source = (ROOT / 'output/books/zenplay-sudoku-batch-01/puzzles.json').read_bytes()
puzzles = json.loads(source)['puzzles']
manifest = json.loads((OUT / 'preflight.json').read_text())
assert hashlib.sha256(source).hexdigest() == manifest['puzzle_batch_sha256']
interior = OUT / 'zenplay-sudoku-interior-156p-REVIEW.pdf'
cover = OUT / 'zenplay-sudoku-cover-DRAFT-156p.pdf'
assert hashlib.sha256(interior.read_bytes()).hexdigest() == manifest['interior']['sha256']
assert hashlib.sha256(cover.read_bytes()).hexdigest() == manifest['cover']['sha256']


def printed_grid(page, x, bottom, size, font_size):
    # Detect actual positioned digit glyphs; the PDF source data is not used here.
    step = size/9
    top = 792-bottom-size
    result = [0]*81
    for ch in page.chars:
        if abs(ch['size']-font_size) > .01 or ch['text'] not in '123456789':
            continue
        cx = (ch['x0']+ch['x1'])/2
        cy = (ch['top']+ch['bottom'])/2
        if not (x <= cx < x+size and top <= cy < top+size):
            continue
        r, col = int((cy-top)/step), int((cx-x)/step)
        index = r*9+col
        assert result[index] == 0, 'Overlapping printed digits'
        result[index] = int(ch['text'])
    return result


with pdfplumber.open(interior) as book:
    assert len(book.pages) == 156
    if AUTHOR_EDITION:
        assert 'A J Charles' in book.pages[0].extract_text()
        assert 'Independently published' in book.pages[0].extract_text()
    for i, page in enumerate(book.pages):
        # Verify the physical page number, not a number mentioned in the body.
        footer = ''.join(ch['text'] for ch in page.chars if ch['top'] > 715 and ch['x0'] > 490)
        assert footer == str(i+1), (i+1, footer)
    for i, puzzle in enumerate(puzzles):
        physical = i+5
        page = book.pages[physical-1]
        x = 72 if physical%2 else 54
        extracted = printed_grid(page, x, 143, 486, 30)
        assert extracted == puzzle['givens'], f'Incorrect printed puzzle {i+1}'
        text = page.extract_text()
        assert f'Puzzle {i+1:03}' in text
        assert puzzle['difficulty'] in text
        answer_page = 105+i//2
        assert f'Solution: page {answer_page}' in text
        answer = book.pages[answer_page-1]
        answer_x = 72 if answer_page%2 else 54
        extracted_answer = printed_grid(answer, answer_x, 385 if i%2 == 0 else 100, 234, 18)
        assert extracted_answer == puzzle['solution'], f'Incorrect printed answer {i+1}'
        assert f'Puzzle {i+1:03} / page {physical}' in answer.extract_text()
        if (i+1)%25 == 0:
            print(f'Checked printed puzzle/answer pairs: {i+1}/100', flush=True)
    contents = ' '.join(book.pages[3].extract_text().split())
    for label in ['Easy Page 5', 'Medium Page 45', 'Challenging Page 85', 'Solutions Page 105']:
        assert label in contents, (label, contents)
    assert 'playadfree.games' in book.pages[154].extract_text()
    assert 'A little room for notes' in book.pages[155].extract_text()

expected_spine = Decimal(156)*Decimal('0.002252')
assert Decimal(manifest['cover_spine_inches']) == expected_spine
assert Decimal(manifest['cover_full_inches'][0]) == Decimal('17.25')+expected_spine
with pdfplumber.open(cover) as cover_pdf:
    if AUTHOR_EDITION:
        assert 'A J Charles' in cover_pdf.pages[0].extract_text()
    barcode = manifest['barcode_reserved_points']
    for ch in cover_pdf.pages[0].chars:
        # Ensure printed text stays out of KDP's reserved barcode rectangle.
        if ch['x0'] < barcode['x']+barcode['width'] and ch['x1'] > barcode['x']:
            y0, y1 = 810-ch['bottom'], 810-ch['top']
            assert y1 <= barcode['y'] or y0 >= barcode['y']+barcode['height'], 'Text overlaps barcode space'
    # The tilted cover grid is puzzle 001 from this complete manuscript.
    # Font size under rotation is implementation-dependent; use glyph matrix instead.
    cover_digits = [int(ch['text']) for ch in cover_pdf.pages[0].chars if ch.get('matrix') and ch['matrix'][1] < -.08 and ch['matrix'][0] > .99 and ch['text'] in '123456789']
    assert cover_digits == [v for v in puzzles[0]['givens'] if v]

report = {
    'interior_pages': 156,
    'author': 'A J Charles' if AUTHOR_EDITION else None,
    'printed_puzzles_reconstructed': 100,
    'printed_solutions_reconstructed': 100,
    'puzzle_to_solution_references': 100,
    'solution_to_puzzle_references': 100,
    'sequential_folios': 156,
    'contents_starts': {'Easy': 5, 'Medium': 45, 'Challenging': 85, 'Solutions': 105},
    'cover_matches_manuscript_pages': 156,
    'cover_grid_matches_puzzle': '001',
    'cover_barcode_text_clear': True,
    'spine_inches': str(expected_spine),
    'interior_sha256': manifest['interior']['sha256'],
    'cover_sha256': manifest['cover']['sha256'],
    'amazon_previewer_complete': False,
    'physical_proof_complete': False,
}
(EVIDENCE / 'printed-content.json').write_text(json.dumps(report, indent=2))
(OUT / 'printed-content-validation.json').write_text(json.dumps(report, indent=2))
print(json.dumps(report, indent=2))
