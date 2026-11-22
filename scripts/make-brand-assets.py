"""Draws the app icon, Android adaptive icon layers, splash icon, favicons and the
social share banner. Pure Pillow, no external files. Re-run after design changes:

    python3 scripts/make-brand-assets.py
"""
from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
MOBILE = ROOT / "apps/mobile/assets"
WEB = ROOT / "apps/saas/public"

NAVY = (15, 23, 42, 255)
TEAL = (45, 212, 191, 255)
WHITE = (255, 255, 255, 255)
FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"


def glyph(size: int, color=TEAL, bg=None, scale: float = 1.0) -> Image.Image:
    """Magnifying glass with an @ inside, centred on a square canvas."""
    img = Image.new("RGBA", (size, size), bg or (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    s = size * scale
    off = (size - s) / 2
    cx, cy, r = off + s * 0.44, off + s * 0.44, s * 0.27
    w = max(2, int(s * 0.065))
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=color, width=w)
    # handle
    hx0, hy0 = cx + r * 0.72, cy + r * 0.72
    hx1, hy1 = off + s * 0.80, off + s * 0.80
    d.line([hx0, hy0, hx1, hy1], fill=color, width=int(w * 1.6))
    d.ellipse([hx1 - w * 0.8, hy1 - w * 0.8, hx1 + w * 0.8, hy1 + w * 0.8], fill=color)
    font = ImageFont.truetype(FONT_BOLD, int(r * 1.15))
    d.text((cx, cy + r * 0.02), "@", font=font, fill=color, anchor="mm")
    return img


def save(img: Image.Image, path: Path, **kw) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, **kw)
    print("wrote", path.relative_to(ROOT))


def main() -> None:
    # iOS / generic icon: opaque, no rounded corners (the stores apply masks).
    icon = glyph(1024, bg=NAVY, scale=0.82)
    save(icon.convert("RGB"), MOBILE / "icon.png")
    # Android adaptive icon: foreground inside the 66% safe zone, separate background.
    save(glyph(1024, scale=0.58), MOBILE / "android-icon-foreground.png")
    save(Image.new("RGBA", (1024, 1024), NAVY), MOBILE / "android-icon-background.png")
    save(glyph(1024, color=WHITE, scale=0.58), MOBILE / "android-icon-monochrome.png")
    save(glyph(1024, scale=0.7), MOBILE / "splash-icon.png")
    save(icon.resize((48, 48), Image.LANCZOS).convert("RGB"), MOBILE / "favicon.png")
    # Play Store hi-res icon (512x512, 32-bit PNG).
    save(icon.resize((512, 512), Image.LANCZOS), ROOT / "docs/store/assets/play-icon-512.png")

    # Website favicon and social banner.
    fav = glyph(256, bg=NAVY, scale=0.86)
    save(fav, WEB / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
    banner = Image.new("RGBA", (1200, 630), NAVY)
    banner.alpha_composite(glyph(420, scale=0.9), (90, 105))
    d = ImageDraw.Draw(banner)
    d.text((560, 230), "Is your name", font=ImageFont.truetype(FONT_BOLD, 64), fill=WHITE)
    d.text((560, 310), "still free?", font=ImageFont.truetype(FONT_BOLD, 64), fill=TEAL)
    d.text((562, 410), "600+ sites, domains and trademarks", font=ImageFont.truetype(FONT_BOLD, 26), fill=(203, 213, 225, 255))
    save(banner.convert("RGB"), WEB / "public-banner.webp", quality=90)
    # Play Store feature graphic 1024x500.
    feat = banner.convert("RGB").resize((1024, 538), Image.LANCZOS).crop((0, 19, 1024, 519))
    save(feat, ROOT / "docs/store/assets/play-feature-graphic.png")


if __name__ == "__main__":
    main()
