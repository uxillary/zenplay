"""Rebuild the isolated cryptogram review: cover, guide, 3 puzzles, hints, answers."""
from pathlib import Path
import hashlib
import html
import json
import random
import shutil
import string
import subprocess
import textwrap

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
OUT = ROOT / 'output/pdf/zenplay-cryptogram-concept-01'
OUT.mkdir(parents=True, exist_ok=True)
W, H = 612, 792
GREEN, CREAM, GOLD = '#274e3c', '#f4efe4', '#92703c'
PDF_NAME = 'zenplay-cryptograms-cover-and-three-samples-REVIEW.pdf'
DESTINATION = 'https://playadfree.games/'
ALPHABET = string.ascii_uppercase
SAMPLES = [
    ('A rainy afternoon', 'THE BEST PART OF A RAINY DAY IS HAVING A GOOD REASON TO STAY IN.', ['A', 'THE', 'GOOD']),
    ('Just one weed', 'I WENT INTO THE GARDEN TO PULL UP A WEED AND CAME BACK AN HOUR LATER WITH A PLAN FOR A POND.', ['A', 'THE', 'GARDEN']),
    ('Sea air', 'A WALK BESIDE THE SEA IS THE ONLY APPOINTMENT I AM HAPPY TO KEEP WHEN THE WIND HAS OTHER PLANS FOR MY HAIR.', ['I', 'THE', 'SEA']),
]
for name, filename in [('Display', 'georgia.ttf'), ('Italic', 'georgiai.ttf'), ('Body', 'arial.ttf'), ('Bold', 'arialbd.ttf'), ('Cipher', 'consola.ttf')]:
    pdfmetrics.registerFont(TTFont(name, str(Path('C:/Windows/Fonts') / filename)))


def encode(message, mapping):
    return ''.join(mapping.get(ch, ch) for ch in message)


def make_puzzle(index, title, message, hint_words):
    seed = 202612140300 + index
    rng = random.Random(seed)
    while True:
        shuffled = list(ALPHABET)
        rng.shuffle(shuffled)
        if all(a != b for a, b in zip(ALPHABET, shuffled)):
            break
    mapping = dict(zip(ALPHABET, shuffled))
    hints = [{'plain': word, 'code': encode(word, mapping)} for word in hint_words]
    return {'id': index + 1, 'title': title, 'plaintext': message, 'seed': seed,
            'plain_to_cipher': mapping, 'ciphertext': encode(message, mapping),
            'hints': hints, 'puzzle_page': index + 2, 'hints_page': 5, 'answer_page': index + 6}


puzzles = [make_puzzle(i, *sample) for i, sample in enumerate(SAMPLES)]
(OUT / 'sample-puzzles.json').write_text(json.dumps({'alphabet': ALPHABET, 'puzzles': puzzles}, indent=2), encoding='utf-8')
c = canvas.Canvas(str(OUT / PDF_NAME), pagesize=(W, H), pageCompression=1)
c.setTitle('ZenPlay Large-Print Cryptograms - visual pilot')
c.setAuthor('A J Charles')


def text(x, y, value, size=18, font='Body', colour='#111111', centre=False):
    c.setFillColor(HexColor(colour))
    c.setFont(font, size)
    assert pdfmetrics.stringWidth(value, font, size) <= (W - 84 if centre else W - 54 - x) + .1, value
    (c.drawCentredString if centre else c.drawString)(x, y, value)


def line(x1, y1, x2, y2, colour='#999999', width=.65):
    c.setStrokeColor(HexColor(colour))
    c.setLineWidth(width)
    c.line(x1, y1, x2, y2)


def paragraph(value, x, y, width=504, size=18, leading=27, font='Body', colour='#111111'):
    words = value.split()
    row = ''
    for word in words:
        trial = (row + ' ' + word).strip()
        if pdfmetrics.stringWidth(trial, font, size) > width:
            text(x, y, row, size, font, colour)
            y -= leading
            row = word
        else:
            row = trial
    if row:
        text(x, y, row, size, font, colour)
    return y - leading


