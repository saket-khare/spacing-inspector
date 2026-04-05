"""
Generates icon16.png, icon48.png, icon128.png using only stdlib (struct + zlib).
Run: python3 gen.py
"""
import struct, zlib, math, os

def write_png(filename, pixels, size):
    def chunk(tag, data):
        c = struct.pack('>I', len(data)) + tag + data
        return c + struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff)

    raw = b''
    for y in range(size):
        raw += b'\x00'  # filter type
        for x in range(size):
            raw += bytes(pixels[y][x])

    compressed = zlib.compress(raw, 9)
    png  = b'\x89PNG\r\n\x1a\n'
    png += chunk(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 2, 0, 0, 0))
    png += chunk(b'IDAT', compressed)
    png += chunk(b'IEND', b'')

    with open(filename, 'wb') as f:
        f.write(png)
    print(f'  ✓ {filename}')

def hex_to_rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))

def lerp(a, b, t): return a + (b - a) * t

def make_icon(size):
    bg   = (15, 23, 42)      # #0f172a
    ora  = (249, 115, 22)    # #f97316  orange - bracket
    grn  = (34, 197, 94)     # #22c55e  green  - inner element
    none = (0, 0, 0, 0)

    pixels = [[[0, 0, 0] for _ in range(size)] for _ in range(size)]

    radius = size * 0.22

    def aa_alpha(px, py, cx, cy, r):
        """Anti-aliased circle alpha for rounded corner."""
        dx, dy = px - cx, py - cy
        dist = math.sqrt(dx*dx + dy*dy)
        return max(0.0, min(1.0, r - dist + 0.5))

    def in_rounded_rect(px, py):
        r = radius
        # inside the rect minus corners
        if r <= px <= size - 1 - r and 0 <= py <= size - 1: return 1.0
        if r <= py <= size - 1 - r and 0 <= px <= size - 1: return 1.0
        # corners
        corners = [(r, r), (size-1-r, r), (r, size-1-r), (size-1-r, size-1-r)]
        for cx, cy in corners:
            if (px - cx)**2 + (py - cy)**2 <= (r+0.5)**2:
                return aa_alpha(px, py, cx, cy, r)
        return 0.0

    def blend(base, color, alpha):
        return [int(base[i] * (1 - alpha) + color[i] * alpha) for i in range(3)]

    lw   = max(1.5, size * 0.075)   # line width
    pad  = size * 0.18               # left/right padding for bracket
    mid  = (size - 1) / 2.0         # vertical center
    tick = size * 0.17               # tick half-height
    sq   = size * 0.26               # inner square half-size

    def line_alpha(px, py, x1, y1, x2, y2, width):
        """Distance from point to line segment."""
        dx, dy = x2 - x1, y2 - y1
        if dx == 0 and dy == 0:
            return max(0, width/2 - math.sqrt((px-x1)**2 + (py-y1)**2) + 0.5)
        t = max(0, min(1, ((px-x1)*dx + (py-y1)*dy) / (dx*dx + dy*dy)))
        nx, ny = x1 + t*dx - px, y1 + t*dy - py
        dist = math.sqrt(nx*nx + ny*ny)
        return max(0.0, min(1.0, width/2 - dist + 0.5))

    def rect_alpha(px, py, rx, ry, rw, rh, lwidth):
        """Alpha for hollow rect outline."""
        top    = line_alpha(px, py, rx,    ry,    rx+rw, ry,    lwidth)
        bottom = line_alpha(px, py, rx,    ry+rh, rx+rw, ry+rh, lwidth)
        left   = line_alpha(px, py, rx,    ry,    rx,    ry+rh, lwidth)
        right  = line_alpha(px, py, rx+rw, ry,    rx+rw, ry+rh, lwidth)
        return max(top, bottom, left, right)

    for y in range(size):
        for x in range(size):
            # background
            bg_a = in_rounded_rect(x, y)
            if bg_a <= 0:
                pixels[y][x] = list(bg)  # outside rounded rect → still bg color
                continue
            pixel = blend([0,0,0], bg, bg_a)

            # horizontal bracket lines (orange)
            # center line
            a = line_alpha(x, y, pad, mid, size-1-pad, mid, lw)
            # left tick
            a = max(a, line_alpha(x, y, pad, mid-tick, pad, mid+tick, lw))
            # right tick
            a = max(a, line_alpha(x, y, size-1-pad, mid-tick, size-1-pad, mid+tick, lw))
            if a > 0:
                pixel = blend(pixel, ora, a)

            # inner square (green)
            sa = rect_alpha(x, y, mid-sq/2, mid-sq/2, sq, sq, max(1.0, lw*0.75))
            if sa > 0:
                pixel = blend(pixel, grn, sa)

            pixels[y][x] = pixel

    return pixels

out_dir = os.path.dirname(__file__)
for size in [16, 48, 128]:
    print(f'Generating {size}×{size}...')
    pixels = make_icon(size)
    write_png(os.path.join(out_dir, f'icon{size}.png'), pixels, size)

print('Done.')
