from pathlib import Path
from PIL import Image, ImageOps

root = Path(__file__).parent / "assets" / "images"
for path in root.glob("*.jpg"):
    with Image.open(path) as im:
        im = ImageOps.exif_transpose(im).convert("RGB")
        im.thumbnail((2200, 1800), Image.Resampling.LANCZOS)
        out = path.with_suffix(".webp")
        im.save(out, "WEBP", quality=84, method=6)
        print(f"{path.name}: {path.stat().st_size} -> {out.stat().st_size}; {im.size}")
