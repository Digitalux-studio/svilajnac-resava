"""Bake a seamless flow field for the WebGL effects. Run offline with NumPy."""
from pathlib import Path
import numpy as np

N = 128
rng = np.random.default_rng(27337)
Y, X = np.mgrid[0:N, 0:N] / N


def noise(x, y, tiles):
    values = rng.uniform(-1, 1, (tiles, tiles))
    u, v = (x * tiles) % tiles, (y * tiles) % tiles
    a, b = np.floor(u).astype(int) % tiles, np.floor(v).astype(int) % tiles
    c, d = (a + 1) % tiles, (b + 1) % tiles
    u, v = u % 1, v % 1
    u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
    return ((1 - u) * values[b, a] + u * values[b, c]) * (1 - v) + (
        (1 - u) * values[d, a] + u * values[d, c]) * v


def field(x, y, start, gain, layers=5):
    return sum(gain ** i * noise(x, y, start * 2 ** i) for i in range(layers))


def normalized(a, contrast):
    return np.clip((a - np.mean(a)) * (contrast / a.std()) + 0.5, 0, 1)


def bake():
    # Two periodic eddy fields, a curled ridge mask and a granular mineral mask.
    k = field(X, Y, 4, .55)
    wx, wy = np.gradient(np.pad(k, 1, mode='wrap'))
    x, y = X + wx[1:-1, 1:-1] * .19, Y - wy[1:-1, 1:-1] * .19
    roll = field(x, y, 5, .51)
    curl = abs(field(x + roll * .05, y - k * .04, 3, .54, 6))
    grain = field(X, Y, 10, .78, 4) + rng.standard_normal((N, N)) * .41
    channels = [normalized(k, .223), normalized(roll, .23), normalized(curl, .225),
                normalized(grain, .218)]
    data = np.rint(np.stack(channels, axis=-1) * 255).astype('uint8')
    target = Path(__file__).resolve().parents[1] / 'data' / 'flow27.bin'
    target.write_bytes(data.tobytes())
    print(target.name, target.stat().st_size, 'bytes')


def aggregate():
    # Tiled, broken pieces of brick, limestone, burned timber and crushed tile.
    # Store luminance and pigment only. The shader combines these with the
    # actual light on the slope. No third-party images or geometry are used.
    size = 256
    yy, xx = np.mgrid[0:size, 0:size] / size
    height = .012 * field(xx, yy, 9, .62, 5)
    luminance = .42 + .074 * field(xx, yy, 4, .78, 6)
    tone = .51 + .06 * field(xx, yy, 6, .52, 4)
    for i in range(2000):
        r = rng.random() ** 3
        w = 1.55 + 12 * r
        d = w * rng.uniform(.27, .97)
        t = rng.uniform(-np.pi, np.pi)
        ct, st = np.cos(t), np.sin(t)
        a, b = rng.integers(size, size=2)
        m = int(w * 1.67 + 2)
        v, u = np.mgrid[-m:m+1, -m:m+1].astype('float64')
        loc = (v.astype('int32') + b) % size, (u.astype('int32') + a) % size
        px, py = (u * ct + v * st) / w, (v * ct - u * st) / d
        py += rng.uniform(-.36, .36) * px
        facet = np.maximum(np.abs(px), np.abs(py))
        bevel = rng.uniform(1.27, 1.81) - np.abs(px) - np.abs(py)
        cap = np.minimum(1 - facet, bevel)
        if i % 4:
            cap = np.minimum(cap, rng.uniform(.04, .93) - px - py * .44)
        z = (min(w, d) * .009 + .023) * np.minimum(1, cap * 3.55)
        z += .014 * px - .011 * py + rng.uniform(.0, .022)
        keep = (cap > 0) & (z > height[loc])
        color, value = [(rng.uniform(.47, .68), rng.uniform(.4, .83)),
                        (rng.uniform(.9, 1), rng.uniform(.42, .71)),
                        (rng.uniform(.2, .5), rng.uniform(.22, .47)),
                        (rng.uniform(.48, .54), rng.uniform(.42, .62))][i % 4]
        index = loc[0][keep], loc[1][keep]
        luminance[index] = value
        tone[index] = color
        height[index] = z[keep]
    dx = np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)
    dz = np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)
    shade = np.maximum(0, (.031 + dx * .49 + dz * .37) / np.sqrt(.001 + dx**2 + dz**2))
    floor = np.roll(np.roll(height, -4, axis=0), -3, axis=1)
    shade = np.minimum(1., .34 + shade * .73 - np.maximum(0., floor - height) * 5.1)
    v = np.clip(luminance * shade + rng.standard_normal(height.shape) * .029, .04, .95)
    data = np.rint(np.stack([v, np.clip(tone, 0., 1.)], axis=-1) * 255).astype('uint8')
    target = Path(__file__).resolve().parents[1] / 'data' / 'chips27.bin'
    target.write_bytes(data.tobytes())
    print(target.name, target.stat().st_size, 'bytes')


if __name__ == '__main__':
    bake()
    aggregate()
