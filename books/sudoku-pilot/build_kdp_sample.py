"""Separate print-layout sample, or --full-book for the validated complete batch.

Does not change or overwrite historical concept/sample outputs. The default
eight-page sample is below KDP's 24-page minimum and is not a complete book.
"""
from pathlib import Path
from decimal import Decimal
import json
import hashlib
import shutil
import subprocess
import sys

import pdfplumber
from pypdf import PdfReader, PdfWriter
from pypdf.generic import ContentStream
from PIL import Image, ImageDraw
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import CMYKColor, toColor
from reportlab.graphics.barcode.qr import QrCodeWidget

BASE = Path(__file__).resolve().parent
ROOT = BASE.parents[1]
FULL_BOOK = '--full-book' in sys.argv
AUTHOR_EDITION = '--confirmed-author' in sys.argv
assert not AUTHOR_EDITION or FULL_BOOK
OUT = ROOT / ('output/pdf/zenplay-sudoku-book-02' if AUTHOR_EDITION else 'output/pdf/zenplay-sudoku-book-01' if FULL_BOOK else 'output/pdf/zenplay-sudoku-kdp')
OUT.mkdir(parents=True, exist_ok=True)
SETTINGS = json.loads((BASE / 'kdp-settings.json').read_text())
if AUTHOR_EDITION:
    assert SETTINGS['author_display_name_confirmed'] and SETTINGS['publisher_name_confirmed']
    AUTHOR = SETTINGS['author_display_name_draft']
if FULL_BOOK:
    batch_dir = ROOT / 'output/books/zenplay-sudoku-batch-01'
    batch_bytes = (batch_dir / 'puzzles.json').read_bytes()
    batch_validation = json.loads((batch_dir / 'validation.json').read_text())
    assert hashlib.sha256(batch_bytes).hexdigest() == batch_validation['sha256']
    assert batch_validation['uniqueSolutions'] == 100
    PUZZLES = json.loads(batch_bytes)['puzzles']
else:
    PUZZLES = json.loads((ROOT / 'output/pdf/zenplay-sudoku-concept/sample-puzzles.json').read_text())['puzzles']
W, H = SETTINGS['interior_pdf_points']
for name, file in [('Body', 'arial.ttf'), ('Bold', 'arialbd.ttf'), ('Display', 'georgia.ttf'), ('Italic', 'georgiai.ttf')]:
    pdfmetrics.registerFont(TTFont(name, str(Path('C:/Windows/Fonts') / file)))


def clean_pdf(path):
    reader = PdfReader(path)
    writer = PdfWriter()
    for page in reader.pages:
        writer.add_page(page)
    writer.metadata = None
    with path.open('wb') as handle:
        writer.write(handle)


def text(c, x, y, words, size=16, font='Body'):
    c.setFont(font, size)
    c.drawString(x, y, words)


def centre(c, x, y, words, size=16, font='Body'):
    c.setFont(font, size)
    c.drawCentredString(x, y, words)


def lines(c, x, y, words, size=16, leading=25):
    for row in words:
        text(c, x, y, row, size)
        y -= leading


def grid(c, values, x, y, size, digits):
    step = size / 9
    for i in range(10):
        c.setLineWidth(SETTINGS['grid_line_points']['box' if i % 3 == 0 else 'minor'])
        c.line(x+i*step, y, x+i*step, y+size)
        c.line(x, y+i*step, x+size, y+i*step)
    for i, value in enumerate(values):
        if value:
            r, col = divmod(i, 9)
            centre(c, x+(col+.5)*step, y+size-(r+.5)*step-digits*.35, str(value), digits)


class GrayCanvas(canvas.Canvas):
    # The QR renderer passes RGB black/white; emit those as true DeviceGray too.
    def setFillColor(self, value, alpha=None):
        value = toColor(value)
        assert value.red == value.green == value.blue
        self.setFillGray(value.red, alpha=alpha)

    def setStrokeColor(self, value, alpha=None):
        value = toColor(value)
        assert value.red == value.green == value.blue
        self.setStrokeGray(value.red, alpha=alpha)


