"""Genera icono y splash. Opcional: los PNG ya vienen en public/. Requiere Pillow."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parent.parent / "public"
BG, RED, WHITE = (10, 10, 12), (229, 9, 40), (245, 245, 247)


def font(size):
    for name in ("DejaVuSans-Bold.ttf", "arialbd.ttf"):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            pass
    return ImageFont.load_default()


def icon(size, filename):
    s = size * 4
    img = Image.new("RGB", (s, s), BG)
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([s * .12, s * .12, s * .88, s * .88], radius=s * .18, fill=RED)
    d.polygon([(s * .40, s * .32), (s * .40, s * .68), (s * .70, s * .50)], fill=WHITE)
    img.resize((size, size), Image.LANCZOS).save(OUT / filename)


def splash():
    img = Image.new("RGB", (1920, 1080), BG)
    d = ImageDraw.Draw(img)
    f = font(150)
    left, right = d.textlength("SPAY", font=f), d.textlength(" TV", font=f)
    x = (1920 - left - right) / 2
    d.text((x, 450), "SPAY", font=f, fill=WHITE)
    d.text((x + left, 450), " TV", font=f, fill=RED)
    img.save(OUT / "splash.png")


icon(80, "icon.png")
icon(130, "largeIcon.png")
splash()
