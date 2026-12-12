"""Rebuild the review concept with the bundled Python runtime. No site changes."""
from pathlib import Path
import json
import random
import hashlib

import shutil
import subprocess
import pdfplumber
from pypdf import PdfReader
from PIL import Image, ImageDraw
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor
from reportlab.graphics import renderPDF
from reportlab.graphics.shapes import Drawing
from reportlab.graphics.barcode.qr import QrCodeWidget

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'output/pdf/zenplay-sudoku-concept'
OUT.mkdir(parents=True, exist_ok=True)
W, H = 612, 792
GREEN, CREAM, GOLD = '#274e3c', '#f4efe4', '#92703c'
for name, filename in [('Display', 'georgia.ttf'), ('DisplayItalic', 'georgiai.ttf'), ('Body', 'arial.ttf'), ('Bold', 'arialbd.ttf')]:
    pdfmetrics.registerFont(TTFont(name, str(Path('C:/Windows/Fonts') / filename)))


def candidates(board, i):
    r, c = divmod(i, 9)
    peers = board[r*9:r*9+9] + board[c::9]
    peers += [board[y*9+x] for y in range(r//3*3, r//3*3+3) for x in range(c//3*3, c//3*3+3)]
    return [v for v in range(1, 10) if v not in peers]


def solutions(board, limit=2):
    board = board[:]
    count = 0
    first = None
    def visit():
        nonlocal count, first
        if count >= limit:
            return
        empty = [(i, candidates(board, i)) for i, v in enumerate(board) if not v]
        if not empty:
            count += 1
            first = first or board[:]
            return
        i, choices = min(empty, key=lambda p: len(p[1]))
        for v in choices:
            board[i] = v
            visit()
            board[i] = 0
    visit()
    return count, first


def generate(seed, clues):
    rng = random.Random(seed)
    groups = list(range(3))
    rng.shuffle(groups)
    rows = []
    for group in groups:
        within = list(range(3))
        rng.shuffle(within)
        rows += [group*3+i for i in within]
    groups = list(range(3))
    rng.shuffle(groups)
    cols = []
    for group in groups:
        within = list(range(3))
        rng.shuffle(within)
        cols += [group*3+i for i in within]
    digits = list(range(1, 10))
    rng.shuffle(digits)
    full = [digits[(r*3+r//3+c)%9] for r in rows for c in cols]
    board = full[:]
    positions = list(range(81))
    rng.shuffle(positions)
    for i in positions:
        if sum(bool(v) for v in board) <= clues:
            break
        previous, board[i] = board[i], 0
        if solutions(board)[0] != 1:
            board[i] = previous
    assert sum(bool(v) for v in board) == clues
    count, solved = solutions(board)
    assert count == 1 and solved == full
    return {'seed': seed, 'clues': clues, 'givens': board, 'solution': full, 'solution_count': count}


puzzles = [generate(seed, clues) for seed, clues in [(2026121201, 46), (2026121202, 38), (2026121203, 30)]]
assert len({tuple(p['givens']) for p in puzzles}) == 3
for p in puzzles:
    for board in [p['solution']]:
        assert all(set(board[r*9:r*9+9]) == set(range(1, 10)) for r in range(9))
        assert all(set(board[c::9]) == set(range(1, 10)) for c in range(9))
        assert all(set(board[r*9+c] for r in range(br, br+3) for c in range(bc, bc+3)) == set(range(1, 10)) for br in [0, 3, 6] for bc in [0, 3, 6])
(OUT / 'sample-puzzles.json').write_text(json.dumps({'method': 'Seeded generated grids, clue removal accepted only after unique-solution search. Difficulty labels are provisional editorial pacing, not technique ratings.', 'puzzles': puzzles}, indent=2))

pdf = OUT / 'zenplay-sudoku-concept.pdf'
c = canvas.Canvas(str(pdf), pagesize=(W, H), pageCompression=1)
c.setTitle('ZenPlay Large-Print Sudoku - Cover and three sample spreads')
c.setAuthor('ZenPlay')


def text(x, y, words, size=16, font='Body', colour='#111111'):
    c.setFillColor(HexColor(colour))
    c.setFont(font, size)
    c.drawString(x, y, words)


def centre(y, words, size=16, font='Body', colour='#111111'):
    c.setFillColor(HexColor(colour))
    c.setFont(font, size)
    c.drawCentredString(W/2, y, words)


def paragraph(x, y, lines, size=16, leading=25, font='Body'):
    for line in lines:
        text(x, y, line, size, font)
        y -= leading
    return y


def footer(number, label='ZenPlay / Sudoku'):
    c.setStrokeColor(HexColor('#b7b7b7'))
    c.setLineWidth(.5)
    c.line(54, 53, W-54, 53)
    text(54, 31, label, 11, colour='#444444')
    text(W-68, 31, str(number), 11, colour='#444444')


def grid(values, x, y, size, font_size, colour='#111111', background=None):
    # y is the bottom of the square. All interior grids use true black ink.
    if background:
        c.setFillColor(HexColor(background))
        c.rect(x, y, size, size, fill=1, stroke=0)
    step = size/9
    c.setStrokeColor(HexColor(colour))
    for i in range(10):
        c.setLineWidth(1.6 if i%3 == 0 else .4)
        c.line(x+i*step, y, x+i*step, y+size)
        c.line(x, y+i*step, x+size, y+i*step)
    c.setFont('Body', font_size)
    c.setFillColor(HexColor(colour))
    for i, value in enumerate(values):
        if value:
            r, col = divmod(i, 9)
            c.drawCentredString(x+(col+.5)*step, y+size-(r+.5)*step-font_size*.35, str(value))


# Front-cover concept only: final full-wrap cover needs confirmed page count and printer template.
c.setFillColor(HexColor(CREAM))
c.rect(0, 0, W, H, fill=1, stroke=0)
c.setStrokeColor(HexColor(GOLD))
c.setLineWidth(.8)
c.rect(23, 23, W-46, H-46, fill=0, stroke=1)
centre(718, 'ZenPlay', 29, 'Display', GREEN)
centre(659, 'L A R G E - P R I N T', 15, 'Bold', GREEN)
centre(582, 'Sudoku', 79, 'Display', GREEN)
centre(544, 'A little time, just for you.', 20, 'DisplayItalic', GREEN)
c.saveState()
c.translate(306, 337)
c.rotate(-5)
c.setFillColor(HexColor('#d4d8ca'))
c.rect(-139, -147, 288, 288, fill=1, stroke=0)
grid(puzzles[0]['givens'], -144, -137, 288, 23, GREEN, '#fffaf0')
c.restoreState()
centre(132, '100 puzzles. One on every page.', 18, 'Body', GREEN)
centre(101, 'Easy to challenging - with complete solutions', 16, 'Body', GREEN)
centre(54, 'T H E  Z E N P L A Y  P U Z Z L E  C O L L E C T I O N', 10, 'Body', GREEN)
c.showPage()

# Spread one: welcome and first puzzle.
text(54, 724, 'A quiet moment', 35, 'Display')
paragraph(54, 674, ['A pencil. A puzzle. A little room to think.', 'Start anywhere, take your time, and leave', 'the timer out of it.'])
text(54, 552, 'How to play', 25, 'Display')
paragraph(54, 513, ['Fill each empty square with a number', 'from 1 to 9. Each number appears once', 'in every row, every column and every', 'outlined 3 x 3 box.'])
text(54, 379, 'A gentle first step', 25, 'Display')
paragraph(54, 339, ['Look for a row, column or box with only', 'a few gaps. Check which numbers are', 'missing, then rule out the ones already', 'used in the crossing row or column.'])
paragraph(54, 203, ['Small pencil notes can help you keep', 'track of possibilities. There is no hurry.'])
text(54, 107, 'Solutions are at the back when you need them.', 16)
footer(2)
c.showPage()

for index, label in enumerate(['Ease into it', 'Find your rhythm', 'Take your time']):
    text(54, 720, f'Puzzle {index+1:02}', 34, 'Display')
    text(54, 680, label, 18)
    grid(puzzles[index]['givens'], 63, 143, 486, 30)
    text(63, 101, 'Every row, column and box contains 1 to 9.', 16)
    footer(index+3)
    c.showPage()

# Spread three: solution pages and a modest invitation. Solution digits remain 18 pt.
text(54, 724, 'A little reassurance', 32, 'Display')
text(54, 685, 'Solutions', 18)
for index, bottom in [(0, 386), (1, 88)]:
    text(54, bottom+259, f'Puzzle {index+1:02}', 16, 'Bold')
    grid(puzzles[index]['solution'], 54, bottom, 234, 18)
footer(6)
c.showPage()
text(54, 724, 'Keep playing', 35, 'Display')
text(54, 681, 'Puzzle 03 / solution', 16, 'Bold')
grid(puzzles[2]['solution'], 54, 421, 234, 18)
text(54, 360, 'Your next quiet moment', 25, 'Display')
paragraph(54, 320, ['Enjoy Sudoku and more familiar games', 'free at ZenPlay, without adverts.', 'Play in your browser. No account needed.'])
qr = QrCodeWidget('https://playadfree.games/games/sudoku/', barLevel='M')
qx0, qy0, qx1, qy1 = qr.getBounds()
qr_drawing = Drawing(112, 112, transform=[112/(qx1-qx0), 0, 0, 112/(qy1-qy0), 0, 0])
qr_drawing.add(qr)
renderPDF.draw(qr_drawing, c, 54, 98)
text(186, 161, 'playadfree.games', 20, 'Bold')
text(186, 130, 'Scan to open Sudoku.', 16)
c.linkURL('https://playadfree.games/games/sudoku/', (54, 98, 166, 210), relative=0)
c.linkURL('https://playadfree.games/', (186, 150, 403, 180), relative=0)
footer(7)
c.showPage()
c.save()

doc = PdfReader(pdf)
assert len(doc.pages) == 7
assert all(float(p.mediabox.width) == W and float(p.mediabox.height) == H for p in doc.pages)
with pdfplumber.open(pdf) as check:
    for i, page in enumerate(check.pages):
        for char in page.chars:
            assert 0 <= char['x0'] <= char['x1'] <= W and 0 <= char['top'] <= char['bottom'] <= H, (i, char)
renderer = shutil.which('pdftoppm')
assert renderer, 'Poppler pdftoppm is required for visual review'
subprocess.run([renderer, '-r', '108', '-png', str(pdf), str(OUT / 'render')], check=True, capture_output=True)
for i in range(7):
    (OUT / f'render-{i+1}.png').replace(OUT / f'page-{i+1:02}.png')

# A single review board makes all three spreads easy to compare at a glance.
thumb_w, thumb_h = 408, 528
board = Image.new('RGB', (1320, 1260), '#e6e0d5')
draw = ImageDraw.Draw(board)
cover = Image.open(OUT / 'page-01.png').resize((408, 528), Image.Resampling.LANCZOS)
board.paste(cover, (36, 60))
draw.text((36, 30), 'FRONT COVER / CONCEPT', fill='#274e3c')
for spread, (a, b) in enumerate([(2, 3), (4, 5), (6, 7)]):
    sw, sh = (370, 479) if spread == 0 else (300, 388)
    x, y = (518, 60) if spread == 0 else ((36, 705) if spread == 1 else (696, 705))
    draw.text((x, y-25), f'SAMPLE SPREAD {spread+1}', fill='#274e3c')
    for j, number in enumerate([a, b]):
        im = Image.open(OUT / f'page-{number:02}.png').resize((sw, sh), Image.Resampling.LANCZOS)
        board.paste(im, (x+j*(sw+4), y))
board.save(OUT / 'concept-board.png')

review = '''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ZenPlay Sudoku / Book concept</title><style>*{box-sizing:border-box}body{margin:0;background:#e6e0d5;color:#283a2f;font:16px Arial}header,main{max-width:1280px;margin:auto;padding:24px}h1{font:40px Georgia;margin:8px 0}p{max-width:760px;line-height:1.6}a{color:inherit}img{display:block;width:100%;height:auto}section{margin:30px 0}h2{font:26px Georgia}.cover{max-width:420px}.spread{display:grid;grid-template-columns:1fr 1fr;gap:6px}.spread img{border:1px solid #c7bea9}small{display:block;margin:16px 0}@media(max-width:650px){.spread{grid-template-columns:1fr}header,main{padding:18px}h1{font-size:32px}}</style><header><small>ZENPLAY / PUBLISHING CONCEPT / 12 DECEMBER 2026</small><h1>A little time, just for you.</h1><p>A front-cover concept and three sample spreads for an 8.5 x 11 inch paperback. Three playable, unique-solution puzzles. The proposed full book has 100 puzzles; this seven-page review is not an upload-ready book.</p><a href="zenplay-sudoku-concept.pdf">Open printable concept PDF</a></header><main><section><h2>Front cover</h2><img class="cover" src="page-01.png" alt="Cream and forest-green ZenPlay Large-Print Sudoku cover with an angled puzzle grid"></section>'''
for i, (a, b) in enumerate([(2, 3), (4, 5), (6, 7)]):
    review += f'<section><h2>Sample spread {i+1}</h2><div class="spread"><img src="page-{a:02}.png" alt="Sample page {a}"><img src="page-{b:02}.png" alt="Sample page {b}"></div></section>'
review += '<p>Proposed production: 160 pages, black ink on white paper, colour matte cover. Cover copy describes the proposed complete edition. Difficulty grading, print proof and full-wrap cover follow design approval.</p></main></html>'
(OUT / 'review.html').write_text(review, encoding='utf-8')
manifest = {'pages': 7, 'trim_inches': [8.5, 11], 'puzzles': 3, 'unique_solutions': [p['solution_count'] for p in puzzles], 'puzzle_digit_pt': 30, 'solution_digit_pt': 18, 'body_pt': 16, 'qr_destination': 'https://playadfree.games/games/sudoku/', 'pdf_sha256': hashlib.sha256(pdf.read_bytes()).hexdigest()}
(OUT / 'verification.json').write_text(json.dumps(manifest, indent=2))
print(json.dumps(manifest, indent=2))
