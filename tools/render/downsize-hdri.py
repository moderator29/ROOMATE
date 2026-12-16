"""Shrink every served 1k HDRI to 512 and 256 versions.

A sky that only lights a scene (`HdriEnvironment` with no backdrop) is
prefiltered by PMREM into 256 px cube faces, so the 1k image's detail never
reaches the screen; the 512 file carries the same light at about a third of
the bytes. Skies shown as a backdrop keep the 1k file.

The 256 file is what light-only skies load: a 256 x 128 sky carries the
light a room needs, and in the flat the difference against 512 does not show
(`docs/screens/perf/hdri-256-before-after.jpg`), at about a third of the
bytes on the first visit. The 512 file stays for anything that asks for it.

Reads and writes Radiance RGBE with run-length scanlines. Each smaller pixel
is the mean of a block of 1k pixels (2x2 or 4x4), averaged in linear light.

    python3 -I tools/render/downsize-hdri.py
"""

import pathlib
import sys

import numpy as np

HDRI_DIR = pathlib.Path(__file__).resolve().parents[2] / "apps/client/public/assets/sky/hdri"


def read_rgbe(path: pathlib.Path) -> np.ndarray:
    data = path.read_bytes()
    pos = 0
    while True:
        end = data.index(b"\n", pos)
        line = data[pos:end]
        pos = end + 1
        if line.startswith(b"-Y "):
            parts = line.split()
            height, width = int(parts[1]), int(parts[3])
            break
    pixels = np.zeros((height, width, 4), dtype=np.uint8)
    for y in range(height):
        if data[pos] != 2 or data[pos + 1] != 2:
            raise ValueError(f"{path.name}: only new-style RLE scanlines are supported")
        pos += 4
        for channel in range(4):
            x = 0
            while x < width:
                count = data[pos]
                pos += 1
                if count > 128:
                    count -= 128
                    pixels[y, x : x + count, channel] = data[pos]
                    pos += 1
                else:
                    pixels[y, x : x + count, channel] = np.frombuffer(data, np.uint8, count, pos)
                    pos += count
                x += count
    mantissa = pixels[..., :3].astype(np.float64)
    exponent = pixels[..., 3].astype(np.int32)
    scale = np.where(exponent == 0, 0.0, np.ldexp(1.0, exponent - 136))
    return mantissa * scale[..., None]


def to_rgbe(rgb: np.ndarray) -> np.ndarray:
    peak = rgb.max(axis=-1)
    mantissa, exponent = np.frexp(peak)
    out = np.zeros(rgb.shape[:2] + (4,), dtype=np.uint8)
    lit = peak > 1e-32
    factor = np.where(lit, mantissa * 256.0 / np.where(lit, peak, 1.0), 0.0)
    out[..., :3] = np.clip(rgb * factor[..., None], 0, 255).astype(np.uint8)
    out[..., 3] = np.where(lit, exponent + 128, 0).astype(np.uint8)
    return out


def rle_channel(values: np.ndarray) -> bytes:
    out = bytearray()
    i, n = 0, len(values)
    while i < n:
        run = 1
        while i + run < n and run < 127 and values[i + run] == values[i]:
            run += 1
        if run >= 3:
            out += bytes((128 + run, values[i]))
            i += run
            continue
        start = i
        while i < n and i - start < 128:
            if i + 2 < n and values[i] == values[i + 1] == values[i + 2]:
                break
            i += 1
        out += bytes((i - start,)) + values[start:i].tobytes()
    return bytes(out)


def write_rgbe(path: pathlib.Path, rgb: np.ndarray) -> None:
    height, width = rgb.shape[:2]
    pixels = to_rgbe(rgb)
    out = bytearray(b"#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n")
    out += f"-Y {height} +X {width}\n".encode()
    for y in range(height):
        out += bytes((2, 2, width >> 8, width & 0xFF))
        for channel in range(4):
            out += rle_channel(pixels[y, :, channel])
    path.write_bytes(bytes(out))


def main() -> int:
    sources = sorted(HDRI_DIR.glob("*_1k.hdr"))
    if not sources:
        print("no 1k HDRIs found", file=sys.stderr)
        return 1
    for source in sources:
        rgb = read_rgbe(source)
        height, width = rgb.shape[:2]
        for step, size in ((2, "512"), (4, "256")):
            small = rgb.reshape(height // step, step, width // step, step, 3).mean(axis=(1, 3))
            target = source.with_name(source.name.replace("_1k.hdr", f"_{size}.hdr"))
            write_rgbe(target, small)
            print(f"{target.name}: {source.stat().st_size} -> {target.stat().st_size} bytes")
    return 0


if __name__ == "__main__":
    sys.exit(main())
