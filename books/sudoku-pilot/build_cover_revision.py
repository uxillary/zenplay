"""Build cover version 03 for owner review only; no uploads or interior edits."""
from pathlib import Path
from decimal import Decimal
import hashlib
import json
import subprocess

import pdfplumber
from PIL import Image, ImageDraw, ImageFont
from pypdf import PdfReader, PdfWriter
from pypdf.generic import ContentStream
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import CMYKColor

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'output/pdf/zenplay-sudoku-cover-03'
OUT.mkdir(parents=True, exist_ok=True)
OLD = ROOT / 'output/pdf/zenplay-sudoku-book-02'
settings = json.loads((ROOT / 'books/sudoku-pilot/kdp-settings.json').read_text())
old_preflight = json.loads((OLD / 'preflight.json').read_text())
batch_path = ROOT / 'output/books/zenplay-sudoku-batch-01/puzzles.json'
batch = json.loads(batch_path.read_text())
assert hashlib.sha256(batch_path.read_bytes()).hexdigest() == old_preflight['puzzle_batch_sha256']
givens = batch['puzzles'][0]['givens']
preserved = {}
for name in ['zenplay-sudoku-interior-156p-REVIEW.pdf', 'zenplay-sudoku-cover-DRAFT-156p.pdf']:
    preserved[name] = hashlib.sha256((OLD / name).read_bytes()).hexdigest()
assert preserved['zenplay-sudoku-interior-156p-REVIEW.pdf'] == old_preflight['interior']['sha256']
assert preserved['zenplay-sudoku-cover-DRAFT-156p.pdf'] == old_preflight['cover']['sha256']
for name, filename in [('Body', 'arial.ttf'), ('Bold', 'arialbd.ttf'), ('Display', 'georgia.ttf'), ('Italic', 'georgiai.ttf')]:
    pdfmetrics.registerFont(TTFont(name, str(Path('C:/Windows/Fonts') / filename)))

def colour(value):
    r, g, b = [int(value[i:i+2], 16)/255 for i in [1, 3, 5]]
    k = 1-max(r, g, b)
    return CMYKColor(*([0, 0, 0] if k == 1 else [(1-r-k)/(1-k), (1-g-k)/(1-k), (1-b-k)/(1-k)]), k)

CREAM, GREEN, GOLD, PALE, PAPER = [colour(v) for v in ['#f4efe4', '#274e3c', '#92703c', '#e4e6d9', '#fffaf0']]
W, H, BLEED = 612, 792, 9
spine_inches = Decimal('156') * Decimal('0.002252')
SPINE = float(spine_inches)*72
CW, CH = float(Decimal('17.25') + spine_inches)*72, 810
FRONT = BLEED+W+SPINE
cover = OUT / 'zenplay-sudoku-cover-v03-156p-REVIEW.pdf'
c = canvas.Canvas(str(cover), pagesize=(CW, CH), pageCompression=1, initialFontName='Body', enforceColorSpace='CMYK')

def text(x, y, words, size=16, font='Body'):
    c.setFont(font, size)
    c.drawString(x, y, words)

def centre(x, y, words, size=16, font='Body'):
    c.setFont(font, size)
    c.drawCentredString(x, y, words)

def grid(x, y, size):
    step = size/9
    for i in range(10):
        c.setLineWidth(1.6 if i%3 == 0 else .75)
        c.line(x+i*step, y, x+i*step, y+size)
        c.line(x, y+i*step, x+size, y+i*step)
    for i, value in enumerate(givens):
        if value:
            r, col = divmod(i, 9)
            centre(x+(col+.5)*step, y+size-(r+.5)*step-23*.35, str(value), 23)

c.setFillColor(CREAM)
c.rect(0, 0, CW, CH, fill=1, stroke=0)
# Full-height spine and front header extend to the outside bleed.
c.setFillColor(GREEN)
c.rect(BLEED+W, 0, SPINE, CH, fill=1, stroke=0)
c.rect(FRONT, BLEED+550, W+BLEED, CH-(BLEED+550), fill=1, stroke=0)
c.saveState()
c.translate(FRONT, BLEED)
c.setFillColor(CREAM)
centre(W/2, 747, 'ZenPlay', 25, 'Display')
centre(W/2, 704, 'LARGE PRINT', 22, 'Bold')
centre(W/2, 610, 'Sudoku', 88, 'Display')
centre(W/2, 570, 'Easy to Challenging', 18, 'Bold')
# One clear feature strip, rather than multiple competing badges.
c.setFillColor(GREEN)
c.roundRect(80, 478, 452, 58, 29, fill=1, stroke=0)
c.setFillColor(CREAM)
centre(157, 500, '100', 31, 'Bold')
centre(157, 485, 'PUZZLES', 11, 'Bold')
c.setStrokeColor(CREAM)
c.setLineWidth(.75)
c.line(235, 492, 235, 522)
centre(376, 501, 'One puzzle per page', 18, 'Bold')
c.saveState()
c.translate(306, 317)
c.rotate(-4)
c.setFillColor(PALE)
c.rect(-139, -150, 288, 288, fill=1, stroke=0)
c.setFillColor(PAPER)
c.rect(-144, -140, 288, 288, fill=1, stroke=0)
c.setFillColor(GREEN)
c.setStrokeColor(GREEN)
grid(-144, -140, 288)
c.restoreState()
c.setFillColor(GREEN)
centre(W/2, 127, 'A little time, just for you.', 18, 'Italic')
centre(W/2, 91, 'A J Charles', 21, 'Display')
centre(W/2, 52, 'With complete, easy-to-read solutions', 16)
c.restoreState()

