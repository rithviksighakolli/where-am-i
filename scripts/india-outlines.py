"""Fetch city boundaries from OpenStreetMap (Nominatim) -> src/data/india/outlines.json

Usage: python3 scripts/india-outlines.py   (fetches only the puzzles that have no outline yet)
Data: (c) OpenStreetMap contributors, ODbL. One request every 1.5 s, as the usage policy asks.
"""
import json, math, pathlib, subprocess, sys, time, urllib.parse

DATA = pathlib.Path(__file__).parent.parent / "src/data/india"
OUT = DATA / "outlines.json"

# Cities whose district has a different name, or whose own boundary is unusable.
DISTRICTS = {
    "guwahati": "Kamrup Metropolitan, Assam", "panaji": "North Goa, Goa", "imphal": "Imphal West, Manipur",
    "shillong": "East Khasi Hills, Meghalaya", "bhubaneswar": "Khordha, Odisha", "rishikesh": "Dehradun, Uttarakhand",
    "jamshedpur": "East Singhbhum, Jharkhand", "dharamshala": "Kangra, Himachal Pradesh",
    "kanyakumari": "Kanniyakumari district, Tamil Nadu", "tirupati": "Tirupati district, Andhra Pradesh",
}


def area(ring):
    return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(ring, ring[1:]))) / 2


def dist(p, a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]
    t = 0 if dx == dy == 0 else max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)))
    return math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy)


def simplify(pts, tolerance):  # Douglas-Peucker
    if len(pts) < 3:
        return pts
    far, k = max((dist(p, pts[0], pts[-1]), i) for i, p in enumerate(pts[1:-1], 1))
    if far <= tolerance:
        return [pts[0], pts[-1]]
    return simplify(pts[: k + 1], tolerance)[:-1] + simplify(pts[k:], tolerance)


def compact(ring):
    """Keep only the detail that shows at the size the clue is drawn."""
    size = max(max(p[i] for p in ring) - min(p[i] for p in ring) for i in (0, 1))
    half = len(ring) // 2  # split, because a closed ring starts and ends on one point
    parts = simplify(ring[: half + 1], size * 0.004)[:-1] + simplify(ring[half:], size * 0.004)
    return [[round(x, 4), round(y, 4)] for x, y in parts]


def fetch(query):
    params = {"q": query + ", India", "format": "jsonv2", "polygon_geojson": 1,
              "polygon_threshold": 0.0015, "limit": 10}
    url = "https://nominatim.openstreetmap.org/search?" + urllib.parse.urlencode(params)
    raw = subprocess.run(["curl", "-sf", "--retry", "4", "--retry-all-errors", "--retry-delay", "5", "-A", "city-outline-fetcher/1.0", url],
                         capture_output=True, check=True).stdout
    return [r for r in json.loads(raw) if r["geojson"]["type"] in ("Polygon", "MultiPolygon")]


def candidates(query):
    found = []
    for r in fetch(query):
        g = r["geojson"]
        polys = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
        ring = max((p[0] for p in polys), key=area)
        km2 = area(ring) * 111.32 ** 2 * math.cos(math.radians(ring[0][1]))
        found.append({"id": r["osm_id"], "type": r["addresstype"], "name": r["name"], "km2": round(km2), "ring": ring})
    time.sleep(1.5)
    return found


cities = {c["id"]: c for c in json.loads((DATA / "cities.json").read_text())}
puzzles = sys.argv[1:] or [p["id"] for p in json.loads((DATA / "puzzles.json").read_text())]
result = json.loads(OUT.read_text()) if OUT.exists() else {}
for city in puzzles:
    if city in result:
        continue  # Delete an entry from outlines.json to fetch it again.
    name, state = cities[city]["name"], cities[city]["region"]
    query = f"{name}, {state}"
    options = candidates(query) + candidates(f"{name} Municipal Corporation, {state}")
    print(city, [(o["id"], o["type"], o["name"], o["km2"], len(o["ring"])) for o in options], flush=True)
    # Prefer a boundary of city size; otherwise fall back to the district and label it as one.
    sized = [o for o in options if 60 <= o["km2"] <= 900 and o["type"] not in ("county", "state_district")]
    district = [o for o in options if o["type"] in ("state_district", "district")]
    if not (sized or district) and city in DISTRICTS:
        district = candidates(DISTRICTS[city])
    pick = (sized or district or [None])[0]
    if pick:
        result[city] = {"kind": "city" if sized else "district",
                        "rings": [compact(pick["ring"])]}

OUT.write_text(json.dumps(result, separators=(",", ":"), ensure_ascii=False) + "\n")
print("Missing:", [c for c in puzzles if c not in result] or "none")
