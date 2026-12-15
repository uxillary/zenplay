"""Typeset the complete approved-style book and a matching draft cover wrap."""
from decimal import Decimal
from io import BytesIO
from pathlib import Path
import hashlib
import html
import json
import shutil
import subprocess

from PIL import Image, ImageDraw, ImageFont
from pypdf import PdfReader, PdfWriter
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor, toColor
from reportlab.graphics import renderPDF
from reportlab.graphics.shapes import Drawing
from reportlab.graphics.barcode.qr import QrCodeWidget

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'output/pdf/zenplay-word-search-book-01'
OUT.mkdir(parents=True, exist_ok=True)
BATCH = ROOT / 'output/books/zenplay-word-search-batch-01/puzzles.json'
APPROVED = ROOT / 'output/pdf/zenplay-word-search-concept-01'
data = json.loads(BATCH.read_text())
puzzles, sections = data['puzzles'], data['sections']
assert len(puzzles) == 100
W, H, PAGES = 612, 792, 206
DESTINATION = 'https://playadfree.games/games/word-search/'
INTERIOR = 'zenplay-word-search-interior-206p-REVIEW.pdf'
COVER = 'zenplay-word-search-cover-206p-DRAFT.pdf'
for name, filename in [('Display', 'georgia.ttf'), ('DisplayItalic', 'georgiai.ttf'), ('Body', 'arial.ttf'), ('Bold', 'arialbd.ttf')]:
    pdfmetrics.registerFont(TTFont(name, str(Path('C:/Windows/Fonts') / filename)))


class GrayCanvas(canvas.Canvas):
    def setFont(self, name, size, leading=None):
        # ReportLab's vector renderer selects a default font even for QR-only
        # drawings. Map that unused fallback to the embedded body face too.
        super().setFont('Body' if name in ('Times-Roman', 'Helvetica') else name, size, leading)

    def setFillColor(self, value, alpha=None):
        colour = toColor(value)
        assert colour.red == colour.green == colour.blue
        self.setFillGray(colour.red, alpha=alpha)

    def setStrokeColor(self, value, alpha=None):
        colour = toColor(value)
        assert colour.red == colour.green == colour.blue
        self.setStrokeGray(colour.red, alpha=alpha)


def text(c, x, y, value, size=18, font='Body', centre=False):
    c.setFont(font, size)
    (c.drawCentredString if centre else c.drawString)(x, y, value)


def lines(c, x, y, values, size=18, leading=29, font='Body'):
    for value in values:
        text(c, x, y, value, size, font)
        y -= leading


def qr(c, x, y, size):
    code = QrCodeWidget(DESTINATION, barLevel='M')
    x0, y0, x1, y1 = code.getBounds()
    drawing = Drawing(size, size, transform=[size / (x1 - x0), 0, 0, size / (y1 - y0), 0, 0])
    drawing.add(code)
    renderPDF.draw(drawing, c, x, y)


def grid(c, puzzle, left, top, cell, font_size, answer=False):
    c.setLineWidth(.65)
    c.setStrokeGray(.47)
    c.roundRect(left - 7, top - 12 * cell - 7, 12 * cell + 14, 12 * cell + 14, 7, stroke=1, fill=0)
    if answer:
        for p in puzzle['placements']:
            first, last = p['cells'][0], p['cells'][-1]
            x1, x2 = left + (first[1] + .5) * cell, left + (last[1] + .5) * cell
            y1, y2 = top - (first[0] + .5) * cell, top - (last[0] + .5) * cell
            pad = cell * .44
            c.setFillGray(.94)
            c.setStrokeGray(.32)
            c.setLineWidth(.75)
            c.roundRect(min(x1, x2) - pad, min(y1, y2) - pad, abs(x2 - x1) + 2 * pad,
                        abs(y2 - y1) + 2 * pad, pad, stroke=1, fill=1)
    c.setFillGray(0)
    for r in range(12):
        for col in range(12):
            text(c, left + (col + .5) * cell, top - (r + .5) * cell - font_size * .35,
                 puzzle['grid'][r][col], font_size, centre=True)


def word_list(c, puzzle, top, gap):
    for index, word in enumerate(puzzle['words']):
        col, row = divmod(index, 4)
        x = 72 + col * 160
        # Keep every word clear of both neighbouring columns and the gutter.
        assert pdfmetrics.stringWidth(word, 'Body', 18) <= 148, (puzzle['id'], word)
        text(c, x, top - row * gap, word, 18)


