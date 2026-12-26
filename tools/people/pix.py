# Pictures in and out. Reads a picture into plain bytes, or plain bytes into a WebP.
#   python3 -I pix.py in <picture> <raw out> [L|RGB|RGBA]     prints "width height"
#   python3 -I pix.py out <raw in> <width> <height> <L|RGB|RGBA> <picture out> <quality>
import sys
from PIL import Image
Image.MAX_IMAGE_PIXELS = 80_000_000
if sys.argv[1] == 'in':
    im = Image.open(sys.argv[2]); im = im.convert(sys.argv[4] if len(sys.argv) > 4 else 'RGBA')
    open(sys.argv[3], 'wb').write(im.tobytes()); print(im.width, im.height)
else:
    raw, w, h, mode, out, q = sys.argv[2:8]
    im = Image.frombytes(mode, (int(w), int(h)), open(raw, 'rb').read())
    if out.endswith('.webp'): im.save(out, 'WEBP', quality=int(q), method=6, exact=True, lossless=int(q) > 100)
    else: im.save(out, quality=int(q))
