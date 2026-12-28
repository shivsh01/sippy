"""Makes a demo video character (an original purple cat) to test the clip player.

Needs Pillow, and ffmpeg with libvpx-vp9. Set FFMPEG if it is not on the PATH.
Run: python3 scripts/make-demo-character.py [output folder]
"""

import math
import os
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image, ImageDraw, ImageOps

W, H, FPS = 720, 640, 30
SS = 2  # Draw larger, then shrink, for smooth edges.
SCALE = 1.6  # Size of the cat on the canvas.
REST_X = 540
OFFSCREEN_X = W + 200
ROOT = Path(__file__).resolve().parent.parent
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "tests/fixtures/characters/default"
FFMPEG = os.environ.get("FFMPEG", "ffmpeg")

BODY, DARK, PINK, INK = (139, 92, 214, 255), (106, 63, 178, 255), (255, 170, 200, 255), (40, 22, 74, 255)


def frame(x: float, step: float = 0, bob: float = 0, mouth: float = 0.15, tail: float = 0, lift: float = 0, paw: float = 0, flip=False) -> Image.Image:
    """`step` swings the legs, from -1 to 1. `lift` is a jump and `paw` raises a front paw.

    The cat faces left unless flipped.
    """
    img = Image.new("RGBA", (W * SS, H * SS), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    cx = W / 2
    ground = H - 14

    def p(px, py):
        return ((cx + px * SCALE) * SS, (ground - lift + py * SCALE) * SS)

    def oval(px, py, rx, ry, fill):
        d.ellipse([*p(px - rx, py - ry), *p(px + rx, py + ry)], fill=fill)

    for side, colour in ((1, DARK), (-1, BODY)):
        foot = side * 34 + side * step * 34
        d.line([p(side * 34, -100), p(foot, -14)], fill=colour, width=round(34 * SCALE * SS))
        oval(foot - 8, -14, 28, 14, DARK)

    y = -bob
    tail_points = [p(80 + t * 2, y - 130 - t * 14 + math.sin(tail + t / 3) * 10) for t in range(12)]
    d.line(tail_points, fill=DARK, width=round(22 * SCALE * SS), joint="curve")
    oval(0, y - 170, 98, 100, BODY)
    for side in (-1, 1):
        d.polygon([p(side * 88, y - 350), p(side * 20, y - 330), p(side * 96, y - 260)], fill=BODY)
        d.polygon([p(side * 78, y - 330), p(side * 42, y - 318), p(side * 80, y - 280)], fill=PINK)
    oval(0, y - 262, 106, 82, BODY)
    for ex in (-52, 14):
        oval(ex, y - 270, 14, 20, INK)
        oval(ex - 4, y - 278, 5, 6, (255, 255, 255, 255))
    oval(-20, y - 244, 8, 6, PINK)
    oval(-20, y - 222, 15, 3 + 15 * mouth, INK)

    if paw > 0:
        angle = math.radians(40 + 25 * math.sin(paw * 6 * math.pi))
        d.line([p(-70, y - 170), p(-70 - 60 * math.cos(angle), y - 170 - 60 * math.sin(angle))], fill=DARK, width=round(28 * SCALE * SS))
        oval(-70 - 60 * math.cos(angle), y - 170 - 60 * math.sin(angle), 18, 18, DARK)

    if flip:
        img = ImageOps.mirror(img)
    # Move the drawing so that its centre lands on x.
    moved = Image.new("RGBA", img.size, (0, 0, 0, 0))
    moved.paste(img, (round((x - cx) * SS), 0))
    return moved.resize((W, H), Image.Resampling.LANCZOS)


def walk(i: int, n: int, leaving: bool) -> Image.Image:
    t = i / (n - 1)
    x = REST_X + (OFFSCREEN_X - REST_X) * (t if leaving else 1 - t)
    # Whole cycles, so a walk starts and ends in the resting pose.
    swing = math.sin(t * 4 * 2 * math.pi)
    return frame(x, step=swing, bob=abs(swing) * 10, flip=leaving)


def rest(i: int, n: int) -> Image.Image:
    a = i / n * 2 * math.pi
    return frame(REST_X, bob=3 - 3 * math.cos(a), tail=math.sin(a) * 1.2)


def talk(i: int, n: int) -> Image.Image:
    t = i / n
    return frame(REST_X, bob=4 - 4 * math.cos(t * 4 * math.pi), mouth=0.15 + 0.85 * abs(math.sin(t * 6 * math.pi)))


def wave(i: int, n: int) -> Image.Image:
    t = i / (n - 1)
    # No paw on the first and last frame, which must match the resting pose.
    return frame(REST_X, paw=t if 0 < t < 1 else 0)


def celebrate(i: int, n: int) -> Image.Image:
    t = i / (n - 1)
    hop = abs(math.sin(t * 3 * math.pi))
    return frame(REST_X, lift=hop * 50, mouth=0.15 + 0.6 * hop, tail=math.sin(t * 6 * math.pi))


CLIPS = {
    "walk-in": (66, lambda i, n: walk(i, n, False)),
    "idle": (90, rest),
    "talk": (60, talk),
    "wave": (45, wave),
    "celebrate": (54, celebrate),
    "walk-out": (66, lambda i, n: walk(i, n, True)),
}


def encode(name: str) -> str:
    count, draw = CLIPS[name]
    target = OUT / f"{name}.webm"
    command = [
        FFMPEG, "-y", "-loglevel", "error",
        "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
        "-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p", "-b:v", "0", "-crf", "30", "-row-mt", "1", "-an",
        str(target),
    ]  # fmt: skip
    with subprocess.Popen(command, stdin=subprocess.PIPE) as process:
        for i in range(count):
            process.stdin.write(draw(i, count).tobytes())
        process.stdin.close()
        if process.wait() != 0:
            raise SystemExit(f"ffmpeg failed for {name}")
    return f"{target.name}: {count / FPS:.1f} s, {target.stat().st_size // 1024} KB"


OUT.mkdir(parents=True, exist_ok=True)
with ThreadPoolExecutor(6) as pool:
    print("\n".join(pool.map(encode, CLIPS)))
manifest = ROOT / "assets/characters/default/manifest.json"
(OUT / "manifest.json").write_text(manifest.read_text())