def footer(number):
    line(54, 55, 558, 55, '#bbbbbb')
    text(54, 29, 'ZenPlay / Cryptograms', 18)
    text(530, 29, str(number), 18)


def heading(label, title):
    text(54, 747, label, 18, 'Bold')
    text(54, 704, title, 32, 'Display')


def qr(x, y, size=88):
    widget = QrCodeWidget(DESTINATION, barLevel='M', barBorder=4)
    x0, y0, x1, y1 = widget.getBounds()
    drawing = Drawing(size, size, transform=[size/(x1-x0), 0, 0, size/(y1-y0), 0, 0])
    drawing.add(widget)
    renderPDF.draw(drawing, c, x, y)
    c.linkURL(DESTINATION, (x, y, x+size, y+size), relative=0)


# Cover typography is separate from the generated illustration.
c.setFillColor(HexColor(CREAM))
c.rect(0, 0, W, H, fill=1, stroke=0)
c.setFillColor(HexColor(GREEN))
c.rect(0, 516, W, H-516, fill=1, stroke=0)
text(W/2, 748, 'ZenPlay', 27, 'Display', CREAM, True)
text(W/2, 701, 'LARGE PRINT', 25, 'Bold', CREAM, True)
text(W/2, 622, 'Cryptograms', 60, 'Display', CREAM, True)
text(W/2, 577, '100 codebreaking puzzles', 22, 'Body', CREAM, True)
line(185, 550, 427, 550, '#b39a65', 1)
text(W/2, 530, 'WITH STEP-BY-STEP HINTS', 18, 'Bold', CREAM, True)
text(W/2, 479, 'A little help, when you want it.', 22, 'Italic', GREEN, True)
c.drawImage(str(ROOT / 'books/cryptogram-pilot/assets/codebreaking-v01.png'), 96, 180, width=420, height=280, preserveAspectRatio=True, mask='auto')
text(W/2, 152, 'Room to write. Clear, readable answers.', 18, 'Bold', GREEN, True)
text(W/2, 106, 'A little time, just for you.', 20, 'Italic', GREEN, True)
text(W/2, 63, 'A J Charles', 25, 'Display', GREEN, True)
text(W/2, 30, 'One generous puzzle per page', 16, 'Body', GREEN, True)
c.showPage()

heading('A LITTLE HELP TO BEGIN', 'How to crack a cryptogram')
y = paragraph('Each code letter stands for a different letter. The same code always means the same thing within one puzzle.', 54, 660)
y = paragraph('Spaces and punctuation stay in place. The code changes for every new puzzle. No letter represents itself.', 54, y-12)
text(54, y-25, 'A tiny worked example', 24, 'Display')
text(54, y-66, 'Code:   UIF DBU', 24, 'Cipher')
text(54, y-104, 'Answer: THE CAT', 24, 'Cipher')
y = paragraph('Here U means T, I means H and F means E. When you see U again, you can write T beneath it.', 54, y-150)
text(54, y-20, 'Try these first', 24, 'Display')
y = paragraph('Look for one-letter words: A or I. Repeated letters and familiar short words can help you find a way in.', 54, y-58)
y = paragraph('Write your guesses on the lines below the code. Use the alphabet boxes to keep track of letters.', 54, y-10)
y = paragraph('Want a nudge? Three optional hints for each puzzle are on page 5. Full answers begin on page 6.', 54, y-10)
assert y > 62, y
footer(1)
c.showPage()

