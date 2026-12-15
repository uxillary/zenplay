"""Build the full, isolated cryptogram manuscript and an approved-front draft wrap."""
from decimal import Decimal
from io import BytesIO
from pathlib import Path
import hashlib
import html
import json
import random
import re
import shutil
import string
import subprocess
import textwrap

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
HERE = Path(__file__).resolve().parent
OUT = ROOT / 'output/pdf/zenplay-cryptogram-book-01'
OUT.mkdir(parents=True, exist_ok=True)
APPROVED = ROOT / 'output/pdf/zenplay-cryptogram-concept-01'
W, H, PAGES = 612, 792, 242
INTERIOR = 'zenplay-cryptograms-interior-242p-REVIEW.pdf'
COVER = 'zenplay-cryptograms-cover-242p-DRAFT.pdf'
DESTINATION = 'https://playadfree.games/'
ALPHABET = string.ascii_uppercase
for name, filename in [('Display', 'georgia.ttf'), ('Italic', 'georgiai.ttf'), ('Body', 'arial.ttf'), ('Bold', 'arialbd.ttf'), ('Cipher', 'consola.ttf')]:
    pdfmetrics.registerFont(TTFont(name, str(Path('C:/Windows/Fonts') / filename)))

source = HERE / 'messages-100.txt'
sections, puzzles = [], []
approved_data = json.loads((APPROVED / 'sample-puzzles.json').read_text())['puzzles']
approved_by_id = dict(zip([1, 11, 21], approved_data))
for row in source.read_text(encoding='utf-8').splitlines():
    if row.startswith('## '):
        sections.append({'title': row[3:], 'first_id': len(puzzles)+1})
    elif row.strip() and not row.startswith('#'):
        title, message, hint_words = row.split('|')
        n = len(puzzles)+1
        seed = 202612150000+n
        rng = random.Random(seed)
        if n in approved_by_id:
            sample = approved_by_id[n]
            assert message == sample['plaintext'] and title == sample['title']
            mapping, seed = sample['plain_to_cipher'], sample['seed']
        else:
            while True:
                shuffled = list(ALPHABET)
                rng.shuffle(shuffled)
                if all(a != b for a, b in zip(ALPHABET, shuffled)):
                    break
            mapping = dict(zip(ALPHABET, shuffled))
        encode = lambda value: ''.join(mapping.get(ch, ch) for ch in value)
        hints = [{'plain': word, 'code': encode(word)} for word in hint_words.split(',')]
        assert len(hints) == 3 and all(h['plain'] in re.findall('[A-Z]+', message) for h in hints), (n, hints)
        lines = textwrap.wrap(encode(message), width=27, break_long_words=False, break_on_hyphens=False)
        assert len(lines) <= 5, (n, title, len(lines))
        puzzles.append({'id': n, 'title': title, 'collection': sections[-1]['title'],
                        'plaintext': message, 'ciphertext': encode(message), 'plain_to_cipher': mapping,
                        'seed': seed, 'hints': hints, 'printed_lines': lines,
                        'puzzle_page': n+4, 'hints_page': 106+(n-1)//3, 'answer_page': n+140,
                        'approved_sample': n in approved_by_id})
assert len(puzzles) == 100 and len(sections) == 10
assert len({p['plaintext'] for p in puzzles}) == len({p['title'] for p in puzzles}) == 100
for section in sections:
    section['last_id'] = section['first_id']+9
    assert len([p for p in puzzles if p['collection'] == section['title']]) == 10
(OUT / 'puzzles.json').write_text(json.dumps({'alphabet': ALPHABET, 'sections': sections, 'puzzles': puzzles}, indent=2), encoding='utf-8')


