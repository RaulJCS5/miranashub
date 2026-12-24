"""Export raster logo variants from the approved PNG using Pillow."""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "brand"
source = Image.open(ROOT / "references" / "miranas-logo.png").convert("RGB")
OUT.mkdir(parents=True, exist_ok=True)

# The pink background has low green values and the white stroke has high
# green values. Estimate coverage along the original antialiased boundary.
mask = source.getchannel("G").point(
    lambda value: max(0, min(255, round((value - 174) * 255 / (248 - 174))))
)
for name, color in (("simbolo-branco", "#ffffff"), ("simbolo-mono", "#55463f")):
    variant = Image.new("RGBA", source.size, color)
    variant.putalpha(mask)
    variant.thumbnail((512, 512), Image.Resampling.LANCZOS)
    variant.save(OUT / f"{name}.png", optimize=True)

source.resize((512, 512), Image.Resampling.LANCZOS).save(OUT / "avatar.webp", quality=94)
icon_source = source.crop((110, 110, 1144, 1144))
icon_source.save(OUT / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
source.resize((180, 180), Image.Resampling.LANCZOS).save(OUT / "apple-touch-icon.png", optimize=True)

# Keep the same square framing as the avatar in the navigation variant.
source.resize((120, 120), Image.Resampling.LANCZOS).save(OUT / "navegacao.webp", quality=94)
