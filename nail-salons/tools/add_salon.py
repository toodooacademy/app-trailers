#!/usr/bin/env python3
"""Add one real nail salon demo to the directory.

Run from the nail-salons/ folder:

  python3 tools/add_salon.py \
      --slug fleur-nail-spa --name "Fleur Nail Spa" \
      --address "2723 N Bristol St, Ste D5, Santa Ana, CA 92706" \
      --city "Santa Ana" --county "Orange County" \
      --demo-url https://toodooacademy.github.io/app-trailers/nail-salons/fleur-nail-spa/

What it does (stops with a clear message if any step fails):
  1. Checks the slug is new and the demo URL answers HTTP 200 over HTTPS.
  2. Looks up latitude/longitude for the REAL street address on OpenStreetMap Nominatim.
     A suite or unit that misses is stripped and the street is tried again.
     If the hit still has no house number, common abbreviations are spelled out and retried.
  3. Writes qr/salons/<slug>.svg pointing at the demo URL.
  4. Captures thumbnails/<slug>.jpg (800x500) from the live demo (needs: pip install playwright pillow segno).
  5. Appends the entry to salons.json.
Then you commit and push. Add --dry-run to check everything without writing.
--lat/--lng can be passed when you already verified them (still do not guess).
"""
import argparse, datetime, json, os, re, sys, time, urllib.parse, urllib.request

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = "NgonKimNailDirectory/1.0 (https://github.com/toodooacademy/app-trailers)"
COUNTIES = ("Orange County", "Los Angeles")

def http_status(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return r.status
    except urllib.error.HTTPError as e:
        return e.code
    except Exception as e:
        print("request failed:", e)
        return 0

def house_number(address):
    m = re.match(r"\s*(\d+)", address)
    return m.group(1) if m else None

def strip_unit(address):
    a = re.sub(r",?\s+(?:ste\.?|suite|unit|apt\.?|apartment)\s+[^,]+", "", address, flags=re.I)
    a = re.sub(r"\s+#\S+", "", a)
    a = re.sub(r"\s{2,}", " ", a)
    a = re.sub(r"\s+,", ",", a)
    return a.strip(" ,")

def expand(address):
    reps = [
        (r"\bAve\b\.?", "Avenue"), (r"\bBlvd\b\.?", "Boulevard"), (r"\bSt\b\.?", "Street"),
        (r"\bRd\b\.?", "Road"), (r"\bDr\b\.?", "Drive"), (r"\bHwy\b\.?", "Highway"),
        (r"\bPkwy\b\.?", "Parkway"), (r"\bN\b\.?", "North"), (r"\bS\b\.?", "South"),
        (r"\bE\b\.?", "East"), (r"\bW\b\.?", "West"),
    ]
    out = address
    for pat, repl in reps:
        out = re.sub(pat, repl, out)
    return out

def geocode_once(q):
    params = urllib.parse.urlencode({"q": q, "format": "json", "limit": 1, "countrycodes": "us", "addressdetails": 1})
    req = urllib.request.Request(
        "https://nominatim.openstreetmap.org/search?" + params,
        headers={"User-Agent": UA, "Accept": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=30) as r:
        data = json.load(r)
    return data[0] if data else None

def number_in(hit, number):
    if not hit or not number:
        return False
    return re.search(r"(^|\D)%s(\D|$)" % re.escape(number), hit.get("display_name") or "") is not None

def geocode(address):
    number = house_number(address)
    queries = [address]
    stripped = strip_unit(address)
    if stripped != address:
        queries.append(stripped)
    expanded = expand(stripped)
    if expanded not in queries:
        queries.append(expanded)
    if "South Coast Highway" in expanded:
        queries.append(expanded.replace("South Coast Highway", "Pacific Coast Highway"))
    hit = None
    used = None
    for i, q in enumerate(queries):
        if i:
            time.sleep(1.1)
        hit = geocode_once(q)
        if number_in(hit, number):
            used = q
            break
        hit = None
    if not hit:
        return None
    return round(float(hit["lat"]), 6), round(float(hit["lon"]), 6), hit.get("display_name"), used

def write_qr(slug, demo_url):
    import segno
    dest = os.path.join(HERE, "qr", "salons", slug + ".svg")
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    segno.make(demo_url, error="m").save(
        dest, kind="svg", scale=3, border=2, dark="#1d1d1f", light="#ffffff", xmldecl=False, svgns=True, nl=False
    )
    return dest

def main():
    a = argparse.ArgumentParser()
    a.add_argument("--slug", required=True)
    a.add_argument("--name", required=True)
    a.add_argument("--address", required=True, help="full street address: street, city, state zip")
    a.add_argument("--city", required=True)
    a.add_argument("--county", required=True, choices=COUNTIES)
    a.add_argument("--demo-url", required=True)
    a.add_argument("--lat", type=float)
    a.add_argument("--lng", type=float)
    a.add_argument("--radius", type=int, default=800)
    a.add_argument("--alias", action="append", default=[])
    a.add_argument("--dry-run", action="store_true")
    a = a.parse_args()

    if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", a.slug):
        sys.exit("slug must be kebab-case")
    path = os.path.join(HERE, "salons.json")
    doc = json.load(open(path))
    if any(s["slug"] == a.slug for s in doc["salons"]):
        sys.exit("slug already exists: " + a.slug)
    if not a.demo_url.startswith("https://"):
        sys.exit("demo URL must be https")
    st = http_status(a.demo_url)
    if st != 200:
        sys.exit("demo URL did not return 200 (got %s). Publish it first." % st)
    note = None
    if a.lat is None or a.lng is None:
        g = geocode(a.address)
        if not g:
            sys.exit("Nominatim did not return that house number. Do NOT guess: fix the address or pass verified --lat/--lng.")
        a.lat, a.lng, display, used = g
        print("geocoded:", a.lat, a.lng, "|", display)
        if used != a.address:
            note = used
            print("address query adjusted to:", used)
    thumb = "thumbnails/%s.jpg" % a.slug
    qr = "qr/salons/%s.svg" % a.slug
    entry = {
        "slug": a.slug, "name": a.name, "address": a.address, "city": a.city, "county": a.county,
        "lat": a.lat, "lng": a.lng, "demo_url": a.demo_url, "thumbnail": thumb, "qr": qr,
        "radius_meters": a.radius, "added_at": datetime.date.today().isoformat(),
        "aliases": a.alias,
    }
    if a.dry_run:
        print(json.dumps(entry, indent=2, ensure_ascii=False))
        print("dry run: nothing written")
        return
    write_qr(a.slug, a.demo_url)
    sys.path.insert(0, os.path.join(HERE, "tools"))
    from thumb import capture
    os.chdir(HERE)
    capture([(a.demo_url, thumb)])
    doc["salons"].append(entry)
    doc["updated"] = entry["added_at"]
    json.dump(doc, open(path, "w"), indent=2, ensure_ascii=False)
    open(path, "a").write("\n")
    print("added", a.slug, "-> now", len(doc["salons"]), "salons. Next: git add nail-salons && git commit && git push")
    if note:
        print("geocode query differed from the stored address:", note)

if __name__ == "__main__":
    main()