class GrayCanvas(canvas.Canvas):
    def setFont(self, name, size, leading=None):
        super().setFont('Body' if name in ('Times-Roman', 'Helvetica') else name, size, leading)

    def setFillColor(self, value, alpha=None):
        colour = toColor(value)
        assert colour.red == colour.green == colour.blue
        self.setFillGray(colour.red, alpha=alpha)

    def setStrokeColor(self, value, alpha=None):
        colour = toColor(value)
        assert colour.red == colour.green == colour.blue
        self.setStrokeGray(colour.red, alpha=alpha)


c = GrayCanvas(str(OUT / INTERIOR), pagesize=(W, H), pageCompression=1, initialFontName='Body', initialFontSize=18)
c.setTitle('ZenPlay Large-Print Cryptograms')
c.setAuthor('A J Charles')
page_number = 1


def left():
    return 72 if page_number % 2 else 54


def text(x, y, value, size=18, font='Body', centre=False):
    assert pdfmetrics.stringWidth(value, font, size) <= (486 if centre else left()+486-x)+.1, (page_number, value)
    c.setFillGray(0)
    c.setFont(font, size)
    (c.drawCentredString if centre else c.drawString)(x, y, value)


def para(value, y, size=18, leading=27, font='Body'):
    row = ''
    for word in value.split():
        trial = (row+' '+word).strip()
        if pdfmetrics.stringWidth(trial, font, size) > 486:
            text(left(), y, row, size, font)
            y -= leading
            row = word
        else:
            row = trial
    if row:
        text(left(), y, row, size, font)
    return y-leading


def line(x1, y1, x2, y2, grey=.6, width=.65):
    c.setStrokeGray(grey)
    c.setLineWidth(width)
    c.line(x1, y1, x2, y2)


def end_page():
    global page_number
    line(left(), 55, left()+486, 55, .74)
    text(left(), 29, 'ZenPlay / Cryptograms', 18)
    label = str(page_number)
    text(left()+486-pdfmetrics.stringWidth(label, 'Body', 18), 29, label, 18)
    c.showPage()
    page_number += 1


def heading(label, title):
    text(left(), 747, label, 18, 'Bold')
    text(left(), 704, title, 32, 'Display')


def qr(target, x, y, size=88):
    widget = QrCodeWidget(DESTINATION, barLevel='M', barBorder=4)
    x0, y0, x1, y1 = widget.getBounds()
    drawing = Drawing(size, size, transform=[size/(x1-x0), 0, 0, size/(y1-y0), 0, 0])
    drawing.add(widget)
    renderPDF.draw(drawing, target, x, y)


text(left()+243, 680, 'ZenPlay', 32, 'Display', True)
text(left()+243, 607, 'LARGE PRINT', 25, 'Bold', True)
text(left()+243, 520, 'Cryptograms', 60, 'Display', True)
text(left()+243, 458, '100 codebreaking puzzles', 24, 'Body', True)
text(left()+243, 417, 'with step-by-step hints', 22, 'Body', True)
text(left()+243, 265, 'A little help, when you want it.', 22, 'Italic', True)
text(left()+243, 155, 'A J Charles', 26, 'Display', True)
end_page()

heading('ABOUT THIS BOOK', 'A little time, just for you.')
y = para('100 original cryptograms about familiar pleasures, small surprises and everyday life. Enjoy them in any order, at your own pace.', 654)
y = para('Each puzzle has its own page, three optional hints and a full answer with the letter key. All the help you need is printed in this book.', y-16)
y = para('No timer. No score to beat. Just a pencil and a little room to think.', y-16)
y = para('First edition / 2026', y-38, font='Bold')
y = para('Copyright 2026 A J Charles. All rights reserved.', y-10)
y = para('The messages were written for ZenPlay and are not attributed quotations. The titles give a little context without revealing the message.', y-10)
y = para('The website is an optional extra. You can complete every puzzle without a device or an account.', y-10)
assert y > 85, y
end_page()

