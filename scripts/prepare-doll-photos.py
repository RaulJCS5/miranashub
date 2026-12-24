"""Export WebP presentation crops. Keep the WhatsApp originals untouched."""
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "src" / "assets" / "dolls"
PREFIX = "WhatsApp Image 2026-12-24 at 14.27.56"
# Pixel rectangles after EXIF orientation. For busy scenes, frame a detail.
CROPS = {
    "natal-fitas-vermelhas": (1, (120, 195, 827, 1600)),
    "vestido-marfim": (4, (215, 260, 1000, 1230)),
    "vestido-rosas": (5, (65, 305, 595, 1435)),
    "vestido-verde-floral": (5, (515, 437, 1195, 1200)),
    "laco-verde": (6, (520, 134, 890, 1030)),
    "vestido-rosa-pintas": (7, (235, 285, 865, 1480)),
    "vestido-azul": (8, (145, 315, 533, 1340)),
    "renda-e-pintas": (8, (530, 202, 1115, 1600)),
    "vestido-vermelho-floral": (9, (340, 340, 1010, 1310)),
    "calcas-rosa": (10, (220, 310, 758, 1595)),
    "trancas-ruivas": (11, (218, 430, 980, 1540)),
    "vestido-roxo": (12, (295, 75, 920, 1600)),
    "flores-e-pintas": (13, (320, 307, 773, 1590)),
    "natal-meias-riscadas": (14, (245, 100, 928, 1475)),
}

for slug, (number, crop) in CROPS.items():
    original = ROOT / "miranas_images" / f"{PREFIX} ({number}).jpeg"
    with Image.open(original) as source:
        presentation = ImageOps.exif_transpose(source).convert("RGB").crop(crop)
        presentation.thumbnail((1200, 1600), Image.Resampling.LANCZOS)
        presentation.save(OUT / f"{slug}.webp", quality=89, method=6)
