"""Simplify DataMeet's public-domain India outline -> src/data/india/map.json

Usage: python3 scripts/india-map.py path/to/india-composite.geojson
Source: https://github.com/datameet/maps/blob/master/Country/india-composite.geojson (CC0)
"""
import json, pathlib, sys

OUT = pathlib.Path(__file__).parent.parent / "src/data/india/map.json"
TOLERANCE, MIN_AREA = 0.035, 0.004  # degrees, square degrees


def area(r):
    return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(r, r[1:]))) / 2


def dist(p, a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]
    t = 0 if dx == dy == 0 else max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)))
    return ((p[0] - a[0] - t * dx) ** 2 + (p[1] - a[1] - t * dy) ** 2) ** 0.5


def simplify(pts):  # Douglas-Peucker, iterative
    keep, stack = {0, len(pts) - 1}, [(0, len(pts) - 1)]
    while stack:
        i, j = stack.pop()
        if j - i < 2:
            continue
        d, k = max((dist(pts[k], pts[i], pts[j]), k) for k in range(i + 1, j))
        if d > TOLERANCE:
            keep.add(k)
            stack += [(i, k), (k, j)]
    return [pts[i] for i in sorted(keep)]


features = json.load(open(sys.argv[1]))["features"]
rings = []
for f in features:
    g = f["geometry"]
    for poly in g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]:
        if area(poly[0]) >= MIN_AREA:
            half = len(poly[0]) // 2  # split, because a closed ring starts and ends on one point
            s = simplify(poly[0][: half + 1])[:-1] + simplify(poly[0][half:])
            rings.append([[round(p[0], 2), round(p[1], 2)] for p in s])
OUT.write_text(json.dumps(rings, separators=(",", ":")) + "\n")
print(len(rings), "rings,", sum(map(len, rings)), "points")
