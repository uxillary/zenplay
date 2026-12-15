"""Independently validate every printed cipher, hint, answer, key and reference."""
from pathlib import Path
from collections import Counter
import hashlib
import json
import re
import string
import textwrap

import pdfplumber
from pypdf import PdfReader
from pypdf.generic import ContentStream

ROOT = Path(__file__).resolve().parents[2]
HERE = Path(__file__).resolve().parent
OUT = ROOT / 'output/pdf/zenplay-cryptogram-book-01'
manifest = json.loads((OUT / 'preflight.json').read_text())
data = json.loads((OUT / 'puzzles.json').read_text())
puzzles = data['puzzles']
source = [row.split('|') for row in (HERE / 'messages-100.txt').read_text(encoding='utf-8').splitlines() if row.strip() and not row.startswith('#')]
assert len(puzzles) == len(source) == 100
assert hashlib.sha256((HERE / 'messages-100.txt').read_bytes()).hexdigest() == manifest['source_sha256']
assert hashlib.sha256((OUT / 'puzzles.json').read_bytes()).hexdigest() == manifest['data_sha256']
path = OUT / manifest['interior']['file']
assert hashlib.sha256(path.read_bytes()).hexdigest() == manifest['interior']['sha256']
alphabet = string.ascii_uppercase
seen_messages, seen_ciphers, seen_maps, seen_titles = set(), set(), set(), set()
printed_letters, writing_lines, key_pairs = 0, 0, 0
records = []
font_names = set()
reader = PdfReader(path)
assert len(reader.pages) == 242
with pdfplumber.open(path) as doc:
    for number, page in enumerate(doc.pages, 1):
        assert (page.width, page.height) == (612,792)
        left = 72 if number%2 else 54
        assert min(ch['size'] for ch in page.chars) >= 18-.01, number
        assert all(left-.01 <= ch['x0'] <= ch['x1'] <= left+486+.01 and ch['top'] >= 22 and ch['bottom'] <= 775 for ch in page.chars), number
        footer = ''.join(ch['text'] for ch in page.chars if ch['top']>738)
        assert footer == f'ZenPlay / Cryptograms{number}', (number,footer)
        stream = ContentStream(reader.pages[number-1].get_contents(), reader)
        assert not any(op in (b'rg',b'RG',b'k',b'K') for _,op in stream.operations), number
        resources = reader.pages[number-1]['/Resources']
        for args,op in stream.operations:
            if op == b'Tf':
                font = resources['/Font'][args[0]].get_object()
                descriptor = font.get('/FontDescriptor')
                assert descriptor and any(key in descriptor.get_object() for key in ['/FontFile','/FontFile2','/FontFile3']), (number,font)
                font_names.add(str(font['/BaseFont']))
        assert not resources.get('/XObject'), number

    for index,p in enumerate(puzzles):
        n = index+1
        title, message, hints = source[index]
        assert p['id'] == n and p['title'] == title and p['plaintext'] == message
        assert re.fullmatch(r"[A-Z ,.'!?-]+", message)
        assert title not in seen_titles and message not in seen_messages and p['ciphertext'] not in seen_ciphers
        seen_titles.add(title); seen_messages.add(message); seen_ciphers.add(p['ciphertext'])
        mapping = p['plain_to_cipher']
        assert ''.join(sorted(mapping)) == ''.join(sorted(mapping.values())) == alphabet
        assert all(a!=b for a,b in mapping.items())
        fingerprint = ''.join(mapping[a] for a in alphabet)
        assert fingerprint not in seen_maps
        seen_maps.add(fingerprint)
        reverse = {b:a for a,b in mapping.items()}
        decode = lambda value: ''.join(reverse.get(ch,ch) for ch in value)
        assert decode(p['ciphertext']) == message
        assert re.sub('[A-Z]', '#', message) == re.sub('[A-Z]', '#', p['ciphertext'])
        assert [h['plain'] for h in p['hints']] == hints.split(',')
        assert len(set(hints.split(','))) == 3
        for h in p['hints']:
            assert h['plain'] in re.findall('[A-Z]+', message) and decode(h['code']) == h['plain'], (n,h)
        assert (p['puzzle_page'],p['hints_page'],p['answer_page']) == (n+4,106+index//3,n+140)
        pp,ap = doc.pages[n+3],doc.pages[n+139]
        chars = [ch for ch in pp.chars if 'Consolas' in ch['fontname'] and abs(ch['size']-22)<.01]
        rows = textwrap.wrap(p['ciphertext'], width=27, break_long_words=False, break_on_hyphens=False)
        assert p['printed_lines'] == rows and len(rows)<=5
        expected = [(r,col,ch) for r,row in enumerate(rows) for col,ch in enumerate(row)]
        assert len(chars)==len(expected), n
        left = 72 if (n+4)%2 else 54
        for glyph,(row,col,ch) in zip(chars,expected):
            assert glyph['text']==ch and abs(glyph['x0']-(left+col*18+2.3))<.02 and abs(glyph['matrix'][5]-(605-row*79))<.02, (n,glyph)
        blanks = [line for line in pp.lines if abs(line['linewidth']-.8)<.01]
        blank_expected = [(r,col) for r,col,ch in expected if ch in alphabet]
        assert len(blanks)==len(blank_expected), n
        for rule,(row,col) in zip(blanks,blank_expected):
            assert abs(rule['x0']-(left+col*18))<.02 and abs(rule['x1']-(left+col*18+15))<.02 and abs(rule['y0']-(574-row*79))<.02, n
        tracker = ''.join(ch['text'] for ch in pp.chars if 'Consolas' in ch['fontname'] and abs(ch['size']-18)<.01)
        assert tracker == alphabet, (n,tracker)
        ptext = pp.extract_text()
        assert f'PUZZLE {n:03}' in ptext and title in ptext
        assert f'Hints: page {p["hints_page"]} / Answer: page {p["answer_page"]}' in ptext
        answer = ''.join(ch['text'] for ch in ap.chars if abs(ch['size']-26)<.01)
        assert ''.join(answer.split()) == ''.join(message.split()), (n,answer)
        atext = ap.extract_text()
        assert f'ANSWER {n:03} / PUZZLE ON PAGE {n+4}' in atext
        assert f'Puzzle {n:03}: page {n+4} / Hints: page {p["hints_page"]}' in atext
        printed_key = ''.join(ch['text'] for ch in ap.chars if 'Consolas' in ch['fontname'] and abs(ch['size']-18)<.01)
        used = sorted(set(ch for ch in p['ciphertext'] if ch in alphabet))
        assert printed_key == ''.join(f'{ch}={reverse[ch]}' for ch in used), (n,printed_key)
        hp = doc.pages[p['hints_page']-1]
        htext = hp.extract_text()
        assert f'{n:03} / {title}' in htext
        for step,h in enumerate(p['hints'],1):
            noun = 'letter' if len(h['plain'])==1 else 'word'
            assert f'{step}. The {noun} {h["code"]} means {h["plain"]}.' in htext, (n,h)
        printed_letters += len(chars)
        writing_lines += len(blanks)
        key_pairs += len(used)
        records.append({'id':n,'puzzle_page':n+4,'hint_page':p['hints_page'],'answer_page':n+140,'printed_cipher_and_answer_match':True,'writing_lines_checked':len(blanks),'hints_checked':3,'key_pairs_checked':len(used)})
    for section in data['sections']:
        a,b=section['first_id'],section['last_id']
        assert f'{a:03}-{b:03} / {a+4}-{b+4}' in doc.pages[3].extract_text()
    assert 'page 106' in doc.pages[2].extract_text() and 'page 141' in doc.pages[2].extract_text()
    assert 'playadfree.games' in doc.pages[240].extract_text()
    annots=reader.pages[240].get('/Annots',[])
    assert len(annots)==2 and all(a.get_object()['/A']['/URI']==manifest['qr_destination'] for a in annots)

approved_dir=ROOT/'output/pdf/zenplay-cryptogram-concept-01'
samples=json.loads((approved_dir/'sample-puzzles.json').read_text())['puzzles']
for n,sample in zip([1,11,21],samples):
    for key in ['plaintext','ciphertext','plain_to_cipher','hints','seed','title']:
        assert puzzles[n-1][key] == sample[key], (n,key)
cover_path=OUT/manifest['cover']['file']
assert hashlib.sha256(cover_path.read_bytes()).hexdigest()==manifest['cover']['sha256']
with pdfplumber.open(cover_path) as wrap, pdfplumber.open(approved_dir/'zenplay-cryptograms-cover-and-three-samples-REVIEW.pdf') as original:
    wp=wrap.pages[0]
    ox,oy=manifest['cover']['front_origin_points']
    assert abs(wp.width-float(manifest['cover']['full_inches'][0])*72)<.01 and wp.height==810
    actual=[ch for ch in wp.chars if ch['x0']>=ox]
    assert len(actual)==len(original.pages[0].chars)
    for a,b in zip(actual,original.pages[0].chars):
        assert a['text']==b['text'] and abs(a['size']-b['size'])<.01 and abs(a['x0']-ox-b['x0'])<.01 and abs(a['y0']-oy-b['y0'])<.01
    x,y,w,h=manifest['cover']['barcode_reserve']
    assert all(ch['x1']<=x or ch['x0']>=x+w or ch['y1']<=y or ch['y0']>=y+h for ch in wp.chars)
    assert '100' in wp.extract_text()

result={'interior_sha256':manifest['interior']['sha256'],'source_sha256':manifest['source_sha256'],
        'pages_checked':242,'printed_puzzles_checked':100,'printed_answers_checked':100,'printed_hints_checked':300,
        'printed_cipher_characters_checked':printed_letters,'writing_lines_checked':writing_lines,'printed_letter_key_pairs_checked':key_pairs,
        'cross_references_checked':400,'folios_checked':242,'contents_ranges_checked':10,'approved_samples_preserved':[1,11,21],
        'approved_front_text_and_positions_preserved':True,'fonts_embedded':sorted(font_names),'interior_device_gray':True,
        'minimum_interior_points':18,'mirrored_text_margins_checked':True,'barcode_reserve_clear_of_text':True,
        'human_difficulty_and_alternative_english_solutions':'Not established by these checks; no unique-solution claim',
        'records':records}
(OUT/'printed-content-validation.json').write_text(json.dumps(result,indent=2),encoding='utf-8')
print(json.dumps({k:v for k,v in result.items() if k!='records'},indent=2))
