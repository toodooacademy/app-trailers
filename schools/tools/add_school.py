#!/usr/bin/env python3
"""Add one school booster/PTA demo to the directory.

Run from the schools/ folder:

  python3 tools/add_school.py \
      --slug towers-elementary --name "Towers Elementary PTA" --school "Towers Elementary" \
      --type pta --address "5600 Towers St, Torrance, CA 90503" --city Torrance \
      --demo-url https://clover-booster-demo.onrender.com/preview/<slug>/
Every school demo must be built on Clover's template (see BOT_INSTRUCTIONS.md).

What it does (stops with a clear message if any step fails):
  1. Checks the slug is new and the demo URL answers HTTP 200 over HTTPS.
  2. Looks up latitude/longitude for the REAL street address on OpenStreetMap Nominatim
     (or use --lat/--lng if you verified them another way, e.g. the CA Dept. of Education file).
  3. Captures thumbnails/<slug>.jpg (800x500) from the live demo (needs: pip install playwright pillow).
  4. Appends the entry to schools.json.
Then you commit and push. Add --dry-run to check everything without writing.
"""
import argparse, json, os, sys, urllib.parse, urllib.request, datetime

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TYPES = ("booster", "pta", "school", "tutoring")

def http_status(url):
    req = urllib.request.Request(url, headers={"User-Agent": "TOPConsulting-schooldirectory/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return r.status
    except urllib.error.HTTPError as e:
        return e.code
    except Exception as e:
        print("request failed:", e); return 0

def geocode(address):
    q = urllib.parse.urlencode({"q": address, "format": "json", "limit": 1, "countrycodes": "us"})
    req = urllib.request.Request("https://nominatim.openstreetmap.org/search?" + q,
                                 headers={"User-Agent": "TOPConsulting-schooldirectory/1.0 (kevin)"})
    with urllib.request.urlopen(req, timeout=30) as r:
        data = json.load(r)
    if not data:
        return None
    return round(float(data[0]["lat"]), 6), round(float(data[0]["lon"]), 6), data[0]["display_name"]

def main():
    a = argparse.ArgumentParser()
    a.add_argument("--slug", required=True); a.add_argument("--name", required=True)
    a.add_argument("--school", required=True); a.add_argument("--type", required=True, choices=TYPES)
    a.add_argument("--address", required=True, help="full street address: street, city, state zip")
    a.add_argument("--city", required=True); a.add_argument("--demo-url", required=True)
    a.add_argument("--lat", type=float); a.add_argument("--lng", type=float)
    a.add_argument("--radius", type=int, default=800); a.add_argument("--dry-run", action="store_true")
    a = a.parse_args()

    path = os.path.join(HERE, "schools.json")
    doc = json.load(open(path))
    if any(s["slug"] == a.slug for s in doc["schools"]):
        sys.exit("slug already exists: " + a.slug)
    if not a.demo_url.startswith("https://clover-booster-demo.onrender.com/"):
        print("WARNING: school demos must be built on the Clover template (clover-booster-demo /preview/<slug>/). See BOT_INSTRUCTIONS.md.")
    if not a.demo_url.startswith("https://"):
        sys.exit("demo URL must be https")
    st = http_status(a.demo_url)
    if st != 200:
        sys.exit("demo URL did not return 200 (got %s). Publish it first." % st)
    if a.lat is None or a.lng is None:
        g = geocode(a.address)
        if not g:
            sys.exit("Nominatim found nothing for that address. Do NOT guess: fix the address or pass verified --lat/--lng.")
        a.lat, a.lng = g[0], g[1]
        print("geocoded:", a.lat, a.lng, "|", g[2])
    thumb = "thumbnails/%s.jpg" % a.slug
    entry = {"slug": a.slug, "name": a.name, "school": a.school, "type": a.type, "address": a.address,
             "city": a.city, "lat": a.lat, "lng": a.lng, "demo_url": a.demo_url, "thumbnail": thumb,
             "radius_meters": a.radius, "added_at": datetime.date.today().isoformat()}
    if a.dry_run:
        print(json.dumps(entry, indent=2)); print("dry run: nothing written"); return
    sys.path.insert(0, os.path.join(HERE, "tools"))
    from thumb import capture
    os.chdir(HERE)
    capture([(a.demo_url, thumb)])
    doc["schools"].append(entry)
    doc["updated"] = entry["added_at"]
    json.dump(doc, open(path, "w"), indent=2, ensure_ascii=False); open(path, "a").write("\n")
    print("added", a.slug, "-> now", len(doc["schools"]), "schools. Next: git add -A && git commit && git push")

if __name__ == "__main__":
    main()
