"""Compare the downloaded official template to the existing cover; no PDF edits."""
from pathlib import Path
import hashlib
import json
import sys
import pdfplumber
from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[2]
AUTHOR_EDITION = '--confirmed-author' in sys.argv
RESEARCH_COVER = '--research-cover' in sys.argv
EVIDENCE = ROOT / ('planning/zenplay-2/evidence/book-cover-20261214' if RESEARCH_COVER else 'planning/zenplay-2/evidence/book-author-20261214' if AUTHOR_EDITION else 'planning/zenplay-2/evidence/book-kdp-draft-20261212')
EVIDENCE.mkdir(parents=True, exist_ok=True)
template = ROOT / 'planning/zenplay-2/evidence/book-kdp-draft-20261212/official-template/extracted/PAPERBACK_8.500x11.000_156_BW_WHITE_en_US.pdf'
cover = ROOT / ('output/pdf/zenplay-sudoku-cover-03/zenplay-sudoku-cover-v03-156p-REVIEW.pdf' if RESEARCH_COVER else 'output/pdf/zenplay-sudoku-book-02/zenplay-sudoku-cover-DRAFT-156p.pdf' if AUTHOR_EDITION else 'output/pdf/zenplay-sudoku-book-01/zenplay-sudoku-cover-DRAFT-156p.pdf')
meta = json.loads((cover.parent / 'preflight.json').read_text())
tp, cp = PdfReader(template).pages[0], PdfReader(cover).pages[0]
template_size = [float(tp.mediabox.width), float(tp.mediabox.height)]
cover_size = [float(cp.mediabox.width), float(cp.mediabox.height)]
delta = [abs(a-b) for a,b in zip(template_size, cover_size)]
# This official template stores integer-point page bounds; our cover uses the
# published formula's fractional-point precision. Do not stretch the artwork.
assert delta[0] < .5 and delta[1] < .01
template_text = tp.extract_text()
for label in ['156 Pages', 'White Paper', 'Black & White', '17.601', '11.250', '0.351']:
    assert label in template_text
assert round(cover_size[0]/72, 3) == 17.601
assert round(float(meta['cover_spine_inches']), 3) == .351
with pdfplumber.open(template) as doc:
    page = doc.pages[0]
    yellow = [r for r in page.rects if r['fill'] and tuple(r.get('non_stroking_color') or ()) in [(1,1,0), (0,0,1,0)]]
    template_barcode = None
    if yellow:
        r = max(yellow, key=lambda r: r['width']*r['height'])
        template_barcode = {key: r[key] for key in ['x0','y0','x1','y1']}
        ours = meta['barcode_reserved_points']
        for a,b in [(r['x0'],ours['x']), (r['y0'],ours['y']), (r['width'],ours['width']), (r['height'],ours['height'])]:
            assert abs(a-b) < .5, (a,b)
    assert template_barcode, 'Expected one filled barcode guide rectangle'
    background = max((r for r in page.rects if r['fill']), key=lambda r: r['width']*r['height'])
    assert abs(background['width']-cover_size[0]) < .001
    spine_safe = next(r for r in page.rects if r['fill'] and 600 < r['x0'] < 650 and tuple(r['non_stroking_color']) == (1,1,1))
with pdfplumber.open(cover) as doc:
    for ch in doc.pages[0].chars:
        assert ch['top'] >= 18 and ch['bottom'] <= 792
        if abs(ch['matrix'][0]) < .01:
            assert ch['x0'] >= spine_safe['x0'] and ch['x1'] <= spine_safe['x1']
        elif ch['x1'] <= 621:
            assert ch['x0'] >= 18 and ch['x1'] <= 612
        else:
            assert ch['x0'] >= 655.2944 and ch['x1'] <= 1249.2944
report = {
    'source': 'Official KDP Cover Calculator download for paperback, 8.5x11, 156 pages, black/white, white paper, left to right',
    'template_pdf_sha256': hashlib.sha256(template.read_bytes()).hexdigest(),
    'cover_pdf_sha256': hashlib.sha256(cover.read_bytes()).hexdigest(),
    'template_points': template_size,
    'cover_points': cover_size,
    'absolute_delta_points': delta,
    'comparison': 'Matches to calculator display precision; template PDF truncates page bounds to integer points. Fractional formula precision retained in artwork.',
    'calculator_display_inches': {'width':17.601,'height':11.25,'spine':.351},
    'template_barcode_rectangle': template_barcode,
    'template_artwork_width_points': background['width'],
    'text_in_template_live_areas': True,
    'guide_layer_added_to_artwork': False,
    'amazon_print_previewer_complete': False,
}
(EVIDENCE / 'template-comparison.json').write_text(json.dumps(report, indent=2))
print(json.dumps(report, indent=2))
