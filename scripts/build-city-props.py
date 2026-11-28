#!/usr/bin/env python3
"""
桂林城区纸艺小景 · 楼房聚类点 + 滨水点（写入 map-props.json 的 "city" 键，不动灵川已有数据）

输入（不进仓库，都在 ~/.gb/guilin-atlas-cache/）：
  - osm-city-buildings.json：Overpass `way["building"](25.22,110.26,25.33,110.34); out center qt;`
  - osm.json：水系（漓江/桃花江/湖面）
输出：preview-home/lingchuan-walk/map-props.json 的 city.blocks / city.water
  blocks: [lon, lat, n]  每 0.003° (~300m) 网格内的建筑数与重心，不逐栋
  water:  [lon, lat]     河湖岸线每 ~80m 一点，供垂柳沿岸
街区（map-street.js 已画楼）半径内的点剔除，避免重复。
© OpenStreetMap contributors, ODbL
"""
import json, math, sys
from pathlib import Path

CACHE = Path.home() / ".gb/guilin-atlas-cache"
OUT = Path(__file__).resolve().parents[1] / "preview-home/lingchuan-walk/map-props.json"
BBOX = (110.26, 110.34, 25.22, 25.33)
STREET = (110.2945, 25.2795)
STREET_R = 0.0042  # 度，约 420m（map-street.js 范围约 1.4km 内只缩立绘，楼只在中心 ~200m）
CELL = 0.003
STEP = 0.0008


def inb(lon, lat):
    return BBOX[0] <= lon <= BBOX[1] and BBOX[2] <= lat <= BBOX[3]


def in_street(lon, lat):
    return math.hypot((lon - STREET[0]) * 0.9, lat - STREET[1]) < STREET_R


# ---- 灵川四镇真实居民地：python3.13 build-city-props.py lc ----
# 输入 ~/.gb/lc-osm/<镇>.g.json：Overpass
#   (way["building"];way["landuse"="residential"];way["place"~"village|hamlet"];);out geom qt;  框约 8.9km 见方
# 输出 map-props.json 的 "lc"：[lon, lat, n]，每 0.0012°(~130m) 格：建筑数 + 居民地面形盖住的格子按 2 计
# （OSM 里这几镇多数房子没画，居民地面形比单栋建筑更全；不编造，只取 OSM 里有的）
LC_TOWNS = {
    "lingchuan": (110.3217, 25.4129),
    "lingtian": (110.4723, 25.3441),
    "daxu": (110.4224, 25.1891),
    "jiangtou": (110.2657, 25.5348),
}
LC_CELL = 0.0012


def lc_main():
    home = Path.home() / ".gb/lc-osm"
    cells = {}

    def add(lon, lat, w):
        k = (math.floor(lon / LC_CELL), math.floor(lat / LC_CELL))
        a = cells.setdefault(k, [0.0, 0.0, 0.0])
        a[0] += lon * w; a[1] += lat * w; a[2] += w

    def inside(pt, poly):
        x, y = pt; r = False
        for i in range(len(poly)):
            x1, y1 = poly[i - 1]; x2, y2 = poly[i]
            if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
                r = not r
        return r

    for t in LC_TOWNS:
        for e in json.load(open(home / f"{t}.g.json"))["elements"]:
            tg = e.get("tags", {})
            g = e.get("geometry")
            if not g:
                continue
            poly = [(p["lon"], p["lat"]) for p in g]
            if "building" in tg:
                add(sum(p[0] for p in poly) / len(poly), sum(p[1] for p in poly) / len(poly), 1)
            elif tg.get("landuse") == "residential" and len(poly) > 3:
                xs = [p[0] for p in poly]; ys = [p[1] for p in poly]
                kx0, kx1 = math.floor(min(xs) / LC_CELL), math.floor(max(xs) / LC_CELL)
                ky0, ky1 = math.floor(min(ys) / LC_CELL), math.floor(max(ys) / LC_CELL)
                hit = False
                for kx in range(kx0, kx1 + 1):
                    for ky in range(ky0, ky1 + 1):
                        c = ((kx + .5) * LC_CELL, (ky + .5) * LC_CELL)
                        if inside(c, poly):
                            add(c[0], c[1], 2)
                            hit = True
                if not hit:  # 小于一格的居民地面形：落在它自己的重心上
                    add(sum(xs) / len(xs), sum(ys) / len(ys), 2)
    out = sorted([round(a[0] / a[2], 4), round(a[1] / a[2], 4), min(9, round(a[2]))] for a in cells.values())
    data = json.load(open(OUT))
    data["lc"] = out
    OUT.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))
    print("lc cells", len(out), "weight", sum(o[2] for o in out))


if "lc" in sys.argv[1:]:
    lc_main()
    sys.exit(0)


cells = {}
for e in json.load(open(CACHE / "osm-city-buildings.json"))["elements"]:
    c = e.get("center")
    if not c or not inb(c["lon"], c["lat"]) or in_street(c["lon"], c["lat"]):
        continue
    k = (int((c["lon"] - BBOX[0]) / CELL), int((c["lat"] - BBOX[2]) / CELL))
    a = cells.setdefault(k, [0.0, 0.0, 0])
    a[0] += c["lon"]; a[1] += c["lat"]; a[2] += 1
blocks = [[round(a[0] / a[2], 4), round(a[1] / a[2], 4), a[2]] for a in cells.values()]
blocks.sort()

water = []
for e in json.load(open(CACHE / "osm.json"))["elements"]:
    t = e.get("tags", {})
    if e["type"] != "way" or not (t.get("natural") == "water" or t.get("waterway") in ("river", "canal")):
        continue
    g = e.get("geometry") or []
    carry = 0.0
    for p, q in zip(g, g[1:]):
        d = math.hypot(q["lon"] - p["lon"], q["lat"] - p["lat"])
        pos = STEP - carry
        while pos <= d:
            f = pos / d if d else 0
            lon = p["lon"] + (q["lon"] - p["lon"]) * f
            lat = p["lat"] + (q["lat"] - p["lat"]) * f
            if inb(lon, lat) and not in_street(lon, lat):
                water.append([round(lon, 5), round(lat, 5)])
            pos += STEP
        carry = (carry + d) % STEP

# 去重稀疏：多条水线（两岸、湖岸、河面多边形）叠在一起会排成树墙，
# 用网格贪心保证任意两点至少相距 MIN_GAP，再打乱次序前保持确定性
MIN_GAP = 0.0024  # 度，约 240m
kept, grid = [], {}
for lon, lat in sorted(water):
    gx, gy = int(lon / MIN_GAP), int(lat / MIN_GAP)
    if any(math.hypot(lon - q[0], lat - q[1]) < MIN_GAP
           for i in (-1, 0, 1) for j in (-1, 0, 1) for q in grid.get((gx + i, gy + j), [])):
        continue
    grid.setdefault((gx, gy), []).append((lon, lat))
    kept.append([lon, lat])
water = kept

data = json.load(open(OUT))
data["city"] = {"bbox": BBOX, "cell": CELL, "blocks": blocks, "water": water}
OUT.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))
print("blocks", len(blocks), "buildings", sum(b[2] for b in blocks), "water", len(water))