heading('A LITTLE HELP TO BEGIN', 'How to crack a cryptogram')
y = para('Each code letter stands for a different letter. The same code always means the same thing within one puzzle.', 660)
y = para('Spaces and punctuation stay in place. The code changes for every new puzzle. No letter represents itself.', y-12)
text(left(), y-25, 'A tiny worked example', 24, 'Display')
text(left(), y-66, 'Code:   UIF DBU', 24, 'Cipher')
text(left(), y-104, 'Answer: THE CAT', 24, 'Cipher')
y = para('Here U means T, I means H and F means E. When you see U again, you can write T beneath it.', y-150)
text(left(), y-20, 'Try these first', 24, 'Display')
y = para('Look for one-letter words: A or I. Repeated letters and familiar short words can help you find a way in.', y-58)
y = para('Write your guesses on the lines below the code. Use the alphabet boxes to keep track of letters.', y-10)
y = para('Want a nudge? Optional hints begin on page 106. Full answers begin on page 141.', y-10)
assert y > 62, y
end_page()

heading('FIND YOUR NEXT QUIET MOMENT', 'Inside this book')
text(left(), 658, 'COLLECTION', 18, 'Bold')
text(left()+300, 658, 'PUZZLES / PAGES', 18, 'Bold')
for index, section in enumerate(sections):
    first, last = section['first_id'], section['last_id']
    y = 610-index*39
    text(left(), y, section['title'], 20, 'Display')
    text(left()+300, y, f'{first:03}-{last:03} / {first+4}-{last+4}', 18)
text(left(), 160, 'Optional hints: pages 106-139', 18)
text(left(), 126, 'Full answers: pages 141-240', 18)
text(left(), 92, 'More games with ZenPlay: page 241', 18)
end_page()

