"""Build the isolated seven-page Word Search design sample. No app or KDP writes."""
from pathlib import Path
import hashlib
import html
import json
import random
import shutil
import subprocess

import pdfplumber
from PIL import Image, ImageDraw, ImageFont
from pypdf import PdfReader
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor
from reportlab.graphics import renderPDF
from reportlab.graphics.shapes import Drawing
from reportlab.graphics.barcode.qr import QrCodeWidget

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'output/pdf/zenplay-word-search-concept-01'
OUT.mkdir(parents=True, exist_ok=True)
ART = ROOT / 'books/word-search-pilot/assets/everyday-pleasures-v01.png'
W, H = 612, 792
GREEN, CREAM, GOLD = '#274e3c', '#f4efe4', '#92703c'
DESTINATION = 'https://playadfree.games/games/word-search/'
PDF_NAME = 'zenplay-word-search-cover-and-three-spreads-REVIEW.pdf'
SIZE = 12
DIRECTIONS = [(0, 1), (1, 0)]
ALL_DIRECTIONS = [(r, c) for r in (-1, 0, 1) for c in (-1, 0, 1) if r or c]
THEMES = [
    ('In the garden', 'A quiet moment among the flowers.',
     ['ROBIN', 'DAISY', 'TULIP', 'SPADE', 'SEEDS', 'PETALS', 'BLOSSOM', 'HEDGE', 'SOIL', 'WATER', 'LEAVES', 'BIRDBATH']),
    ('Something baking', 'Familiar comforts from the kitchen.',
     ['APRON', 'FLOUR', 'SUGAR', 'BUTTER', 'WHISK', 'OVEN', 'DOUGH', 'SCONES', 'BOWL', 'HONEY', 'ICING', 'BISCUIT']),
    ('By the seaside', 'A little salt air and a slower pace.',
     ['BEACH', 'SHELL', 'SAND', 'WAVES', 'PIER', 'BOAT', 'GULL', 'ROCKPOOL', 'BUCKET', 'SPADE', 'SAIL', 'DUNES']),
]
for name, filename in [('Display', 'georgia.ttf'), ('DisplayItalic', 'georgiai.ttf'), ('Body', 'arial.ttf'), ('Bold', 'arialbd.ttf')]:
    pdfmetrics.registerFont(TTFont(name, str(Path('C:/Windows/Fonts') / filename)))


def find_occurrences(grid, word):
    """Independent exhaustive scan, including directions the generator forbids."""
    found = []
    for row in range(SIZE):
        for col in range(SIZE):
            for dr, dc in ALL_DIRECTIONS:
                cells = [(row + k * dr, col + k * dc) for k in range(len(word))]
                if all(0 <= y < SIZE and 0 <= x < SIZE for y, x in cells):
                    if ''.join(grid[y][x] for y, x in cells) == word:
                        found.append(cells)
    return found


def generate(index, title, caption, words):
    # Retry whole grids, rather than silently omitting difficult-to-place words.
    for attempt in range(10000):
        seed = 202612140100 + index * 10000 + attempt
        rng = random.Random(seed)
        grid = [[''] * SIZE for _ in range(SIZE)]
        placed = []
        for word in sorted(words, key=lambda word: (-len(word), word)):
            options = []
            for dr, dc in DIRECTIONS:
                for row in range(SIZE):
                    for col in range(SIZE):
                        cells = [(row + k * dr, col + k * dc) for k in range(len(word))]
                        if all(0 <= y < SIZE and 0 <= x < SIZE and grid[y][x] in ('', word[k]) for k, (y, x) in enumerate(cells)):
                            options.append((dr, dc, cells))
            if not options:
                break
            dr, dc, cells = rng.choice(options)
            for letter, (row, col) in zip(word, cells):
                grid[row][col] = letter
            placed.append({'word': word, 'direction': [dr, dc], 'cells': cells})
        if len(placed) != len(words):
            continue
        for row in range(SIZE):
            for col in range(SIZE):
                if not grid[row][col]:
                    grid[row][col] = rng.choice('ABCDEFGHIJKLMNOPQRSTUVWXYZ')
        if any(len(find_occurrences(grid, word)) != 1 for word in words):
            continue
        # Limited filler screen, supplemented by the actual visual/editorial review.
        if any(find_occurrences(grid, word) for word in ['FUCK', 'SHIT', 'CUNT', 'DICK', 'PISS', 'COCK', 'PORN']):
            continue
        if len({tuple(p['direction']) for p in placed}) != 2:
            continue
        return {'id': index + 1, 'title': title, 'caption': caption, 'seed': seed,
                'grid': grid, 'words': sorted(words), 'placements': sorted(placed, key=lambda p: p['word'])}
    raise RuntimeError(f'No acceptable grid for {title}')