interior = OUT / ('zenplay-sudoku-interior-156p-REVIEW.pdf' if FULL_BOOK else 'zenplay-sudoku-interior-SAMPLE.pdf')
c = GrayCanvas(str(interior), pagesize=(W, H), pageCompression=1, initialFontName='Body', initialFontSize=16)
page_number = 1


def start(title=None):
    c.setFillGray(0)
    c.setStrokeGray(0)
    x = 72 if page_number % 2 else 54
    if title:
        text(c, x, 708, title, 32, 'Display')
    return x


def finish():
    global page_number
    x = 72 if page_number % 2 else 54
    c.setFillGray(0)
    text(c, x, 60, 'ZenPlay / Sudoku', 16)
    c.setFont('Body', 16)
    c.drawRightString(558 if page_number % 2 else 540, 60, str(page_number))
    c.showPage()
    page_number += 1


x = start()
text(c, x, 697, 'ZenPlay', 30, 'Display')
text(c, x, 577, 'Large-Print', 32, 'Display')
text(c, x, 510, 'Sudoku', 64, 'Display')
text(c, x, 454, 'A little time, just for you.', 24, 'Italic')
if AUTHOR_EDITION:
    text(c, x, 395, AUTHOR, 24, 'Display')
lines(c, x, 278, ['100 puzzles. One on every page.' if FULL_BOOK else 'Room to think.', 'From easy starts to a little more challenge.' if FULL_BOOK else 'One puzzle on every page.', 'Complete solutions, comfortably sized.'], 18, 31)
if AUTHOR_EDITION:
    text(c, x, 174, 'First edition', 16)
    text(c, x, 143, SETTINGS['publisher_name'], 16)
finish()

x = start('A quiet moment')
lines(c, x, 659, ['A pencil. A puzzle. A little room to think.', 'Start anywhere, take your time, and leave', 'the timer out of it.'])
text(c, x, 538, 'How to play', 25, 'Display')
lines(c, x, 498, ['Fill each empty square with a number', 'from 1 to 9. Each number appears once', 'in every row, every column and every', 'outlined 3 x 3 box.'])
text(c, x, 361, 'A gentle first step', 25, 'Display')
lines(c, x, 321, ['Look for a row, column or box with only', 'a few gaps. Check which numbers are', 'missing, then rule out the ones already', 'used in the crossing row or column.'])
lines(c, x, 184, ['Use small pencil notes for possibilities.', 'There is no hurry. Solutions follow the puzzles.'])
finish()

if FULL_BOOK:
    x = start('Finding your next number')
    text(c, x, 647, 'One possible number', 24, 'Display')
    lines(c, x, 607, ['Check the row, column and box around', 'an empty square. If they rule out every', 'number but one, you can fill it in.'])
    text(c, x, 486, 'One possible place', 24, 'Display')
    lines(c, x, 446, ['Choose a number missing from a row,', 'column or box. If only one empty square', 'can take it, that is where it belongs.'])
    text(c, x, 325, 'A few pencil notes', 24, 'Display')
    lines(c, x, 285, ['Write possible numbers lightly in a square.', 'When you place a number, cross it out of', 'the notes in its row, column and box.'])
    lines(c, x, 164, ['If you feel stuck, try another part of the grid.', 'The solutions are there whenever you want.'])
    finish()
    x = start('Find your own pace')
    for title, page, y, words in [
        ('Easy', 5, 642, ['40 puzzles to ease into the book.', 'Start with one possible number at a time.']),
        ('Medium', 45, 492, ['40 puzzles that ask you to look a little closer.', 'Look for the only place a number can go.']),
        ('Challenging', 85, 342, ['20 puzzles for a longer quiet moment.', 'Pencil notes can help you see the next step.']),
    ]:
        text(c, x, y, title, 25, 'Display')
        c.setFont('Body', 16)
        c.drawRightString(540, y, f'Page {page}')
        lines(c, x, y-40, words)
    text(c, x, 192, 'Solutions', 25, 'Display')
    c.setFont('Body', 16)
    c.drawRightString(540, 192, 'Page 105')
    lines(c, x, 152, ['Choose any puzzle. There is no timer,', 'and no need to finish them in order.'])
    finish()

