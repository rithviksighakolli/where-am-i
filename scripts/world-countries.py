"""Build the countries, the world map and the outline clues -> src/data/world/{countries,map,outlines}.json

Usage: python3 scripts/world-countries.py path/to/ne_10m_admin_0_countries_ind   (no extension)
Source: https://www.naturalearthdata.com (public domain), the edition that draws borders as India does:
https://naciscdn.org/naturalearth/10m/cultural/ne_10m_admin_0_countries_ind.zip

Guessable: the 193 UN members and the two observer states. Everything else is drawn as plain land.
Run again after adding a country to puzzles.json, to get its outline.
"""
import json, math, pathlib, re, struct, sys

DATA = pathlib.Path(__file__).parent.parent / "src/data/world"
MAP_TOLERANCE, MAP_MIN_AREA = 0.2, 0.25  # degrees, square degrees
MEMBERS_LISTED_OTHERWISE = {"AUS", "CHN", "DNK", "FIN", "FRA", "NLD", "NZL", "GBR", "USA", "ISR", "PSX"}
NOT_MEMBERS = {"TWN"}
NO_OUTLINE = {"morocco"}  # Western Sahara is disputed, so its puzzle has a sixth written clue instead.
MAINLAND_ONLY = {"USA"}  # Alaska would pull the centre far to the north-west.
# How far from its main island a country reaches, in sizes of that island. Norway without Svalbard, Indonesia with Papua.
REACH = {"NOR": 0.2, "IDN": 3}
CONTINENTS = {"MDV": "Asia", "MUS": "Africa", "SYC": "Africa"}
NAMES = {
    "ATG": "Antigua and Barbuda", "BIH": "Bosnia and Herzegovina", "CAF": "Central African Republic",
    "PRK": "North Korea", "KOR": "South Korea", "COD": "DR Congo", "COG": "Republic of the Congo",
    "DOM": "Dominican Republic", "GNQ": "Equatorial Guinea", "SWZ": "Eswatini", "MHL": "Marshall Islands",
    "SDS": "South Sudan", "SLB": "Solomon Islands", "VCT": "Saint Vincent and the Grenadines",
    "VAT": "Vatican City", "TUR": "Türkiye", "CIV": "Côte d'Ivoire", "STP": "São Tomé and Príncipe",
}
ALIASES = {
    "USA": ["USA", "America"], "GBR": ["UK", "Great Britain", "Britain", "England", "Scotland", "Wales"],
    "ARE": ["UAE", "Emirates"], "TUR": ["Turkey"], "CIV": ["Ivory Coast"], "MMR": ["Burma"], "LKA": ["Ceylon"],
    "NLD": ["Holland"], "CZE": ["Czech Republic"], "SWZ": ["Swaziland"], "CPV": ["Cape Verde"],
    "TLS": ["East Timor"], "COD": ["Democratic Republic of the Congo", "Zaire"], "COG": ["Congo"],
    "KOR": ["Republic of Korea"], "PRK": ["DPRK"], "MKD": ["Macedonia"], "VAT": ["Holy See"], "IRN": ["Persia"],
    "THA": ["Siam"], "KHM": ["Kampuchea"], "BLR": ["Byelorussia"],
}


def records(path):
    b = open(path + ".dbf", "rb").read()
    count, header, size = struct.unpack("<IHH", b[4:12])
    fields, p = [], 32
    while b[p] != 13:
        fields.append((b[p : p + 11].split(b"\0")[0].decode(), b[p + 16]))
        p += 32
    for i in range(count):
        at, row = header + i * size + 1, {}
        for name, length in fields:
            row[name] = b[at : at + length].decode("utf-8", "replace").strip(" \0")
            at += length
        yield row


def shapes(path):
    """Rings of each shape. Outer rings run clockwise and holes the other way, which SVG fills correctly."""
    b, at = open(path + ".shp", "rb").read(), 100
    while at < len(b):
        length = struct.unpack(">i", b[at + 4 : at + 8])[0] * 2
        p = at + 8 + 36
        parts, points = struct.unpack("<ii", b[p : p + 8])
        starts = [*struct.unpack(f"<{parts}i", b[p + 8 : p + 8 + 4 * parts]), points]
        xy = struct.unpack(f"<{points * 2}d", b[p + 8 + 4 * parts : p + 8 + 4 * parts + 16 * points])
        yield [[(xy[2 * i], xy[2 * i + 1]) for i in range(s, e)] for s, e in zip(starts, starts[1:])]
        at += 8 + length


