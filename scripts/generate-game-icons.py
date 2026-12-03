"""Measured v2 crops, transparent native-size masters, and install assets.

Pillow is an authoring prerequisite only. Sources are never modified. Coordinates
are exclusive right/bottom boundaries measured on the 1774 x 887 v2 sheet.
"""
import json
import math
from pathlib import Path
import sys
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'assets/source/game-icons/icon-sheet-v2.png'
# These are intentionally individual crops, not an equal-cell subdivision.
CROPS = {
    'solitaire': (34, 30, 441, 435),
    'sudoku': (465, 30, 873, 435),
    'mahjong': (897, 29, 1307, 435),
    'pairs': (1328, 29, 1739, 435),
    'word-search': (33, 446, 442, 854),
    'noughts-crosses': (465, 446, 874, 854),
    'fifteen': (897, 446, 1308, 854),
    'flags': (1328, 446, 1739, 854),
}
BACKGROUNDS = {
    'solitaire': '#076114', 'sudoku': '#075498', 'mahjong': '#086019',
    'pairs': '#690d87', 'word-search': '#b07708', 'noughts-crosses': '#b51824',
    'fifteen': '#087e89', 'flags': '#0759a4',
}


def rounded_mask(size, inset, radius):
    # Supersampling avoids hard/dirty corner pixels on native-size masters.
    scale = 4
    mask = Image.new('L', (size[0] * scale, size[1] * scale))
    ImageDraw.Draw(mask).rounded_rectangle(
        (inset * scale, inset * scale, (size[0]-inset-1)*scale,
         (size[1]-inset-1)*scale), radius=radius * scale, fill=255)
    return mask.resize(size, Image.Resampling.LANCZOS)


def fit_square(image, size):
    image = image.copy()
    image.thumbnail((size, size), Image.Resampling.LANCZOS)
    # thumbnail doesn't upscale: explicitly use a uniform scale when required.
    scale = min(size / image.width, size / image.height)
    image = image.resize((round(image.width*scale), round(image.height*scale)), Image.Resampling.LANCZOS)
    canvas = Image.new('RGBA', (size, size))
    canvas.alpha_composite(image, ((size-image.width)//2, (size-image.height)//2))
    return canvas


def full_bleed(crop, colour, size, fraction):
    # Remove the baked rounded frame, retaining the inner illustration. Blend its
    # interior background into an opaque colour field; do not nest rounded plates.
    inset = 15
    interior = crop.crop((inset, inset, crop.width-inset, crop.height-inset))
    mask = rounded_mask(interior.size, 3, 92).filter(ImageFilter.GaussianBlur(5))
    interior.putalpha(mask)
    art_size = math.floor(size * fraction)
    art = fit_square(interior, art_size)
    canvas = Image.new('RGBA', (size, size), colour)
    canvas.alpha_composite(art, ((size-art_size)//2, (size-art_size)//2))
    return canvas.convert('RGB')


games = json.load(sys.stdin)
assert set(CROPS) == {game['id'] for game in games}, 'Add a measured crop for each registered game'
sheet = Image.open(SOURCE).convert('RGBA')
assert sheet.size == (1774, 887), 'Source changed: inspect and remeasure before generating'
masters = ROOT / 'assets/generated/game-icons'
masters.mkdir(parents=True, exist_ok=True)
contact = Image.new('RGB', (8*150, 4*175), '#ece9e0')
draw = ImageDraw.Draw(contact)
for column, game in enumerate(games):
    game_id = game['id']
    crop = sheet.crop(CROPS[game_id])
    master = crop.copy()
    master.putalpha(rounded_mask(crop.size, 3, 105))
    master.save(masters / f'{game_id}.png', optimize=True)
    target = ROOT / f'public/icons/games/{game_id}'
    target.mkdir(parents=True, exist_ok=True)
    square = fit_square(master, 512)
    for size in (16, 32, 48, 192, 512):
        name = f'favicon-{size}.png' if size < 100 else f'icon-{size}.png'
        square.resize((size, size), Image.Resampling.LANCZOS).save(target / name, optimize=True)
    square.save(target / 'favicon.ico', sizes=[(16,16), (32,32), (48,48)])
    square.resize((128,128), Image.Resampling.LANCZOS).save(target / 'artwork-128.png', optimize=True)
    apple = full_bleed(crop, BACKGROUNDS[game_id], 180, .90)
    apple.save(target / 'apple-touch-icon.png', optimize=True)
    for size in (192,512):
        # Entire inner artwork square fits inside r=.4w: .54*sqrt(2)/2 < .4.
        full_bleed(crop, BACKGROUNDS[game_id], size, .54).save(target / f'icon-{size}-maskable.png', optimize=True)
    for row, (label, icon) in enumerate([
        ('Master (native)', master), ('Apple / full bleed', apple),
        ('Maskable', Image.open(target / 'icon-512-maskable.png')),
        ('Circle mask preview', Image.open(target / 'icon-512-maskable.png')),
    ]):
        thumb = fit_square(icon.convert('RGBA'), 128)
        if row == 3:
            circle = Image.new('L', (128,128))
            ImageDraw.Draw(circle).ellipse((0,0,127,127), fill=255)
            thumb.putalpha(circle)
        contact.paste(thumb, (column*150+11, row*175+24), thumb)
        draw.text((column*150+5,row*175+5), game_id, fill='#152b20')
        draw.text((column*150+5,row*175+155), label, fill='#152b20')
contact.save(ROOT / 'context/M21A_ICON_CONTACT_SHEET.png', optimize=True)
print(f'Generated {len(games)} native masters, {len(games)*10} production files and one contact sheet; source sheets preserved.')