for i, heading in enumerate([p['difficulty'] for p in PUZZLES] if FULL_BOOK else ['Ease into it', 'Find your rhythm', 'Take your time']):
    x = start(f'Puzzle {i+1:03}' if FULL_BOOK else f'Puzzle {i+1:02}')
    text(c, x, 666, heading, 18)
    grid(c, PUZZLES[i]['givens'], x, 143, 486, 30)
    text(c, x, 104, f'Solution: page {105+i//2}' if FULL_BOOK else 'Every row, column and box contains 1 to 9.', 16)
    finish()

if FULL_BOOK:
    for first in range(0, 100, 2):
        x = start('Solutions')
        for i, bottom in [(first, 385), (first+1, 100)]:
            text(c, x, bottom+253, f'Puzzle {i+1:03} / page {i+5}', 16, 'Bold')
            grid(c, PUZZLES[i]['solution'], x, bottom, 234, 18)
        finish()
else:
    x = start('A little reassurance')
    for i, bottom in [(0, 385), (1, 100)]:
        text(c, x, bottom+253, f'Puzzle {i+1:02} / solution', 16, 'Bold')
        grid(c, PUZZLES[i]['solution'], x, bottom, 234, 18)
    finish()
    x = start('One more answer')
    text(c, x, 654, 'Puzzle 03 / solution', 16, 'Bold')
    grid(c, PUZZLES[2]['solution'], x, 396, 234, 18)
    text(c, x, 330, 'When you get stuck', 25, 'Display')
    lines(c, x, 288, ['Pause and check a different part of the grid.', 'Look again at a nearly completed row,', 'column or box. One new number can', 'open the next step.'])
    lines(c, x, 155, ['Use the solution whenever you want.', 'The puzzle is here for your enjoyment.'])
    finish()

x = start('Keep playing')
lines(c, x, 650, ['Enjoy Sudoku and more familiar games', 'free at ZenPlay, without adverts.', 'Play in your browser. No account needed.'])
qr = QrCodeWidget('https://playadfree.games/games/sudoku/', barLevel='M')
qr.qr.make()
module_count = qr.qr.getModuleCount()
module_size = 144/(module_count+8)
for row, modules in enumerate(qr.qr.modules):
    for col, dark in enumerate(modules):
        if dark:
            c.rect(x+(col+4)*module_size, 374+144-(row+5)*module_size, module_size, module_size, fill=1, stroke=0)
text(c, x, 324, 'playadfree.games', 24, 'Bold')
text(c, x, 286, 'Scan to open Sudoku.', 16)
lines(c, x, 186, ['Your next quiet moment is a page away.', 'Come back whenever you feel like playing.'])
finish()
if FULL_BOOK:
    x = start('A little room for notes')
    c.setLineWidth(.75)
    for y in range(639, 120, -42):
        c.line(x, y, x+486, y)
    finish()
c.save()
clean_pdf(interior)
actual_pages = len(PdfReader(interior).pages)
if FULL_BOOK:
    assert actual_pages == 156

# Colour full-wrap study for the PROPOSED complete edition, never the sample.
planned_pages = actual_pages if FULL_BOOK else SETTINGS.get('sample_cover_pages', 160)
spine_inches = Decimal(planned_pages) * Decimal(str(SETTINGS['cover_spine_factor_inches_per_page']))
full_inches = Decimal('17.25') + spine_inches
spine = float(spine_inches)*72
CW, CH, bleed = float(full_inches)*72, 810, 9
back_x, front_x = bleed, bleed+W+spine
cover = OUT / f'zenplay-sudoku-cover-DRAFT-{planned_pages}p.pdf'
c = canvas.Canvas(str(cover), pagesize=(CW, CH), pageCompression=1, initialFontName='Body', enforceColorSpace='CMYK')


def colour(hex_value):
    r, g, b = [int(hex_value[i:i+2], 16)/255 for i in [1, 3, 5]]
    k = 1-max(r, g, b)
    return CMYKColor(0 if k==1 else (1-r-k)/(1-k), 0 if k==1 else (1-g-k)/(1-k), 0 if k==1 else (1-b-k)/(1-k), k)


