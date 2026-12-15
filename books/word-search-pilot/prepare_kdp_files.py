"""CMYK cover export and official-template preflight; preserve approved sources."""
from decimal import Decimal
from io import BytesIO
from pathlib import Path
import hashlib
import json
import shutil
import subprocess

import pdfplumber
from PIL import Image, ImageCms
from pypdf import PdfReader, PdfWriter
from pypdf.generic import ContentStream
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import CMYKColor, toColor
from reportlab.graphics import renderPDF
from reportlab.graphics.shapes import Drawing
from reportlab.graphics.barcode.qr import QrCodeWidget

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / 'output/pdf/zenplay-word-search-book-01'
OUT = ROOT / 'output/pdf/zenplay-word-search-kdp-01'
OUT.mkdir(parents=True, exist_ok=True)
EVIDENCE = ROOT / 'planning/zenplay-2/evidence/book-word-search-kdp-20261214'
EVIDENCE.mkdir(parents=True, exist_ok=True)
TEMPLATE = ROOT / 'books/word-search-pilot/kdp-template-206/PAPERBACK_8.500x11.000_206_BW_WHITE_en_US.pdf'
ART = ROOT / 'books/word-search-pilot/assets/everyday-pleasures-v01.png'
INTERIOR = 'zenplay-word-search-interior-206p-PRINT.pdf'
COVER = 'zenplay-word-search-cover-206p-PRINT.pdf'
DESTINATION = 'https://playadfree.games/games/word-search/'
PAGES, W, H, BLEED = 206, 612, 792, 9
SPINE_IN = Decimal(PAGES) * Decimal('0.002252')
SPINE = float(SPINE_IN) * 72
CW, CH = float(Decimal('17.25') + SPINE_IN) * 72, 810
FRONT = 621 + SPINE
GREEN, CREAM = '#274e3c', '#f4efe4'
validation = json.loads((SOURCE / 'printed-content-validation.json').read_text())
interior_source = SOURCE / 'zenplay-word-search-interior-206p-REVIEW.pdf'
assert hashlib.sha256(interior_source.read_bytes()).hexdigest() == validation['interior_sha256']
assert validation['printed_puzzles_checked'] == validation['printed_answers_checked'] == 100
assert validation['printed_answer_outlines_checked'] == 1200
shutil.copyfile(interior_source, OUT / INTERIOR)
for name, filename in [('Display', 'georgia.ttf'), ('DisplayItalic', 'georgiai.ttf'), ('Body', 'arial.ttf'), ('Bold', 'arialbd.ttf')]:
    pdfmetrics.registerFont(TTFont(name, str(Path('C:/Windows/Fonts') / filename)))

# Technical print-colour conversion only. No regenerated/upscaled artwork.
print_profile = Path('C:/Windows/System32/spool/drivers/color/USWebCoatedSWOP.icc')
colour_transform = ImageCms.buildTransformFromOpenProfiles(ImageCms.createProfile('sRGB'),
    ImageCms.getOpenProfile(str(print_profile)), 'RGB', 'CMYK', renderingIntent=1)
with Image.open(ART) as source_art:
    assert source_art.mode == 'RGB'
    image_width, image_height = source_art.size
    converted = ImageCms.applyTransform(source_art, colour_transform)
    converted.info.pop('icc_profile', None)
    converted.save(OUT / 'cover-art-CMYK.jpg', quality=100, subsampling=0, dpi=(300, 300), icc_profile=b'')
art_width = image_width * 72 / 300
art_height = image_height * 72 / 300
art_x, art_y = (W - art_width) / 2, 293 - art_height / 2


def cmyk(value):
    colour = toColor(value)
    if isinstance(colour, CMYKColor):
        return colour
    pixel = tuple(round(channel * 255) for channel in (colour.red, colour.green, colour.blue))
    if pixel == (0, 0, 0):
        return CMYKColor(0, 0, 0, 1)
    if pixel == (255, 255, 255):
        return CMYKColor(0, 0, 0, 0)
    converted = ImageCms.applyTransform(Image.new('RGB', (1, 1), pixel), colour_transform)
    return CMYKColor(*(channel / 255 for channel in converted.getpixel((0, 0))))