c = GrayCanvas(str(OUT / INTERIOR), pagesize=(W, H), pageCompression=1,
               initialFontName='Body', initialFontSize=16)
c.setTitle('ZenPlay Large-Print Word Search')
c.setAuthor('A J Charles')
page_number = 1


def finish():
    global page_number
    c.setFillGray(0)
    c.setStrokeGray(.67)
    c.setLineWidth(.5)
    c.line(72, 52, 540, 52)
    text(c, 72, 28, 'ZenPlay / Word Search', 16)
    # Right edge respects the larger inside margin on verso pages too.
    c.setFont('Body', 16)
    c.drawRightString(540, 28, str(page_number))
    c.showPage()
    page_number += 1


text(c, 306, 700, 'ZenPlay', 32, 'Display', True)
text(c, 306, 642, 'LARGE PRINT', 23, 'Bold', True)
text(c, 306, 554, 'Word Search', 48, 'Display', True)
text(c, 306, 496, 'Inspired by everyday pleasures', 22, 'Display', True)
text(c, 306, 410, '100 puzzles', 24, 'Bold', True)
text(c, 306, 367, 'Across and down only', 20, 'Body', True)
text(c, 306, 324, 'With complete, easy-to-read answers', 18, 'Body', True)
text(c, 306, 204, 'A little time, just for you.', 22, 'DisplayItalic', True)
text(c, 306, 140, 'A J Charles', 26, 'Display', True)
finish()

text(c, 72, 710, 'A little time, just for you.', 28, 'Display')
lines(c, 72, 646, ['ZenPlay Large-Print Word Search', 'Inspired by everyday pleasures', '',
    'Copyright (c) 2026 A J Charles', 'All rights reserved.', '',
    'First edition.', '', '100 original puzzle layouts, with complete answers.',
    'British English vocabulary. Spaces and hyphens', 'are omitted from compound words in the grids.', '',
    'No part of this book may be reproduced or', 'distributed without permission, except where',
    'permitted by law.', '', 'ZenPlay', 'playadfree.games'], 16, 27)
finish()

text(c, 72, 710, 'Make yourself comfortable', 30, 'Display')
lines(c, 72, 654, ['Each puzzle has twelve words to find.', 'All words run from left to right or top to bottom.',
    'There are no diagonal or backwards words.'], 18, 30)
text(c, 72, 516, '1. Choose a puzzle', 23, 'Display')
lines(c, 72, 477, ['Start wherever you like. Each page has a new', 'theme and its own list of words.'], 18, 29)
text(c, 72, 382, '2. Find and circle the words', 23, 'Display')
lines(c, 72, 343, ['Use the word list beneath the grid. Words may', 'cross, sharing a letter. Tick each one as you go.'], 18, 29)
text(c, 72, 248, '3. Check whenever you wish', 23, 'Display')
lines(c, 72, 209, ['The answer-page reference is at the top of', 'each puzzle. Every answer outlines all twelve',
    'words in the same grid.', '', 'Take your time. There is no clock to beat.'], 18, 29)
finish()

text(c, 72, 710, 'Find your next quiet moment', 29, 'Display')
text(c, 72, 660, 'Ten collections of ten puzzles', 18)
for index, section in enumerate(sections):
    y = 604 - index * 43
    text(c, 72, y, section['title'], 20, 'Display')
    text(c, 437, y, f'{section["first"]:03}-{section["first"] + 9:03}', 16)
text(c, 72, 124, 'Puzzles begin on page 5.', 18)
text(c, 72, 92, 'Answers begin on page 106.', 18)
finish()

for puzzle in puzzles:
    number = puzzle['id']
    text(c, 72, 748, f'PUZZLE {number:03}', 16, 'Bold')
    text(c, 352, 748, f'Answer: page {105 + number}', 16)
    assert pdfmetrics.stringWidth(puzzle['title'], 'Display', 32) <= 468
    text(c, 72, 708, puzzle['title'], 32, 'Display')
    text(c, 72, 673, 'Find 12 words. Across and down only.', 18)
    grid(c, puzzle, 90, 650, 36, 24)
    text(c, 72, 185, 'WORDS TO FIND', 16, 'Bold')
    word_list(c, puzzle, 157, 28)
    assert page_number == 4 + number
    finish()