def signed(r):
    return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(r, r[1:])) / 2


def area(r):
    """Square degrees, corrected for latitude so that far northern islands do not count for too much."""
    return abs(signed(r)) * math.cos(math.radians(r[0][1]))


def dist(p, a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]
    t = 0 if dx == dy == 0 else max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)))
    return math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy)


def simplify(pts, tolerance):  # Douglas-Peucker, iterative
    keep, stack = {0, len(pts) - 1}, [(0, len(pts) - 1)]
    while stack:
        i, j = stack.pop()
        if j - i < 2:
            continue
        d, k = max((dist(pts[k], pts[i], pts[j]), k) for k in range(i + 1, j))
        if d > tolerance:
            keep.add(k)
            stack += [(i, k), (k, j)]
    return [pts[i] for i in sorted(keep)]


def compact(ring, tolerance, digits):
    half = len(ring) // 2  # split, because a closed ring starts and ends on one point
    s = simplify(ring[: half + 1], tolerance)[:-1] + simplify(ring[half:], tolerance)
    return [[round(x, digits), round(y, digits)] for x, y in s]


def box(ring):
    xs, ys = [p[0] for p in ring], [p[1] for p in ring]
    return min(xs), min(ys), max(xs), max(ys)


def home(rings, reach=0.6):
    """The main body of a country, without overseas parts such as French Guiana, Alaska or Svalbard."""
    main = max(rings, key=area)
    x0, y0, x1, y1 = box(main)
    reach *= max(x1 - x0, y1 - y0)
    near = lambda b: b[0] <= x1 + reach and b[2] >= x0 - reach and b[1] <= y1 + reach and b[3] >= y0 - reach
    return [r for r in rings if near(box(r)) and area(r) >= area(main) * 0.002]


def centre(rings):
    sx = sy = total = 0
    for r in rings:
        w = math.cos(math.radians(r[0][1]))
        for a, b in zip(r, r[1:]):
            c = (a[0] * b[1] - b[0] * a[1]) * w
            sx, sy, total = sx + (a[0] + b[0]) * c, sy + (a[1] + b[1]) * c, total + c
    return round(sy / (3 * total), 2), round(sx / (3 * total), 2)


def write(name, value):
    (DATA / name).write_text(json.dumps(value, separators=(",", ":"), ensure_ascii=False) + "\n")


puzzles = {p["id"] for p in json.loads((DATA / "puzzles.json").read_text())}
countries, shown, outlines = [], {"other": []}, {}
for row, rings in zip(records(sys.argv[1]), shapes(sys.argv[1])):
    code = row["ADM0_A3"]
    if code == "ATA":
        continue
    member = (row["TYPE"].startswith("Sovereign") or code in MEMBERS_LISTED_OTHERWISE) and code not in NOT_MEMBERS
    biggest = max(rings, key=area)
    drawn = [compact(r, MAP_TOLERANCE, 1) for r in rings if area(r) >= MAP_MIN_AREA or (member and r is biggest)]
    drawn = [r for r in drawn if len(r) > 3]
    if not member:
        shown["other"] += drawn
        continue
    name = NAMES.get(code, row["NAME_LONG"])
    plain = name.lower().translate(str.maketrans("üôéãí", "uoeai", "'"))
    slug = re.sub(r"[^a-z]+", "-", plain)
    body = [biggest] if code in MAINLAND_ONLY else home(rings, REACH.get(code, 0.6))
    lat, lon = centre(body)
    countries.append({"id": slug, "name": name, "region": CONTINENTS.get(code, row["CONTINENT"]),
                      "aliases": ALIASES.get(code, []), "lat": lat, "lon": lon})
    shown[slug] = drawn
    if slug in puzzles and slug not in NO_OUTLINE:
        x0, y0, x1, y1 = box([p for r in body for p in r])
        outlines[slug] = {"kind": "country", "rings": [compact(r, max(x1 - x0, y1 - y0) * 0.003, 2) for r in body]}

countries.sort(key=lambda c: c["name"])
(DATA / "countries.json").write_text("[\n" + ",\n".join("  " + json.dumps(c, ensure_ascii=False) for c in countries) + "\n]\n")
write("map.json", shown)
write("outlines.json", outlines)
print(len(countries), "countries,", len(outlines), "outlines,", sum(len(r) for v in shown.values() for r in v), "map points")