class PrintCanvas(canvas.Canvas):
    def setFont(self, name, size, leading=None):
        super().setFont('Body' if name in ('Times-Roman', 'Helvetica') else name, size, leading)

    def setFillColor(self, value, alpha=None):
        super().setFillColor(cmyk(value), alpha=alpha)

    def setStrokeColor(self, value, alpha=None):
        super().setStrokeColor(cmyk(value), alpha=alpha)


def text(c, x, y, words, size=18, font='Body', colour=GREEN, centre=False):
    c.setFillColor(colour)
    c.setFont(font, size)
    (c.drawCentredString if centre else c.drawString)(x, y, words)


def lines(c, x, y, values, size=18, leading=29):
    for value in values:
        text(c, x, y, value, size)
        y -= leading


def qr(c, x, y, size):
    widget = QrCodeWidget(DESTINATION, barLevel='M')
    x0, y0, x1, y1 = widget.getBounds()
    drawing = Drawing(size, size, transform=[size / (x1 - x0), 0, 0, size / (y1 - y0), 0, 0])
    drawing.add(widget)
    renderPDF.draw(drawing, c, x, y)


c = PrintCanvas(str(OUT / COVER), pagesize=(CW, CH), pageCompression=1,
                initialFontName='Body', initialFontSize=16, enforceColorSpace='CMYK')
c.setTitle('ZenPlay Large-Print Word Search - 206-page print cover')
c.setAuthor('A J Charles')
c.setFillColor(CREAM)
c.rect(0, 0, CW, CH, stroke=0, fill=1)
# Back and spine retain the accepted draft composition.
text(c, 63, 746, 'ZenPlay', 28, 'Display')
text(c, 63, 687, 'Your next quiet moment.', 30, 'Display')
lines(c, 63, 635, ['Settle in with 100 gentle word searches,', 'inspired by the pleasures of everyday life.', '',
    'From garden birds and seaside walks to', 'baking, books and cosy evenings at home,', 'there is a fresh theme on every puzzle page.'])
lines(c, 63, 414, ['100 puzzles, with one generous grid per page', 'Large 24-point letters and readable word lists',
    'Words run across and down only', 'Complete answers with clear 22-point letters'], 16, 32)
text(c, 63, 248, 'A little time, just for you.', 22, 'DisplayItalic')
qr(c, 63, 117, 92)
text(c, 170, 171, 'Enjoy more with ZenPlay', 18, 'Display')
text(c, 170, 140, 'playadfree.games', 16, 'Bold')
text(c, 63, 54, 'A J Charles', 19, 'Display')
c.saveState()
c.translate(621 + SPINE / 2, 405)
c.rotate(90)
text(c, 0, -4, 'ZenPlay Large-Print Word Search  /  A J Charles', 13, 'Display', centre=True)
c.restoreState()
# Front cover: exact accepted text positions, only the artwork becomes 300 dpi.
c.saveState()
c.translate(FRONT, BLEED)
c.setFillColor(GREEN)
c.rect(0, 520, W + BLEED, H - 520 + BLEED, fill=1, stroke=0)
text(c, 306, 748, 'ZenPlay', 26, 'Display', CREAM, True)
text(c, 306, 704, 'LARGE PRINT', 23, 'Bold', CREAM, True)
text(c, 306, 625, 'Word', 77, 'Display', CREAM, True)
text(c, 306, 548, 'Search', 77, 'Display', CREAM, True)
c.setFillColor(GREEN)
c.roundRect(54, 470, 504, 35, 17.5, fill=1, stroke=0)
text(c, 133, 481, '100 puzzles', 18, 'Bold', CREAM, True)
c.setStrokeColor(CREAM)
c.setLineWidth(.6)
c.line(212, 478, 212, 497)
text(c, 384, 481, 'Across and down only', 18, 'Bold', CREAM, True)
text(c, 306, 438, 'Inspired by everyday pleasures', 20, 'Display', GREEN, True)
c.drawImage(str(OUT / 'cover-art-CMYK.jpg'), art_x, art_y, art_width, art_height)
text(c, 306, 138, 'One generous puzzle per page', 18, 'Bold', GREEN, True)
text(c, 306, 103, 'A little time, just for you.', 18, 'DisplayItalic', GREEN, True)
text(c, 306, 65, 'A J Charles', 25, 'Display', GREEN, True)
text(c, 306, 34, 'With complete, easy-to-read answers', 16, 'Body', GREEN, True)
c.restoreState()
c.showPage()
c.save()