for p in puzzles:
    assert page_number == p['puzzle_page']
    heading(f'PUZZLE {p["id"]:03}', p['title'])
    text(left(), 665, 'Every letter hides another. Take your time.', 18)
    for index, row in enumerate(p['printed_lines']):
        y = 605-index*79
        for col, ch in enumerate(row):
            x = left()+col*18
            text(x+2.3, y, ch, 22, 'Cipher')
            if ch in ALPHABET:
                line(x, y-31, x+15, y-31, .33, .8)
    text(left(), 208, f'Hints: page {p["hints_page"]} / Answer: page {p["answer_page"]}', 18)
    text(left(), 174, 'YOUR LETTER TRACKER', 18, 'Bold')
    for index, ch in enumerate(ALPHABET):
        x, y = left()+(index%13)*486/13, 153-(index//13)*56
        text(x+10, y, ch, 18, 'Cipher')
        line(x+3, y-26, x+486/13-3, y-26, .33)
    end_page()

heading('ONLY WHEN YOU WANT A NUDGE', 'A little help along the way')
y = para('The following pages contain three hints for every puzzle. Start with the first hint and return to your puzzle before trying another.', 652)
y = para('Each hint reveals a letter or a word from the message. It can help you fill in the same letters elsewhere in the puzzle.', y-22)
y = para('You do not need to use all three. Sometimes one small discovery is enough to open up the whole message.', y-22)
y = para('The hint page and full answer page are printed on every puzzle page, so you can find help without searching through the book.', y-22)
text(left(), 200, 'The first hints are on the next page.', 22, 'Display')
end_page()

for start in range(0, 100, 3):
    heading('THREE HINTS / TRY ONE AT A TIME', 'Optional hints')
    text(left(), 665, 'Take a little help, then try your puzzle again.', 18)
    for slot, p in enumerate(puzzles[start:start+3]):
        assert page_number == p['hints_page']
        y = 609-slot*171
        text(left(), y, f'{p["id"]:03} / {p["title"]}', 24, 'Display')
        for step, hint in enumerate(p['hints'], 1):
            noun = 'letter' if len(hint['plain']) == 1 else 'word'
            text(left(), y-step*36, f'{step}. The {noun} {hint["code"]} means {hint["plain"]}.', 18)
    end_page()

heading('THE MESSAGES REVEALED', 'Full answers')
y = para('Every puzzle has its own answer page, with the complete message in large type and a key to the code letters used.', 652)
y = para('The letters on the left of each pair are the code letters. The letters on the right are the answers to write beneath them.', y-22)
y = para('For example, U=T means that a code U should be filled in with the letter T.', y-22)
y = para('The keys only list letters that appear in that puzzle. A new puzzle always uses a new code.', y-22)
text(left(), 200, 'Puzzle 001 is on the next page.', 22, 'Display')
end_page()

for p in puzzles:
    assert page_number == p['answer_page']
    heading(f'ANSWER {p["id"]:03} / PUZZLE ON PAGE {p["puzzle_page"]}', p['title'])
    text(left(), 659, 'The message revealed', 18, 'Bold')
    end = para(p['plaintext'], 609, size=26, leading=40, font='Display')
    text(left(), end-30, 'The letters used in this puzzle', 18, 'Bold')
    reverse = {value:key for key, value in p['plain_to_cipher'].items()}
    used = sorted(set(ch for ch in p['ciphertext'] if ch in ALPHABET))
    for index, code in enumerate(used):
        x, y = left()+(index%7)*69, end-72-(index//7)*32
        assert y > 180, (p['id'], y)
        text(x, y, f'{code}={reverse[code]}', 18, 'Cipher')
    text(left(), 144, 'Original ZenPlay puzzle text.', 18, 'Italic')
    text(left(), 111, f'Puzzle {p["id"]:03}: page {p["puzzle_page"]} / Hints: page {p["hints_page"]}', 18)
    end_page()

heading('YOUR NEXT QUIET MOMENT', 'Keep playing with ZenPlay')
y = para('Thank you for spending a little time with these puzzles. When you feel like a different game, you can visit ZenPlay online.', 650)
y = para('Enjoy a selection of familiar games, including Sudoku, Word Search and Solitaire. The website is optional: every answer to this book is already here.', y-24)
qr(c, left(), 280, 100)
text(left()+125, 345, 'playadfree.games', 22, 'Bold')
text(left()+125, 308, 'Scan to visit ZenPlay.', 18)
c.linkURL(DESTINATION, (left(), 280, left()+100, 380), relative=0)
c.linkURL(DESTINATION, (left()+125, 300, left()+420, 365), relative=0)
text(left(), 180, 'A little time, just for you.', 26, 'Italic')
end_page()
heading('ROOM FOR A THOUGHT', 'Notes')
for y in range(650, 110, -38):
    line(left(), y, left()+486, y, .78)
end_page()
assert page_number == PAGES+1
c.save()

# Draft wrap only: preserve the exact approved front; printer qualification is later.
spine_in = Decimal(PAGES)*Decimal('0.002252')
spine = float(spine_in)*72
cw, ch, front = float(Decimal('17.25')+spine_in)*72, 810, 621+spine
buffer = BytesIO()
cover = canvas.Canvas(buffer, pagesize=(cw, ch), pageCompression=1, initialFontName='Body', initialFontSize=18)
cover.setFillColor(HexColor('#f4efe4'))
cover.rect(0, 0, cw, ch, stroke=0, fill=1)
cover.setFillColor(HexColor('#274e3c'))
cover.rect(front, 525, 621, 285, stroke=0, fill=1)
def ct(x, y, value, size=18, font='Body'):
    cover.setFillColor(HexColor('#274e3c'))
    cover.setFont(font, size)
    cover.drawString(x, y, value)
ct(63, 746, 'ZenPlay', 28, 'Display')
ct(63, 687, 'A little help, when you want it.', 28, 'Display')
for index, value in enumerate(['Crack a little code and enjoy a quiet break.', 'These 100 cryptograms uncover short, original', 'messages about everyday pleasures and', 'the small surprises that make a day.', '', 'Start with the worked example, then take', 'each puzzle at your own pace. Optional hints', 'offer a nudge before the full answer.']):
    ct(63, 634-index*28, value)
for index, value in enumerate(['One generous puzzle per page', 'Large 22-point code letters and room to write', 'Three optional hints for every puzzle', 'Complete answers in clear 26-point type']):
    ct(63, 356-index*31, value, 18, 'Bold')
qr(cover, 63, 117, 92)
ct(170, 171, 'Enjoy more games with ZenPlay', 18, 'Display')
ct(170, 140, 'playadfree.games', 18, 'Bold')
ct(63, 54, 'A J Charles', 19, 'Display')
cover.saveState()
cover.translate(621+spine/2, 405)
cover.rotate(90)
cover.setFont('Display', 13)
cover.drawCentredString(0, -4, 'ZenPlay Large-Print Cryptograms / A J Charles')
cover.restoreState()
cover.showPage()
cover.save()
wrap = PdfReader(buffer)
approved_pdf = APPROVED / 'zenplay-cryptograms-cover-and-three-samples-REVIEW.pdf'
wrap.pages[0].merge_translated_page(PdfReader(approved_pdf).pages[0], front, 9)
writer = PdfWriter()
writer.add_page(wrap.pages[0])
writer.add_metadata({'/Title': 'ZenPlay Cryptograms - draft 242-page cover wrap', '/Author': 'A J Charles'})
with (OUT / COVER).open('wb') as handle:
    writer.write(handle)
shutil.copyfile(APPROVED / 'front-cover.png', OUT / 'front-cover.png')
renderer = shutil.which('pdftoppm')
assert renderer
subprocess.run([renderer, '-r', '90', '-png', str(OUT / INTERIOR), str(OUT / 'page')], check=True, capture_output=True)
subprocess.run([renderer, '-r', '72', '-singlefile', '-png', str(OUT / COVER), str(OUT / 'cover-wrap')], check=True, capture_output=True)

board = Image.new('RGB', (1560, 1080), '#e6e0d5')
draw = ImageDraw.Draw(board)
font = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 21)
draw.text((30, 24), 'ZENPLAY / COMPLETE CRYPTOGRAMS / 100 PUZZLES, 300 HINTS, 100 ANSWERS', fill='#274e3c', font=font)
for filename, x, label in [('front-cover.png', 30, 'APPROVED COVER'), ('page-005.png', 410, 'PUZZLE 001'), ('page-104.png', 790, 'PUZZLE 100'), ('page-240.png', 1170, 'ANSWER 100')]:
    with Image.open(OUT / filename) as im:
        im = im.resize((360, 466), Image.Resampling.LANCZOS)
        board.paste(im, (x, 85))
    draw.text((x, 576), label, fill='#274e3c', font=font)
with Image.open(OUT / 'cover-wrap.png') as im:
    im.thumbnail((820, 380), Image.Resampling.LANCZOS)
    board.paste(im, (30, 645))
for index, value in enumerate(['242 interior pages', '22-point puzzle letters', '26-point answers', '18-point minimum text', 'All three sample ciphers retained']):
    draw.text((920, 700+index*48), value, fill='#274e3c', font=font)
board.save(OUT / 'book-overview.png')

options = ''.join(f'<option value="{p["id"]}">{p["id"]:03} / {html.escape(p["title"])}</option>' for p in puzzles)
review = '''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ZenPlay Cryptograms / Complete book</title><style>
*{box-sizing:border-box}body{margin:0;background:#e6e0d5;color:#274e3c;font:18px Arial}header,main{max-width:1360px;margin:auto;padding:26px}h1{font:clamp(34px,4vw,50px) Georgia;margin:16px 0}h2{font:30px Georgia}p{max-width:850px;line-height:1.6}a{color:inherit}nav{display:flex;gap:12px;flex-wrap:wrap;margin:24px 0}nav a,button{background:#274e3c;color:#f4efe4;padding:13px 18px;border:0;border-radius:24px;text-decoration:none;font:18px Arial}button:disabled{opacity:.4}a:focus-visible,button:focus-visible,select:focus-visible,summary:focus-visible{outline:3px solid #92703c;outline-offset:3px}img{display:block;width:100%;height:auto;box-shadow:0 6px 24px #0001}section{margin:34px 0 50px}.cover{display:grid;grid-template-columns:360px 1fr;gap:40px;align-items:center}.spread{display:grid;grid-template-columns:1fr 1fr;gap:20px}label{display:block;margin:12px 0}select{max-width:100%;padding:12px;background:#fff;color:#274e3c;border:1px solid #8a998e;font:18px Arial}.controls{display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin:20px 0}.note{font-size:16px}small{letter-spacing:.06em}details{border-top:1px solid #a6afa4;padding:16px 0}summary{cursor:pointer}details img{margin-top:20px}.hints{background:#f4efe4;border-radius:15px;padding:10px 18px;margin-bottom:20px}.hints p{font-size:20px}@media(max-width:700px){header,main{padding:18px}.spread,.cover{grid-template-columns:1fr}.cover img{max-width:380px}.controls{gap:8px}h2{font-size:26px}}</style>
<header><small>ZENPLAY / COMPLETE CRYPTOGRAM BOOK</small><h1>100 little mysteries.<br>A little time for you.</h1><p>The complete 242-page edition, with 100 original messages, three optional hints for every puzzle and clear, full-size answers.</p><nav><a href="INTERIOR_FILE">Open full manuscript PDF</a><a href="COVER_FILE">Open draft cover wrap</a><a href="#puzzles">Browse all 100 puzzles</a></nav></header><main><section class="cover"><img src="front-cover.png" alt="Approved cream-and-green Cryptograms cover with magnifying glass and fountain pen"><div><h2>A little help,<br>when you want it.</h2><p>Ten collections visit home, the garden, the coast, the kitchen, days out, creative afternoons, books, seasons, small surprises and a slower pace.</p><p>One puzzle per page. The approved 22-point code letters, 26-point answers and optional hints are retained.</p><p class="note">Print at Actual size / 100% to judge writing and reading comfort. The cover is a draft wrap; final printer checks and a physical proof remain.</p></div></section><section id="puzzles"><h2>Choose a quiet moment</h2><label for="puzzle">Choose a puzzle</label><select id="puzzle">PUZZLE_OPTIONS</select><div class="controls"><button type="button" id="previous">Previous</button><button type="button" id="next">Next</button><span id="page-label" aria-live="polite"></span></div><div class="spread"><img id="puzzle-image" src="page-005.png" alt="Puzzle 001 / A rainy afternoon"><div><h2 id="puzzle-title"></h2><p id="collection"></p><div class="hints">HINT_DETAILS</div><details id="answer"><summary>Reveal the full answer</summary><img id="answer-image" src="page-141.png" alt="Answer 001 / A rainy afternoon"></details><details id="printed-hints"><summary>See the printed hints page</summary><img id="hint-image" src="page-106.png" alt="Printed hints for puzzle 001"></details></div></div></section><section><h2>Matching draft cover</h2><img src="cover-wrap.png" alt="Draft back cover, spine and the unchanged approved front cover"><p class="note">The wrap is calculated for 242 pages on white paper. Official template, final print colour/resolution, ISBN, Amazon Previewer and physical proof remain. No upload or publication is included.</p></section><section><h2>More games with ZenPlay</h2><img style="max-width:520px" src="page-241.png" alt="Closing ZenPlay invitation with website QR and printed address"><p class="note">All answers are in the book. The QR is an optional link to the ZenPlay games website.</p></section></main><script>
const puzzles=PUZZLE_DATA;const menu=document.querySelector('#puzzle');const image=n=>'page-'+String(n).padStart(3,'0')+'.png';function show(){const p=puzzles[Number(menu.value)-1];document.querySelector('#puzzle-image').src=image(p.puzzle_page);document.querySelector('#puzzle-image').alt='Puzzle '+String(p.id).padStart(3,'0')+' / '+p.title;document.querySelector('#answer-image').src=image(p.answer_page);document.querySelector('#answer-image').alt='Answer '+String(p.id).padStart(3,'0')+' / '+p.title;document.querySelector('#hint-image').src=image(p.hints_page);document.querySelector('#hint-image').alt='Printed hints for puzzle '+String(p.id).padStart(3,'0');document.querySelector('#puzzle-title').textContent=p.title;document.querySelector('#collection').textContent=p.collection;document.querySelector('#page-label').textContent='Puzzle page '+p.puzzle_page+' / Hints '+p.hints_page+' / Answer '+p.answer_page;document.querySelectorAll('#puzzles details').forEach(d=>d.open=false);p.hints.forEach((hint,index)=>{document.querySelector('#hint-'+(index+1)).textContent='The '+(hint.plain.length===1?'letter ':'word ')+hint.code+' means '+hint.plain+'.'});document.querySelector('#previous').disabled=p.id===1;document.querySelector('#next').disabled=p.id===100;}menu.addEventListener('change',show);document.querySelector('#previous').onclick=()=>{menu.value=String(Math.max(1,Number(menu.value)-1));show()};document.querySelector('#next').onclick=()=>{menu.value=String(Math.min(100,Number(menu.value)+1));show()};show();</script></html>'''
hint_html = ''.join(f'<details><summary>Hint {i}</summary><p id="hint-{i}"></p></details>' for i in range(1,4))
public = [{key:p[key] for key in ['id', 'title', 'collection', 'puzzle_page', 'hints_page', 'answer_page', 'hints']} for p in puzzles]
review = review.replace('INTERIOR_FILE', INTERIOR).replace('COVER_FILE', COVER).replace('PUZZLE_OPTIONS', options).replace('HINT_DETAILS', hint_html).replace('PUZZLE_DATA', json.dumps(public))
(OUT / 'review.html').write_text(review, encoding='utf-8')
manifest = {'stage': 'complete-local-manuscript-review', 'puzzles': 100, 'hints': 300, 'pages': PAGES,
            'puzzle_pages': [5,104], 'hint_pages': [106,139], 'answer_pages': [141,240],
            'trim_inches': [8.5,11], 'cipher_pt': 22, 'answer_pt': 26, 'minimum_interior_pt': 18,
            'inside_margin_inches': 1, 'outside_margin_inches': .75, 'approved_sample_ids': [1,11,21],
            'source_sha256': hashlib.sha256(source.read_bytes()).hexdigest(),
            'data_sha256': hashlib.sha256((OUT / 'puzzles.json').read_bytes()).hexdigest(),
            'interior': {'file': INTERIOR, 'sha256': hashlib.sha256((OUT / INTERIOR).read_bytes()).hexdigest()},
            'cover': {'file': COVER, 'sha256': hashlib.sha256((OUT / COVER).read_bytes()).hexdigest(),
                      'full_inches': [str(Decimal('17.25')+spine_in), '11.25'], 'spine_inches': str(spine_in),
                      'front_origin_points': [front,9], 'barcode_reserve': [459,27,144,86.4],
                      'official_template_verified': False, 'print_colour_preflight_complete': False},
            'qr_destination': DESTINATION, 'physical_qr_scan_verified': False, 'isbn': None,
            'amazon_previewer_complete': False, 'physical_proof_complete': False, 'publication_submitted': False}
(OUT / 'preflight.json').write_text(json.dumps(manifest, indent=2), encoding='utf-8')
print(json.dumps({'pages': PAGES, 'puzzles': 100, 'hints': 300, 'interior': INTERIOR, 'cover': COVER}, indent=2))