for puzzle in puzzles:
    heading(f'PUZZLE {puzzle["id"]:02}', puzzle['title'])
    text(54, 665, 'Every letter hides another. Take your time.', 18)
    rows = textwrap.wrap(puzzle['ciphertext'], width=28, break_long_words=False, break_on_hyphens=False)
    assert len(rows) <= 5
    puzzle['printed_lines'] = rows
    for index, row in enumerate(rows):
        y = 605-index*79
        for col, ch in enumerate(row):
            x = 54+col*18
            text(x+2.3, y, ch, 22, 'Cipher')
            if ch in ALPHABET:
                line(x, y-31, x+15, y-31, '#555555', .8)
    text(54, 208, f'Optional hints: page 5 / Answer: page {puzzle["answer_page"]}', 18)
    text(54, 174, 'YOUR LETTER TRACKER', 18, 'Bold')
    cell = 504/13
    for index, ch in enumerate(ALPHABET):
        x = 54+(index % 13)*cell
        y = 145-(index//13)*56
        text(x+10, y, ch, 18, 'Cipher')
        line(x+3, y-26, x+cell-3, y-26, '#555555')
    footer(puzzle['puzzle_page'])
    c.showPage()

heading('ONLY WHEN YOU WANT A NUDGE', 'Optional hints')
text(54, 665, 'Try one hint, then return to your puzzle.', 18)
for index, puzzle in enumerate(puzzles):
    y = 609-index*171
    text(54, y, f'{puzzle["id"]:02} / {puzzle["title"]}', 24, 'Display')
    for step, hint in enumerate(puzzle['hints'], 1):
        noun = 'letter' if len(hint['plain']) == 1 else 'word'
        text(54, y-36*step, f'{step}. The {noun} {hint["code"]} means {hint["plain"]}.', 18)
footer(5)
c.showPage()

for puzzle in puzzles:
    heading(f'ANSWER {puzzle["id"]:02} / PUZZLE ON PAGE {puzzle["puzzle_page"]}', puzzle['title'])
    text(54, 659, 'The message revealed', 18, 'Bold')
    end = paragraph(puzzle['plaintext'], 54, 609, size=26, leading=40, font='Display')
    text(54, end-30, 'The letters used in this puzzle', 18, 'Bold')
    used = sorted(set(ch for ch in puzzle['ciphertext'] if ch in ALPHABET))
    reverse = {value:key for key, value in puzzle['plain_to_cipher'].items()}
    for index, code in enumerate(used):
        x = 54+(index%7)*72
        y = end-72-(index//7)*32
        text(x, y, f'{code}={reverse[code]}', 18, 'Cipher')
    if puzzle['id'] == 3:
        qr(54, 83)
        text(160, 153, 'Enjoy more games with ZenPlay', 20, 'Display')
        text(160, 121, 'playadfree.games', 18, 'Bold')
        text(160, 91, 'Scan to visit the games website.', 18)
        c.linkURL(DESTINATION, (160, 115, 360, 140), relative=0)
    else:
        text(54, 144, 'Original ZenPlay puzzle text.', 18, 'Italic')
        text(54, 111, 'All answers are included in this printed sample.', 18)
    footer(puzzle['answer_page'])
    c.showPage()
c.save()

(OUT / 'sample-puzzles.json').write_text(json.dumps({'alphabet': ALPHABET, 'puzzles': puzzles}, indent=2), encoding='utf-8')
reader = PdfReader(OUT / PDF_NAME)
assert len(reader.pages) == 9
assert all(float(p.mediabox.width) == W and float(p.mediabox.height) == H for p in reader.pages)
printed = []
with pdfplumber.open(OUT / PDF_NAME) as doc:
    for index, page in enumerate(doc.pages):
        assert all(18 <= ch['x0'] <= ch['x1'] <= W-18 and 14 <= ch['top'] <= ch['bottom'] <= H-14 for ch in page.chars), index
        if index:
            assert min(ch['size'] for ch in page.chars) >= 18-.01, index
        if 2 <= index <= 4:
            p = puzzles[index-2]
            letters = ''.join(ch['text'] for ch in page.chars if 'Consolas' in ch['fontname'] and abs(ch['size']-22)<.01)
            assert ''.join(letters.split()) == ''.join(p['ciphertext'].split()), (index, letters)
            printed.append({'pdf_page': index+1, 'ciphertext_matches': True})
        if index >= 6:
            letters = ''.join(ch['text'] for ch in page.chars if abs(ch['size']-26)<.01)
            assert ''.join(letters.split()) == ''.join(puzzles[index-6]['plaintext'].split()), (index, letters)
            printed.append({'pdf_page': index+1, 'answer_matches': True})
    hint_text = doc.pages[5].extract_text()
    for p in puzzles:
        for hint in p['hints']:
            assert f'{hint["code"]} means {hint["plain"]}' in hint_text
annotations = [a.get_object()['/A']['/URI'] for a in reader.pages[-1].get('/Annots', [])]
assert annotations == [DESTINATION, DESTINATION]
renderer = shutil.which('pdftoppm')
assert renderer, 'Poppler is required'
subprocess.run([renderer, '-r', '120', '-png', str(OUT / PDF_NAME), str(OUT / 'render')], check=True, capture_output=True)
for index in range(9):
    (OUT / f'render-{index+1}.png').replace(OUT / f'page-{index+1:02}.png')
shutil.copyfile(OUT / 'page-01.png', OUT / 'front-cover.png')
with Image.open(OUT / 'front-cover.png') as cover:
    cover.resize((155, 201), Image.Resampling.LANCZOS).save(OUT / 'thumbnail.png')

# Contact sheet of the actual PDF pages; full-size individual renders are retained.
board = Image.new('RGB', (1600, 2210), '#e6e0d5')
draw = ImageDraw.Draw(board)
font = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 22)
draw.text((35, 22), 'ZENPLAY / CRYPTOGRAMS / COVER, GUIDE, THREE PUZZLES, HINTS AND ANSWERS', fill=GREEN, font=font)
for index in range(9):
    x, y = 35+(index%3)*525, 75+(index//3)*705
    with Image.open(OUT / f'page-{index+1:02}.png') as im:
        im.thumbnail((480, 622), Image.Resampling.LANCZOS)
        board.paste(im, (x, y))
    draw.text((x, y+636), ['COVER', 'HOW TO PLAY', 'PUZZLE 01', 'PUZZLE 02', 'PUZZLE 03', 'OPTIONAL HINTS', 'ANSWER 01', 'ANSWER 02', 'ANSWER 03 + QR'][index], fill=GREEN, font=font)
board.save(OUT / 'concept-board.png')

review = '''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ZenPlay Cryptograms / Book review</title><style>
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:#e6e0d5;color:#274e3c;font:18px Arial,sans-serif}header,main{max-width:1360px;margin:auto;padding:28px}h1{font:clamp(34px,4vw,54px)/1.12 Georgia;margin:14px 0}h2{font:32px Georgia;margin:0 0 20px}p{max-width:850px;line-height:1.6}a{color:inherit}a:focus-visible,summary:focus-visible{outline:3px solid #92703c;outline-offset:4px}nav{display:flex;flex-wrap:wrap;gap:12px;margin-top:25px}nav a{padding:12px 18px;border:1px solid #9eaa9e;border-radius:24px;text-decoration:none}nav a:first-child{background:#274e3c;color:#f4efe4}small{font-size:13px;letter-spacing:.08em}section{margin:22px 0 55px;scroll-margin-top:20px}.hero{display:grid;grid-template-columns:minmax(280px,440px) 1fr;gap:55px;align-items:center}img{display:block;max-width:100%;width:100%;height:auto;box-shadow:0 8px 28px #19382818}.features{display:flex;flex-wrap:wrap;gap:10px}.features span{padding:10px 14px;border-radius:20px;background:#f4efe4;font-size:16px}.spread{display:grid;grid-template-columns:1fr 1fr;gap:18px}.page-label{font-size:15px;margin:12px 0}.note{font-size:16px}details{padding:17px 0;border-top:1px solid #b9bcae}summary{cursor:pointer;font-size:18px}details img{max-width:700px;margin-top:22px}.hint{background:#f4efe4;padding:8px 20px;border-radius:12px;margin-bottom:18px}.hint details{border-color:#d4d1c3}.hint p{margin:12px 0;font-size:18px}footer{border-top:1px solid #a6afa4;padding-top:20px}@media(max-width:700px){header,main{padding:20px}.hero,.spread{grid-template-columns:1fr}.hero{gap:26px}.hero img{max-width:440px}h2{font-size:28px}nav{gap:9px}}
</style><header><small>ZENPLAY / CRYPTOGRAM BOOK PILOT</small><h1>A little mystery.<br>A little time for you.</h1><p>One illustrated cover and three playable samples. Large code letters, room to write and optional hints before the full answer.</p><nav aria-label="Book review"><a href="PDF_NAME">Open printable PDF</a><a href="#start">How to play</a><a href="#sample-1">Rainy afternoon</a><a href="#sample-2">In the garden</a><a href="#sample-3">Sea air</a></nav></header><main><section class="hero"><img src="front-cover.png" alt="ZenPlay Large Print Cryptograms cover with brass magnifying glass, green fountain pen, key and olive leaves"><div><h2>A little help,<br>when you want it.</h2><p>A warm cream-and-green companion to the Sudoku and Word Search books, with a distinct brass-and-ink illustration.</p><div class="features"><span>22-point code letters</span><span>One puzzle per page</span><span>Three optional hints</span><span>26-point answers</span></div><p class="note">This nine-page review contains three puzzles. The cover's 100-puzzle promise describes the proposed full edition. Print at Actual size / 100% to judge reading and writing comfort.</p></div></section><section id="start"><h2>New to cryptograms?</h2><details><summary>See the worked introduction</summary><img src="page-02.png" alt="How to solve a cryptogram: rules, a worked THE CAT example and tips"></details></section>'''.replace('PDF_NAME', PDF_NAME)
for index, p in enumerate(puzzles):
    review += f'<section id="sample-{index+1}"><h2>{index+1:02} / {html.escape(p["title"])}</h2><div class="spread"><div><p class="page-label">PUZZLE / PRINTED PAGE {p["puzzle_page"]}</p><img src="page-{index+3:02}.png" alt="Cryptogram {index+1}: large code letters, writing lines and alphabet tracker"></div><div><p class="page-label">OPTIONAL HELP / OPEN WHEN READY</p><div class="hint">'
    for step, hint in enumerate(p['hints'], 1):
        review += f'<details><summary>Hint {step}</summary><p>The {"letter" if len(hint["plain"])==1 else "word"} <strong>{hint["code"]}</strong> means <strong>{hint["plain"]}</strong>.</p></details>'
    review += f'</div><details class="answer"><summary>Reveal the full answer / page {p["answer_page"]}</summary><img src="page-{index+7:02}.png" alt="Answer {index+1}: decoded message and the letter key'+ (' with the ZenPlay website QR' if index==2 else '')+'"></details></div></div></section>'
review += '<section><details><summary>See the printed hints page</summary><img src="page-06.png" alt="Separate printed page with three optional hints for each sample"></details></section><footer><p class="note">Original ZenPlay puzzle text and built-in AI-generated cover illustration. All solutions are printed in the PDF. The QR links to the existing ZenPlay homepage; physical scanning and print comfort await a proof. Local visual pilot; not a complete manuscript or KDP upload.</p></footer></main></html>'
(OUT / 'review.html').write_text(review, encoding='utf-8')
manifest = {'stage': 'local-owner-visual-review', 'pages': 9, 'puzzles': 3, 'trim_inches': [8.5, 11],
            'cipher_pt': 22, 'answer_pt': 26, 'minimum_interior_pt': 18, 'printed_content_checks': printed,
            'hint_checks': 9, 'qr_destination': DESTINATION, 'physical_scan_verified': False,
            'solvability': 'Mappings and hints checked; human difficulty and ambiguity acceptance still required. No unique-solution claim.',
            'pdf_sha256': hashlib.sha256((OUT / PDF_NAME).read_bytes()).hexdigest()}
(OUT / 'verification.json').write_text(json.dumps(manifest, indent=2), encoding='utf-8')
print(json.dumps(manifest, indent=2))