reader = PdfReader(OUT / COVER)
page = reader.pages[0]
assert len(reader.pages) == 1 and not reader.is_encrypted and not page.get('/Annots')
assert not reader.trailer['/Root'].get('/OCProperties')
assert abs(float(page.mediabox.width) - CW) < .001 and float(page.mediabox.height) == CH
for font in page['/Resources']['/Font'].values():
    assert font.get_object()['/FontDescriptor'].get_object().get('/FontFile2')
for graphics in page['/Resources'].get('/ExtGState', {}).values():
    graphics = graphics.get_object()
    assert float(graphics.get('/ca', 1)) == float(graphics.get('/CA', 1)) == 1
ops = ContentStream(page.get_contents(), reader).operations
assert not any(op in (b'rg', b'RG', b'g', b'G') for _, op in ops)
images = [x.get_object() for x in page['/Resources']['/XObject'].values() if x.get_object().get('/Subtype') == '/Image']
assert len(images) == 1
assert images[0]['/ColorSpace'] == '/DeviceCMYK' and not images[0].get('/SMask')
assert images[0]['/Width'] == image_width and images[0]['/Height'] == image_height
assert image_width / (art_width / 72) >= 300 - .001

template_page = PdfReader(TEMPLATE).pages[0]
delta = [abs(float(template_page.mediabox.width) - CW), abs(float(template_page.mediabox.height) - CH)]
assert delta[0] < .5 and delta[1] < .01
template_text = template_page.extract_text()
assert all(value in template_text for value in ['206 Pages', 'White Paper', 'Black & White', '17.714', '11.250', '0.464'])
with pdfplumber.open(TEMPLATE) as template_doc, pdfplumber.open(OUT / COVER) as cover_doc:
    guide = template_doc.pages[0]
    barcode = next(rect for rect in guide.rects if rect['fill'] and tuple(rect['non_stroking_color']) == (1, 1, 0))
    spine_safe = next(rect for rect in guide.rects if rect['fill'] and 620 < rect['x0'] < 630 and tuple(rect['non_stroking_color']) == (1, 1, 1))
    background = max((rect for rect in guide.rects if rect['fill']), key=lambda rect: rect['width'] * rect['height'])
    assert abs(background['width'] - CW) < .001
    cover_page = cover_doc.pages[0]
    for ch in cover_page.chars:
        assert 18 <= ch['top'] <= ch['bottom'] <= 792
        if abs(ch['matrix'][0]) < .01:
            assert spine_safe['x0'] <= ch['x0'] <= ch['x1'] <= spine_safe['x1']
        elif ch['x1'] <= 621:
            assert 18 <= ch['x0'] <= ch['x1'] <= 612
        else:
            assert FRONT + 9 <= ch['x0'] <= ch['x1'] <= CW - 18
        if ch['x0'] < barcode['x1'] and ch['x1'] > barcode['x0']:
            assert ch['y1'] <= barcode['y0'] or ch['y0'] >= barcode['y1']
    front_chars = [ch for ch in cover_page.chars if ch['x0'] >= FRONT]
    with pdfplumber.open(ROOT / 'output/pdf/zenplay-word-search-concept-01/zenplay-word-search-cover-and-three-spreads-REVIEW.pdf') as approved:
        original = approved.pages[0].chars
        assert ''.join(ch['text'] for ch in front_chars) == ''.join(ch['text'] for ch in original)
        for actual, expected in zip(front_chars, original):
            assert abs(actual['x0'] - FRONT - expected['x0']) < .01
            assert abs(actual['y0'] - BLEED - expected['y0']) < .01

