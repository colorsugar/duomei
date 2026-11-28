#!/usr/bin/env python3
"""
灵川乡镇「中景」纸艺地表叠层（约 6x6km 一块，每镇一张）

#267 的 700m 小块在 z12 只占屏幕一小角，周围仍是全县 30m 底图的橙色糊块。
这里给 4 个镇各烘一张更大的叠层：等高线+山影、田块、水系、路、村团、房，
和市区 city-core 同一套暖纸配色，只在放大到该镇附近才下载（map-street.js 的 MID_PATCHES）。

用法：python3.13 scripts/build-town-mid.py [名字...]   （缺省全部）
数据（不进仓库）：
  ~/.gb/city-core/raw-mid-<名>.json  Overpass 导出，没有就现取（© OpenStreetMap contributors, ODbL）
  ~/.gb/lingchuan-dem-cache/dem_z12.npz  AWS Terrarium 30m DEM，做山影和等高线
输出：preview-home/lingchuan-walk/img/map/city-mid-<名>-{l,m}.webp（2048/1024）、city-mid.json（范围）
"""
from __future__ import annotations

import importlib.util
import json
import math
import sys
import urllib.parse
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage
from scipy.spatial import cKDTree

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / "preview-home/lingchuan-walk/img/map"
CACHE = Path.home() / ".gb/city-core"
DEM = Path.home() / ".gb/lingchuan-dem-cache/dem_z12.npz"

# 复用 build-city-core.py 的几何小工具（它顶层不依赖命令行参数）
_spec = importlib.util.spec_from_file_location("bcc", HERE / "build-city-core.py")
bcc = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(bcc)
rgb, polys_of = bcc.rgb, bcc.polys_of

R = 6378137.0
HALF_M = 3000.0
SS = 4096  # 画布，缩到 2048/1024
N = 2048   # 地表栅格
# 名字: (中心经, 中心纬)，与 city-hd.json 的小块同心
TOWNS = {
    "lingtian": (110.47230, 25.34410),
    "lcz": (110.32170, 25.41000),
    "daxu": (110.42150, 25.18700),
    "jiangtou": (110.26560, 25.53480),
}


def mx(lon): return math.radians(lon) * R
def my(lat): return math.log(math.tan(math.pi / 4 + math.radians(lat) / 2)) * R


def fetch(name, lon0, lon1, lat0, lat1):
    raw = CACHE / f"raw-mid-{name}.json"
    if raw.exists() and raw.stat().st_size > 1000:
        return json.loads(raw.read_text(encoding="utf-8"))
    bb = f"{lat0:.4f},{lon0:.4f},{lat1:.4f},{lon1:.4f}"
    q = f"""[out:json][timeout:180];(
way["building"]({bb});way["highway"]({bb});way["waterway"]({bb});
way["natural"~"^(water|wood|scrub|grassland)$"]({bb});relation["natural"="water"]({bb});
relation["waterway"="riverbank"]({bb});
way["landuse"~"^(grass|forest|meadow|residential|commercial|retail|industrial|farmland|orchard|paddy)$"]({bb});
node["place"~"^(village|hamlet|town|suburb)$"]({bb});
);out geom;"""
    req = urllib.request.Request("https://overpass-api.de/api/interpreter", urllib.parse.urlencode({"data": q}).encode(),
                                 headers={"User-Agent": "duomei-map/1.0 (duomei.site)"})
    b = urllib.request.urlopen(req, timeout=240).read()
    CACHE.mkdir(parents=True, exist_ok=True)
    raw.write_bytes(b)
    return json.loads(b)


