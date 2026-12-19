from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).parent
IMAGES = ROOT / "assets" / "images"
FONTS = ROOT / "assets" / "fonts"
SIZE = (1200, 630)


def cover(path: Path, size: tuple[int, int], focus: tuple[float, float] = (0.5, 0.5)) -> Image.Image:
    with Image.open(path) as source:
        image = source.convert("RGB")
    return ImageOps.fit(image, size, method=Image.Resampling.LANCZOS, centering=focus)


left = cover(IMAGES / "monteverde.webp", (790, 630), (0.52, 0.45))
right = cover(IMAGES / "manuel-antonio.webp", (410, 630), (0.5, 0.7))
canvas = Image.new("RGB", SIZE)
canvas.paste(left, (0, 0))
canvas.paste(right, (790, 0))

overlay = Image.new("RGBA", SIZE, (0, 0, 0, 0))
draw = ImageDraw.Draw(overlay)
draw.rectangle((0, 0, 1200, 630), fill=(8, 36, 31, 62))
for x in range(0, 850):
    alpha = int(202 * (1 - x / 850))
    draw.line((x, 0, x, 630), fill=(8, 36, 31, max(alpha, 0)))
draw.rectangle((787, 0, 793, 630), fill=(242, 239, 232, 150))
canvas = Image.alpha_composite(canvas.convert("RGBA"), overlay)

draw = ImageDraw.Draw(canvas)
newsreader = ImageFont.truetype(str(FONTS / "newsreader-500.ttf"), 86)
newsreader_italic_like = ImageFont.truetype(str(FONTS / "newsreader-400.ttf"), 86)
archivo = ImageFont.truetype(str(FONTS / "archivo-600.ttf"), 20)
mono = ImageFont.truetype(str(FONTS / "plex-mono-500.ttf"), 16)

draw.text((72, 66), "MONTEVERDE → MANUEL ANTONIO", font=mono, fill="#d4d86a")
draw.text((68, 175), "Cloud forest first.", font=newsreader, fill="#ffffff")
draw.text((68, 268), "Wild Pacific after.", font=newsreader_italic_like, fill="#d4d86a")
draw.line((72, 421, 633, 421), fill=(242, 239, 232, 145), width=2)
draw.text((72, 452), "FEB 4–11, 2027", font=archivo, fill="#ffffff")
draw.text((72, 492), "Coffee below. Zipline above. Wild Pacific after.", font=archivo, fill=(255, 255, 255, 206))

out = IMAGES / "og-ridge-to-reef.webp"
canvas.convert("RGB").save(out, "WEBP", quality=88, method=6)
print(f"Wrote {out} ({out.stat().st_size} bytes)")