puzzles = [generate(index, *theme) for index, theme in enumerate(THEMES)]
assert len({tuple(''.join(row) for row in p['grid']) for p in puzzles}) == 3
for puzzle in puzzles:
    for placed in puzzle['placements']:
        assert find_occurrences(puzzle['grid'], placed['word']) == [[tuple(cell) for cell in placed['cells']]]
        assert tuple(placed['direction']) in DIRECTIONS
(OUT / 'sample-puzzles.json').write_text(json.dumps({'size': SIZE, 'allowed_directions': DIRECTIONS, 'puzzles': puzzles}, indent=2), encoding='utf-8')

c = canvas.Canvas(str(OUT / PDF_NAME), pagesize=(W, H), pageCompression=1)
c.setTitle('ZenPlay Large-Print Word Search - Cover and three sample puzzle/answer spreads')
c.setAuthor('A J Charles')


def text(x, y, value, size=18, font='Body', colour='#111111', centred=False):
    c.setFillColor(HexColor(colour))
    c.setFont(font, size)
    (c.drawCentredString if centred else c.drawString)(x, y, value)


def line(x1, y1, x2, y2, colour='#444444', width=.6):
    c.setStrokeColor(HexColor(colour))
    c.setLineWidth(width)
    c.line(x1, y1, x2, y2)


def footer(number):
    line(54, 52, 558, 52, '#aaaaaa', .5)
    text(54, 28, 'ZenPlay / Word Search', 16)
    text(558, 28, str(number), 16, centred=True)


def draw_grid(puzzle, left, top, cell, letter_size, solution=False):
    side = SIZE * cell
    c.setStrokeColor(HexColor('#777777'))
    c.setLineWidth(.65)
    c.roundRect(left - 7, top - side - 7, side + 14, side + 14, 7, stroke=1, fill=0)
    if solution:
        for placement in puzzle['placements']:
            first, last = placement['cells'][0], placement['cells'][-1]
            x1, x2 = left + (first[1] + .5) * cell, left + (last[1] + .5) * cell
            y1, y2 = top - (first[0] + .5) * cell, top - (last[0] + .5) * cell
            pad = cell * .44
            c.setFillGray(.94)
            c.setStrokeGray(.32)
            c.setLineWidth(.75)
            c.roundRect(min(x1, x2) - pad, min(y1, y2) - pad, abs(x2 - x1) + pad * 2,
                        abs(y2 - y1) + pad * 2, pad, stroke=1, fill=1)
    for row in range(SIZE):
        for col in range(SIZE):
            text(left + (col + .5) * cell, top - (row + .5) * cell - letter_size * .35,
                 puzzle['grid'][row][col], letter_size, centred=True)


def word_list(puzzle, top, gap):
    for index, word in enumerate(puzzle['words']):
        col, row = divmod(index, 4)
        text(60 + col * 170, top - row * gap, word, 18)