# Back: precise contents and writing experience, with the barcode area unchanged.
bx = BLEED+54
c.setFillColor(GREEN)
text(bx, 748, 'LARGE PRINT. MORE ROOM.', 12, 'Bold')
text(bx, 700, 'A little room to think.', 34, 'Display')
c.setStrokeColor(GOLD)
c.setLineWidth(2)
c.line(bx, 679, bx+46, 679)
for y, line in [(642, 'Settle into a quiet moment with Sudoku.'), (614, 'A clear grid, a pencil and no timer:'), (586, 'just a little time for yourself.')]:
    text(bx, y, line, 18)
c.setFillColor(PALE)
c.roundRect(bx, 439, 486, 108, 12, fill=1, stroke=0)
c.setFillColor(GREEN)
for x, number, label in [(bx+81, '40', 'Easy'), (bx+243, '40', 'Medium'), (bx+405, '20', 'Challenging')]:
    centre(x, 493, number, 34, 'Bold')
    centre(x, 466, label, 17)
for y, title, body in [(389, 'One puzzle per page', 'A large 8.5 x 11-inch paperback.'), (307, 'Readable answers', 'Complete solutions, two per page.'), (225, 'Room for your pencil', 'Generous squares for numbers and notes.')]:
    text(bx, y, title, 23, 'Display')
    text(bx, y-29, body, 16)
text(bx, 140, 'ZenPlay', 26, 'Display')
text(bx, 108, 'playadfree.games', 16)
text(bx, 65, 'Independently published', 11)
barcode = {'x':459, 'y':27, 'width':144, 'height':86.4}
c.setFillColor(CMYKColor(0, 0, 0, 0))
c.rect(barcode['x'], barcode['y'], barcode['width'], barcode['height'], fill=1, stroke=0)
c.setFillColor(CREAM)
c.saveState()
c.translate(BLEED+W+SPINE/2, CH/2)
c.rotate(-90)
centre(0, -4, 'ZenPlay  |  Large-Print Sudoku', 12)
c.restoreState()
c.save()
reader = PdfReader(cover)
writer = PdfWriter()
writer.add_page(reader.pages[0])
writer.metadata = None
with cover.open('wb') as handle:
    writer.write(handle)

# Bounded print preflight. Official template/live-area checks run independently.
reader = PdfReader(cover)
page = reader.pages[0]
assert len(reader.pages) == 1 and not page.get('/Annots')
assert abs(float(page.mediabox.width)-CW) < .001
assert float(page.mediabox.height) == CH
assert not list(page.images) and not page['/Resources'].get('/ExtGState')
ops = {op.decode() for _, op in ContentStream(page.get_contents(), reader).operations if op in [b'rg',b'RG',b'g',b'G',b'k',b'K',b'cs',b'CS']}
assert ops <= {'k','K'}
for ref in page['/Resources']['/Font'].values():
    descriptor = ref.get_object()['/FontDescriptor'].get_object()
    assert any(key in descriptor for key in ['/FontFile','/FontFile2','/FontFile3'])
with pdfplumber.open(cover) as doc:
    page = doc.pages[0]
    all_text = page.extract_text()
    for phrase in ['LARGE PRINT', 'Sudoku', 'Easy to Challenging', '100', 'One puzzle per page', 'A J Charles', 'Independently published', '40', '20', 'Medium']:
        assert phrase in all_text, phrase
    for ch in page.chars:
        assert not (ch['x0'] < 603 and ch['x1'] > 459 and ch['y0'] < 113.4 and ch['y1'] > 27), 'Text enters barcode area'
    # Reconstruct the actual printed front grid by reverse-transforming its chars.
    import math
    angle = math.radians(4)
    reconstructed = [0]*81
    for ch in page.chars:
        if not ch['text'].isdigit() or abs(ch['size']-23) > 2 or ch['x0'] < FRONT:
            continue
        px = (ch['x0']+ch['x1'])/2 - FRONT - 306
        py = (ch['y0']+ch['y1'])/2 - BLEED - 317
        gx = px*math.cos(angle)-py*math.sin(angle)
        gy = px*math.sin(angle)+py*math.cos(angle)
        col = int((gx+144)/32)
        row = int((148-gy)/32)
        if 0 <= row < 9 and 0 <= col < 9:
            reconstructed[row*9+col] = int(ch['text'])
    assert reconstructed == givens, 'Printed cover grid must match puzzle 001'

