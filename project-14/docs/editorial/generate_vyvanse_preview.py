"""Render Quantum-VYVANSE's 1200x630 Open Graph social card using Project 14's typography."""
from pathlib import Path
import argparse
from PIL import Image, ImageDraw, ImageFont

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--site', type=Path, default=Path(__file__).resolve().parents[2])
parser.add_argument('--output', type=Path)
args = parser.parse_args()

output = args.output or args.site / 'static/og-image-quantum-vyvanse.png'
scale = 3
W, H = 1200 * scale, 630 * scale
img = Image.new('RGB', (W, H), '#FFFFFF')
draw = ImageDraw.Draw(img)

def font(size, bold=False):
    name = 'PPFraktionSans-Bold.otf' if bold else 'PPFraktionSans-Light.otf'
    return ImageFont.truetype(str(args.site / 'static/fonts' / name), round(size * scale))

# Crisp typographic wordmark centered cleanly on white, matching Project 14's OG palette
draw.text((84 * scale, 222 * scale), 'QUANTUM', font=font(140, True), fill='#FF0860', anchor='lm')
draw.text((84 * scale, 382 * scale), 'VYVANSE', font=font(140, True), fill='#252830', anchor='lm')

# Minimal architectural accent rule + subtle metadata footer
draw.rectangle([84 * scale, 474 * scale, 1116 * scale, 477 * scale], fill='#FF0860')
draw.text((84 * scale, 514 * scale), 'PROJECT 14  ·  GPU-ACCELERATED QUANTUM ESPRESSO FOR MAGNETIC MATERIALS', font=font(24, False), fill='#68717B', anchor='lm')

output.parent.mkdir(parents=True, exist_ok=True)
img.resize((1200, 630), Image.Resampling.LANCZOS).save(output, optimize=True)
print(output)