cream, green, gold = [colour(v) for v in ['#f4efe4', '#274e3c', '#92703c']]
c.setFillColor(cream)
c.rect(0, 0, CW, CH, fill=1, stroke=0)
c.setFillColor(green)
c.setStrokeColor(green)
# Intentionally no thin rectangular border: normal trim variation would expose uneven edges.
c.saveState()
c.translate(front_x, bleed)
centre(c, W/2, 718, 'ZenPlay', 29, 'Display')
centre(c, W/2, 659, 'L A R G E - P R I N T', 16, 'Bold')
centre(c, W/2, 582, 'Sudoku', 79, 'Display')
centre(c, W/2, 544, 'A little time, just for you.', 20, 'Italic')
if AUTHOR_EDITION:
    centre(c, W/2, 510, AUTHOR, 18, 'Display')
c.saveState()
c.translate(306, 337)
c.rotate(-5)
c.setFillColor(colour('#d4d8ca'))
c.rect(-139, -147, 288, 288, fill=1, stroke=0)
c.setFillColor(colour('#fffaf0'))
c.rect(-144, -137, 288, 288, fill=1, stroke=0)
c.setFillColor(green)
c.setStrokeColor(green)
grid(c, PUZZLES[0]['givens'], -144, -137, 288, 23)
c.restoreState()
c.setFillColor(green)
centre(c, W/2, 132, '100 puzzles. One on every page.', 18)
centre(c, W/2, 101, 'With complete, easy-to-read solutions', 16)
centre(c, W/2, 54, 'THE ZENPLAY PUZZLE COLLECTION', 12)
c.restoreState()

bx = back_x+54
c.setFillColor(green)
text(c, bx, 708, 'A little room to think.', 34, 'Display')
lines(c, bx, 649, ['Settle into a quiet moment with Sudoku.', 'A clear grid, a pencil and no timer:', 'just a little time for yourself.'], 18, 29)
for y, title, body in [(483, 'Generous grids', 'One puzzle per page, with space for notes.'), (389, 'Clear numbers', 'Large puzzle digits and readable solutions.'), (295, 'Play at your pace', 'Pick up a puzzle whenever you feel like it.')]:
    text(c, bx, y, title, 23, 'Display')
    text(c, bx, y-34, body, 16)
text(c, bx, 178, 'ZenPlay', 26, 'Display')
text(c, bx, 139, 'playadfree.games', 16)
barcode = {'x': bleed+W-18-144, 'y': bleed+18, 'width': 144, 'height': 86.4}
c.setFillColor(CMYKColor(0, 0, 0, 0))
c.rect(barcode['x'], barcode['y'], barcode['width'], barcode['height'], fill=1, stroke=0)
c.setFillColor(green)
c.saveState()
c.translate(bleed+W+spine/2, CH/2)
c.rotate(-90)
centre(c, 0, -4, 'ZenPlay  |  Large-Print Sudoku', 12)
c.restoreState()
c.save()
clean_pdf(cover)


def embedded_fonts(reader):
    found = set()
    for page in reader.pages:
        for ref in page['/Resources'].get('/Font', {}).values():
            font = ref.get_object()
            desc = font.get('/FontDescriptor')
            if desc:
                desc = desc.get_object()
                assert any(key in desc for key in ['/FontFile', '/FontFile2', '/FontFile3'])
            else:
                raise AssertionError(f'Non-embedded font: {font}')
            found.add(str(font['/BaseFont']))
    return sorted(found)