text(c, 72, 710, 'A little reassurance', 34, 'Display')
text(c, 72, 648, 'All 100 answers', 24, 'Bold')
lines(c, 72, 580, ['The following pages show every puzzle again,', 'with all twelve words outlined.', '',
    'Each answer gives the original puzzle page,', 'so it is easy to return to where you left off.', '',
    'Take a quick look, check a single word, or', 'compare the whole grid. It is your quiet moment.'], 18, 31)
text(c, 72, 170, 'Answers 001-100 / pages 106-205', 18)
finish()

for puzzle in puzzles:
    number = puzzle['id']
    text(c, 72, 748, f'ANSWER {number:03}', 16, 'Bold')
    text(c, 352, 748, f'Puzzle: page {4 + number}', 16)
    text(c, 72, 708, puzzle['title'], 32, 'Display')
    text(c, 72, 673, 'Each word is outlined below.', 18)
    grid(c, puzzle, 126, 650, 30, 22, True)
    word_list(c, puzzle, 253, 27)
    text(c, 72, 116, 'A little time, just for you.', 18, 'DisplayItalic')
    text(c, 72, 84, f'Return to puzzle {number:03} on page {4 + number}.', 18)
    assert page_number == 105 + number
    finish()

text(c, 72, 710, 'Your next quiet moment', 34, 'Display')
lines(c, 72, 641, ['Thank you for spending a little time with ZenPlay.', '',
    'Enjoy Word Search and other familiar games', 'in your browser.', '',
    'Scan the code below to open Word Search,', 'or visit the address printed beneath it.'], 18, 31)
qr(c, 72, 248, 112)
text(c, 72, 205, 'playadfree.games/games/word-search/', 18, 'Bold')
text(c, 72, 134, 'A little time, just for you.', 23, 'DisplayItalic')
finish()
assert page_number == PAGES + 1
c.save()

# Preserve the owner's approved front artwork/typesetting exactly; add a draft
# back/spine around it. Final printer-template comparison remains a later check.
SPINE_IN = Decimal(PAGES) * Decimal('0.002252')
SPINE = float(SPINE_IN) * 72
CW, CH = float(Decimal('17.25') + SPINE_IN) * 72, 810
FRONT, BLEED = 9 + 612 + SPINE, 9
BARCODE = {'x': 459, 'y': 27, 'width': 144, 'height': 86.4}
buffer = BytesIO()
cover = canvas.Canvas(buffer, pagesize=(CW, CH), pageCompression=1)
cover.setTitle('ZenPlay Word Search - 206-page draft cover wrap')
cover.setAuthor('A J Charles')
cover.setFillColor(HexColor('#f4efe4'))
cover.rect(0, 0, CW, CH, fill=1, stroke=0)
cover.setFillColor(HexColor('#274e3c'))
cover.rect(FRONT, 529, 621, 281, fill=1, stroke=0)
text(cover, 63, 746, 'ZenPlay', 28, 'Display')
text(cover, 63, 687, 'Your next quiet moment.', 30, 'Display')
lines(cover, 63, 635, ['Settle in with 100 gentle word searches,', 'inspired by the pleasures of everyday life.', '',
    'From garden birds and seaside walks to', 'baking, books and cosy evenings at home,', 'there is a fresh theme on every puzzle page.'], 18, 29)
lines(cover, 63, 414, ['100 puzzles, with one generous grid per page', 'Large 24-point letters and readable word lists',
    'Words run across and down only', 'Complete answers with clear 22-point letters'], 16, 32)
text(cover, 63, 248, 'A little time, just for you.', 22, 'DisplayItalic')
qr(cover, 63, 117, 92)
text(cover, 170, 171, 'Enjoy more with ZenPlay', 18, 'Display')
text(cover, 170, 140, 'playadfree.games', 16, 'Bold')
text(cover, 63, 54, 'A J Charles', 19, 'Display')
cover.saveState()
cover.translate(621 + SPINE / 2, 405)
cover.rotate(90)
text(cover, 0, -4, 'ZenPlay Large-Print Word Search  /  A J Charles', 13, 'Display', True)
cover.restoreState()
cover.showPage()
cover.save()
wrap = PdfReader(buffer)
approved_cover_pdf = APPROVED / 'zenplay-word-search-cover-and-three-spreads-REVIEW.pdf'
approved_front = PdfReader(approved_cover_pdf).pages[0]
wrap.pages[0].merge_translated_page(approved_front, FRONT, BLEED)
writer = PdfWriter()
writer.add_page(wrap.pages[0])
writer.add_metadata({'/Title': 'ZenPlay Word Search - 206-page draft cover wrap', '/Author': 'A J Charles'})
with (OUT / COVER).open('wb') as handle:
    writer.write(handle)