for name, original_hash in preserved.items():
    assert hashlib.sha256((OLD/name).read_bytes()).hexdigest() == original_hash
preflight = {
    'stage':'Cover version 03 - owner visual review; not uploaded',
    'author':'A J Charles', 'publisher_selected':'Independently published',
    'cover_based_on_pages':156, 'cover_spine_inches':str(spine_inches),
    'cover_full_inches':[str(Decimal('17.25')+spine_inches),'11.25'],
    'barcode_reserved_points':barcode,
    'cover':{'pages':1,'page_points':[CW,CH],'sha256':hashlib.sha256(cover.read_bytes()).hexdigest(),'colour_operators':sorted(ops),'raster_images':0,'embedded_fonts':True},
    'preserved_version_02_sha256':preserved,
    'printed_cover_grid_matches_puzzle_001':True,
    'owner_visual_approval':False, 'uploaded':False,
    'amazon_print_previewer_complete':False
}
(OUT/'preflight.json').write_text(json.dumps(preflight, indent=2))
subprocess.run(['pdftoppm','-png','-r','110','-singlefile',str(cover),str(OUT/'cover-wrap')],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
with Image.open(OUT/'cover-wrap.png') as img:
    scale_x, scale_y = img.width/CW, img.height/CH
    front = img.crop((round(FRONT*scale_x),round(BLEED*scale_y),round((FRONT+W)*scale_x),round((BLEED+H)*scale_y)))
    front.save(OUT/'front-cover.png')
    with Image.open(OLD/'cover-1.png') as before:
        old_front = before.crop((round(FRONT*before.width/CW), round(BLEED*before.height/CH), round((FRONT+W)*before.width/CW), round((BLEED+H)*before.height/CH)))
        old_front.save(OUT/'previous-front.png')
        thumbs = Image.new('RGB',(440,290),'#e7e3d9')
        draw = ImageDraw.Draw(thumbs)
        label_font = ImageFont.truetype('C:/Windows/Fonts/arial.ttf',15)
        for image, x, label in [(old_front,40,'Previous'),(front,240,'Revised')]:
            thumb = image.copy()
            thumb.thumbnail((160,220),Image.Resampling.LANCZOS)
            thumbs.paste(thumb,(x,45))
            draw.text((x,16),label,fill='#274e3c',font=label_font)
        thumbs.save(OUT/'thumbnail-comparison.png')

(OUT/'review.html').write_text('''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ZenPlay cover revision 03</title><style>*{box-sizing:border-box}body{margin:0;background:#e7e3d9;color:#274e3c;font:17px/1.5 Arial,sans-serif}main{max-width:1250px;margin:auto;padding:32px 24px}h1,h2{font-family:Georgia,serif;font-weight:normal}h1{font-size:38px;margin:0}p{max-width:760px}.spread{display:grid;grid-template-columns:1fr 1fr;gap:28px}figure{margin:0}figcaption{margin:10px 0;font-weight:bold}img{max-width:100%;height:auto;display:block}.spread img{max-height:690px;margin:auto;box-shadow:0 8px 22px #0002}a{color:inherit}.wrap{margin-top:32px}.thumbnail{width:440px;margin:16px 0}.status{display:inline-block;background:#274e3c;color:#f4efe4;padding:6px 14px;border-radius:20px;font-size:14px}@media(max-width:650px){.spread{grid-template-columns:1fr}main{padding:24px 16px}h1{font-size:30px}}</style><main><span class="status">For your review - not uploaded</span><h1>A clearer promise. The same quiet feel.</h1><p>Large print, 100 puzzles, one puzzle per page and the difficulty range now lead the cover. The author, title, subtitle, 156-page interior and barcode space are retained.</p><p><a href="zenplay-sudoku-cover-v03-156p-REVIEW.pdf">Open the full-wrap PDF</a></p><div class="spread"><figure><figcaption>Previous cover</figcaption><img src="previous-front.png" alt="Previous ZenPlay front cover"></figure><figure><figcaption>Revised cover</figcaption><img src="front-cover.png" alt="Revised green and cream ZenPlay large print Sudoku cover: 100 puzzles, one puzzle per page, Easy to Challenging, A J Charles"></figure></div><h2>At shopping-thumbnail size</h2><img class="thumbnail" src="thumbnail-comparison.png" alt="Previous and revised covers at 160 pixels wide"><h2>Back, spine and front</h2><img class="wrap" src="cover-wrap.png" alt="Full wrap with 40 Easy, 40 Medium and 20 Challenging puzzles on the back, and reserved barcode area"><p>Local print checks do not replace Amazon Print Previewer or a physical proof. Nothing has been uploaded or published.</p></main></html>''',encoding='utf-8')
print(json.dumps({'cover':str(cover),'front_preview':str(OUT/'front-cover.png'),'preserved_version_02':True,'cover_grid_verified':True},indent=2))
