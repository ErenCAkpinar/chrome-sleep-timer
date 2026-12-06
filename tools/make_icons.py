#!/usr/bin/python3
"""Uyku Zamanlayıcı ikonlarını üretir (sadece Python stdlib, PIL gerekmez).

Kullanım: python3 tools/make_icons.py
Çıktı:    extension/icons/icon{16,32,48,128}.png
"""
import os
import struct
import zlib

SIZES = (16, 32, 48, 128)
SS = 4  # süper örnekleme (kenar yumuşatma)

BG_TOP = (40, 46, 92)
BG_BOTTOM = (20, 22, 48)
MOON = (255, 214, 107)
STAR = (255, 236, 179)


def write_png(path, w, h, rgba_rows):
    raw = b"".join(b"\x00" + bytes(row) for row in rgba_rows)

    def chunk(tag, data):
        c = struct.pack(">I", len(data)) + tag + data
        return c + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    png = b"\x89PNG\r\n\x1a\n"
    png += chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0))
    png += chunk(b"IDAT", zlib.compress(raw, 9))
    png += chunk(b"IEND", b"")
    with open(path, "wb") as f:
        f.write(png)


def inside_rounded_square(x, y, n, r):
    # x, y in [0, n)
    cx = min(max(x, r), n - r)
    cy = min(max(y, r), n - r)
    return (x - cx) ** 2 + (y - cy) ** 2 <= r * r


def sample(u, v):
    """u, v in [0,1). RGBA float sonuç."""
    if not inside_rounded_square(u, v, 1.0, 0.22):
        return None
    t = v
    bg = tuple(BG_TOP[i] * (1 - t) + BG_BOTTOM[i] * t for i in range(3))

    # hilal: büyük daire eksi kaydırılmış daire
    in_big = (u - 0.47) ** 2 + (v - 0.53) ** 2 <= 0.30 ** 2
    in_cut = (u - 0.61) ** 2 + (v - 0.41) ** 2 <= 0.25 ** 2
    if in_big and not in_cut:
        return MOON

    # küçük yıldız (4 köşeli)
    sx, sy, s = 0.74, 0.27, 0.085
    dx, dy = abs(u - sx), abs(v - sy)
    if dx + dy < s and (dx * dy) < (s * s) * 0.06:
        return STAR
    return bg


def render(n):
    N = n * SS
    rows = []
    for y in range(n):
        row = []
        for x in range(n):
            acc = [0.0, 0.0, 0.0, 0.0]
            for sy in range(SS):
                for sx in range(SS):
                    u = (x * SS + sx + 0.5) / N
                    v = (y * SS + sy + 0.5) / N
                    c = sample(u, v)
                    if c is not None:
                        acc[0] += c[0]
                        acc[1] += c[1]
                        acc[2] += c[2]
                        acc[3] += 1
            k = SS * SS
            a = acc[3] / k
            if acc[3] > 0:
                r, g, b = (acc[i] / acc[3] for i in range(3))
            else:
                r = g = b = 0
            row += [round(r), round(g), round(b), round(a * 255)]
        rows.append(row)
    return rows


def main():
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    out = os.path.join(root, "extension", "icons")
    os.makedirs(out, exist_ok=True)
    for n in SIZES:
        path = os.path.join(out, "icon%d.png" % n)
        write_png(path, n, n, render(n))
        print("yazıldı:", path)


if __name__ == "__main__":
    main()