# Front-cover concept. The 100-puzzle promise describes the proposed full book.
c.setFillColor(HexColor(CREAM))
c.rect(0, 0, W, H, stroke=0, fill=1)
c.setFillColor(HexColor(GREEN))
c.rect(0, 520, W, H - 520, stroke=0, fill=1)
text(W / 2, 748, 'ZenPlay', 26, 'Display', CREAM, True)
text(W / 2, 704, 'LARGE PRINT', 23, 'Bold', CREAM, True)
text(W / 2, 625, 'Word', 77, 'Display', CREAM, True)
text(W / 2, 548, 'Search', 77, 'Display', CREAM, True)
c.setFillColor(HexColor(GREEN))
c.roundRect(54, 470, 504, 35, 17.5, fill=1, stroke=0)
text(133, 481, '100 puzzles', 18, 'Bold', CREAM, True)
line(212, 478, 212, 497, CREAM, .6)
text(384, 481, 'Across and down only', 18, 'Bold', CREAM, True)
text(W / 2, 438, 'Inspired by everyday pleasures', 20, 'Display', GREEN, True)
c.drawImage(str(ART), 111, 163, width=390, height=260, preserveAspectRatio=True, mask='auto')
text(W / 2, 138, 'One generous puzzle per page', 18, 'Bold', GREEN, True)
text(W / 2, 103, 'A little time, just for you.', 18, 'DisplayItalic', GREEN, True)
text(W / 2, 65, 'A J Charles', 25, 'Display', GREEN, True)
text(W / 2, 34, 'With complete, easy-to-read answers', 16, 'Body', GREEN, True)
c.showPage()

for index, puzzle in enumerate(puzzles):
    text(54, 748, f'PUZZLE {index + 1:02}', 16, 'Bold')
    text(54, 708, puzzle['title'], 32, 'Display')
    text(54, 673, 'Find 12 words. Across and down only.', 18)
    draw_grid(puzzle, 90, 650, 36, 24)
    text(60, 185, 'WORDS TO FIND', 16, 'Bold')
    word_list(puzzle, 157, 28)
    footer(index * 2 + 1)
    c.showPage()

    text(54, 748, f'ANSWER {index + 1:02}', 16, 'Bold')
    text(54, 708, puzzle['title'], 32, 'Display')
    text(54, 673, 'Each word is outlined below.', 18)
    draw_grid(puzzle, 126, 650, 30, 22, solution=True)
    word_list(puzzle, 253, 27)
    if index < 2:
        text(60, 118, puzzle['caption'], 18, 'DisplayItalic')
        text(60, 85, f'Puzzle {index + 1:02} is on sample page {index * 2 + 1}.', 18)
    else:
        qr = QrCodeWidget(DESTINATION, barLevel='M')
        x0, y0, x1, y1 = qr.getBounds()
        drawing = Drawing(86, 86, transform=[86 / (x1 - x0), 0, 0, 86 / (y1 - y0), 0, 0])
        drawing.add(qr)
        renderPDF.draw(drawing, c, 54, 61)
        text(160, 124, 'Keep playing with ZenPlay', 20, 'Display')
        text(160, 96, 'playadfree.games', 18, 'Bold')
        text(160, 70, 'Scan for Word Search.', 16)
        c.linkURL(DESTINATION, (54, 61, 140, 147), relative=0)
        c.linkURL(DESTINATION, (160, 90, 340, 114), relative=0)
    footer(index * 2 + 2)
    c.showPage()
c.save()