def preflight(path, expected_pages, size, is_interior=False):
    reader = PdfReader(path)
    assert not reader.is_encrypted
    assert len(reader.pages) == expected_pages
    assert not reader.trailer.get('/Info')
    assert not reader.trailer['/Root'].get('/Outlines')
    assert not reader.trailer['/Root'].get('/OCProperties')
    assert path.stat().st_size < 40*1024*1024
    fonts = embedded_fonts(reader)
    raster_count = 0
    colour_operators = set()
    for page in reader.pages:
        assert abs(float(page.mediabox.width)-size[0]) < .001
        assert abs(float(page.mediabox.height)-size[1]) < .001
        assert not page.get('/Annots')
        assert not page['/Resources'].get('/ExtGState'), 'No transparency state is expected'
        raster_count += len(page.images)
        colour_operators.update(op.decode() for _, op in ContentStream(page.get_contents(), reader).operations if op in [b'rg', b'RG', b'g', b'G', b'k', b'K', b'cs', b'CS'])
    assert raster_count == 0, 'All artwork should remain vector; raster previews are not print sources'
    assert colour_operators <= ({'g', 'G'} if is_interior else {'k', 'K'}), colour_operators
    with pdfplumber.open(path) as doc:
        for i, page in enumerate(doc.pages):
            for char in page.chars:
                assert 0 <= char['x0'] <= char['x1'] <= size[0]
                assert 0 <= char['top'] <= char['bottom'] <= size[1]
                if is_interior:
                    left, right = (72, 558) if (i+1)%2 else (54, 540)
                    assert char['size'] >= 16-.01
                    assert char['x0'] >= left-.01 and char['x1'] <= right+.01, (i+1, char)
                    assert char['top'] >= 54 and char['bottom'] <= H-54, (i+1, char)
            if is_interior:
                for line in page.lines:
                    assert line['linewidth'] >= .75
                    assert line['x0'] >= (72 if (i+1)%2 else 54)-1
                    assert line['x1'] <= (558 if (i+1)%2 else 540)+1
    return {'pages': expected_pages, 'page_points': size, 'embedded_fonts': fonts, 'colour_operators': sorted(colour_operators), 'raster_images': raster_count, 'annotations': 0, 'encrypted': False, 'sha256': hashlib.sha256(path.read_bytes()).hexdigest()}


