"""Draws the original water-drop icon. Needs Pillow. Run: python3 scripts/generate-icons.py"""

import math
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
S = 1024


def drop_outline(scale: float) -> list[tuple[float, float]]:
    """A teardrop: point at the top, round at the bottom."""
    points = []
    for i in range(361):
        t = math.radians(i)
        x = math.sin(t) * math.sin(t / 2) ** 1.6 * 0.40
        y = -math.cos(t) * 0.46
        points.append((S * (0.5 + x * scale), S * (0.5 + y * scale)))
    return points


def draw(detailed: bool) -> Image.Image:
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # A white rim keeps the drop visible on dark and light taskbars.
    d.polygon(drop_outline(1.06), fill=(255, 255, 255, 255))
    d.polygon(drop_outline(0.94), fill=(33, 140, 235, 255))
    if detailed:
        for cx in (0.41, 0.59):
            d.ellipse([S * (cx - 0.035), S * 0.60, S * (cx + 0.035), S * 0.69], fill=(16, 42, 84, 255))
        d.arc([S * 0.43, S * 0.66, S * 0.57, S * 0.77], 20, 160, fill=(16, 42, 84, 255), width=20)
    return img


def resized(img: Image.Image, size: int) -> Image.Image:
    return img.resize((size, size), Image.Resampling.LANCZOS)


def save_ico(path: Path, sizes: list[int]) -> None:
    # The face turns to mush below 48 px, so small sizes use the plain drop.
    frames = [resized(draw(detailed=s >= 48), s) for s in sizes]
    frames[-1].save(path, sizes=[(s, s) for s in sizes], append_images=frames[:-1])


tray = ROOT / "resources" / "tray"
tray.mkdir(parents=True, exist_ok=True)
# 16/20/24/32 px match the tray at 100/125/150/200% display scaling.
save_ico(tray / "icon.ico", [16, 20, 24, 32, 48])
resized(draw(False), 22).save(tray / "icon.png")
resized(draw(False), 44).save(tray / "icon@2x.png")
save_ico(ROOT / "build" / "icon.ico", [16, 24, 32, 48, 64, 128, 256])