# A separate visual guide overlay is never the upload file.
overlay_buffer = BytesIO()
guide_canvas = canvas.Canvas(overlay_buffer, pagesize=(CW, CH))
guide_canvas.setStrokeColorRGB(1, 0, 0)
guide_canvas.setLineWidth(.7)
guide_canvas.setDash(5, 3)
for x, y, width, height in [(9, 9, 612, 792), (FRONT, 9, 612, 792),
    (spine_safe['x0'], spine_safe['y0'], spine_safe['width'], spine_safe['height']),
    (barcode['x0'], barcode['y0'], barcode['width'], barcode['height'])]:
    guide_canvas.rect(x, y, width, height, fill=0, stroke=1)
guide_canvas.save()
guide_writer = PdfWriter()
guide_page = PdfReader(OUT / COVER).pages[0]
guide_page.merge_page(PdfReader(overlay_buffer).pages[0])
guide_writer.add_page(guide_page)
with (OUT / 'cover-guides-CHECK-ONLY.pdf').open('wb') as handle:
    guide_writer.write(handle)
renderer = shutil.which('pdftoppm')
for filename, stem in [(COVER, 'print-cover-wrap'), ('cover-guides-CHECK-ONLY.pdf', 'template-overlay')]:
    subprocess.run([renderer, '-r', '100', '-singlefile', '-png', str(OUT / filename), str(OUT / stem)], check=True, capture_output=True)
with Image.open(OUT / 'print-cover-wrap.png') as image:
    ratio = image.width / CW
    image.crop((round(FRONT * ratio), round(9 * ratio), round((FRONT + W) * ratio), round(801 * ratio))).save(OUT / 'print-front-cover.png')
report = {'pages': PAGES, 'trim_inches': [8.5, 11], 'cover_full_inches': [CW / 72, CH / 72], 'spine_inches': str(SPINE_IN),
    'template_source': 'https://kdp.amazon.com/cover-calculator', 'template_sha256': hashlib.sha256(TEMPLATE.read_bytes()).hexdigest(),
    'official_template_comparison': True, 'template_page_bounds_delta_points': delta,
    'template_artwork_width_matches': True, 'barcode_reserve': {key: barcode[key] for key in ['x0', 'y0', 'x1', 'y1']},
    'all_text_in_template_live_areas': True, 'spine_text_safe': True, 'barcode_reserve_clear': True,
    'cover_colour_space': 'DeviceCMYK', 'cover_fonts_embedded': True, 'no_transparency_or_layers': True,
    'colour_conversion': 'sRGB to USWebCoatedSWOP using installed ICC transform; no profile embedded in upload',
    'illustration_native_pixels': [image_width, image_height], 'illustration_dpi': 300,
    'illustration_placement_points': [art_x, art_y, art_width, art_height], 'artwork_upscaled': False,
    'approved_front_text_and_positions_preserved': True,
    'interior_sha256': hashlib.sha256((OUT / INTERIOR).read_bytes()).hexdigest(),
    'interior_unchanged_from_100_puzzle_validation': True,
    'cover_sha256': hashlib.sha256((OUT / COVER).read_bytes()).hexdigest(),
    'cover_file': COVER, 'interior_file': INTERIOR, 'guide_layer_in_upload': False,
    'amazon_previewer_complete': False, 'physical_proof_complete': False}
for target in [OUT / 'print-preflight.json', EVIDENCE / 'cover-preflight.json']:
    target.write_text(json.dumps(report, indent=2), encoding='utf-8')
print(json.dumps(report, indent=2))