if FULL_BOOK:
    manifest = {
        'stage': 'complete manuscript and matching cover for local review',
        'upload_ready': False,
        'author': AUTHOR if AUTHOR_EDITION else None,
        'publisher_selected': SETTINGS['publisher_name'] if AUTHOR_EDITION else None,
        'puzzle_batch_sha256': hashlib.sha256(batch_bytes).hexdigest(),
        'interior': preflight(interior, actual_pages, [W, H], True),
        'cover': preflight(cover, 1, [CW, CH]),
        'cover_based_on_pages': actual_pages,
        'cover_spine_inches': str(spine_inches),
        'cover_full_inches': [str(full_inches), '11.25'],
        'barcode_reserved_points': barcode,
        'page_map': {'opening': [1, 4], 'easy': [5, 44], 'medium': [45, 84], 'challenging': [85, 104], 'solutions': [105, 154], 'free_site': 155, 'notes': 156},
        'remaining': ['Owner visual and difficulty feedback', 'Assign the selected free KDP ISBN and complete rights/disclosure details' if AUTHOR_EDITION else 'Confirm author/rights-holder and ISBN choice; no invented identifiers are printed', 'Compare cover to the exact official KDP template and run Amazon Print Previewer', 'Verify live QR destination and inspect a physical proof before publication'],
    }
    (OUT / 'preflight.json').write_text(json.dumps(manifest, indent=2))
    renderer = shutil.which('pdftoppm')
    assert renderer, 'Poppler is required'
    subprocess.run([renderer, '-r', '72', '-png', str(interior), str(OUT / 'page')], check=True, capture_output=True)
    subprocess.run([renderer, '-r', '90', '-png', str(cover), str(OUT / 'cover')], check=True, capture_output=True)
    # Poppler pads numbers to the total page count (001-156).
    sheets = []
    for first in range(1, actual_pages+1, 24):
        end = min(first+23, actual_pages)
        sheet = Image.new('RGB', (1440, 1360), '#e6e0d5')
        label = ImageDraw.Draw(sheet)
        label.text((20, 12), f'INTERIOR REVIEW / PAGES {first}-{end}', fill='#274e3c')
        for j, number in enumerate(range(first, end+1)):
            with Image.open(OUT / f'page-{number:03}.png') as im:
                im.thumbnail((225, 291), Image.Resampling.LANCZOS)
                px, py = 12+(j%6)*240, 45+(j//6)*325
                sheet.paste(im, (px, py))
                label.text((px, py+295), f'Page {number}', fill='#274e3c')
        name = f'contact-{first:03}-{end:03}.png'
        sheet.save(OUT / name)
        sheets.append(name)
    review = '''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ZenPlay Sudoku / Complete manuscript</title><style>*{box-sizing:border-box}body{margin:0;background:#f4efe4;color:#283a2f;font:16px/1.6 Arial}main{max-width:1280px;margin:auto;padding:28px}h1,h2{font-family:Georgia;font-weight:400}h1{font-size:42px}a{color:inherit}img{display:block;width:100%;height:auto}figure{margin:20px 0}figcaption{margin:8px 0}select{font:16px Arial;padding:10px;min-height:44px;max-width:100%}.spread{display:grid;grid-template-columns:1fr 1fr;gap:12px}.spread img{border:1px solid #c7bea9}summary{min-height:44px;cursor:pointer}a:focus-visible,select:focus-visible,summary:focus-visible{outline:3px solid #995218;outline-offset:3px}@media(max-width:650px){main{padding:18px}h1{font-size:32px}.spread{grid-template-columns:1fr}}</style><main><p>ZENPLAY / FIRST COMPLETE MANUSCRIPT</p><h1>A little time, just for you.</h1><p>156 pages. 100 puzzles: 40 Easy, 40 Medium and 20 Challenging. Two solutions per page, large-print type and a cover sized for this manuscript. Local review files; Amazon Previewer and a physical proof are still to follow.</p>'''
    review += f'<p><a href="{interior.name}">Complete interior PDF</a> / <a href="{cover.name}">Matching cover PDF</a> / <a href="preflight.json">Local preflight</a></p><h2>The matching cover</h2><img src="cover-1.png" alt="Full-wrap ZenPlay Sudoku cover sized for 156 pages, with back-cover barcode space"><h2>Browse the complete interior</h2><label for="page-choice">Choose a page</label><select id="page-choice">'
    for i in range(1, actual_pages+1):
        section = 'Opening' if i <= 4 else 'Easy' if i <= 44 else 'Medium' if i <= 84 else 'Challenging' if i <= 104 else 'Solutions' if i <= 154 else 'Keep playing' if i == 155 else 'Notes'
        review += f'<option value="{i}">Page {i} / {section}</option>'
    review += '</select><div class="spread"><figure><img id="chosen-page" src="page-001.png" alt="Interior page 1"><figcaption id="chosen-label">Page 1</figcaption></figure><figure><img id="next-page" src="page-002.png" alt="Interior page 2"><figcaption id="next-label">Page 2</figcaption></figure></div><details><summary>All pages at a glance</summary>'
    for name in sheets:
        review += f'<a href="{name}"><img loading="lazy" src="{name}" alt="Contact sheet {name.removeprefix("contact-").removesuffix(".png")}"></a>'
    review += '</details><p>This stage completes the local book layout. Author/rights-holder and ISBN details, final listing disclosures, Amazon Previewer, live QR checks and a physical proof remain before publication. No KDP account has been changed.</p></main><script>document.querySelector("select").addEventListener("change",e=>{const first=Number(e.target.value);[first,Math.min(first+1,156)].forEach((number,i)=>{const key=i?"next":"chosen";const image=document.querySelector("#"+key+"-page");image.src="page-"+String(number).padStart(3,"0")+".png";image.alt="Interior page "+number;document.querySelector("#"+key+"-label").textContent="Page "+number;});});</script></html>'
    (OUT / 'review.html').write_text(review, encoding='utf-8')
    if AUTHOR_EDITION:
        review = review.replace('<h1>A little time, just for you.</h1>', f'<h1>A little time, just for you.</h1><p>By {AUTHOR} / {SETTINGS["publisher_name"]}</p>')
        review = review.replace('Author/rights-holder and ISBN details, final listing disclosures', 'ISBN assignment, rights and final listing disclosures')
        review = review.replace('No KDP account has been changed.', 'The unpublished KDP draft now uses A J Charles. No files have been uploaded or published.')
        (OUT / 'review.html').write_text(review, encoding='utf-8')
    print(json.dumps({'interior': interior.name, 'pages': actual_pages, 'cover': cover.name, 'spine_inches': str(spine_inches), 'cover_inches': [str(full_inches), '11.25'], 'contact_sheets': len(sheets)}, indent=2))
    sys.exit(0)


manifest = {
    'stage': 'KDP print-layout sample and provisional full-wrap study',
    'upload_ready': False,
    'interior': preflight(interior, 8, [W, H], True),
    'cover': preflight(cover, 1, [CW, CH]),
    'cover_based_on_pages': planned_pages,
    'cover_spine_inches': str(spine_inches),
    'cover_full_inches': [str(full_inches), '11.25'],
    'barcode_reserved_points': barcode,
    'blockers': ['Sample interior has only 3 puzzles and 8 pages; KDP requires at least 24 pages.', 'Generate and independently validate the complete varied 100-puzzle manuscript with technique-based difficulty grading.', 'Confirm final page count and compare cover against official KDP cover template.', 'Confirm author/rights/ISBN choice and disclosure in the actual KDP form.', 'Run KDP Print Previewer, check live QR destination, and inspect a physical proof.']
}
(OUT / 'preflight.json').write_text(json.dumps(manifest, indent=2))

renderer = shutil.which('pdftoppm')
assert renderer, 'Poppler is required'
for file, prefix in [(interior, 'interior'), (cover, 'cover')]:
    subprocess.run([renderer, '-r', '90', '-png', str(file), str(OUT / prefix)], check=True, capture_output=True)
board = Image.new('RGB', (1320, 1150), '#e6e0d5')
draw = ImageDraw.Draw(board)
draw.text((30, 20), 'KDP FULL-WRAP STUDY / PROVISIONAL 160-PAGE SPINE', fill='#274e3c')
with Image.open(OUT / 'cover-1.png') as im:
    im.thumbnail((1260, 810), Image.Resampling.LANCZOS)
    board.paste(im, ((1320-im.width)//2, 50))
draw.text((30, 877), 'INTERIOR / MIRRORED MARGINS / 0.75 PT GRID LINES / 30 PT DIGITS', fill='#274e3c')
for i, number in enumerate([2, 3, 4, 6]):
    with Image.open(OUT / f'interior-{number}.png') as im:
        im.thumbnail((170, 220), Image.Resampling.LANCZOS)
        board.paste(im, (30+i*320, 910))
board.save(OUT / 'kdp-overview.png')
sheet = Image.new('RGB', (1320, 1700), '#e6e0d5')
for i in range(8):
    with Image.open(OUT / f'interior-{i+1}.png') as im:
        im.thumbnail((300, 388), Image.Resampling.LANCZOS)
        sheet.paste(im, (20+(i%4)*330, 40+(i//4)*820))
sheet.save(OUT / 'interior-contact-sheet.png')
review = '''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ZenPlay / KDP preparation</title><style>*{box-sizing:border-box}body{margin:0;background:#e6e0d5;color:#283a2f;font:16px/1.6 Arial}main{max-width:1320px;margin:auto;padding:24px}h1,h2{font-family:Georgia;font-weight:400}img{max-width:100%;height:auto;display:block}a{color:inherit}.pages{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}.pages img{border:1px solid #c7bea9}@media(max-width:650px){.pages{grid-template-columns:1fr}}</style><main><h1>ZenPlay / KDP preparation</h1><p>Print-layout sample and provisional 160-page cover. These files are for review; the eight-page interior is below KDP's 24-page minimum and contains only three puzzles. It does not match the proposed 160-page spine.</p><p><a href="zenplay-sudoku-interior-SAMPLE.pdf">Interior sample PDF</a> / <a href="zenplay-sudoku-cover-DRAFT-160p.pdf">Provisional full-wrap cover PDF</a></p><h2>Full-wrap cover</h2><img src="cover-1.png" alt="ZenPlay back cover, narrow spine and front cover; white barcode space reserved"><h2>Interior / eight single pages</h2><div class="pages">'''
for i in range(8):
    review += f'<img src="interior-{i+1}.png" alt="Interior sample page {i+1}">'
review += '</div></main></html>'
(OUT / 'review.html').write_text(review, encoding='utf-8')
print(json.dumps(manifest, indent=2))