shutil.copyfile(APPROVED / 'front-cover.png', OUT / 'front-cover.png')

renderer = shutil.which('pdftoppm')
assert renderer
subprocess.run([renderer, '-r', '96', '-png', str(OUT / INTERIOR), str(OUT / 'page')], check=True, capture_output=True)
subprocess.run([renderer, '-r', '72', '-singlefile', '-png', str(OUT / COVER), str(OUT / 'cover-wrap')], check=True, capture_output=True)

board = Image.new('RGB', (1560, 1040), '#e6e0d5')
draw = ImageDraw.Draw(board)
font = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 21)
draw.text((30, 24), 'ZENPLAY / COMPLETE WORD SEARCH / 100 PUZZLES + 100 ANSWERS', fill='#274e3c', font=font)
for source, x, label in [('front-cover.png', 30, 'APPROVED COVER'), ('page-005.png', 410, 'PUZZLE 001'),
                          ('page-104.png', 790, 'PUZZLE 100'), ('page-205.png', 1170, 'ANSWER 100')]:
    with Image.open(OUT / source) as image:
        image = image.resize((360, 466), Image.Resampling.LANCZOS)
        board.paste(image, (x, 100))
    draw.text((x, 600), label, fill='#274e3c', font=font)
with Image.open(OUT / 'cover-wrap.png') as image:
    image.thumbnail((820, 350), Image.Resampling.LANCZOS)
    board.paste(image, (30, 660))
draw.text((920, 722), '206 interior pages', fill='#274e3c', font=font)
draw.text((920, 764), '12 words in every puzzle', fill='#274e3c', font=font)
draw.text((920, 806), 'Across and down only', fill='#274e3c', font=font)
draw.text((920, 848), 'Original samples preserved', fill='#274e3c', font=font)
board.save(OUT / 'book-overview.png')