def bake(name):
    clon, clat = TOWNS[name]
    half = HALF_M / math.cos(math.radians(clat))  # 墨卡托半宽
    X0, X1 = mx(clon) - half, mx(clon) + half
    Y0, Y1 = my(clat) - half, my(clat) + half
    lon0, lon1 = math.degrees(X0 / R), math.degrees(X1 / R)
    lat0 = math.degrees(2 * math.atan(math.exp(Y0 / R)) - math.pi / 2)
    lat1 = math.degrees(2 * math.atan(math.exp(Y1 / R)) - math.pi / 2)
    mpp = 2 * HALF_M / SS

    def P(lon, lat, S=SS):
        return ((mx(lon) - X0) / (X1 - X0) * S, (Y1 - my(lat)) / (Y1 - Y0) * S)

    els = fetch(name, lon0, lon1, lat0, lat1)["elements"]
    rng = np.random.default_rng(abs(hash(name)) % 2**32 if False else sum(map(ord, name)) * 7919)

    # ---------- 地形：DEM → 山影、坡度、等高线 ----------
    dz = np.load(DEM)
    elev, tx0, ty0 = dz["elev"], int(dz["x0"]), int(dz["y0"])
    xs = (mx(0) + 0) * 0  # 占位，下面直接用经纬算瓦片像素
    cols = (np.linspace(X0, X1, N) / R / (2 * math.pi) + 0.5) * 256 * 2 ** 12 - tx0 * 256
    lat_r = 2 * np.arctan(np.exp(np.linspace(Y1, Y0, N) / R)) - math.pi / 2
    rows = (0.5 - np.log(np.tan(math.pi / 4 + lat_r / 2)) / (2 * math.pi)) * 256 * 2 ** 12 - ty0 * 256
    gy, gx = np.meshgrid(rows, cols, indexing="ij")
    h = ndimage.map_coordinates(elev, [gy, gx], order=1, mode="nearest")
    h = ndimage.gaussian_filter(h, 14)  # 30m 数据放大到 3m/px，抹掉台阶
    px_m = 2 * HALF_M / N
    dy_, dx_ = np.gradient(h, px_m)
    slope = np.degrees(np.arctan(np.hypot(dx_, dy_)))
    # 西北光：山影
    shade = np.clip(0.5 + (-dx_ * 0.7 + -dy_ * 0.7) * 1.6, 0, 1)

    # ---------- OSM ----------
    water, woods, farms, blds, landres, places = [], [], [], [], [], []
    roads, streams = [], []
    for e in els:
        t = e.get("tags", {})
        if e["type"] == "node":
            if "place" in t: places.append((e["lon"], e["lat"], t["place"]))
        elif "building" in t and e["type"] == "way":
            o, _ = polys_of(e); blds += o
        elif t.get("natural") == "water" or t.get("waterway") == "riverbank":
            water.append(polys_of(e))
        elif "waterway" in t and e["type"] == "way":
            g = e.get("geometry") or []
            if len(g) >= 2 and t["waterway"] in ("river", "stream", "canal", "drain"):
                streams.append(([(p["lon"], p["lat"]) for p in g], t["waterway"]))
        elif "highway" in t and e["type"] == "way":
            g = e.get("geometry") or []
            if len(g) >= 2: roads.append((t["highway"], [(p["lon"], p["lat"]) for p in g]))
        elif t.get("natural") in ("wood", "scrub") or t.get("landuse") == "forest":
            woods.append(polys_of(e))
        elif t.get("landuse") in ("farmland", "orchard", "paddy", "meadow", "grass"):
            farms.append(polys_of(e))
        elif t.get("landuse") in ("residential", "commercial", "retail", "industrial") and e["type"] == "way":
            landres.append(polys_of(e))
    print(name, "roads", len(roads), "streams", len(streams), "water", len(water), "bld", len(blds), "woods", len(woods),
          "farms", len(farms), "places", len(places))

    def mask(items, S, blur=0):
        im = Image.new("L", (S, S), 0)
        dr = ImageDraw.Draw(im)
        for outer, inner in items:
            for r in outer: dr.polygon([P(*p, S) for p in r], fill=255)
        for outer, inner in items:
            for r in inner: dr.polygon([P(*p, S) for p in r], fill=0)
        if blur: im = im.filter(ImageFilter.GaussianBlur(blur))
        return np.asarray(im, np.float32) / 255.0

    water_m = mask(water, N)
    sw = Image.fromarray((water_m * 255).astype(np.uint8))
    sd = ImageDraw.Draw(sw)
    for pts, kind in streams:
        sd.line([P(*p, N) for p in pts], fill=255, width=max(1, int(round({"river": 36, "canal": 9, "stream": 6, "drain": 4}[kind] / px_m))))
    water_m = np.asarray(sw.filter(ImageFilter.GaussianBlur(1.0)), np.float32) / 255.0
    res_m = mask(landres, N, 3)
    wood_m = mask(woods, N, 2)
    farm_m = mask(farms, N, 1)
    bld_img = Image.new("L", (N, N), 0)
    bd = ImageDraw.Draw(bld_img)
    for r in blds:
        bd.polygon([P(*p, N) for p in r], fill=255)
    # 村团：每个 place 点和每间房周围晕开一块暖色，让稀疏的数据也看得出「这里有村」
    vill = Image.fromarray((np.asarray(bld_img) > 0).astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(1))
    vd = ImageDraw.Draw(vill)
    for lon, lat, kind in places:
        x, y = P(lon, lat, N)
        r = {"town": 150, "suburb": 110, "village": 85, "hamlet": 55}[kind] / px_m
        vd.ellipse((x - r, y - r, x + r, y + r), fill=255)
    vill_m = np.asarray(vill.filter(ImageFilter.GaussianBlur(26 / px_m)), np.float32) / 255.0
    vill_m = np.clip(vill_m * 2.2, 0, 1)
    vill_m = np.maximum(vill_m, res_m)

    # ---------- 底色：暖纸 → 山林绿 → 田块 → 村团 ----------
    base = np.zeros((N, N, 3), np.float32) + np.array(rgb("#EDE6D2"), np.float32)

    def blend(color, a):
        nonlocal base
        base = base * (1 - a[..., None]) + np.array(rgb(color), np.float32) * a[..., None]

    # 坡度越大越像山林（纸艺绿），渐变而不是死分界
    hill = np.clip((slope - 7) / 14, 0, 1)
    hill = ndimage.gaussian_filter(hill, 4)
    blend("#BFD39A", hill * 0.85)
    blend("#9CC184", np.clip(wood_m + np.clip((slope - 22) / 10, 0, 1) * 0.6, 0, 1) * 0.8)
    # 平地田块：随机点的 Voronoi 格子，格色在几种黄绿里轮换，格边留一圈浅色埂
    flat = np.clip((9 - slope) / 5, 0, 1) * (1 - water_m) * (1 - vill_m)
    flat = ndimage.gaussian_filter(flat, 3)
    npts = int(2 * HALF_M * 2 * HALF_M / (70 * 45))  # 约 70x45 m 一块
    pts = rng.random((npts, 2)) * N
    # 拉长：沿山谷方向（简单取随机朝向，按小片区共用）会更自然，这里用两套朝向混合
    tree = cKDTree(pts)
    yy, xx = np.mgrid[0:N, 0:N]
    ang = ndimage.zoom(rng.random((9, 9)) * math.pi, N / 9, order=1)[:N, :N]
    u = xx * np.cos(ang) + yy * np.sin(ang)
    v = -xx * np.sin(ang) + yy * np.cos(ang)
    # 在旋转坐标里量距离会改变最近点判定，这里只用来给格色加一点方向渐变
    _, lab = tree.query(np.stack([xx.ravel(), yy.ravel()], 1), workers=-1)
    lab = lab.reshape(N, N)
    d1, _ = tree.query(np.stack([xx.ravel(), yy.ravel()], 1), k=2, workers=-1)
    gap = (d1[:, 1] - d1[:, 0]).reshape(N, N)  # 靠近两格交界处接近 0
    palette = np.array([rgb(c) for c in ("#DCE4AA", "#D2DFA0", "#E8E5AF", "#C9DA9C", "#E2DDA5", "#D5E2B2")], np.float32)
    cell = palette[lab % len(palette)]
    cell = cell * (0.97 + 0.06 * (((u + v) / N) % 1.0)[..., None])
    fa = (flat * (0.55 + 0.35 * farm_m))[..., None]
    base = base * (1 - fa) + cell * fa
    ridge = np.clip(1 - gap / 1.6, 0, 1) * flat  # 田埂
    base = base * (1 - ridge[..., None] * 0.7) + np.array(rgb("#F4F0DA"), np.float32) * ridge[..., None] * 0.7
    blend("#E6D6B6", vill_m * 0.85)

    # 山影 + 等高线（每 20m 一条细线，100m 一条深线）
    base *= (0.86 + 0.28 * shade)[..., None]
    for step, col, a, wid in ((20, "#A99A6E", 0.30, 0.55), (100, "#8E7A55", 0.45, 0.8)):
        f = h / step
        dist = np.abs(f - np.round(f)) * step / np.maximum(np.hypot(dx_, dy_), 0.02)  # 到等高线的近似水平距离(m)
        line = np.clip(1 - dist / (wid * px_m * 1.4), 0, 1) * np.clip(slope / 4, 0, 1)
        blend(col, line * a)

    # 水
    from_w = water_m > 0.5
    dist_in = ndimage.distance_transform_edt(from_w) * px_m
    dist_out = ndimage.distance_transform_edt(~from_w) * px_m
    bank = np.clip(1 - (dist_out - 0.5) / 9.0, 0, 1) * (1 - water_m)
    base = base * (1 - bank[..., None] * 0.8) + np.array(rgb("#FBF7EA"), np.float32) * bank[..., None] * 0.8
    deep = np.clip(dist_in / 30.0, 0, 1)[..., None]
    wcol = np.array(rgb("#93DCD2"), np.float32) * (1 - deep) + np.array(rgb("#3AA6B2"), np.float32) * deep
    base = base * (1 - water_m[..., None]) + wcol * water_m[..., None]

    # ---------- 高分辨率向量：路、房 ----------
    big = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8)).resize((SS, SS), Image.BICUBIC)
    rd = ImageDraw.Draw(big)
    ROAD = {  # 宽度(米，为 z12 能看清而放大)、芯色、边色
        "track": (6, "#F3EAD0", "#B9A47F"), "path": (4, "#F3EAD0", None), "footway": (4, "#F3EAD0", None),
        "service": (7, "#FBF4DF", "#B9A47F"), "residential": (11, "#FDF6E2", "#A98E6A"),
        "unclassified": (11, "#FDF6E2", "#A98E6A"), "tertiary": (15, "#FFF4D6", "#A98E6A"),
        "tertiary_link": (10, "#FFF4D6", "#A98E6A"), "secondary": (19, "#FFEFC4", "#9B7E5C"),
        "secondary_link": (12, "#FFEFC4", "#9B7E5C"), "primary": (22, "#FFE7B0", "#9B7E5C"),
        "primary_link": (13, "#FFE7B0", "#9B7E5C"), "trunk": (24, "#FFDE9A", "#8E7658"),
        "trunk_link": (14, "#FFDE9A", "#8E7658"), "motorway": (24, "#F7C97A", "#8E7658"),
        "motorway_link": (14, "#F7C97A", "#8E7658"),
    }
    for stage in (0, 1):
        for kind, (w, core_c, edge_c) in ROAD.items():
            for cls, pts_ in roads:
                if cls != kind: continue
                p = [P(*q) for q in pts_]
                if stage == 0 and edge_c:
                    rd.line(p, fill=rgb(edge_c), width=max(1, int((w + 3.2) / mpp)), joint="curve")
                elif stage == 1:
                    rd.line(p, fill=rgb(core_c), width=max(1, int(w / mpp)), joint="curve")
    # 房：纸片投影 + 屋顶色，最小 9m 才看得见
    sh = Image.new("L", (SS, SS), 0)
    sdr = ImageDraw.Draw(sh)
    off = 3.0 / mpp
    polys = []
    for i, r in enumerate(blds):
        p = [P(*q) for q in r]
        cx = sum(a for a, _ in p) / len(p); cy = sum(b for _, b in p) / len(p)
        mn = 9.0 / mpp / 2
        if max(abs(a - cx) for a, _ in p) < mn and max(abs(b - cy) for _, b in p) < mn:
            p = [(cx - mn, cy - mn), (cx + mn, cy - mn), (cx + mn, cy + mn), (cx - mn, cy + mn)]
        polys.append((i, p))
        sdr.polygon([(a + off, b + off) for a, b in p], fill=255)
    sh = sh.filter(ImageFilter.GaussianBlur(1.6 / mpp))
    big.paste(Image.new("RGB", (SS, SS), rgb("#6E5B45")), (0, 0), sh.point(lambda v: int(v * 0.32)))
    bdr = ImageDraw.Draw(big)
    roofs = ["#E3C9A5", "#D9B896", "#E9D5B4", "#CFA989", "#DDC3A0", "#EAD9BC"]
    for i, p in polys:
        bdr.polygon(p, fill=rgb(roofs[(i * 2654435761) % 6]), outline=rgb("#B08E6C"))

    img = big.resize((N, N), Image.LANCZOS)
    # 纸纹
    g = rng.normal(0, 1.0, (N // 4, N // 4)).astype(np.float32)
    g = np.asarray(Image.fromarray(((g * 28) + 128).clip(0, 255).astype(np.uint8)).resize((N, N), Image.BICUBIC), np.float32) - 128
    a = np.asarray(img, np.float32) + (g / 28.0 * 2.0)[..., None]
    img = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    # 羽化边：外 12% 渐隐
    uu = np.linspace(0, 1, N, dtype=np.float32)
    f = np.clip(np.minimum(uu, 1 - uu) / 0.12, 0, 1)
    f = f * f * (3 - 2 * f)
    out = img.convert("RGBA")
    out.putalpha(Image.fromarray((f[:, None] * f[None, :] * 255).astype(np.uint8)))
    OUT.mkdir(parents=True, exist_ok=True)
    for sz, sfx, q in ((2048, "l", 52), (1024, "m", 52)):
        fp = OUT / f"city-mid-{name}-{sfx}.webp"
        out.resize((sz, sz), Image.LANCZOS).save(fp, "WEBP", quality=q, method=6)
        print(name, sfx, fp.stat().st_size // 1024, "KB")
    jp = OUT / "city-mid.json"
    cfg = json.loads(jp.read_text(encoding="utf-8")) if jp.exists() else {"source": "OpenStreetMap contributors (ODbL); DEM AWS Terrain Tiles", "patches": {}}
    cfg["patches"][name] = {"lon": [round(lon0, 6), round(lon1, 6)], "lat": [round(lat0, 6), round(lat1, 6)]}
    jp.write_text(json.dumps(cfg, ensure_ascii=False) + "\n", encoding="utf-8")


if __name__ == "__main__":
    for n in (sys.argv[1:] or TOWNS):
        bake(n)