reader = PdfReader(OUT / PDF_NAME)
assert len(reader.pages) == 7
assert all(float(page.mediabox.width) == W and float(page.mediabox.height) == H for page in reader.pages)
with pdfplumber.open(OUT / PDF_NAME) as doc:
    printed_grids = []
    for page_index, page in enumerate(doc.pages):
        assert all(14 <= ch['x0'] <= ch['x1'] <= W - 14 and 14 <= ch['top'] <= ch['bottom'] <= H - 14 for ch in page.chars), page_index
        if page_index:
            expected_size = 24 if page_index % 2 else 22
            grid_chars = [ch for ch in page.chars if abs(ch['size'] - expected_size) < .05]
            assert len(grid_chars) == SIZE * SIZE
            # Verify the actual PDF letters in reading order, not only JSON inputs.
            actual = ''.join(ch['text'] for ch in grid_chars)
            expected = ''.join(''.join(row) for row in puzzles[(page_index - 1) // 2]['grid'])
            assert actual == expected, page_index
            printed_grids.append({'pdf_page': page_index + 1, 'letters': len(grid_chars), 'font_points': expected_size, 'matches_source': True})
            assert min(ch['size'] for ch in page.chars) >= 16 - .01
    assert 'playadfree.games' in doc.pages[-1].extract_text()
annotations = reader.pages[-1].get('/Annots', [])
assert all(a.get_object()['/A']['/URI'] == DESTINATION for a in annotations)
assert len(annotations) == 2

renderer = shutil.which('pdftoppm')
assert renderer, 'Poppler pdftoppm is required'
subprocess.run([renderer, '-r', '120', '-png', str(OUT / PDF_NAME), str(OUT / 'render')], check=True, capture_output=True)
for index in range(7):
    source = OUT / f'render-{index + 1}.png'
    source.replace(OUT / f'page-{index + 1:02}.png')
shutil.copyfile(OUT / 'page-01.png', OUT / 'front-cover.png')

# One overview for quick inspection; individual images retain the full detail.
board = Image.new('RGB', (1600, 1810), '#e6e0d5')
draw = ImageDraw.Draw(board)
label_font = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 22)
draw.text((44, 26), 'ZENPLAY  /  WORD SEARCH  /  COVER + THREE SAMPLE SPREADS', fill=GREEN, font=label_font)
positions = [(1, 44, 84, 410), (2, 602, 84, 420), (3, 1030, 84, 420),
             (4, 44, 701, 350), (5, 402, 701, 350), (6, 842, 701, 350), (7, 1200, 701, 350)]
for number, x, y, width in positions:
    with Image.open(OUT / f'page-{number:02}.png') as im:
        im = im.resize((width, round(width * H / W)), Image.Resampling.LANCZOS)
        board.paste(im, (x, y))
draw.text((44, 653), 'FRONT COVER', fill=GREEN, font=label_font)
draw.text((602, 653), '01 / IN THE GARDEN', fill=GREEN, font=label_font)
draw.text((44, 1182), '02 / SOMETHING BAKING', fill=GREEN, font=label_font)
draw.text((842, 1182), '03 / BY THE SEASIDE', fill=GREEN, font=label_font)
draw.text((44, 1260), 'Review sample: 3 playable puzzles. Cover describes the proposed 100-puzzle edition.', fill=GREEN, font=label_font)
board = board.crop((0, 0, 1600, 1335))
board.save(OUT / 'concept-board.png')
for index in range(3):
    spread = Image.new('RGB', (2056, 1320), '#e6e0d5')
    for side in range(2):
        with Image.open(OUT / f'page-{index * 2 + side + 2:02}.png') as im:
            im = im.resize((1020, 1320), Image.Resampling.LANCZOS)
            spread.paste(im, (side * 1036, 0))
    spread.save(OUT / f'spread-{index + 1:02}.png')

review = '''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ZenPlay Word Search / Sample book</title><style>
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:#e6e0d5;color:#274e3c;font:18px Arial,sans-serif}header,main{max-width:1360px;margin:auto;padding:28px}header{padding-bottom:8px}h1{font:clamp(32px,4vw,52px)/1.15 Georgia;margin:14px 0}h2{font:30px Georgia;margin:0 0 18px}p{max-width:840px;line-height:1.6}a{color:inherit}a:focus-visible{outline:3px solid #92703c;outline-offset:4px}nav{display:flex;gap:14px;flex-wrap:wrap;margin:22px 0}nav a{padding:12px 18px;border:1px solid #9eaa9e;border-radius:24px;text-decoration:none}nav a:first-child{background:#274e3c;color:#f4efe4;border-color:#274e3c}small{letter-spacing:.08em;font-size:13px}section{margin:28px 0 54px;scroll-margin-top:20px}.hero{display:grid;grid-template-columns:minmax(280px,470px) 1fr;gap:50px;align-items:center}img{display:block;width:100%;height:auto;background:white;box-shadow:0 8px 28px #19382818}.hero p{max-width:550px}.hero h2{font-size:38px}.features{display:flex;gap:10px;flex-wrap:wrap}.features span{padding:9px 13px;background:#f4efe4;border-radius:18px;font-size:16px}.spread{display:grid;grid-template-columns:1fr 1fr;gap:10px}.note{font-size:16px}.pdf-link{display:inline-block;padding:15px 22px;background:#274e3c;color:#f4efe4;border-radius:30px;text-decoration:none}footer{border-top:1px solid #a6afa4;padding-top:18px}@media(max-width:700px){header,main{padding:20px}.hero,.spread{grid-template-columns:1fr}.hero{gap:24px}.hero img{max-width:470px}.hero h2{font-size:30px}h2{font-size:27px}section{margin-bottom:38px}}</style>
<header><small>ZENPLAY / BOOK DESIGN REVIEW / 14 DECEMBER 2026</small><h1>A little time, just for you.</h1><p>A cover and three real puzzle-and-answer spreads. This sample shows the proposed 100-puzzle book's look and reading size.</p><nav aria-label="Review sections"><a href="PDF_NAME">Open printable PDF</a><a href="#garden">Garden</a><a href="#baking">Baking</a><a href="#seaside">Seaside</a></nav></header><main>
<section class="hero" id="cover"><img src="front-cover.png" alt="ZenPlay Large Print Word Search cover with a dark green title panel, teacup, garden flowers and robin"><div><h2>Everyday pleasures,<br>one page at a time.</h2><p>A warm illustrated cover in the Sudoku book's cream-and-green family. Generous letters, familiar themes and a gentle search in two directions.</p><div class="features"><span>Across and down only</span><span>One puzzle per page</span><span>Readable answers</span></div><p class="note">The PDF has seven review pages: the front cover, then three puzzles paired with their answers. Print at Actual size / 100% to judge the type.</p></div></section>'''.replace('PDF_NAME', PDF_NAME)
for index, puzzle in enumerate(puzzles):
    section_id = ['garden', 'baking', 'seaside'][index]
    review += f'<section id="{section_id}"><h2>{index + 1:02} / {html.escape(puzzle["title"])}</h2><div class="spread"><img src="page-{index * 2 + 2:02}.png" alt="Puzzle {index + 1}: {html.escape(puzzle["title"])}; twelve words in large print"><img src="page-{index * 2 + 3:02}.png" alt="Answer {index + 1}: the same grid with every word outlined"></div></section>'
review += '<footer><p class="note">Three original, checked sample puzzles. The 100-puzzle cover describes the proposed complete edition. The QR points to the existing Word Search address; live destination and physical scan checks remain. This is a local design review, not a KDP upload or publication.</p></footer></main></html>'
(OUT / 'review.html').write_text(review, encoding='utf-8')
manifest = {'stage': 'local-owner-visual-review', 'pages': 7, 'puzzles': 3, 'words_per_puzzle': 12,
            'grid_size': [12, 12], 'trim_inches': [8.5, 11], 'puzzle_letter_pt': 24,
            'answer_letter_pt': 22, 'word_list_pt': 18, 'minimum_interior_pt': 16,
            'allowed_directions': ['left-to-right', 'top-to-bottom'],
            'target_occurrences': 'Each of 36 listed words appears exactly once, scanned in all eight directions',
            'printed_grids': printed_grids, 'qr_destination': DESTINATION,
            'live_qr_verified': False, 'physical_scan_verified': False,
            'artwork': 'Original illustration generated with the built-in image-generation tool; exact typography typeset separately',
            'pdf_sha256': hashlib.sha256((OUT / PDF_NAME).read_bytes()).hexdigest()}
(OUT / 'verification.json').write_text(json.dumps(manifest, indent=2), encoding='utf-8')
print(json.dumps(manifest, indent=2))