options = ''.join(f'<option value="{p["id"]}">{p["id"]:03} - {html.escape(p["title"])}</option>' for p in puzzles)
review = '''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ZenPlay Word Search / Complete book review</title><style>
*{box-sizing:border-box}body{margin:0;background:#e6e0d5;color:#274e3c;font:18px Arial}header,main{max-width:1360px;margin:auto;padding:26px}h1{font:clamp(32px,4vw,48px) Georgia;margin:16px 0}h2{font:30px Georgia}p{max-width:850px;line-height:1.6}a{color:inherit}nav{display:flex;gap:12px;flex-wrap:wrap;margin:24px 0}nav a,button{background:#274e3c;color:#f4efe4;padding:13px 18px;border:0;border-radius:24px;text-decoration:none;font:18px Arial}a:focus-visible,button:focus-visible,select:focus-visible{outline:3px solid #92703c;outline-offset:3px}img{display:block;width:100%;height:auto;box-shadow:0 6px 24px #0001}section{margin:34px 0 50px}.cover{display:grid;grid-template-columns:360px 1fr;gap:40px;align-items:center}.spread{display:grid;grid-template-columns:1fr 1fr;gap:12px}label{display:block;margin:12px 0}select{max-width:100%;padding:12px;background:#fff;color:#274e3c;border:1px solid #8a998e;font:18px Arial}.controls{display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin:20px 0}.note{font-size:16px}small{letter-spacing:.06em}@media(max-width:700px){header,main{padding:18px}.spread,.cover{grid-template-columns:1fr}.cover img{max-width:380px}.controls{gap:8px}h2{font-size:26px}}</style>
<header><small>ZENPLAY / COMPLETE BOOK REVIEW</small><h1>100 quiet moments, ready for a pencil.</h1><p>The complete 206-page manuscript: 100 themed puzzles and 100 readable answer pages, keeping the approved cover and large-print style.</p><nav><a href="INTERIOR">Open full manuscript PDF</a><a href="COVER">Open draft cover wrap</a><a href="#puzzles">Browse all 100 puzzles</a></nav></header><main>
<section class="cover"><img src="front-cover.png" alt="Approved cream-and-green Word Search cover with teacup, flowers and robin"><div><h2>Everyday pleasures,<br>one generous page at a time.</h2><p>Ten collections cover gardens, home, kitchen, animals, countryside, creative afternoons, days out, comforts, seasons and quiet moments.</p><p>Each puzzle has 12 words, running across or down only. Puzzle letters remain 24 point; answers remain 22 point.</p><p class="note">Print at Actual size / 100% to judge readability. The full PDF includes instructions, contents and the closing QR invitation.</p></div></section>
<section id="puzzles"><h2>Browse every puzzle and answer</h2><label for="puzzle">Choose a puzzle</label><select id="puzzle">OPTIONS</select><div class="controls"><button id="previous" type="button">Previous</button><button id="next" type="button">Next</button><span id="page-label" aria-live="polite">Puzzle page 5 / answer page 106</span></div><div class="spread"><img id="puzzle-image" src="page-005.png" alt="Puzzle 001 - In the garden"><img id="answer-image" src="page-106.png" alt="Answer 001 - In the garden"></div></section>
<section><h2>Matching draft cover</h2><img src="cover-wrap.png" alt="Draft paperback back cover, spine and the unchanged approved front cover"><p class="note">Draft wrap is calculated for this 206-page white-paper book. Official printer-template comparison, final cover colour preflight, ISBN, Amazon Print Previewer and physical proof remain. Nothing has been uploaded or published.</p></section>
<section><h2>Keep playing</h2><img style="max-width:520px" src="page-206.png" alt="Closing page with the ZenPlay Word Search QR and printed website address"><p class="note">The printed book includes all answers. Live destination and physical QR scan checks remain separate.</p></section></main>
<script>const menu=document.querySelector('#puzzle');function show(){const n=Number(menu.value),label=menu.selectedOptions[0].textContent;document.querySelector('#puzzle-image').src='page-'+String(4+n).padStart(3,'0')+'.png';document.querySelector('#answer-image').src='page-'+String(105+n).padStart(3,'0')+'.png';document.querySelector('#puzzle-image').alt='Puzzle '+label;document.querySelector('#answer-image').alt='Answer '+label;document.querySelector('#page-label').textContent='Puzzle page '+(4+n)+' / answer page '+(105+n);document.querySelector('#previous').disabled=n===1;document.querySelector('#next').disabled=n===100;}menu.addEventListener('change',show);document.querySelector('#previous').onclick=()=>{menu.value=String(Math.max(1,Number(menu.value)-1));show()};document.querySelector('#next').onclick=()=>{menu.value=String(Math.min(100,Number(menu.value)+1));show()};show();</script></html>'''
(OUT / 'review.html').write_text(review.replace('INTERIOR', INTERIOR).replace('COVER', COVER).replace('OPTIONS', options), encoding='utf-8')
manifest = {'stage': 'complete-local-manuscript-review', 'batch_sha256': hashlib.sha256(BATCH.read_bytes()).hexdigest(),
    'puzzles': 100, 'targets': 1200, 'pages': PAGES, 'puzzle_pages': [5, 104], 'answer_pages': [106, 205],
    'trim_inches': [8.5, 11], 'grid_size': [12, 12], 'puzzle_letter_pt': 24, 'answer_letter_pt': 22,
    'word_list_pt': 18, 'minimum_interior_pt': 16, 'inside_margin_inches': 1, 'outside_margin_inches': .75,
    'qr_destination': DESTINATION, 'live_qr_verified': False, 'physical_qr_scan_verified': False,
    'interior': {'file': INTERIOR, 'sha256': hashlib.sha256((OUT / INTERIOR).read_bytes()).hexdigest()},
    'cover': {'file': COVER, 'sha256': hashlib.sha256((OUT / COVER).read_bytes()).hexdigest(),
        'full_inches': [str(Decimal('17.25') + SPINE_IN), '11.25'], 'spine_inches': str(SPINE_IN),
        'front_origin_points': [FRONT, BLEED], 'approved_front_source_sha256': hashlib.sha256(approved_cover_pdf.read_bytes()).hexdigest(),
        'barcode_reserved_points': BARCODE, 'official_template_verified': False, 'print_colour_preflight_complete': False},
    'isbn': None, 'amazon_previewer_complete': False, 'physical_proof_complete': False, 'publication_submitted': False}
(OUT / 'preflight.json').write_text(json.dumps(manifest, indent=2), encoding='utf-8')
print(json.dumps({'interior': INTERIOR, 'pages': PAGES, 'puzzles': 100, 'cover': COVER, 'spine_inches': str(SPINE_IN)}, indent=2))
